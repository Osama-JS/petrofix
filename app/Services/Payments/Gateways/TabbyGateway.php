<?php

namespace App\Services\Payments\Gateways;

use App\Models\Order;
use App\Services\Payments\Contracts\PaymentGatewayInterface;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class TabbyGateway implements PaymentGatewayInterface
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function gatewayKey(): string
    {
        return 'tabby';
    }

    public function initiatePayment(Order $order, array $context = []): array
    {
        $isEn = app()->getLocale() === 'en';
        $mode = $this->settings->get('payment_tabby_mode', 'sandbox');
        // Tabby /api/v2/checkout uses Public Key per official docs & my-trip verified flow
        $publicKey = $this->settings->get('payment_tabby_public_key') ?: $this->settings->get('payment_tabby_secret_key');
        $merchantCode = $this->settings->get('payment_tabby_merchant_code', 'SA');

        if (! $publicKey) {
            return [
                'success' => false,
                'mode' => $mode,
                'message' => $isEn
                    ? 'Tabby Public/Secret Key is not configured in Admin Payment Settings.'
                    : 'إعدادات بوابة تابي غير مكتملة في لوحة التحكم.',
            ];
        }

        $order->loadMissing(['items', 'user']);
        $currency = $order->currency ?: 'SAR';
        $addr = $order->shipping_address_json ?? [];

        $payload = [
            'payment' => [
                'amount' => number_format((float) $order->total, 2, '.', ''),
                'currency' => $currency,
                'description' => "Order {$order->order_number}",
                'buyer' => [
                    'phone' => (string) ($addr['phone'] ?? $order->user?->phone ?? '0500000000'),
                    'email' => (string) ($order->user?->email ?? 'customer@example.com'),
                    'name' => (string) ($addr['recipient_name'] ?? $order->user?->name ?? 'Customer'),
                ],
                'shipping_address' => [
                    'city' => (string) ($addr['city'] ?? 'Riyadh'),
                    'address' => (string) ($addr['street'] ?? 'Saudi Arabia'),
                    'zip' => (string) ($addr['postal_code'] ?? '11111'),
                ],
                'order' => [
                    'reference_id' => $order->order_number,
                    'tax_amount' => number_format((float) $order->tax_amount, 2, '.', ''),
                    'shipping_amount' => number_format((float) $order->shipping_cost, 2, '.', ''),
                    'discount_amount' => number_format((float) $order->discount_amount, 2, '.', ''),
                    'items' => $order->items->map(fn ($i) => [
                        'title' => $i->product_name,
                        'description' => $i->product_name,
                        'quantity' => (int) $i->quantity,
                        'unit_price' => number_format((float) $i->unit_price, 2, '.', ''),
                        'category' => 'General',
                        'reference_id' => (string) ($i->sku ?: $i->id),
                    ])->values()->all(),
                ],
                'buyer_history' => [
                    'registered_since' => ($order->user?->created_at ?? now()->subYear())->toIso8601String(),
                    'loyalty_level' => 0,
                ],
            ],
            'lang' => $isEn ? 'en' : 'ar',
            'merchant_code' => $merchantCode,
            'merchant_urls' => [
                'success' => route('payments.callback', ['gateway' => 'tabby', 'order' => $order->id, 'status' => 'success']),
                'cancel' => route('payments.callback', ['gateway' => 'tabby', 'order' => $order->id, 'status' => 'cancel']),
                'failure' => route('payments.callback', ['gateway' => 'tabby', 'order' => $order->id, 'status' => 'failure']),
            ],
        ];

        try {
            $http = Http::withToken($publicKey)->timeout(30);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            $response = $http->post('https://api.tabby.ai/api/v2/checkout', $payload);
            $json = $response->json() ?? [];
            $products = $json['configuration']['available_products'] ?? [];
            $webUrl = $products['installments'][0]['web_url']
                ?? $products['pay_later'][0]['web_url']
                ?? null;

            if (! $response->successful() || ! $webUrl) {
                Log::error('Tabby Checkout Failed', [
                    'order' => $order->order_number,
                    'status' => $response->status(),
                    'body' => $json ?: $response->body(),
                ]);

                return [
                    'success' => false,
                    'mode' => $mode,
                    'raw' => $json,
                    'message' => $json['error']
                        ?? $json['message']
                        ?? ($isEn ? 'Unable to initialize Tabby checkout session.' : 'تعذر إنشاء جلسة الدفع عبر تابي.'),
                ];
            }

            return [
                'success' => true,
                'mode' => $mode,
                'external_id' => $json['payment']['id'] ?? null,
                'checkout_id' => $json['id'] ?? null,
                'redirect_url' => $webUrl,
                'raw' => $json,
            ];
        } catch (Throwable $e) {
            Log::error('Tabby Exception', ['order' => $order->order_number, 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'mode' => $mode,
                'message' => $isEn
                    ? 'Unable to connect to Tabby payment gateway. Please try again later.'
                    : 'تعذر الاتصال ببوابة تابي حالياً، يرجى المحاولة لاحقاً.',
            ];
        }
    }

    public function verifyCallback(Request $request, Order $order): array
    {
        $isEn = app()->getLocale() === 'en';
        $mode = $this->settings->get('payment_tabby_mode', 'sandbox');
        $paymentId = (string) $request->query('payment_id', '');
        $statusParam = strtolower((string) $request->query('status', ''));

        if (in_array($statusParam, ['failed', 'failure', 'cancel', 'cancelled'], true)
            || preg_match('/^[A-Za-z0-9._-]{4,128}$/', $paymentId) !== 1) {
            return [
                'success' => false,
                'status' => 'failed',
                'message' => $isEn ? 'Tabby payment was cancelled or declined.' : 'لم تكتمل عملية الدفع عبر تابي.',
            ];
        }

        $secretKey = $this->settings->get('payment_tabby_secret_key');

        try {
            $http = Http::withToken($secretKey)->timeout(30);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            $response = $http->get("https://api.tabby.ai/api/v2/payments/{$paymentId}");
            $json = $response->json() ?? [];
            $status = strtoupper((string) ($json['status'] ?? ''));

            if ($status === 'AUTHORIZED') {
                $capturePayload = [
                    'amount' => $json['amount'] ?? number_format((float) $order->total, 2, '.', ''),
                ];
                if (! empty($json['order']['items'])) {
                    $capturePayload['items'] = $json['order']['items'];
                }
                $capture = $http->post("https://api.tabby.ai/api/v2/payments/{$paymentId}/captures", $capturePayload);
                if ($capture->successful()) {
                    $status = 'CLOSED';
                }
            }

            $isPaid = in_array($status, ['CLOSED', 'AUTHORIZED'], true);

            // Verify order reference & amount match
            if ($isPaid) {
                $ref = (string) ($json['order']['reference_id'] ?? '');
                if ($ref !== '' && $ref !== $order->order_number) {
                    $isPaid = false;
                }
                if (isset($json['amount']) && abs((float) $json['amount'] - (float) $order->total) > 0.05) {
                    $isPaid = false;
                }
            }

            return [
                'success' => $isPaid,
                'status' => $isPaid ? 'paid' : 'failed',
                'external_id' => $paymentId,
                'raw' => $json,
                'message' => $isPaid
                    ? ($isEn ? 'Payment completed successfully via Tabby.' : 'تم الدفع بنجاح عبر تابي.')
                    : ($isEn ? 'Tabby payment verification failed.' : 'فشلت عملية التحقق من الدفع عبر تابي.'),
            ];
        } catch (Throwable $e) {
            Log::error('Tabby Verify Exception', ['order' => $order->order_number, 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'status' => 'failed',
                'message' => $isEn ? 'Failed to verify Tabby payment.' : 'تعذر التحقق من الدفع عبر تابي.',
            ];
        }
    }

    public function handleWebhook(Request $request): array
    {
        $webhookSecret = (string) $this->settings->get('payment_tabby_webhook_secret', '');
        $provided = $request->header('X-Tabby-Signature') ?? $request->header('X-Webhook-Secret');
        if ($webhookSecret === '' || ! hash_equals($webhookSecret, (string) $provided)) {
            return ['valid' => false, 'paid' => false, 'message' => 'Invalid or unconfigured Tabby webhook signature'];
        }

        $payload = $request->all();
        $status = strtolower((string) ($payload['status'] ?? ''));
        $paid = in_array($status, ['authorized', 'closed'], true);

        return [
            'valid' => true,
            'paid' => $paid,
            'order_number' => $payload['order']['reference_id'] ?? null,
            'external_id' => $payload['id'] ?? null,
            'raw' => $payload,
        ];
    }
}
