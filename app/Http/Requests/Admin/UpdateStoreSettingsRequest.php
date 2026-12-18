<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStoreSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    public function rules(): array
    {
        return [
            'tab' => ['required', 'in:branding,theme,social,commerce,tax,seo,modes,mail,legal'],

            // Branding
            'store_name' => ['sometimes', 'required', 'string', 'max:150'],
            'store_description' => ['nullable', 'string', 'max:1000'],
            'logo_width' => ['nullable', 'integer', 'min:40', 'max:400'],
            'logo_height' => ['nullable', 'integer', 'min:20', 'max:200'],
            'store_logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'store_favicon' => ['nullable', 'file', 'mimes:png,ico,webp', 'max:1024'],

            // Solid Theme Colors (strict hex)
            'theme_primary' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_primary_hover' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_primary_foreground' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_secondary' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_secondary_foreground' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_accent' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_bg' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_surface' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_border' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_text' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_text_muted' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_success' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_warning' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'theme_danger' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],

            // Social & Contact
            'contact_email' => ['nullable', 'email', 'max:190'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'contact_whatsapp' => ['nullable', 'string', 'max:40'],
            'contact_address' => ['nullable', 'string', 'max:500'],
            'social_twitter' => ['nullable', 'url', 'max:255'],
            'social_instagram' => ['nullable', 'url', 'max:255'],
            'social_snapchat' => ['nullable', 'url', 'max:255'],
            'social_tiktok' => ['nullable', 'url', 'max:255'],
            'social_facebook' => ['nullable', 'url', 'max:255'],
            'social_youtube' => ['nullable', 'url', 'max:255'],

            // Commerce
            'currency_code' => ['nullable', 'string', 'max:10'],
            'currency_symbol' => ['nullable', 'string', 'max:15'],
            'currency_display_mode' => ['nullable', 'in:sar_new_symbol,symbol,code'],
            'currency_position' => ['nullable', 'in:before,after'],
            'shipping_cost' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'free_shipping_threshold' => ['nullable', 'numeric', 'min:0', 'max:100000'],

            // Saudi VAT & ZATCA Tax
            'tax_enabled' => ['nullable', 'boolean'],
            'vat_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'tax_included_in_price' => ['nullable', 'boolean'],
            'tax_apply_to_shipping' => ['nullable', 'boolean'],
            'vat_number' => ['nullable', 'string', 'max:30'],
            'cr_number' => ['nullable', 'string', 'max:30'],
            'tax_legal_name' => ['nullable', 'string', 'max:190'],
            'tax_national_address' => ['nullable', 'string', 'max:500'],
            'tax_invoice_notes' => ['nullable', 'string', 'max:500'],

            // SEO
            'seo_meta_title' => ['nullable', 'string', 'max:160'],
            'seo_meta_description' => ['nullable', 'string', 'max:320'],
            'seo_meta_keywords' => ['nullable', 'string', 'max:500'],
            'seo_og_image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'seo_google_verification' => ['nullable', 'string', 'max:160'],
            'seo_bing_verification' => ['nullable', 'string', 'max:160'],
            'ga_measurement_id' => ['nullable', 'string', 'max:60'],
            'meta_pixel_id' => ['nullable', 'string', 'max:60'],

            // Store Modes
            'coming_soon_enabled' => ['nullable', 'boolean'],
            'coming_soon_title' => ['nullable', 'string', 'max:200'],
            'coming_soon_message' => ['nullable', 'string', 'max:1000'],
            'coming_soon_launch_date' => ['nullable', 'string', 'max:50'],
            'maintenance_enabled' => ['nullable', 'boolean'],
            'maintenance_title' => ['nullable', 'string', 'max:200'],
            'maintenance_message' => ['nullable', 'string', 'max:1000'],

            // Email (SMTP), OTP & Order Emails
            'mail_enabled' => ['nullable', 'boolean'],
            'mail_host' => ['nullable', 'string', 'max:190'],
            'mail_port' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'mail_encryption' => ['nullable', 'in:tls,ssl,none'],
            'mail_username' => ['nullable', 'string', 'max:190'],
            'mail_password' => ['nullable', 'string', 'max:255'],
            'mail_from_address' => ['nullable', 'email', 'max:190'],
            'mail_from_name' => ['nullable', 'string', 'max:150'],
            'auth_require_email_otp' => ['nullable', 'boolean'],
            'auth_otp_expiry_minutes' => ['nullable', 'integer', 'min:2', 'max:60'],
            'order_emails_enabled' => ['nullable', 'boolean'],

            // Legal & Policy Pages
            'policy_return_ar' => ['nullable', 'string', 'max:15000'],
            'policy_return_en' => ['nullable', 'string', 'max:15000'],
            'policy_privacy_ar' => ['nullable', 'string', 'max:15000'],
            'policy_privacy_en' => ['nullable', 'string', 'max:15000'],
            'policy_terms_ar' => ['nullable', 'string', 'max:15000'],
            'policy_terms_en' => ['nullable', 'string', 'max:15000'],
        ];
    }
}
