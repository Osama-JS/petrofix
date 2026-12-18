<?php

namespace App\Services\Payments\Gateways;

use App\Models\Order;
use App\Services\Payments\Contracts\PaymentGatewayInterface;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class TamaraGateway implements PaymentGatewayInterface
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function gatewayKey(): string
    {
        return 'tamara';
    }

    private function baseUrl(): string
    {
        return $this->settings->get('payment_tamara_mode', 'sandbox') === 'live'
            ? 'https://api.tamara.co'
            : 'https://api-sandbox.tamara.co';
    }

    public function initiatePayment(Order $order, array $context = []): array
    {
        $isEn = app()->getLocale() === 'en';
        $mode = $this->settings->get('payment_tamara_mode', 'sandbox');
        $apiToken = $this->settings->get('payment_tamara_api_token');

        if (! $apiToken) {
            return [
                'success' => false,
                'mode' => $mode,
                'message' => $isEn
                    ? 'Tamara API token is not configured in Admin Payment Settings.'
                    : 'إعدادات بوابة تمارا (API Token) غير مكتملة في لوحة التحكم.',
            ];
        }

        $order->loadMissing(['items', 'user']);
        $currency = $order->currency ?: 'SAR';
        $addr = $order->shipping_address_json ?? [];

        $fullName = trim((string) ($addr['recipient_name'] ?? $order->user?->name ?? 'Customer User'));
        $parts = preg_split('/\s+/', $fullName, 2);
        $firstName = $parts[0] ?: 'Customer';
        $lastName = ($parts[1] ?? '') !== '' ? $parts[1] : 'User';

        $phone = $this->normalizePhone((string) ($addr['phone'] ?? $order->user?->phone ?? '966500000000'));
        $city = (string) ($addr['city'] ?? 'Riyadh');
        $line1 = (string) ($addr['street'] ?? 'Saudi Arabia');

        $payload = [
            'total_amount' => [
                'amount' => number_format((float) $order->total, 2, '.', ''),
                'currency' => $currency,
            ],
            'shipping_amount' => [
                'amount' => number_format((float) $order->shipping_cost, 2, '.', ''),
                'currency' => $currency,
            ],
            'tax_amount' => [
                'amount' => number_format((float) $order->tax_amount, 2, '.', ''),
                'currency' => $currency,
            ],
            'order_reference_id' => $order->order_number,
            'order_number' => $order->order_number,
            'discount' => [
                'amount' => [
                    'amount' => number_format((float) $order->discount_amount, 2, '.', ''),
                    'currency' => $currency,
                ],
                'name' => $order->coupon_code ?: 'No discount',
            ],
            'items' => $order->items->map(fn ($i) => [
                'reference_id' => (string) ($i->sku ?: $i->id),
                'type' => 'Physical',
                'name' => $i->product_name,
                'sku' => (string) ($i->sku ?: 'ITEM-' . $i->id),
                'quantity' => (int) $i->quantity,
                'unit_price' => [
                    'amount' => number_format((float) $i->unit_price, 2, '.', ''),
                    'currency' => $currency,
                ],
                'total_amount' => [
                    'amount' => number_format((float) $i->total_price, 2, '.', ''),
                    'currency' => $currency,
                ],
            ])->values()->all(),
            'consumer' => [
                'email' => $order->user?->email ?? 'customer@example.com',
                'first_name' => $firstName,
                'last_name' => $lastName,
                'phone_number' => $phone,
            ],
            'country_code' => 'SA',
            'description' => "Order {$order->order_number}",
            'locale' => $isEn ? 'en_US' : 'ar_SA',
            'payment_type' => 'PAY_BY_INSTALMENTS',
            'instalments' => 3,
            'merchant_url' => [
                'success' => route('payments.callback', ['gateway' => 'tamara', 'order' => $order->id, 'status' => 'success']),
                'failure' => route('payments.callback', ['gateway' => 'tamara', 'order' => $order->id, 'status' => 'failure']),
                'cancel' => route('payments.callback', ['gateway' => 'tamara', 'order' => $order->id, 'status' => 'cancel']),
                'notification' => route('webhooks.payment', ['gateway' => 'tamara']),
            ],
            'shipping_address' => [
                'city' => $city,
                'country_code' => 'SA',
                'first_name' => $firstName,
                'last_name' => $lastName,
                'line1' => $line1,
                'phone_number' => $phone,
            ],
            'billing_address' => [
                'city' => $city,
                'country_code' => 'SA',
                'first_name' => $firstName,
                'last_name' => $lastName,
                'line1' => $line1,
                'phone_number' => $phone,
            ],
        ];

        try {
            $http = Http::withToken($apiToken)->timeout(30);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            $response = $http->post($this->baseUrl() . '/checkout', $payload);
            $json = $response->json() ?? [];

            if (! $response->successful() || empty($json['checkout_url'])) {
                Log::error('Tamara Checkout Failed', [
                    'order' => $order->order_number,
                    'status' => $response->status(),
                    'body' => $json ?: $response->body(),
                ]);

                return [
                    'success' => false,
                    'mode' => $mode,
                    'raw' => $json,
                    'message' => $json['message']
                        ?? $json['error_message']
                        ?? ($isEn ? 'Unable to initialize Tamara checkout session.' : 'تعذر إنشاء جلسة الدفع عبر تمارا.'),
                ];
            }

            return [
                'success' => true,
                'mode' => $mode,
                'external_id' => $json['order_id'] ?? null,
                'checkout_id' => $json['checkout_id'] ?? null,
                'redirect_url' => $json['checkout_url'],
                'raw' => $json,
            ];
        } catch (Throwable $e) {
            Log::error('Tamara Exception', ['order' => $order->order_number, 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'mode' => $mode,
                'message' => $isEn
                    ? 'Unable to connect to Tamara payment gateway. Please try again later.'
                    : 'تعذر الاتصال ببوابة تمارا حالياً، يرجى المحاولة لاحقاً.',
            ];
        }
    }

    public function verifyCallback(Request $request, Order $order): array
    {
        $isEn = app()->getLocale() === 'en';
        $mode = $this->settings->get('payment_tamara_mode', 'sandbox');
        $tamaraOrderId = (string) ($request->query('orderId') ?? $request->query('order_id') ?? $request->input('order_id', ''));
        $paymentStatus = strtolower((string) $request->query('paymentStatus', ''));
        $statusParam = strtolower((string) $request->query('status', ''));

        if (in_array($paymentStatus, ['declined', 'canceled', 'cancelled', 'expired'], true)
            || in_array($statusParam, ['failed', 'failure', 'cancel', 'cancelled'], true)
            || preg_match('/^[A-Za-z0-9._-]{4,128}$/', $tamaraOrderId) !== 1) {
            return [
                'success' => false,
                'status' => 'failed',
                'message' => $isEn ? 'Tamara payment was cancelled or declined.' : 'لم تكتمل عملية الدفع عبر تمارا.',
            ];
        }

        $apiToken = $this->settings->get('payment_tamara_api_token');

        try {
            $http = Http::withToken($apiToken)->timeout(30);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            // Step 1: Authorise order
            $response = $http->post($this->baseUrl() . "/orders/{$tamaraOrderId}/authorise");
            $json = $response->json() ?? [];
            $ok = $response->successful() && in_array($json['status'] ?? '', ['authorised', 'fully_captured'], true);

            // Step 2: Fallback to GET order details if already authorised
            if (! $ok) {
                $details = $http->get($this->baseUrl() . "/orders/{$tamaraOrderId}");
                if ($details->successful()) {
                    $json = $details->json() ?? $json;
                    $ok = in_array($json['status'] ?? '', ['authorised', 'fully_captured', 'approved'], true);
                }
            }

            // Verify order reference & amount match
            if ($ok) {
                $ref = (string) ($json['order_reference_id'] ?? '');
                if ($ref !== '' && $ref !== $order->order_number) {
                    $ok = false;
                }
                if (isset($json['total_amount']['amount']) && abs((float) $json['total_amount']['amount'] - (float) $order->total) > 0.05) {
                    $ok = false;
                }
            }

            return [
                'success' => $ok,
                'status' => $ok ? 'paid' : 'failed',
                'external_id' => $tamaraOrderId,
                'raw' => $json,
                'message' => $ok
                    ? ($isEn ? 'Payment confirmed via Tamara.' : 'تم تأكيد الدفع بنجاح عبر تمارا.')
                    : ($json['message'] ?? ($isEn ? 'Tamara authorization failed.' : 'فشل تفويض الدفع عبر تمارا.')),
            ];
        } catch (Throwable $e) {
            Log::error('Tamara Verify Exception', ['order' => $order->order_number, 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'status' => 'failed',
                'message' => $isEn ? 'Failed to verify Tamara payment.' : 'تعذر التحقق من الدفع عبر تمارا.',
            ];
        }
    }

    public function handleWebhook(Request $request): array
    {
        $notificationToken = (string) $this->settings->get('payment_tamara_notification_token', '');
        $provided = $request->query('tamaraToken') ?? $request->bearerToken();
        if ($notificationToken === '' || ! hash_equals($notificationToken, (string) $provided)) {
            return ['valid' => false, 'paid' => false, 'message' => 'Invalid or unconfigured Tamara notification token'];
        }

        $payload = $request->all();
        $event = (string) ($payload['event_type'] ?? '');
        $paid = in_array($event, ['order_approved', 'order_authorised', 'order_captured'], true);

        return [
            'valid' => true,
            'paid' => $paid,
            'order_number' => $payload['order_reference_id'] ?? null,
            'external_id' => $payload['order_id'] ?? null,
            'raw' => $payload,
        ];
    }

    protected function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/[^0-9]/', '', $phone);
        if (str_starts_with($digits, '05') && strlen($digits) === 10) {
            return '966' . substr($digits, 1);
        }
        if (str_starts_with($digits, '5') && strlen($digits) === 9) {
            return '966' . $digits;
        }
        return $digits ?: '966500000000';
    }
}
