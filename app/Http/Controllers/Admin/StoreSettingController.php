<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Controllers\SeoController;
use App\Http\Requests\Admin\UpdateStoreSettingsRequest;
use App\Mail\SystemNotificationMail;
use App\Models\Category;
use App\Models\Product;
use App\Services\Mail\DynamicMailConfigurator;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StoreSettingController extends Controller
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly DynamicMailConfigurator $mailConfigurator
    ) {
    }

    public function index(): Response
    {
        $defaults = StoreSettingsService::defaults();
        $values = [];
        foreach (array_keys($defaults) as $key) {
            if ($key === 'mail_password') {
                $values[$key] = '';
                continue;
            }
            $values[$key] = $this->settings->get($key);
        }

        return Inertia::render('Admin/Settings/Index', [
            'settings' => $values,
            'defaults' => $defaults,
            'mailPasswordSet' => (string) $this->settings->get('mail_password', '') !== '',
            'mailConfigured' => $this->mailConfigurator->isConfigured(),
            'seoStats' => [
                'sitemap_url' => Route::has('seo.sitemap') ? route('seo.sitemap') : url('/sitemap.xml'),
                'robots_url' => Route::has('seo.robots') ? route('seo.robots') : url('/robots.txt'),
                'indexed_products' => Product::where('is_active', true)->count(),
                'indexed_categories' => Category::where('is_active', true)->count(),
            ],
        ]);
    }

    public function update(UpdateStoreSettingsRequest $request): RedirectResponse
    {
        $tab = $request->validated('tab');
        $data = $request->safe()->except(['tab', 'store_logo', 'store_favicon', 'seo_og_image']);

        $fileFields = [
            'store_logo' => 'branding',
            'store_favicon' => 'branding',
            'seo_og_image' => 'seo',
        ];

        foreach ($fileFields as $field => $group) {
            if ($request->hasFile($field)) {
                $old = $this->settings->get($field);
                if ($old && Storage::disk('public')->exists($old)) {
                    Storage::disk('public')->delete($old);
                }
                $path = app(\App\Services\Media\ImageOptimizationService::class)->storeAsWebp($request->file($field), "settings/{$group}", 1400, 1400, 85);
                $this->settings->set($field, $path, $group, 'image');
            }
        }

        $types = [
            'logo_width' => 'integer',
            'logo_height' => 'integer',
            'tax_enabled' => 'boolean',
            'vat_rate' => 'float',
            'tax_included_in_price' => 'boolean',
            'tax_apply_to_shipping' => 'boolean',
            'shipping_cost' => 'float',
            'free_shipping_threshold' => 'float',
            'coming_soon_enabled' => 'boolean',
            'maintenance_enabled' => 'boolean',
            'mail_enabled' => 'boolean',
            'mail_port' => 'integer',
            'auth_require_email_otp' => 'boolean',
            'auth_otp_expiry_minutes' => 'integer',
            'order_emails_enabled' => 'boolean',
        ];

        if ($tab === 'tax') {
            $data['tax_enabled'] = $request->boolean('tax_enabled');
            $data['tax_included_in_price'] = $request->boolean('tax_included_in_price');
            $data['tax_apply_to_shipping'] = $request->boolean('tax_apply_to_shipping');
        }

        if ($tab === 'modes') {
            $data['coming_soon_enabled'] = $request->boolean('coming_soon_enabled');
            $data['maintenance_enabled'] = $request->boolean('maintenance_enabled');
        }

        if ($tab === 'mail') {
            $data['mail_enabled'] = $request->boolean('mail_enabled');
            $data['auth_require_email_otp'] = $request->boolean('auth_require_email_otp');
            $data['order_emails_enabled'] = $request->boolean('order_emails_enabled');
            if (! empty($data['mail_password'])) {
                $data['mail_password'] = Crypt::encryptString((string) $data['mail_password']);
            } else {
                unset($data['mail_password']);
            }
        }

        $this->settings->setMany($data, $tab, $types);

        return back()->with('success', 'تم حفظ إعدادات المتجر بنجاح.');
    }

    public function testMail(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'test_email' => ['required', 'email', 'max:190'],
        ]);

        if (! $this->mailConfigurator->apply()) {
            return response()->json([
                'success' => false,
                'message' => app()->getLocale() === 'en'
                    ? 'Please enable SMTP and fill Host & From Address, then save before testing.'
                    : 'يرجى تفعيل البريد وإدخال خادم SMTP وبريد المرسل وحفظ الإعدادات أولاً.',
            ], 422);
        }

        try {
            $storeName = (string) $this->settings->get('store_name', 'OilPro');
            Mail::to($validated['test_email'])->send(new SystemNotificationMail(
                subjectText: "رسالة اختبار من {$storeName}",
                titleText: 'اختبار الربط مع البريد الإلكتروني بنجاح',
                bodyText: 'تم ربط خادم البريد الإلكتروني (SMTP) بنجاح. يمكنك الآن إرسال الإشعارات والرسائل للعملاء عبر الإيميل.',
                actionUrl: url('/'),
                storeName: $storeName,
            ));

            return response()->json([
                'success' => true,
                'message' => app()->getLocale() === 'en'
                    ? "Test email sent successfully to {$validated['test_email']}."
                    : "تم إرسال رسالة الاختبار بنجاح إلى {$validated['test_email']}.",
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => (app()->getLocale() === 'en' ? 'SMTP Error: ' : 'خطأ في خادم البريد: ') . $e->getMessage(),
            ], 422);
        }
    }

    public function resetTheme(): RedirectResponse
    {
        $defaults = StoreSettingsService::defaults();
        $themeKeys = array_filter(
            $defaults,
            fn ($key) => str_starts_with($key, 'theme_'),
            ARRAY_FILTER_USE_KEY
        );

        $this->settings->setMany($themeKeys, 'theme');

        return back()->with('success', 'تمت استعادة الألوان الافتراضية للمتجر بنجاح.');
    }

    public function refreshSitemap(SeoController $seoController): JsonResponse
    {
        $xml = $seoController->buildSitemapXml(true);
        @file_put_contents(public_path('sitemap.xml'), $xml);

        $productsCount = Product::where('is_active', true)->count();
        $categoriesCount = Category::where('is_active', true)->count();
        $totalUrls = 8 + $productsCount + $categoriesCount;

        return response()->json([
            'success' => true,
            'indexed_products' => $productsCount,
            'indexed_categories' => $categoriesCount,
            'total_urls' => $totalUrls,
            'message' => app()->getLocale() === 'en'
                ? "Sitemap generated & saved successfully ({$totalUrls} URLs ready for indexing)."
                : "تم إنشاء وتحديث خريطة الموقع بنجاح ({$totalUrls} رابط جاهز للأرشفة في محركات البحث).",
        ]);
    }

    public function downloadSitemap(SeoController $seoController): HttpResponse
    {
        $xml = $seoController->buildSitemapXml(true);
        @file_put_contents(public_path('sitemap.xml'), $xml);

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="sitemap.xml"',
            'Cache-Control' => 'no-store, no-cache',
        ]);
    }
}
