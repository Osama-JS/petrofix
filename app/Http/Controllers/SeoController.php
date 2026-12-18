<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class SeoController extends Controller
{
    public function sitemap(): Response
    {
        $xml = $this->buildSitemapXml(false);

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    public function buildSitemapXml(bool $forceFresh = false): string
    {
        if ($forceFresh) {
            Cache::forget('seo.sitemap.xml.v1');
        }

        return Cache::remember('seo.sitemap.xml.v1', 3600, function () {
            $urls = [];
            $now = now()->toAtomString();

            // Static high-priority storefront pages
            $staticPages = [
                ['loc' => url('/'), 'priority' => '1.0', 'changefreq' => 'daily', 'lastmod' => $now],
                ['loc' => route('vehicles.index'), 'priority' => '0.95', 'changefreq' => 'weekly', 'lastmod' => $now],
                ['loc' => route('products.index'), 'priority' => '0.9', 'changefreq' => 'daily', 'lastmod' => $now],
                ['loc' => route('services.index'), 'priority' => '0.9', 'changefreq' => 'weekly', 'lastmod' => $now],
                ['loc' => route('equipment.index'), 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $now],
                ['loc' => route('booking.index'), 'priority' => '0.8', 'changefreq' => 'weekly', 'lastmod' => $now],
                ['loc' => route('wholesale.index'), 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $now],
                ['loc' => route('about.index'), 'priority' => '0.7', 'changefreq' => 'monthly', 'lastmod' => $now],
                ['loc' => route('branches.index'), 'priority' => '0.8', 'changefreq' => 'weekly', 'lastmod' => $now],
                ['loc' => route('contact.index'), 'priority' => '0.6', 'changefreq' => 'monthly', 'lastmod' => $now],
                ['loc' => route('policy.return'), 'priority' => '0.4', 'changefreq' => 'yearly', 'lastmod' => $now],
                ['loc' => route('policy.privacy'), 'priority' => '0.4', 'changefreq' => 'yearly', 'lastmod' => $now],
                ['loc' => route('policy.terms'), 'priority' => '0.4', 'changefreq' => 'yearly', 'lastmod' => $now],
            ];

            foreach ($staticPages as $page) {
                $urls[] = $page;
            }

            // Active Categories
            if (Schema::hasTable('categories')) {
                Category::where('is_active', true)
                    ->orderBy('sort_order')
                    ->get(['slug', 'updated_at'])
                    ->each(function (Category $cat) use (&$urls, $now) {
                        $urls[] = [
                            'loc' => route('products.index', ['category' => $cat->slug]),
                            'priority' => '0.8',
                            'changefreq' => 'weekly',
                            'lastmod' => $cat->updated_at?->toAtomString() ?? $now,
                        ];
                    });
            }

            // Active Products + Primary Image for Google Image Search
            if (Schema::hasTable('products')) {
                Product::where('is_active', true)
                    ->with(['images' => fn ($q) => $q->orderBy('sort_order')->limit(1)])
                    ->orderByDesc('updated_at')
                    ->get(['id', 'name', 'slug', 'updated_at'])
                    ->each(function (Product $product) use (&$urls, $now) {
                        $firstImage = $product->images->first()?->path;
                        $imageUrl = $firstImage
                            ? (str_starts_with($firstImage, 'http') ? $firstImage : asset('storage/' . ltrim($firstImage, '/')))
                            : null;

                        $urls[] = [
                            'loc' => route('products.show', $product->slug),
                            'priority' => '0.9',
                            'changefreq' => 'weekly',
                            'lastmod' => $product->updated_at?->toAtomString() ?? $now,
                            'image' => $imageUrl,
                            'image_title' => $product->name,
                        ];
                    });
            }

            $lines = [
                '<?xml version="1.0" encoding="UTF-8"?>',
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
            ];

            foreach ($urls as $u) {
                $lines[] = '  <url>';
                $lines[] = '    <loc>' . e($u['loc']) . '</loc>';
                if (! empty($u['lastmod'])) {
                    $lines[] = '    <lastmod>' . e($u['lastmod']) . '</lastmod>';
                }
                if (! empty($u['changefreq'])) {
                    $lines[] = '    <changefreq>' . e($u['changefreq']) . '</changefreq>';
                }
                if (! empty($u['priority'])) {
                    $lines[] = '    <priority>' . e($u['priority']) . '</priority>';
                }
                if (! empty($u['image'])) {
                    $lines[] = '    <image:image>';
                    $lines[] = '      <image:loc>' . e($u['image']) . '</image:loc>';
                    if (! empty($u['image_title'])) {
                        $lines[] = '      <image:title>' . e($u['image_title']) . '</image:title>';
                    }
                    $lines[] = '    </image:image>';
                }
                $lines[] = '  </url>';
            }

            $lines[] = '</urlset>';

            return implode("\n", $lines);
        });
    }

    public function robots(): Response
    {
        $sitemapUrl = route('seo.sitemap');

        $content = implode("\n", [
            'User-agent: *',
            'Allow: /',
            'Disallow: /admin',
            'Disallow: /account',
            'Disallow: /cart',
            'Disallow: /checkout',
            'Disallow: /login',
            'Disallow: /register',
            'Disallow: /verify-otp',
            'Disallow: /forgot-password',
            'Disallow: /reset-password',
            'Disallow: /payments/',
            'Disallow: /orders/',
            'Disallow: /secure-files/',
            'Disallow: /search/live',
            '',
            "Sitemap: {$sitemapUrl}",
            '',
        ]);

        return response($content, 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
