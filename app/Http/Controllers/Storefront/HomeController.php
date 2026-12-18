<?php

namespace App\Http\Controllers\Storefront;

use App\Enums\BannerPosition;
use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\Branch;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Faq;
use App\Models\Product;
use App\Models\Review;
use App\Models\StoreService;
use App\Models\TrustPillar;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(): Response
    {
        $payload = Cache::remember('storefront.home.v1', 120, function () {
            $heroBanners = Banner::currentlyActive()->where('position', BannerPosition::HeroSlider->value)->get();
            $midBanners = Banner::currentlyActive()->where('position', BannerPosition::MidPromo->value)->take(4)->get();

            $featuredCategories = Category::query()
                ->where('is_active', true)
                ->where('is_featured', true)
                ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
                ->orderBy('sort_order')
                ->take(8)
                ->get();

            $productRelations = [
                'category:id,name,slug',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            ];

            $featuredProducts = Product::query()
                ->where('is_active', true)
                ->where('is_featured', true)
                ->with($productRelations)
                ->latest()
                ->take(8)
                ->get();

            $onSaleProducts = Product::query()
                ->where('is_active', true)
                ->whereNotNull('sale_price')
                ->whereColumn('sale_price', '<', 'price')
                ->with($productRelations)
                ->latest()
                ->take(8)
                ->get();

            $latestProducts = Product::query()
                ->where('is_active', true)
                ->with($productRelations)
                ->latest()
                ->take(8)
                ->get();

            $testimonials = Review::query()
                ->where('is_approved', true)
                ->where('is_featured_testimonial', true)
                ->with(['user:id,name', 'product:id,name,slug'])
                ->latest()
                ->take(12)
                ->get();

            $brands = Brand::query()
                ->where('is_active', true)
                ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
                ->orderByDesc('products_count')
                ->take(8)
                ->get(['id', 'name', 'slug', 'logo']);

            $services = StoreService::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            $faqs = Faq::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            $trustPillars = TrustPillar::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            return [
                'heroBanners' => $heroBanners,
                'midBanners' => $midBanners,
                'featuredCategories' => $featuredCategories,
                'brands' => $brands,
                'featuredProducts' => $featuredProducts,
                'onSaleProducts' => $onSaleProducts,
                'latestProducts' => $latestProducts,
                'testimonials' => $testimonials,
                'branchesCount' => Branch::where('is_active', true)->count(),
                'services' => $services,
                'faqs' => $faqs,
                'trustPillars' => $trustPillars,
            ];
        });

        return Inertia::render('Storefront/Home', $payload);
    }
}
