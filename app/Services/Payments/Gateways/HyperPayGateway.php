<?php

namespace App\Services\Payments\Gateways;

use App\Models\Order;
use App\Services\Payments\Contracts\PaymentGatewayInterface;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class HyperPayGateway implements PaymentGatewayInterface
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function gatewayKey(): string
    {
        return 'hyperpay';
    }

    private function baseUrl(): string
    {
        return $this->settings->get('payment_hyperpay_mode', 'sandbox') === 'live'
            ? 'https://eu-prod.oppwa.com'
            : 'https://eu-test.oppwa.com';
    }

    private function resolveEntityId(string $brand): ?string
    {
        return match ($brand) {
            'visa_master' => $this->settings->get('payment_hyperpay_entity_id_visa_master'),
            'apple_pay' => $this->settings->get('payment_hyperpay_entity_id_applepay'),
            default => $this->settings->get('payment_hyperpay_entity_id_mada')
                ?: $this->settings->get('payment_hyperpay_entity_id_visa_master'),
        };
    }

    public function initiatePayment(Order $order, array $context = []): array
    {
        $isEn = app()->getLocale() === 'en';
        $mode = $this->settings->get('payment_hyperpay_mode', 'sandbox');
        $accessToken = $this->settings->get('payment_hyperpay_access_token');
        $brand = in_array($context['brand'] ?? 'mada', ['mada', 'visa_master', 'apple_pay'], true)
            ? $context['brand']
            : 'mada';
        $entityId = $this->resolveEntityId($brand);

        if (! $accessToken || ! $entityId) {
            return [
                'success' => false,
                'mode' => $mode,
                'message' => $isEn
                    ? 'HyperPay gateway credentials or Entity ID for this payment method are not configured.'
                    : 'إعدادات بوابة الدفع (HyperPay) أو معرّف الجهة (Entity ID) لهذه الوسيلة غير مكتملة في لوحة التحكم.',
            ];
        }

        $order->loadMissing('user');
        $addr = $order->shipping_address_json ?? [];
        $fullName = trim((string) ($addr['recipient_name'] ?? $order->user?->name ?? 'Customer User'));
        $nameParts = preg_split('/\s+/', $fullName, 2);
        $firstName = $this->transliterateArabic($nameParts[0] ?? 'Customer', 'Customer');
        $lastName = $this->transliterateArabic($nameParts[1] ?? 'User', 'User');

        $payload = [
            'entityId' => $entityId,
            'amount' => number_format((float) $order->total, 2, '.', ''),
            'currency' => $order->currency ?: 'SAR',
            'paymentType' => 'DB',
            'merchantTransactionId' => $order->order_number,
            'customer.email' => $order->user?->email ?? 'customer@example.com',
            'customer.givenName' => $firstName,
            'customer.surname' => $lastName,
            'billing.street1' => $this->transliterateArabic($addr['street'] ?? 'Saudi Arabia', 'Saudi Arabia'),
            'billing.city' => $this->transliterateArabic($addr['city'] ?? 'Riyadh', 'Riyadh'),
            'billing.state' => $this->transliterateArabic($addr['district'] ?? $addr['city'] ?? 'Riyadh', 'Riyadh'),
            'billing.country' => 'SA',
            'billing.postcode' => preg_replace('/[^0-9]/', '', (string) ($addr['postal_code'] ?? '12345')) ?: '12345',
            'merchant.url' => config('app.url'),
        ];

        $merchantPhone = $this->settings->get('contact_phone');
        if ($merchantPhone) {
            $payload['merchant.phone'] = $merchantPhone;
        }

        if ($mode === 'sandbox') {
            $testModeType = $this->settings->get('payment_hyperpay_test_mode_type', 'INTERNAL');
            $payload['testMode'] = $testModeType;
            if ($testModeType === 'EXTERNAL') {
                $payload['customParameters[3DS2_enrolled]'] = 'true';
                $payload['integrity'] = 'true';
            }
        }

        try {
            $http = Http::asForm()->withToken($accessToken)->timeout(30);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            $response = $http->post($this->baseUrl() . '/v1/checkouts', $payload);
            $json = $response->json() ?? [];

            if (! $response->successful() || empty($json['id'])) {
                Log::error('HyperPay Checkout Failed', [
                    'order' => $order->order_number,
                    'brand' => $brand,
                    'status' => $response->status(),
                    'body' => $json ?: $response->body(),
                ]);

                return [
                    'success' => false,
                    'mode' => $mode,
                    'raw' => $json,
                    'message' => $json['result']['description']
                        ?? ($isEn ? 'Unable to initialize HyperPay payment session.' : 'تعذر إنشاء جلسة الدفع عبر HyperPay.'),
                ];
            }

            return [
                'success' => true,
                'mode' => $mode,
                'checkout_id' => $json['id'],
                'widget_url' => $this->baseUrl() . '/v1/paymentWidgets.js?checkoutId=' . $json['id'],
                'redirect_url' => route('payments.hyperpay.widget', [
                    'order' => $order->id,
                    'checkoutId' => $json['id'],
                    'brand' => $brand,
                ]),
                'raw' => $json,
            ];
        } catch (Throwable $e) {
            Log::error('HyperPay Exception', ['order' => $order->order_number, 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'mode' => $mode,
                'message' => $isEn
                    ? 'Unable to connect to HyperPay payment gateway. Please try again later.'
                    : 'تعذر الاتصال ببوابة الدفع HyperPay حالياً، يرجى المحاولة لاحقاً.',
            ];
        }
    }

    public function verifyCallback(Request $request, Order $order): array
    {
        $isEn = app()->getLocale() === 'en';
        $mode = $this->settings->get('payment_hyperpay_mode', 'sandbox');
        $resourcePath = (string) $request->query('resourcePath', '');
        $checkoutId = (string) $request->query('id', '');
        $brand = (string) $request->query('brand', 'mada');
        $accessToken = $this->settings->get('payment_hyperpay_access_token');
        $entityId = $this->resolveEntityId($brand);

        if (! $resourcePath && $checkoutId) {
            $resourcePath = "/v1/checkouts/{$checkoutId}/payment";
        }

        if (! $resourcePath || preg_match('#^/v1/checkouts/[A-Za-z0-9._-]{8,128}/payment$#', $resourcePath) !== 1) {
            return [
                'success' => false,
                'status' => 'failed',
                'message' => $isEn ? 'Invalid payment reference.' : 'معرّف الدفع غير صالح.',
            ];
        }

        try {
            $http = Http::withToken($accessToken)->timeout(30);
            if (app()->environment('local')) {
                $http = $http->withoutVerifying();
            }

            $response = $http->get($this->baseUrl() . $resourcePath, ['entityId' => $entityId]);
            $json = $response->json() ?? [];
            $code = (string) ($json['result']['code'] ?? '');
            $isPaid = (bool) preg_match('/^(000\.000\.|000\.100\.1|000\.[36]|000\.400\.[12]0)/', $code);

            // Verify order reference & paid amount match this exact order
            if ($isPaid) {
                $txOrderRef = (string) ($json['merchantTransactionId'] ?? '');
                if ($txOrderRef !== '' && $txOrderRef !== $order->order_number) {
                    $isPaid = false;
                }
                if (isset($json['amount']) && abs((float) $json['amount'] - (float) $order->total) > 0.05) {
                    $isPaid = false;
                }
            }

            return [
                'success' => $isPaid,
                'status' => $isPaid ? 'paid' : 'failed',
                'external_id' => $json['id'] ?? null,
                'raw' => $json,
                'message' => $this->friendlyResultMessage($code, $isPaid, $json['result']['description'] ?? null, $isEn),
            ];
        } catch (Throwable $e) {
            Log::error('HyperPay Verify Exception', ['order' => $order->order_number, 'error' => $e->getMessage()]);

            return [
                'success' => false,
                'status' => 'failed',
                'message' => $isEn ? 'Failed to verify payment status.' : 'تعذر التحقق من حالة الدفع.',
            ];
        }
    }

    public function handleWebhook(Request $request): array
    {
        $secret = (string) $this->settings->get('payment_hyperpay_webhook_secret', '');
        $provided = $request->header('X-Webhook-Secret') ?? $request->header('X-Initialization-Vector');
        if ($secret === '' || ! hash_equals($secret, (string) $provided)) {
            return ['valid' => false, 'paid' => false, 'message' => 'Invalid or unconfigured HyperPay webhook signature'];
        }

        $payload = $request->all();
        $code = (string) ($payload['payload']['result']['code'] ?? $payload['result']['code'] ?? '');
        $isPaid = (bool) preg_match('/^(000\.000\.|000\.100\.1|000\.[36]|000\.400\.[12]0)/', $code);

        return [
            'valid' => true,
            'paid' => $isPaid,
            'order_number' => $payload['payload']['merchantTransactionId'] ?? $payload['merchantTransactionId'] ?? null,
            'external_id' => $payload['payload']['id'] ?? $payload['id'] ?? null,
            'raw' => $payload,
        ];
    }

    protected function transliterateArabic(string $value, string $fallback = 'Customer'): string
    {
        $map = [
            'أ' => 'a', 'إ' => 'e', 'آ' => 'a', 'ا' => 'a', 'ب' => 'b', 'ت' => 't', 'ث' => 'th',
            'ج' => 'j', 'ح' => 'h', 'خ' => 'kh', 'د' => 'd', 'ذ' => 'th', 'ر' => 'r', 'ز' => 'z',
            'س' => 's', 'ش' => 'sh', 'ص' => 's', 'ض' => 'd', 'ط' => 't', 'ظ' => 'th', 'ع' => 'a',
            'غ' => 'gh', 'ف' => 'f', 'ق' => 'q', 'ك' => 'k', 'ل' => 'l', 'م' => 'm', 'ن' => 'n',
            'ه' => 'h', 'و' => 'w', 'ي' => 'y', 'ى' => 'a', 'ة' => 'h', 'ئ' => 'e', 'ء' => 'a', 'ؤ' => 'o',
        ];

        $converted = strtr($value, $map);
        $cleaned = trim((string) preg_replace('/[^a-zA-Z0-9\s\-]/', '', $converted));

        return $cleaned !== '' ? $cleaned : $fallback;
    }

    protected function friendlyResultMessage(string $code, bool $isPaid, ?string $fallback, bool $isEn): string
    {
        if ($isPaid) {
            return $isEn ? 'Payment completed successfully.' : 'تم الدفع بنجاح!';
        }

        return match (true) {
            in_array($code, ['100.100.303', '100.100.304'], true) => $isEn ? 'Insufficient funds on the card.' : 'الرصيد غير كافٍ في البطاقة.',
            $code === '800.100.153' => $isEn ? 'Invalid CVV security code.' : 'رمز الأمان (CVV) غير صحيح.',
            $code === '800.100.154' => $isEn ? 'The card has expired.' : 'البطاقة منتهية الصلاحية.',
            str_starts_with($code, '800.100.') => $isEn ? 'Transaction declined by the issuing bank.' : 'تم رفض العملية من قِبل البنك المصدر للبطاقة.',
            str_starts_with($code, '700.') => $isEn ? 'Payment session expired. Please try again.' : 'انتهت صلاحية جلسة الدفع، يرجى المحاولة مجدداً.',
            str_starts_with($code, '100.39') || $code === '100.400.311' => $isEn ? '3D Secure verification failed.' : 'فشل التحقق الأمني (3D Secure) من البنك.',
            default => $fallback ?: ($isEn ? 'Payment could not be completed.' : 'لم تكتمل عملية الدفع.'),
        };
    }
}
