<?php

namespace App\Services\Settings;

use App\Models\StoreSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Schema;
use Throwable;

class StoreSettingsService
{
    public const CACHE_KEY = 'store_settings.all';

    private ?array $memoizedRaw = null;

    public static function defaults(): array
    {
        return [
            // General & Branding
            'store_name' => 'بتروفكس | Petrofix',
            'store_description' => 'متجر بتروفكس المتخصص في زيوت المحركات الأصلية وملحقات الصيانة المعتمدة.',
            'store_logo' => 'settings/branding/petrofix-logo-clean.png',
            'store_favicon' => 'settings/branding/petrofix-favicon-clean.png',
            'logo_width' => 56,
            'logo_height' => 56,

            // Solid Theme Colors (Strictly NO Gradients — Petrofix Official Palette)
            'theme_primary' => '#AC2424',
            'theme_primary_hover' => '#8E1C1C',
            'theme_primary_foreground' => '#FFFFFF',
            'theme_secondary' => '#18181B',
            'theme_secondary_foreground' => '#FFFFFF',
            'theme_accent' => '#DC9C10',
            'theme_bg' => '#FAF9F6',
            'theme_surface' => '#FFFFFF',
            'theme_border' => '#E5E7EB',
            'theme_text' => '#111827',
            'theme_text_muted' => '#64748B',
            'theme_success' => '#15803D',
            'theme_warning' => '#DC9C10',
            'theme_danger' => '#AC2424',

            // Commerce
            'currency_code' => 'SAR',
            'currency_symbol' => 'ر.س',
            'currency_display_mode' => 'sar_new_symbol',
            'currency_position' => 'after',
            'shipping_cost' => 25,
            'free_shipping_threshold' => 300,

            // Saudi VAT & Ministry of Commerce / ZATCA Tax Settings
            'tax_enabled' => true,
            'vat_rate' => 15,
            'tax_included_in_price' => false,
            'tax_apply_to_shipping' => false,
            'vat_number' => '300000000000003',
            'cr_number' => '1010000000',
            'tax_legal_name' => '',
            'tax_national_address' => '',
            'tax_invoice_notes' => '',

            // Social & Contact
            'contact_email' => 'support@store-s.test',
            'contact_phone' => '',
            'contact_whatsapp' => '',
            'contact_address' => '',
            'social_twitter' => '',
            'social_instagram' => '',
            'social_snapchat' => '',
            'social_tiktok' => '',
            'social_facebook' => '',
            'social_youtube' => '',

            // SEO
            'seo_meta_title' => 'بتروفكس | Petrofix — زيوت المحركات الأصلية',
            'seo_meta_description' => 'متجر بتروفكس المتخصص في زيوت المحركات الأصلية وملحقات الصيانة المعتمدة مع توصيل سريع لجميع مناطق المملكة.',
            'seo_meta_keywords' => 'زيوت سيارات, زيت محرك أصلي, بتروفكس, Petrofix, 5W-30, 0W-20, فلاتر زيت, زيوت قير',
            'seo_og_image' => null,
            'seo_google_verification' => '',
            'seo_bing_verification' => '',
            'ga_measurement_id' => '',
            'meta_pixel_id' => '',

            // Store Modes
            'coming_soon_enabled' => false,
            'coming_soon_title' => 'قريباً — نجهّز لك تجربة تسوق استثنائية',
            'coming_soon_message' => 'نعمل حالياً على وضع اللمسات الأخيرة لإطلاق المتجر. اترك بريدك الإلكتروني لنخبرك فور الافتتاح.',
            'coming_soon_launch_date' => null,
            'maintenance_enabled' => false,
            'maintenance_title' => 'المتجر تحت الصيانة حالياً',
            'maintenance_message' => 'نقوم بإجراء بعض التحسينات والتحديثات لخدمتكم بشكل أفضل. سنعود للعمل قريباً.',

            // Email (SMTP), OTP & Transactional Order Emails
            'mail_enabled' => false,
            'mail_host' => '',
            'mail_port' => 587,
            'mail_encryption' => 'tls',
            'mail_username' => '',
            'mail_password' => '',
            'mail_from_address' => '',
            'mail_from_name' => 'أويل برو | OilPro',
            'auth_require_email_otp' => false,
            'auth_otp_expiry_minutes' => 10,
            'order_emails_enabled' => true,

            // Saudi Legal & Policy Pages (Ministry of Commerce & Payment Gateways Compliance)
            'policy_return_ar' => "يحق للعميل استبدال أو استرجاع المنتجات خلال 7 أيام من تاريخ الاستلام وفق نظام التجارة الإلكترونية السعودي، بشرط أن تكون العبوة أصلية ومختومة وبحالتها الأصلية ولم يتم فتحها أو استخدامها.\n\nيتم رد المبلغ إلى نفس وسيلة الدفع خلال 5 إلى 14 يوم عمل من تاريخ استلام وفحص المنتج المسترجع.",
            'policy_return_en' => "Customers may exchange or return products within 7 days of delivery in accordance with the Saudi E-Commerce Law, provided the product is sealed, unused, and in its original packaging.\n\nRefunds are processed back to the original payment method within 5 to 14 business days after inspection.",
            'policy_privacy_ar' => "نلتزم بحماية خصوصية بياناتك الشخصية وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية (PDPL). تُستخدم بياناتك فقط لتنفيذ الطلبات والتوصيل وإصدار الفواتير الضريبية والتواصل معك بشأن طلباتك، ولا تتم مشاركتها مع أي طرف ثالث إلا لشركات الشحن وبوابات الدفع المعتمدة.",
            'policy_privacy_en' => "We are committed to protecting your personal data in compliance with the Saudi Personal Data Protection Law (PDPL). Your information is used strictly for order fulfillment, delivery, ZATCA tax invoicing, and customer support, and is never sold to third parties.",
            'policy_terms_ar' => "باستخدامك للمتجر وإتمام عملية الشراء، فإنك توافق على أن جميع الأسعار والضرائب موضّحة بالريال السعودي، وأن جميع زيوت المحركات والمنتجات أصلية 100%. يحق للمتجر إلغاء أي طلب في حال عدم توفر المخزون أو عدم تأكيد الحوالة البنكية خلال المدة المحددة.",
            'policy_terms_en' => "By using this store and placing an order, you agree that all prices and applicable VAT are displayed in Saudi Riyals (SAR) and all motor oils and products are 100% genuine. The store reserves the right to cancel orders in case of stock unavailability or unconfirmed bank transfers.",
        ];
    }

    public function allRaw(): array
    {
        if ($this->memoizedRaw !== null) {
            return $this->memoizedRaw;
        }

        try {
            return $this->memoizedRaw = Cache::rememberForever(self::CACHE_KEY, function () {
                return StoreSetting::query()
                    ->get(['key', 'value', 'type', 'group'])
                    ->keyBy('key')
                    ->toArray();
            });
        } catch (Throwable) {
            return [];
        }
    }

    public function get(string $key, mixed $default = null): mixed
    {
        $raw = $this->allRaw();
        $defaults = self::defaults();

        if (! isset($raw[$key])) {
            return $default ?? ($defaults[$key] ?? null);
        }

        $record = $raw[$key];
        $value = $record['value'];
        $type = $record['type'] ?? 'string';

        if ($value === null) {
            return $default ?? ($defaults[$key] ?? null);
        }

        return match ($type) {
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'integer' => (int) $value,
            'float' => (float) $value,
            'json' => json_decode($value, true),
            'encrypted' => $this->safeDecrypt($value),
            default => $value,
        };
    }

    public function set(string $key, mixed $value, string $group = 'general', string $type = 'string'): void
    {
        $stored = match ($type) {
            'boolean' => $value ? '1' : '0',
            'json' => json_encode($value, JSON_UNESCAPED_UNICODE),
            'encrypted' => ($value !== null && $value !== '') ? Crypt::encryptString((string) $value) : null,
            default => $value === null ? null : (string) $value,
        };

        StoreSetting::updateOrCreate(
            ['key' => $key],
            ['group' => $group, 'value' => $stored, 'type' => $type]
        );

        $this->flush();
    }

    public function setMany(array $items, string $group = 'general', array $types = []): void
    {
        foreach ($items as $key => $value) {
            $type = $types[$key] ?? (is_bool($value) ? 'boolean' : (is_int($value) ? 'integer' : (is_array($value) ? 'json' : 'string')));

            if ($type === 'encrypted' && ($value === null || $value === '')) {
                continue; // Do not wipe existing encrypted secret on empty submit
            }

            $stored = match ($type) {
                'boolean' => $value ? '1' : '0',
                'json' => json_encode($value, JSON_UNESCAPED_UNICODE),
                'encrypted' => Crypt::encryptString((string) $value),
                default => $value === null ? null : (string) $value,
            };

            StoreSetting::updateOrCreate(
                ['key' => $key],
                ['group' => $group, 'value' => $stored, 'type' => $type]
            );
        }

        $this->flush();
    }

    public function hasEncryptedKey(string $key): bool
    {
        $raw = $this->allRaw();
        return isset($raw[$key]) && ! empty($raw[$key]['value']);
    }

    public function publicSettings(): array
    {
        return [
            'store_name' => $this->get('store_name'),
            'store_description' => $this->get('store_description'),
            'store_logo' => $this->get('store_logo'),
            'store_favicon' => $this->get('store_favicon'),
            'logo_width' => (int) $this->get('logo_width', 140),
            'logo_height' => (int) $this->get('logo_height', 44),
            'currency_code' => $this->get('currency_code', 'SAR'),
            'currency_symbol' => $this->get('currency_symbol', 'ر.س'),
            'currency_display_mode' => $this->get('currency_display_mode', 'sar_new_symbol'),
            'currency_position' => $this->get('currency_position', 'after'),
            'vat_rate' => (bool) $this->get('tax_enabled', true) ? (float) $this->get('vat_rate', 15) : 0.0,
            'tax' => [
                'enabled' => (bool) $this->get('tax_enabled', true),
                'rate' => (float) $this->get('vat_rate', 15),
                'included_in_price' => (bool) $this->get('tax_included_in_price', false),
                'apply_to_shipping' => (bool) $this->get('tax_apply_to_shipping', false),
                'vat_number' => (string) $this->get('vat_number', ''),
                'cr_number' => (string) $this->get('cr_number', ''),
                'legal_name' => (string) ($this->get('tax_legal_name') ?: $this->get('store_name')),
            ],
            'shipping_cost' => (float) $this->get('shipping_cost', 25),
            'free_shipping_threshold' => (float) $this->get('free_shipping_threshold', 300),
            'contact' => [
                'email' => $this->get('contact_email'),
                'phone' => $this->get('contact_phone'),
                'whatsapp' => $this->get('contact_whatsapp'),
                'address' => $this->get('contact_address'),
            ],
            'social' => [
                'twitter' => $this->get('social_twitter'),
                'instagram' => $this->get('social_instagram'),
                'snapchat' => $this->get('social_snapchat'),
                'tiktok' => $this->get('social_tiktok'),
                'facebook' => $this->get('social_facebook'),
                'youtube' => $this->get('social_youtube'),
            ],
            'seo' => [
                'title' => $this->get('seo_meta_title'),
                'description' => $this->get('seo_meta_description'),
                'keywords' => $this->get('seo_meta_keywords'),
                'og_image' => $this->get('seo_og_image'),
                'google_verification' => $this->get('seo_google_verification'),
                'bing_verification' => $this->get('seo_bing_verification'),
                'ga_measurement_id' => $this->get('ga_measurement_id'),
                'meta_pixel_id' => $this->get('meta_pixel_id'),
            ],
            'modes' => [
                'coming_soon_enabled' => (bool) $this->get('coming_soon_enabled', false),
                'maintenance_enabled' => (bool) $this->get('maintenance_enabled', false),
            ],
            'auth' => [
                'require_email_otp' => (bool) $this->get('auth_require_email_otp', false),
            ],
            'theme' => [
                'primary' => $this->get('theme_primary'),
                'primary_hover' => $this->get('theme_primary_hover'),
                'primary_foreground' => $this->get('theme_primary_foreground'),
                'secondary' => $this->get('theme_secondary'),
                'secondary_foreground' => $this->get('theme_secondary_foreground'),
                'accent' => $this->get('theme_accent'),
                'bg' => $this->get('theme_bg'),
                'surface' => $this->get('theme_surface'),
                'border' => $this->get('theme_border'),
                'text' => $this->get('theme_text'),
                'text_muted' => $this->get('theme_text_muted'),
                'success' => $this->get('theme_success'),
                'warning' => $this->get('theme_warning'),
                'danger' => $this->get('theme_danger'),
            ],
        ];
    }

    public function flush(): void
    {
        $this->memoizedRaw = null;
        Cache::forget(self::CACHE_KEY);
    }

    private function safeDecrypt(string $value): ?string
    {
        try {
            return Crypt::decryptString($value);
        } catch (Throwable) {
            return null;
        }
    }
}
