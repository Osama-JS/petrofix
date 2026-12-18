<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\BankTransfer;
use App\Services\Catalog\CartService;
use App\Services\Media\ImageOptimizationService;
use App\Services\Notifications\NotificationService;
use App\Services\Orders\CheckoutService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly CheckoutService $checkoutService,
        private readonly StoreSettingsService $settings
    ) {
    }

    public function index(Request $request): Response|RedirectResponse
    {
        $cart = $this->cartService->getOrCreateCart($request);
        $summary = $this->cartService->summary($cart);

        if ($summary['items']->isEmpty()) {
            return redirect()->route('cart.index')->with('warning', 'سلة المشتريات فارغة، أضف منتجات أولاً.');
        }

        return Inertia::render('Storefront/Checkout', [
            'cart' => $summary,
            'addresses' => $request->user()->addresses()->orderByDesc('is_default')->get(),
            'availablePaymentMethods' => $this->resolveAvailablePaymentMethods(),
            'bankTransferInfo' => [
                'bank_name' => $this->settings->get('payment_bank_name', 'مصرف الراجحي'),
                'account_name' => $this->settings->get('payment_bank_account_name', 'مؤسسة أويل برو التجارية'),
                'iban' => $this->settings->get('payment_bank_iban', 'SA0000000000000000000000'),
                'account_number' => $this->settings->get('payment_bank_account_number', ''),
                'instructions' => $this->settings->get('payment_bank_instructions', ''),
            ],
        ]);
    }

    protected function resolveAvailablePaymentMethods(): array
    {
        $methods = [];

        $hyperpayEnabled = (bool) $this->settings->get('payment_hyperpay_enabled', false);
        if ($hyperpayEnabled) {
            if ((bool) $this->settings->get('payment_hyperpay_mada_enabled', true)) {
                $methods[] = 'mada';
            }
            if ((bool) $this->settings->get('payment_hyperpay_visa_master_enabled', true)) {
                $methods[] = 'visa_master';
            }
            if ((bool) $this->settings->get('payment_hyperpay_apple_pay_enabled', false)) {
                $methods[] = 'apple_pay';
            }
        }

        if ((bool) $this->settings->get('payment_tamara_enabled', false)) {
            $methods[] = 'tamara';
        }

        if ((bool) $this->settings->get('payment_tabby_enabled', false)) {
            $methods[] = 'tabby';
        }

        if ((bool) $this->settings->get('payment_bank_transfer_enabled', true)) {
            $methods[] = 'bank_transfer';
        }

        if ((bool) $this->settings->get('payment_cod_enabled', true)) {
            $methods[] = 'cod';
        }

        return $methods;
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'address_id' => ['nullable', 'exists:customer_addresses,id'],
            'recipient_name' => ['required_without:address_id', 'nullable', 'string', 'max:150'],
            'phone' => ['required_without:address_id', 'nullable', 'string', 'max:30'],
            'city' => ['required_without:address_id', 'nullable', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:120'],
            'street' => ['required_without:address_id', 'nullable', 'string', 'max:255'],
            'building' => ['nullable', 'string', 'max:100'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'save_address' => ['nullable', 'boolean'],
            'payment_method' => ['required', 'in:cod,bank_transfer,mada,visa_master,apple_pay,hyperpay,tamara,tabby'],
            'customer_notes' => ['nullable', 'string', 'max:1000'],
            // Bank Transfer Fields
            'bank_sender_name' => ['required_if:payment_method,bank_transfer', 'nullable', 'string', 'max:150'],
            'bank_name' => ['nullable', 'string', 'max:150'],
            'bank_reference_number' => ['required_if:payment_method,bank_transfer', 'nullable', 'string', 'max:120'],
            'bank_transfer_amount' => ['required_if:payment_method,bank_transfer', 'nullable', 'numeric', 'min:0.01'],
            'bank_receipt_file' => ['required_if:payment_method,bank_transfer', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
            'bank_notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'recipient_name.required_without' => 'اسم المستلم مطلوب.',
            'phone.required_without' => 'رقم الجوال مطلوب.',
            'city.required_without' => 'المدينة مطلوبة.',
            'street.required_without' => 'الشارع / العنوان التفصيلي مطلوب.',
            'bank_sender_name.required_if' => 'اسم المحوّل مطلوب لإتمام الحوالة البنكية.',
            'bank_reference_number.required_if' => 'رقم الحوالة / المرجع مطلوب.',
            'bank_transfer_amount.required_if' => 'المبلغ المحوّل مطلوب.',
            'bank_receipt_file.required_if' => 'يرجى رفع صورة أو ملف إيصال الحوالة البنكية.',
        ]);

        $user = $request->user();

        if (! empty($validated['address_id'])) {
            $addr = $user->addresses()->findOrFail($validated['address_id']);
            $shippingAddress = $addr->only(['label', 'recipient_name', 'phone', 'city', 'district', 'street', 'building', 'postal_code']);
        } else {
            $shippingAddress = [
                'label' => 'عنوان التوصيل',
                'recipient_name' => $validated['recipient_name'],
                'phone' => $validated['phone'],
                'city' => $validated['city'],
                'district' => $validated['district'] ?? null,
                'street' => $validated['street'],
                'building' => $validated['building'] ?? null,
                'postal_code' => $validated['postal_code'] ?? null,
            ];

            if ($request->boolean('save_address')) {
                $user->addresses()->create([
                    ...$shippingAddress,
                    'is_default' => $user->addresses()->count() === 0,
                ]);
            }
        }

        $selectedMethod = $validated['payment_method'];
        $availableMethods = $this->resolveAvailablePaymentMethods();
        $hyperpayBrands = ['mada', 'visa_master', 'apple_pay'];
        $isAllowed = in_array($selectedMethod, $availableMethods, true)
            || ($selectedMethod === 'hyperpay' && count(array_intersect($hyperpayBrands, $availableMethods)) > 0);

        if (! $isAllowed) {
            return back()->with('error', 'وسيلة الدفع المختارة غير مفعّلة حالياً في المتجر.');
        }

        $gatewayMethod = in_array($selectedMethod, $hyperpayBrands, true) ? 'hyperpay' : $selectedMethod;
        $brand = in_array($selectedMethod, $hyperpayBrands, true) ? $selectedMethod : 'mada';

        $cart = $this->cartService->getOrCreateCart($request);

        try {
            $order = $this->checkoutService->placeOrder(
                $user,
                $cart,
                $shippingAddress,
                $gatewayMethod,
                $validated['customer_notes'] ?? null
            );
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        if ($gatewayMethod === 'bank_transfer') {
            $file = $request->file('bank_receipt_file');
            $ext = strtolower($file->getClientOriginalExtension());
            $receiptPath = $ext === 'pdf'
                ? $file->store('private/bank-transfers', 'local')
                : app(ImageOptimizationService::class)->storeAsWebp($file, 'private/bank-transfers', 1400, 1400, 85, 'local');

            BankTransfer::create([
                'order_id' => $order->id,
                'user_id' => $user->id,
                'sender_name' => $validated['bank_sender_name'],
                'bank_name' => $validated['bank_name'] ?: null,
                'reference_number' => $validated['bank_reference_number'],
                'amount' => $validated['bank_transfer_amount'],
                'receipt_path' => $receiptPath,
                'customer_notes' => $validated['bank_notes'] ?: null,
                'status' => 'pending',
            ]);

            app(NotificationService::class)->dispatchSystemEvent('payment_confirmed', [
                'category' => 'order',
                'title_ar' => "حوالة بنكية جديدة للطلب {$order->order_number}",
                'title_en' => "New Bank Transfer for #{$order->order_number}",
                'body_ar' => "قام {$user->name} برفع إيصال حوالة بمبلغ {$validated['bank_transfer_amount']} ر.س (مرجع: {$validated['bank_reference_number']}) بانتظار المراجعة.",
                'body_en' => "{$user->name} uploaded a bank transfer receipt ({$validated['bank_reference_number']}) awaiting review.",
                'action_url' => route('admin.bank-transfers.index', [], false),
            ]);

            return redirect()
                ->route('customer.orders.show', $order)
                ->with('success', "تم إنشاء طلبك رقم {$order->order_number} واستلام إيصال الحوالة البنكية بنجاح. سيتم المراجعة والاعتماد قريباً.");
        }

        if ($gatewayMethod !== 'cod') {
            $params = ['order' => $order];
            if ($gatewayMethod === 'hyperpay') {
                $params['brand'] = $brand;
            }
            return redirect()->route('payments.initiate', $params);
        }

        return redirect()
            ->route('customer.orders.show', $order)
            ->with('success', "تم إنشاء طلبك رقم {$order->order_number} بنجاح!");
    }
}
