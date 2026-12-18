<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attribute;
use App\Models\Brand;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $status = $request->input('status');
        $featured = $request->input('featured');
        $level = $request->input('level');
        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;

        $categories = Category::query()
            ->with('parent:id,name')
            ->withCount('products')
            ->when($search, fn ($q) => $q->where('name', 'like', "%{$search}%"))
            ->when($status !== null && $status !== '', fn ($q) => $q->where('is_active', (bool) $status))
            ->when($featured !== null && $featured !== '', fn ($q) => $q->where('is_featured', (bool) $featured))
            ->when($level === 'root', fn ($q) => $q->whereNull('parent_id'))
            ->when($level === 'sub', fn ($q) => $q->whereNotNull('parent_id'))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        $parentOptions = Category::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn ($c) => ['value' => $c->id, 'label' => $c->name]);

        $brands = Brand::query()
            ->withCount('products')
            ->orderByDesc('id')
            ->get();

        $attributes = Attribute::query()
            ->with('values')
            ->orderBy('name')
            ->get();

        $stats = [
            'categories_total' => Category::count(),
            'categories_featured' => Category::where('is_featured', true)->count(),
            'brands_total' => $brands->count(),
            'attributes_total' => $attributes->count(),
        ];

        return Inertia::render('Admin/Categories/Index', [
            'categories' => $categories,
            'stats' => $stats,
            'parentOptions' => $parentOptions,
            'brands' => $brands,
            'attributes' => $attributes,
            'filters' => $request->only(['search', 'status', 'featured', 'level', 'per_page']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'parent_id' => ['nullable', 'exists:categories,id'],
            'description' => ['nullable', 'string', 'max:1000'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'is_featured' => ['boolean'],
        ]);

        $slug = Str::slug($validated['name']) ?: 'cat-' . Str::random(6);
        if (Category::where('slug', $slug)->exists()) {
            $slug .= '-' . Str::lower(Str::random(4));
        }

        $imagePath = $request->hasFile('image')
            ? app(\App\Services\Media\ImageOptimizationService::class)->storeAsWebp($request->file('image'), 'categories', 800, 800, 82)
            : null;

        Category::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'parent_id' => $validated['parent_id'] ?? null,
            'description' => $validated['description'] ?? null,
            'image' => $imagePath,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
            'is_featured' => $request->boolean('is_featured', false),
        ]);

        return back()->with('success', 'تم إضافة القسم بنجاح.');
    }

    public function update(Request $request, Category $category): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'parent_id' => ['nullable', 'exists:categories,id', 'not_in:' . $category->id],
            'description' => ['nullable', 'string', 'max:1000'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'is_featured' => ['boolean'],
        ]);

        if ($request->hasFile('image')) {
            if ($category->image && Storage::disk('public')->exists($category->image)) {
                Storage::disk('public')->delete($category->image);
            }
            $category->image = app(\App\Services\Media\ImageOptimizationService::class)->storeAsWebp($request->file('image'), 'categories', 800, 800, 82);
        }

        $category->fill([
            'name' => $validated['name'],
            'parent_id' => $validated['parent_id'] ?? null,
            'description' => $validated['description'] ?? null,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
            'is_featured' => $request->boolean('is_featured', false),
        ])->save();

        return back()->with('success', 'تم تحديث القسم بنجاح.');
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->image && Storage::disk('public')->exists($category->image)) {
            Storage::disk('public')->delete($category->image);
        }
        $category->delete();

        return back()->with('success', 'تم حذف القسم بنجاح.');
    }
}
