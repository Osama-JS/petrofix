<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ProductType;
use App\Http\Controllers\Controller;
use App\Models\Attribute;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $categoryId = $request->input('category_id');
        $brandId = $request->input('brand_id');
        $type = $request->input('type');
        $status = $request->input('status');
        $stockState = $request->input('stock_state');
        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;
        $sortBy = in_array($request->input('sort_by'), ['name', 'price', 'stock_quantity', 'created_at'], true)
            ? $request->input('sort_by')
            : 'created_at';
        $sortDir = $request->input('sort_dir') === 'asc' ? 'asc' : 'desc';

        $products = Product::query()
            ->with([
                'category:id,name',
                'brand:id,name',
                'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
                'variants:id,product_id,price,stock_quantity,is_active',
            ])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            }))
            ->when($categoryId, fn ($q) => $q->where('category_id', $categoryId))
            ->when($brandId, fn ($q) => $q->where('brand_id', $brandId))
            ->when($type, fn ($q) => $q->where('type', $type))
            ->when($status !== null && $status !== '', fn ($q) => $q->where('is_active', (bool) $status))
            ->when($stockState === 'out', fn ($q) => $q->where('stock_quantity', '<=', 0))
            ->when($stockState === 'low', fn ($q) => $q->whereColumn('stock_quantity', '<=', 'low_stock_threshold')->where('stock_quantity', '>', 0))
            ->when($stockState === 'in', fn ($q) => $q->where('stock_quantity', '>', 0))
            ->orderBy($sortBy, $sortDir)
            ->paginate($perPage)
            ->withQueryString();

        $stats = [
            'total' => Product::count(),
            'active' => Product::where('is_active', true)->count(),
            'low_stock' => Product::where('track_stock', true)->whereColumn('stock_quantity', '<=', 'low_stock_threshold')->where('stock_quantity', '>', 0)->count(),
            'out_of_stock' => Product::where('track_stock', true)->where('stock_quantity', '<=', 0)->count(),
        ];

        return Inertia::render('Admin/Products/Index', [
            'products' => $products,
            'stats' => $stats,
            'categories' => Category::orderBy('name')->get(['id', 'name'])->map(fn ($c) => ['value' => $c->id, 'label' => $c->name]),
            'brands' => Brand::orderBy('name')->get(['id', 'name'])->map(fn ($b) => ['value' => $b->id, 'label' => $b->name]),
            'filters' => $request->only(['search', 'category_id', 'brand_id', 'type', 'status', 'stock_state', 'sort_by', 'sort_dir', 'per_page']),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Products/Form', [
            'product' => null,
            'categories' => Category::orderBy('name')->get(['id', 'name'])->map(fn ($c) => ['value' => $c->id, 'label' => $c->name]),
            'brands' => Brand::orderBy('name')->get(['id', 'name'])->map(fn ($b) => ['value' => $b->id, 'label' => $b->name]),
            'attributes' => Attribute::with('values')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateProduct($request);

        DB::transaction(function () use ($request, $validated) {
            $slug = Str::slug($validated['name']) ?: 'prod-' . Str::random(6);
            if (Product::withTrashed()->where('slug', $slug)->exists()) {
                $slug .= '-' . Str::lower(Str::random(4));
            }

            $product = Product::create([
                'category_id' => $validated['category_id'] ?? null,
                'brand_id' => $validated['brand_id'] ?? null,
                'type' => $validated['type'],
                'name' => $validated['name'],
                'slug' => $slug,
                'sku' => ! empty($validated['sku']) ? $validated['sku'] : null,
                'short_description' => $validated['short_description'] ?? null,
                'description' => $validated['description'] ?? null,
                'price' => $validated['price'] ?? 0,
                'sale_price' => isset($validated['sale_price']) && $validated['sale_price'] !== '' ? $validated['sale_price'] : null,
                'sale_starts_at' => ! empty($validated['sale_starts_at']) ? $validated['sale_starts_at'] : null,
                'sale_ends_at' => ! empty($validated['sale_ends_at']) ? $validated['sale_ends_at'] : null,
                'cost_price' => isset($validated['cost_price']) && $validated['cost_price'] !== '' ? $validated['cost_price'] : null,
                'stock_quantity' => $validated['stock_quantity'] ?? 0,
                'low_stock_threshold' => $validated['low_stock_threshold'] ?? 5,
                'track_stock' => $request->boolean('track_stock', true),
                'weight' => isset($validated['weight']) && $validated['weight'] !== '' ? $validated['weight'] : null,
                'is_active' => $request->boolean('is_active', true),
                'is_featured' => $request->boolean('is_featured', false),
                'meta_title' => $validated['meta_title'] ?? null,
                'meta_description' => $validated['meta_description'] ?? null,
            ]);

            $this->syncSpecifications($product, $validated['specifications'] ?? []);
            $this->syncVariants($product, $validated['type'], $validated['variants'] ?? []);
            $this->storeUploadedImages($request, $product);
        });

        return redirect()->route('admin.products.index')->with('success', 'تم إضافة المنتج بنجاح.');
    }

    public function edit(Product $product): Response
    {
        $product->load(['images', 'specifications', 'variants.attributeValues.attribute']);

        return Inertia::render('Admin/Products/Form', [
            'product' => $product,
            'categories' => Category::orderBy('name')->get(['id', 'name'])->map(fn ($c) => ['value' => $c->id, 'label' => $c->name]),
            'brands' => Brand::orderBy('name')->get(['id', 'name'])->map(fn ($b) => ['value' => $b->id, 'label' => $b->name]),
            'attributes' => Attribute::with('values')->orderBy('name')->get(),
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $this->validateProduct($request, $product->id);

        DB::transaction(function () use ($request, $product, $validated) {
            $product->update([
                'category_id' => $validated['category_id'] ?? null,
                'brand_id' => $validated['brand_id'] ?? null,
                'type' => $validated['type'],
                'name' => $validated['name'],
                'sku' => ! empty($validated['sku']) ? $validated['sku'] : null,
                'short_description' => $validated['short_description'] ?? null,
                'description' => $validated['description'] ?? null,
                'price' => $validated['price'] ?? 0,
                'sale_price' => isset($validated['sale_price']) && $validated['sale_price'] !== '' ? $validated['sale_price'] : null,
                'sale_starts_at' => ! empty($validated['sale_starts_at']) ? $validated['sale_starts_at'] : null,
                'sale_ends_at' => ! empty($validated['sale_ends_at']) ? $validated['sale_ends_at'] : null,
                'cost_price' => isset($validated['cost_price']) && $validated['cost_price'] !== '' ? $validated['cost_price'] : null,
                'stock_quantity' => $validated['stock_quantity'] ?? 0,
                'low_stock_threshold' => $validated['low_stock_threshold'] ?? 5,
                'track_stock' => $request->boolean('track_stock', true),
                'weight' => isset($validated['weight']) && $validated['weight'] !== '' ? $validated['weight'] : null,
                'is_active' => $request->boolean('is_active', true),
                'is_featured' => $request->boolean('is_featured', false),
                'meta_title' => $validated['meta_title'] ?? null,
                'meta_description' => $validated['meta_description'] ?? null,
            ]);

            $this->syncSpecifications($product, $validated['specifications'] ?? []);
            $this->syncVariants($product, $validated['type'], $validated['variants'] ?? []);
            $this->storeUploadedImages($request, $product);
        });

        return redirect()->route('admin.products.index')->with('success', 'تم تحديث المنتج بنجاح.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();
        return back()->with('success', 'تم حذف المنتج بنجاح.');
    }

    public function destroyImage(Product $product, int $imageId): RedirectResponse
    {
        $img = $product->images()->findOrFail($imageId);
        if (Storage::disk('public')->exists($img->path)) {
            Storage::disk('public')->delete($img->path);
        }
        $img->delete();
        return back()->with('success', 'تم حذف الصورة.');
    }

    private function validateProduct(Request $request, ?int $productId = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'type' => ['required', 'in:simple,variable'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'sku' => ['nullable', 'string', 'max:100', 'unique:products,sku,' . $productId],
            'short_description' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['nullable', 'numeric', 'min:0'],
            'sale_starts_at' => ['nullable', 'date'],
            'sale_ends_at' => ['nullable', 'date', 'after_or_equal:sale_starts_at'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'stock_quantity' => ['nullable', 'integer', 'min:0'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0'],
            'weight' => ['nullable', 'numeric', 'min:0'],
            'meta_title' => ['nullable', 'string', 'max:160'],
            'meta_description' => ['nullable', 'string', 'max:320'],
            'specifications' => ['nullable', 'array'],
            'specifications.*.spec_key' => ['required_with:specifications', 'string', 'max:150'],
            'specifications.*.spec_value' => ['required_with:specifications', 'string', 'max:500'],
            'variants' => ['nullable', 'array'],
            'variants.*.sku' => ['nullable', 'string', 'max:100'],
            'variants.*.price' => ['required_with:variants', 'numeric', 'min:0'],
            'variants.*.sale_price' => ['nullable', 'numeric', 'min:0'],
            'variants.*.stock_quantity' => ['required_with:variants', 'integer', 'min:0'],
            'variants.*.attribute_value_ids' => ['nullable', 'array'],
            'new_images' => ['nullable', 'array'],
            'new_images.*' => ['image', 'mimes:png,jpg,jpeg,webp', 'max:3072'],
        ]);
    }

    private function syncSpecifications(Product $product, array $specs): void
    {
        $product->specifications()->delete();
        foreach (array_values($specs) as $idx => $spec) {
            if (! empty($spec['spec_key']) && ! empty($spec['spec_value'])) {
                $product->specifications()->create([
                    'spec_key' => $spec['spec_key'],
                    'spec_value' => $spec['spec_value'],
                    'sort_order' => $idx,
                ]);
            }
        }
    }

    private function syncVariants(Product $product, string $type, array $variants): void
    {
        if ($type !== ProductType::Variable->value) {
            $product->variants()->delete();
            return;
        }

        $product->variants()->delete();
        $totalStock = 0;

        foreach (array_values($variants) as $idx => $v) {
            $variant = $product->variants()->create([
                'sku' => ! empty($v['sku']) ? $v['sku'] : null,
                'price' => $v['price'],
                'sale_price' => ! empty($v['sale_price']) ? $v['sale_price'] : null,
                'stock_quantity' => (int) ($v['stock_quantity'] ?? 0),
                'is_default' => $idx === 0,
                'is_active' => true,
            ]);
            $totalStock += (int) ($v['stock_quantity'] ?? 0);

            if (! empty($v['attribute_value_ids'])) {
                $variant->attributeValues()->sync($v['attribute_value_ids']);
            }
        }

        $product->update(['stock_quantity' => $totalStock]);
    }

    private function storeUploadedImages(Request $request, Product $product): void
    {
        if (! $request->hasFile('new_images')) {
            return;
        }

        $hasPrimary = $product->images()->where('is_primary', true)->exists();
        $order = $product->images()->count();

        $optimizer = app(\App\Services\Media\ImageOptimizationService::class);

        foreach ($request->file('new_images') as $idx => $file) {
            $path = $optimizer->storeAsWebp($file, 'products', 1600, 1600, 82);
            $product->images()->create([
                'path' => $path,
                'alt_text' => $product->name,
                'sort_order' => $order + $idx,
                'is_primary' => ! $hasPrimary && $idx === 0,
            ]);
        }
    }
}
