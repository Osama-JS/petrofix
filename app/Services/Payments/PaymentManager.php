<?php

namespace App\Services\Payments;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Services\Payments\Contracts\PaymentGatewayInterface;
use App\Services\Payments\Gateways\HyperPayGateway;
use App\Services\Payments\Gateways\TabbyGateway;
use App\Services\Payments\Gateways\TamaraGateway;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class PaymentManager
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function driver(string $gateway): PaymentGatewayInterface
    {
        return match ($gateway) {
            'hyperpay' => new HyperPayGateway($this->settings),
            'tamara' => new TamaraGateway($this->settings),
            'tabby' => new TabbyGateway($this->settings),
            default => throw new InvalidArgumentException("Unsupported payment gateway: {$gateway}"),
        };
    }

    public function enabledGateways(): array
    {
        return [
            'hyperpay' => (bool) $this->settings->get('payment_hyperpay_enabled', false),
            'tamara' => (bool) $this->settings->get('payment_tamara_enabled', false),
            'tabby' => (bool) $this->settings->get('payment_tabby_enabled', false),
            'cod' => (bool) $this->settings->get('payment_cod_enabled', true),
        ];
    }

    public function markOrderAsPaidIdempotent(Order $order, string $gateway, ?string $externalId, array $rawPayload = []): bool
    {
        return DB::transaction(function () use ($order, $gateway, $externalId, $rawPayload) {
            $locked = Order::lockForUpdate()->findOrFail($order->id);

            if ($locked->payment_status === PaymentStatus::Paid) {
                return false; // Already processed (idempotent)
            }

            // Prevent cross-order payment replay with the same gateway external transaction ID
            if (! empty($externalId)) {
                $alreadyUsed = PaymentTransaction::where('gateway', $gateway)
                    ->where('external_id', $externalId)
                    ->where('status', 'paid')
                    ->where('order_id', '!=', $locked->id)
                    ->exists();

                if ($alreadyUsed) {
                    return false;
                }
            }

            $locked->update([
                'payment_status' => PaymentStatus::Paid,
                'paid_at' => now(),
                'status' => $locked->status === OrderStatus::Pending ? OrderStatus::Confirmed : $locked->status,
            ]);

            $locked->statusHistories()->create([
                'status' => $locked->status->value,
                'note' => "تم تأكيد الدفع الإلكتروني عبر {$gateway}" . ($externalId ? " (#{$externalId})" : ''),
            ]);

            PaymentTransaction::create([
                'order_id' => $locked->id,
                'gateway' => $gateway,
                'mode' => $this->settings->get("payment_{$gateway}_mode", 'sandbox'),
                'external_id' => $externalId,
                'amount' => $locked->total,
                'currency' => $locked->currency ?: 'SAR',
                'status' => 'paid',
                'response_payload' => $rawPayload,
                'paid_at' => now(),
            ]);

            return true;
        });
    }
}
