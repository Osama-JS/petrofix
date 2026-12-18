<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Attribute;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Services\Catalog\ProductFilterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(private readonly ProductFilterService $filterService)
    {
    }

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'q', 'category', 'brands', 'min_price', 'max_price',
            'attributes', 'in_stock', 'on_sale', 'min_rating', 'sort',
        ]);

        $query = Product::query()->with([
            'category:id,name,slug',
            'brand:id,name,slug',
            'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            'variants:id,product_id,price,sale_price,stock_quantity,is_active',
        ]);

        $this->filterService->apply($query, $filters);

        $products = $query->paginate(12)->withQueryString();

        $categories = Category::query()
            ->where('is_active', true)
            ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('sort_order')
            ->get(['id', 'parent_id', 'name', 'slug']);

        $brands = Brand::query()
            ->where('is_active', true)
            ->withCount(['products' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $attributes = Attribute::with('values')->orderBy('name')->get();
        $sidebarBanners = \App\Models\Banner::currentlyActive()
            ->where('position', \App\Enums\BannerPosition::Sidebar->value)
            ->take(2)
            ->get();

        return Inertia::render('Storefront/Catalog', [
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'attributes' => $attributes,
            'filters' => $filters,
            'sidebarBanners' => $sidebarBanners,
        ]);
    }

    public function show(string $slug): Response
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
                'specifications',
                'variants' => fn ($q) => $q->where('is_active', true)->with('attributeValues.attribute'),
            ])
            ->firstOrFail();

        $product->increment('views_count');

        $relatedProducts = Product::query()
            ->where('is_active', true)
            ->where('id', '!=', $product->id)
            ->when($product->category_id, fn ($q) => $q->where('category_id', $product->category_id))
            ->with([
                'category:id,name,slug',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            ])
            ->take(4)
            ->get();

        $inWishlist = auth()->check()
            ? \App\Models\Wishlist::where('user_id', auth()->id())->where('product_id', $product->id)->exists()
            : false;

        $reviews = $product->reviews()
            ->where('is_approved', true)
            ->with('user:id,name')
            ->latest()
            ->get();

        return Inertia::render('Storefront/ProductDetail', [
            'product' => $product,
            'relatedProducts' => $relatedProducts,
            'inWishlist' => $inWishlist,
            'reviews' => $reviews,
        ]);
    }

    public function liveSearch(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json(['products' => [], 'categories' => []]);
        }

        $like = "%{$q}%";

        $products = Product::query()
            ->where('is_active', true)
            ->where(function ($builder) use ($like) {
                $builder->where('name', 'like', $like)
                    ->orWhere('short_description', 'like', $like)
                    ->orWhere('sku', 'like', $like);
            })
            ->with([
                'category:id,name,slug',
                'images' => fn ($query) => $query->orderByDesc('is_primary')->orderBy('sort_order'),
            ])
            ->take(6)
            ->get()
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'slug' => $p->slug,
                'price' => $p->price,
                'sale_price' => $p->sale_price,
                'category_name' => $p->category?->name,
                'image' => $p->images->first()?->path,
                'url' => route('products.show', $p->slug),
            ])
            ->values();

        $categories = Category::query()
            ->where('is_active', true)
            ->where('name', 'like', $like)
            ->take(4)
            ->get(['id', 'name', 'slug'])
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'url' => route('products.index', ['category' => $c->slug]),
            ])
            ->values();

        return response()->json([
            'products' => $products,
            'categories' => $categories,
        ]);
    }
}
