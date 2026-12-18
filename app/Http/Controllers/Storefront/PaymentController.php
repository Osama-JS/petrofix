<?php

namespace App\Http\Controllers\Storefront;

use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Services\Payments\PaymentManager;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentManager $payments,
        private readonly StoreSettingsService $settings
    ) {
    }

    public function initiate(Request $request, Order $order): RedirectResponse|SymfonyResponse
    {
        $this->authorize('view', $order);

        if ($order->payment_status === PaymentStatus::Paid) {
            return redirect()->route('customer.orders.show', $order)->with('info', 'هذا الطلب مدفوع بالفعل.');
        }

        $gateway = $order->payment_method->value;
        if ($gateway === 'cod') {
            return redirect()->route('customer.orders.show', $order);
        }

        $driver = $this->payments->driver($gateway);
        $result = $driver->initiatePayment($order, [
            'brand' => $request->query('brand', 'mada'),
        ]);

        PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => $gateway,
            'mode' => $result['mode'] ?? $this->settings->get("payment_{$gateway}_mode", 'sandbox'),
            'external_id' => $result['external_id'] ?? null,
            'checkout_id' => $result['checkout_id'] ?? null,
            'amount' => $order->total,
            'currency' => $order->currency ?: 'SAR',
            'status' => $result['success'] ? 'pending' : 'failed',
            'response_payload' => $result['raw'] ?? null,
            'error_message' => $result['success'] ? null : ($result['message'] ?? null),
        ]);

        if (! $result['success'] || empty($result['redirect_url'])) {
            return redirect()
                ->route('customer.orders.show', $order)
                ->with('error', $result['message'] ?? 'تعذر بدء عملية الدفع الإلكتروني، يرجى مراجعة إعدادات البوابة.');
        }

        if (str_starts_with($result['redirect_url'], url('/'))) {
            return redirect()->to($result['redirect_url']);
        }

        return Inertia::location($result['redirect_url']);
    }

    public function hyperpayWidget(Request $request, Order $order): Response
    {
        $this->authorize('view', $order);

        $checkoutId = (string) $request->query('checkoutId', '');
        abort_unless(preg_match('/^[A-Za-z0-9._-]{8,128}$/', $checkoutId) === 1, 400, 'معرّف جلسة الدفع غير صالح.');

        $brand = in_array((string) $request->query('brand', 'mada'), ['mada', 'visa_master', 'apple_pay'], true)
            ? (string) $request->query('brand', 'mada')
            : 'mada';
        $mode = $this->settings->get('payment_hyperpay_mode', 'sandbox');
        $baseUrl = $mode === 'live' ? 'https://eu-prod.oppwa.com' : 'https://eu-test.oppwa.com';

        return Inertia::render('Storefront/Payments/HyperPayWidget', [
            'order' => $order,
            'checkoutId' => $checkoutId,
            'brand' => $brand,
            'widgetScriptUrl' => "{$baseUrl}/v1/paymentWidgets.js?checkoutId=" . urlencode($checkoutId),
            'shopperResultUrl' => route('payments.callback', ['gateway' => 'hyperpay', 'order' => $order->id, 'brand' => $brand]),
        ]);
    }

    public function callback(Request $request, string $gateway, Order $order): RedirectResponse
    {
        $this->authorize('view', $order);

        if (! in_array($gateway, ['hyperpay', 'tamara', 'tabby'], true)) {
            abort(400, 'بوابة دفع غير مدعومة.');
        }

        if ($order->payment_status === PaymentStatus::Paid) {
            return redirect()
                ->route('customer.orders.show', $order)
                ->with('info', 'هذا الطلب مدفوع ومؤكد بالفعل.');
        }

        $driver = $this->payments->driver($gateway);
        $result = $driver->verifyCallback($request, $order);

        if ($result['success']) {
            $marked = $this->payments->markOrderAsPaidIdempotent(
                $order,
                $gateway,
                $result['external_id'] ?? null,
                $result['raw'] ?? []
            );

            if (! $marked && $order->fresh()->payment_status !== PaymentStatus::Paid) {
                return redirect()
                    ->route('customer.orders.show', $order)
                    ->with('error', 'تعذر مطابقة عملية الدفع مع هذا الطلب.');
            }

            return redirect()
                ->route('customer.orders.show', $order)
                ->with('success', $result['message'] ?? 'تم تأكيد الدفع بنجاح!');
        }

        if ($order->fresh()->payment_status !== PaymentStatus::Paid) {
            $order->update(['payment_status' => PaymentStatus::Failed]);
        }

        PaymentTransaction::create([
            'order_id' => $order->id,
            'gateway' => $gateway,
            'mode' => $this->settings->get("payment_{$gateway}_mode", 'sandbox'),
            'external_id' => $result['external_id'] ?? null,
            'amount' => $order->total,
            'currency' => $order->currency ?: 'SAR',
            'status' => 'failed',
            'response_payload' => $result['raw'] ?? null,
            'error_message' => $result['message'] ?? 'Payment verification failed',
        ]);

        return redirect()
            ->route('customer.orders.show', $order)
            ->with('error', $result['message'] ?? 'لم تكتمل عملية الدفع، يمكنك المحاولة مجدداً.');
    }

    public function webhook(Request $request, string $gateway): JsonResponse
    {
        if (! in_array($gateway, ['hyperpay', 'tamara', 'tabby'], true)) {
            return response()->json(['error' => 'Unsupported gateway'], 400);
        }

        $driver = $this->payments->driver($gateway);
        $result = $driver->handleWebhook($request);

        if (! $result['valid']) {
            return response()->json(['error' => $result['message'] ?? 'Unauthorized'], 401);
        }

        if ($result['paid'] && ! empty($result['order_number'])) {
            $order = Order::where('order_number', $result['order_number'])->first();
            if ($order) {
                $this->payments->markOrderAsPaidIdempotent(
                    $order,
                    $gateway,
                    $result['external_id'] ?? null,
                    $result['raw'] ?? []
                );
            }
        }

        return response()->json(['status' => 'ok']);
    }
}
