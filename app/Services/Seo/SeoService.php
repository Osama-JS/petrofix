<?php

namespace App\Services\Seo;

use App\Models\Branch;
use App\Models\Category;
use App\Models\Product;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class SeoService
{
    public function __construct(
        private readonly StoreSettingsService $settings
    ) {
    }

    /**
     * Build complete server-rendered SEO metadata & Schema.org JSON-LD for the current request.
     * Rendered directly into app.blade.php so search engine crawlers receive full metadata on first byte.
     */
    public function buildForRequest(Request $request, array $pageProps = []): array
    {
        $public = $pageProps['storeSettings'] ?? $this->settings->publicSettings();
        $seoSettings = $public['seo'] ?? [];
        $contact = $public['contact'] ?? [];
        $social = $public['social'] ?? [];
        $locale = ($pageProps['locale'] ?? app()->getLocale()) === 'en' ? 'en' : 'ar';

        $storeName = (string) ($public['store_name'] ?? 'بتروفكس | Petrofix');
        $defaultTitle = (string) (($seoSettings['title'] ?? null) ?: ($seoSettings['meta_title'] ?? null) ?: $storeName);
        $defaultDesc = (string) (($seoSettings['description'] ?? null) ?: ($seoSettings['meta_description'] ?? null) ?: ($public['store_description'] ?? 'متجر بتروفكس المتخصص في زيوت المحركات الأصلية وملحقات الصيانة المعتمدة.'));
        $defaultKeywords = (string) (($seoSettings['keywords'] ?? null) ?: ($seoSettings['meta_keywords'] ?? null) ?: 'زيوت سيارات, زيت محرك أصلي, بتروفكس, Petrofix, 5W-30, 0W-20, فلاتر زيت, زيوت قير, السعودية');

        $ogImagePath = ($seoSettings['og_image'] ?? null) ?: ($public['store_logo'] ?? null);
        $defaultImage = $this->absoluteAssetUrl($ogImagePath);
        $logoUrl = $this->absoluteAssetUrl($public['store_logo'] ?? null);

        $routeName = (string) ($request->route()?->getName() ?? '');
        $path = trim($request->path(), '/');

        // Private / transactional pages should NEVER be indexed to protect crawl budget
        $isNoIndex = $this->isPrivatePath($path, $routeName);
        $robots = $isNoIndex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

        $title = $defaultTitle;
        $description = $defaultDesc;
        $keywords = $defaultKeywords;
        $ogType = 'website';
        $image = $defaultImage;
        $canonical = $this->cleanCanonical($request, ['category', 'brand']);
        $jsonLd = [];

        // 1. Global Organization / AutoPartsStore + WebSite (Sitelinks SearchBox)
        if (! $isNoIndex) {
            $sameAs = array_values(array_filter([
                $social['twitter'] ?? null,
                $social['instagram'] ?? null,
                $social['snapchat'] ?? null,
                $social['tiktok'] ?? null,
                $social['facebook'] ?? null,
                $social['youtube'] ?? null,
            ]));

            $orgSchema = array_filter([
                '@context' => 'https://schema.org',
                '@type' => 'AutoPartsStore',
                'name' => $storeName,
                'url' => url('/'),
                'logo' => $logoUrl,
                'image' => $defaultImage ?: $logoUrl,
                'description' => $defaultDesc,
                'telephone' => ($contact['phone'] ?? null) ?: null,
                'email' => ($contact['email'] ?? null) ?: null,
                'priceRange' => 'SAR',
                'address' => ! empty($contact['address']) ? [
                    '@type' => 'PostalAddress',
                    'streetAddress' => $contact['address'],
                    'addressCountry' => 'SA',
                ] : null,
                'sameAs' => count($sameAs) > 0 ? $sameAs : null,
            ]);
            $jsonLd[] = $orgSchema;

            $jsonLd[] = [
                '@context' => 'https://schema.org',
                '@type' => 'WebSite',
                'name' => $storeName,
                'url' => url('/'),
                'inLanguage' => $locale === 'en' ? 'en-US' : 'ar-SA',
                'potentialAction' => [
                    '@type' => 'SearchAction',
                    'target' => [
                        '@type' => 'EntryPoint',
                        'urlTemplate' => url('/products') . '?q={search_term_string}',
                    ],
                    'query-input' => 'required name=search_term_string',
                ],
            ];
        }

        // 2. Route-Specific Rich SEO & Structured Data
        if ($routeName === 'products.show' && Schema::hasTable('products')) {
            $productData = $pageProps['product'] ?? null;
            $slug = (string) $request->route('slug');

            $productModel = null;
            if (! $productData && $slug !== '') {
                $productModel = Product::with(['category:id,name,slug', 'brand:id,name', 'images'])
                    ->where('slug', $slug)
                    ->where('is_active', true)
                    ->first();
            }

            if ($productData || $productModel) {
                $pName = (string) ($productData['name'] ?? $productModel->name);
                $pMetaTitle = (string) ($productData['meta_title'] ?? $productModel?->meta_title ?? '');
                $pMetaDesc = (string) ($productData['meta_description'] ?? $productModel?->meta_description ?? '');
                $pShort = (string) ($productData['short_description'] ?? $productModel?->short_description ?? '');
                $pDesc = strip_tags((string) ($productData['description'] ?? $productModel?->description ?? ''));
                $pSku = (string) ($productData['sku'] ?? $productModel?->sku ?? '');
                $pPrice = (float) ($productData['sale_price'] ?? $productData['price'] ?? $productModel?->sale_price ?? $productModel?->price ?? 0);
                $pStock = (int) ($productData['stock_quantity'] ?? $productModel?->stock_quantity ?? 0);
                $pTrack = (bool) ($productData['track_stock'] ?? $productModel?->track_stock ?? true);
                $pRating = (float) ($productData['average_rating'] ?? $productModel?->average_rating ?? 0);
                $pReviews = (int) ($productData['reviews_count'] ?? $productModel?->reviews_count ?? 0);
                $pBrand = $productData['brand']['name'] ?? $productModel?->brand?->name ?? $storeName;
                $pCatName = $productData['category']['name'] ?? $productModel?->category?->name ?? null;
                $pCatSlug = $productData['category']['slug'] ?? $productModel?->category?->slug ?? null;

                $rawImages = $productData['images'] ?? ($productModel ? $productModel->images->toArray() : []);
                $productImages = [];
                foreach ($rawImages as $img) {
                    $imgUrl = $this->absoluteAssetUrl($img['path'] ?? null);
                    if ($imgUrl) {
                        $productImages[] = $imgUrl;
                    }
                }

                $title = $pMetaTitle !== '' ? $pMetaTitle : "{$pName} | {$storeName}";
                $description = $this->cleanDescription($pMetaDesc ?: ($pShort ?: $pDesc ?: $defaultDesc));
                $keywords = implode(', ', array_filter([$pName, $pBrand, $pCatName, $pSku, $defaultKeywords]));
                $ogType = 'product';
                $image = $productImages[0] ?? $defaultImage;
                $canonical = route('products.show', $slug ?: ($productData['slug'] ?? $productModel?->slug));

                $inStock = ! $pTrack || $pStock > 0;
                $productSchema = array_filter([
                    '@context' => 'https://schema.org',
                    '@type' => 'Product',
                    'name' => $pName,
                    'description' => $description,
                    'sku' => $pSku ?: null,
                    'image' => count($productImages) > 0 ? $productImages : ($image ? [$image] : null),
                    'brand' => [
                        '@type' => 'Brand',
                        'name' => $pBrand,
                    ],
                    'offers' => [
                        '@type' => 'Offer',
                        'url' => $canonical,
                        'priceCurrency' => (string) ($public['currency_code'] ?? 'SAR'),
                        'price' => number_format($pPrice, 2, '.', ''),
                        'availability' => $inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                        'itemCondition' => 'https://schema.org/NewCondition',
                        'seller' => [
                            '@type' => 'Organization',
                            'name' => $storeName,
                        ],
                    ],
                    'aggregateRating' => $pReviews > 0 ? [
                        '@type' => 'AggregateRating',
                        'ratingValue' => number_format($pRating, 1, '.', ''),
                        'reviewCount' => $pReviews,
                        'bestRating' => '5',
                        'worstRating' => '1',
                    ] : null,
                ]);
                $jsonLd[] = $productSchema;

                $breadcrumbs = [
                    ['name' => $locale === 'en' ? 'Home' : 'الرئيسية', 'url' => url('/')],
                    ['name' => $locale === 'en' ? 'Products' : 'المنتجات', 'url' => route('products.index')],
                ];
                if ($pCatName && $pCatSlug) {
                    $breadcrumbs[] = ['name' => $pCatName, 'url' => route('products.index', ['category' => $pCatSlug])];
                }
                $breadcrumbs[] = ['name' => $pName, 'url' => $canonical];
                $jsonLd[] = $this->breadcrumbSchema($breadcrumbs);
            }
        } elseif ($routeName === 'products.index') {
            $catSlug = (string) $request->query('category', '');
            $categoryName = null;
            if ($catSlug !== '' && Schema::hasTable('categories')) {
                $cat = Category::where('slug', $catSlug)->first(['name', 'description']);
                if ($cat) {
                    $categoryName = $cat->name;
                    $title = "{$cat->name} | {$storeName}";
                    $description = $this->cleanDescription($cat->description ?: ($locale === 'en'
                        ? "Shop authentic {$cat->name} motor oils and lubricants at {$storeName} with fast delivery across Saudi Arabia."
                        : "تسوّق أفضل منتجات {$cat->name} الأصلية من {$storeName} بأسعار منافسة وتوصيل سريع لجميع مناطق المملكة."));
                }
            } else {
                $title = ($locale === 'en' ? 'All Products & Motor Oils' : 'جميع المنتجات وزيوت المحركات') . " | {$storeName}";
            }

            $breadcrumbs = [
                ['name' => $locale === 'en' ? 'Home' : 'الرئيسية', 'url' => url('/')],
                ['name' => $locale === 'en' ? 'Products' : 'المنتجات', 'url' => route('products.index')],
            ];
            if ($categoryName) {
                $breadcrumbs[] = ['name' => $categoryName, 'url' => $canonical];
            }
            $jsonLd[] = $this->breadcrumbSchema($breadcrumbs);
        } elseif ($routeName === 'about.index') {
            $title = ($locale === 'en' ? 'About Us' : 'من نحن') . " | {$storeName}";
            $jsonLd[] = $this->breadcrumbSchema([
                ['name' => $locale === 'en' ? 'Home' : 'الرئيسية', 'url' => url('/')],
                ['name' => $locale === 'en' ? 'About Us' : 'من نحن', 'url' => route('about.index')],
            ]);
        } elseif ($routeName === 'branches.index') {
            $title = ($locale === 'en' ? 'Our Branches & Locations' : 'فروعنا ومواقعنا') . " | {$storeName}";
            $description = $locale === 'en'
                ? "Find {$storeName} branches, service centers, working hours, and directions on the map."
                : "تعرّف على فروع {$storeName} وأوقات العمل والمواقع على الخريطة للتواصل والزيارة المباشرة.";
            if (Schema::hasTable('branches')) {
                $branches = Branch::where('is_active', true)->take(10)->get();
                foreach ($branches as $branch) {
                    $jsonLd[] = array_filter([
                        '@context' => 'https://schema.org',
                        '@type' => 'AutoPartsStore',
                        'name' => "{$storeName} - {$branch->name}",
                        'telephone' => $branch->phone ?: null,
                        'address' => [
                            '@type' => 'PostalAddress',
                            'streetAddress' => $branch->address,
                            'addressLocality' => $branch->city,
                            'addressCountry' => 'SA',
                        ],
                        'geo' => ($branch->latitude && $branch->longitude) ? [
                            '@type' => 'GeoCoordinates',
                            'latitude' => (float) $branch->latitude,
                            'longitude' => (float) $branch->longitude,
                        ] : null,
                    ]);
                }
            }
        } elseif ($routeName === 'contact.index') {
            $title = ($locale === 'en' ? 'Contact Us' : 'اتصل بنا') . " | {$storeName}";
        } elseif (in_array($routeName, ['policy.return', 'policy.privacy', 'policy.terms'], true)) {
            $policyTitles = [
                'policy.return' => $locale === 'en' ? 'Return & Exchange Policy' : 'سياسة الاستبدال والاسترجاع',
                'policy.privacy' => $locale === 'en' ? 'Privacy Policy' : 'سياسة الخصوصية',
                'policy.terms' => $locale === 'en' ? 'Terms & Conditions' : 'الشروط والأحكام',
            ];
            $title = ($policyTitles[$routeName] ?? $storeName) . " | {$storeName}";
        }

        return [
            'title' => $title,
            'description' => $this->cleanDescription($description),
            'keywords' => $keywords,
            'canonical' => $canonical,
            'robots' => $robots,
            'og_type' => $ogType,
            'og_image' => $image,
            'site_name' => $storeName,
            'locale' => $locale === 'en' ? 'en_US' : 'ar_SA',
            'google_verification' => trim((string) ($seoSettings['google_verification'] ?? '')),
            'bing_verification' => trim((string) ($seoSettings['bing_verification'] ?? '')),
            'ga_measurement_id' => trim((string) ($seoSettings['ga_measurement_id'] ?? '')),
            'meta_pixel_id' => trim((string) ($seoSettings['meta_pixel_id'] ?? '')),
            'json_ld' => $jsonLd,
        ];
    }

    private function isPrivatePath(string $path, string $routeName): bool
    {
        if (
            Str::startsWith($path, ['admin', 'account', 'cart', 'checkout', 'payments', 'orders', 'secure-files']) ||
            in_array($path, ['login', 'register', 'verify-otp', 'forgot-password', 'reset-password'], true)
        ) {
            return true;
        }

        return Str::startsWith($routeName, ['admin.', 'customer.', 'cart.', 'checkout.', 'payments.', 'login', 'register', 'password.', 'otp.']);
    }

    private function cleanCanonical(Request $request, array $allowedQueryKeys = []): string
    {
        $base = $request->url();
        $filtered = [];
        foreach ($allowedQueryKeys as $key) {
            $val = $request->query($key);
            if (is_string($val) && trim($val) !== '') {
                $filtered[$key] = trim($val);
            }
        }

        return count($filtered) > 0 ? $base . '?' . http_build_query($filtered) : $base;
    }

    private function absoluteAssetUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (Str::startsWith($path, ['http://', 'https://'])) {
            return $path;
        }

        return asset('storage/' . ltrim($path, '/'));
    }

    private function cleanDescription(string $text): string
    {
        $clean = trim(preg_replace('/\s+/', ' ', strip_tags($text)));

        return Str::limit($clean, 160, '...');
    }

    private function breadcrumbSchema(array $items): array
    {
        $list = [];
        foreach ($items as $idx => $item) {
            $list[] = [
                '@type' => 'ListItem',
                'position' => $idx + 1,
                'name' => $item['name'],
                'item' => $item['url'],
            ];
        }

        return [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => $list,
        ];
    }
}
