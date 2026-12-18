<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentSettingController extends Controller
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function index(): Response
    {
        $config = [
            'cod' => [
                'enabled' => (bool) $this->settings->get('payment_cod_enabled', true),
            ],
            'bank_transfer' => [
                'enabled' => (bool) $this->settings->get('payment_bank_transfer_enabled', true),
                'bank_name' => $this->settings->get('payment_bank_name', 'مصرف الراجحي'),
                'account_name' => $this->settings->get('payment_bank_account_name', 'مؤسسة أويل برو التجارية'),
                'iban' => $this->settings->get('payment_bank_iban', 'SA0000000000000000000000'),
                'account_number' => $this->settings->get('payment_bank_account_number', ''),
                'instructions' => $this->settings->get('payment_bank_instructions', 'يرجى تحويل قيمة الطلب ورفع صورة الإيصال مع رقم الحوالة لاعتماد الطلب.'),
            ],
            'hyperpay' => [
                'enabled' => (bool) $this->settings->get('payment_hyperpay_enabled', false),
                'mada_enabled' => (bool) $this->settings->get('payment_hyperpay_mada_enabled', true),
                'visa_master_enabled' => (bool) $this->settings->get('payment_hyperpay_visa_master_enabled', true),
                'apple_pay_enabled' => (bool) $this->settings->get('payment_hyperpay_apple_pay_enabled', false),
                'mode' => $this->settings->get('payment_hyperpay_mode', 'sandbox'),
                'test_mode_type' => $this->settings->get('payment_hyperpay_test_mode_type', 'INTERNAL'),
                'has_access_token' => $this->settings->hasEncryptedKey('payment_hyperpay_access_token'),
                'has_entity_id_mada' => $this->settings->hasEncryptedKey('payment_hyperpay_entity_id_mada'),
                'has_entity_id_visa_master' => $this->settings->hasEncryptedKey('payment_hyperpay_entity_id_visa_master'),
                'has_entity_id_applepay' => $this->settings->hasEncryptedKey('payment_hyperpay_entity_id_applepay'),
                'has_webhook_secret' => $this->settings->hasEncryptedKey('payment_hyperpay_webhook_secret'),
                'webhook_url' => route('webhooks.payment', ['gateway' => 'hyperpay']),
            ],
            'tamara' => [
                'enabled' => (bool) $this->settings->get('payment_tamara_enabled', false),
                'mode' => $this->settings->get('payment_tamara_mode', 'sandbox'),
                'public_key' => $this->settings->get('payment_tamara_public_key', ''),
                'has_api_token' => $this->settings->hasEncryptedKey('payment_tamara_api_token'),
                'has_notification_token' => $this->settings->hasEncryptedKey('payment_tamara_notification_token'),
                'webhook_url' => route('webhooks.payment', ['gateway' => 'tamara']),
            ],
            'tabby' => [
                'enabled' => (bool) $this->settings->get('payment_tabby_enabled', false),
                'mode' => $this->settings->get('payment_tabby_mode', 'sandbox'),
                'public_key' => $this->settings->get('payment_tabby_public_key', ''),
                'merchant_code' => $this->settings->get('payment_tabby_merchant_code', 'SA'),
                'has_secret_key' => $this->settings->hasEncryptedKey('payment_tabby_secret_key'),
                'has_webhook_secret' => $this->settings->hasEncryptedKey('payment_tabby_webhook_secret'),
                'webhook_url' => route('webhooks.payment', ['gateway' => 'tabby']),
            ],
        ];

        $transactions = PaymentTransaction::query()
            ->with('order:id,order_number')
            ->latest()
            ->take(20)
            ->get();

        return Inertia::render('Admin/Settings/Payments', [
            'gateways' => $config,
            'transactions' => $transactions,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'gateway' => ['required', 'in:cod,bank_transfer,hyperpay,tamara,tabby'],
            'enabled' => ['boolean'],
            'mada_enabled' => ['nullable', 'boolean'],
            'visa_master_enabled' => ['nullable', 'boolean'],
            'apple_pay_enabled' => ['nullable', 'boolean'],
            'bank_name' => ['nullable', 'string', 'max:150'],
            'account_name' => ['nullable', 'string', 'max:150'],
            'iban' => ['nullable', 'string', 'max:60'],
            'account_number' => ['nullable', 'string', 'max:60'],
            'instructions' => ['nullable', 'string', 'max:1000'],
            'mode' => ['nullable', 'in:sandbox,live'],
            'test_mode_type' => ['nullable', 'in:INTERNAL,EXTERNAL'],
            'access_token' => ['nullable', 'string', 'max:500'],
            'entity_id_mada' => ['nullable', 'string', 'max:200'],
            'entity_id_visa_master' => ['nullable', 'string', 'max:200'],
            'entity_id_applepay' => ['nullable', 'string', 'max:200'],
            'webhook_secret' => ['nullable', 'string', 'max:500'],
            'public_key' => ['nullable', 'string', 'max:300'],
            'api_token' => ['nullable', 'string', 'max:500'],
            'notification_token' => ['nullable', 'string', 'max:500'],
            'merchant_code' => ['nullable', 'string', 'max:60'],
            'secret_key' => ['nullable', 'string', 'max:500'],
        ]);

        $gw = $validated['gateway'];
        $toSave = ["payment_{$gw}_enabled" => $request->boolean('enabled')];
        $types = ["payment_{$gw}_enabled" => 'boolean'];

        if (! in_array($gw, ['cod', 'bank_transfer'], true) && ! empty($validated['mode'])) {
            $toSave["payment_{$gw}_mode"] = $validated['mode'];
            $types["payment_{$gw}_mode"] = 'string';
        }

        if ($gw === 'bank_transfer') {
            foreach (['bank_name' => 'payment_bank_name', 'account_name' => 'payment_bank_account_name', 'iban' => 'payment_bank_iban', 'account_number' => 'payment_bank_account_number', 'instructions' => 'payment_bank_instructions'] as $in => $key) {
                if (array_key_exists($in, $validated)) {
                    $toSave[$key] = $validated[$in] ?? '';
                    $types[$key] = 'string';
                }
            }
        } elseif ($gw === 'hyperpay') {
            $toSave['payment_hyperpay_mada_enabled'] = $request->boolean('mada_enabled', true);
            $types['payment_hyperpay_mada_enabled'] = 'boolean';
            $toSave['payment_hyperpay_visa_master_enabled'] = $request->boolean('visa_master_enabled', true);
            $types['payment_hyperpay_visa_master_enabled'] = 'boolean';
            $toSave['payment_hyperpay_apple_pay_enabled'] = $request->boolean('apple_pay_enabled', false);
            $types['payment_hyperpay_apple_pay_enabled'] = 'boolean';
            if (! empty($validated['test_mode_type'])) {
                $toSave['payment_hyperpay_test_mode_type'] = $validated['test_mode_type'];
                $types['payment_hyperpay_test_mode_type'] = 'string';
            }
            foreach (['access_token', 'entity_id_mada', 'entity_id_visa_master', 'entity_id_applepay', 'webhook_secret'] as $field) {
                if (! empty($validated[$field])) {
                    $toSave["payment_hyperpay_{$field}"] = $validated[$field];
                    $types["payment_hyperpay_{$field}"] = 'encrypted';
                }
            }
        } elseif ($gw === 'tamara') {
            if (array_key_exists('public_key', $validated)) {
                $toSave['payment_tamara_public_key'] = $validated['public_key'] ?? '';
                $types['payment_tamara_public_key'] = 'string';
            }
            foreach (['api_token', 'notification_token'] as $field) {
                if (! empty($validated[$field])) {
                    $toSave["payment_tamara_{$field}"] = $validated[$field];
                    $types["payment_tamara_{$field}"] = 'encrypted';
                }
            }
        } elseif ($gw === 'tabby') {
            foreach (['public_key', 'merchant_code'] as $field) {
                if (array_key_exists($field, $validated)) {
                    $toSave["payment_tabby_{$field}"] = $validated[$field] ?? '';
                    $types["payment_tabby_{$field}"] = 'string';
                }
            }
            foreach (['secret_key', 'webhook_secret'] as $field) {
                if (! empty($validated[$field])) {
                    $toSave["payment_tabby_{$field}"] = $validated[$field];
                    $types["payment_tabby_{$field}"] = 'encrypted';
                }
            }
        }

        $this->settings->setMany($toSave, 'payments', $types);

        return back()->with('success', 'تم حفظ إعدادات بوابة الدفع وتشفير المفاتيح بنجاح.');
    }
}
