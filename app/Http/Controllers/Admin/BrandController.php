<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BrandController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:1000'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp,svg', 'max:2048'],
            'is_active' => ['boolean'],
        ]);

        $slug = Str::slug($validated['name']) ?: 'brand-' . Str::random(6);
        if (Brand::where('slug', $slug)->exists()) {
            $slug .= '-' . Str::lower(Str::random(4));
        }

        Brand::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'logo' => $request->hasFile('logo')
                ? app(\App\Services\Media\ImageOptimizationService::class)->storeAsWebp($request->file('logo'), 'brands', 600, 600, 85)
                : null,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تمت إضافة العلامة التجارية بنجاح.');
    }

    public function destroy(Brand $brand): RedirectResponse
    {
        if ($brand->logo && Storage::disk('public')->exists($brand->logo)) {
            Storage::disk('public')->delete($brand->logo);
        }
        $brand->delete();

        return back()->with('success', 'تم حذف العلامة التجارية بنجاح.');
    }
}
