<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Services\Media\ImageOptimizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class BannerController extends Controller
{
    public function __construct(private readonly ImageOptimizationService $images)
    {
    }

    public function index(Request $request): Response
    {
        $position = $request->input('position');
        $status = $request->input('status');

        $banners = Banner::query()
            ->when($position, function ($q) use ($position) {
                if ($position === 'promo') {
                    $q->whereIn('position', ['top_bar', 'mid_promo', 'sidebar', 'popup']);
                } else {
                    $q->where('position', $position);
                }
            })
            ->when($status !== null && $status !== '', fn ($q) => $q->where('is_active', (bool) (int) $status))
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->get();

        $positionCounts = [
            'top_bar' => Banner::where('position', 'top_bar')->count(),
            'hero_slider' => Banner::where('position', 'hero_slider')->count(),
            'mid_promo' => Banner::where('position', 'mid_promo')->count(),
            'sidebar' => Banner::where('position', 'sidebar')->count(),
            'popup' => Banner::where('position', 'popup')->count(),
        ];

        $stats = [
            'total' => Banner::count(),
            'active' => Banner::where('is_active', true)->count(),
            'hero' => $positionCounts['hero_slider'],
            'promo' => $positionCounts['top_bar'] + $positionCounts['mid_promo'] + $positionCounts['sidebar'] + $positionCounts['popup'],
        ];

        return Inertia::render('Admin/Banners/Index', [
            'banners' => $banners,
            'stats' => $stats,
            'positionCounts' => $positionCounts,
            'filters' => [
                'position' => $position ?: '',
                'status' => $status !== null && $status !== '' ? (string) $status : '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'subtitle' => ['nullable', 'string', 'max:300'],
            'link_url' => ['nullable', 'string', 'max:500'],
            'button_text' => ['nullable', 'string', 'max:80'],
            'position' => ['required', 'in:top_bar,hero_slider,mid_promo,sidebar,popup'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
            'image_desktop' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
        ]);

        Banner::create([
            'title' => $validated['title'],
            'subtitle' => $validated['subtitle'] ?? null,
            'link_url' => $validated['link_url'] ?? null,
            'button_text' => $validated['button_text'] ?? null,
            'position' => $validated['position'],
            'sort_order' => $validated['sort_order'] ?? 0,
            'starts_at' => ! empty($validated['starts_at']) ? $validated['starts_at'] : null,
            'ends_at' => ! empty($validated['ends_at']) ? $validated['ends_at'] : null,
            'is_active' => $request->boolean('is_active', true),
            'image_desktop' => $request->hasFile('image_desktop')
                ? $this->images->storeAsWebp($request->file('image_desktop'), 'banners', 1920, 1080, 84)
                : null,
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Banner created successfully.' : 'تم إضافة البنر الإعلاني بنجاح.');
    }

    public function update(Request $request, Banner $banner): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'subtitle' => ['nullable', 'string', 'max:300'],
            'link_url' => ['nullable', 'string', 'max:500'],
            'button_text' => ['nullable', 'string', 'max:80'],
            'position' => ['required', 'in:top_bar,hero_slider,mid_promo,sidebar,popup'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
            'remove_image' => ['nullable', 'boolean'],
            'image_desktop' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
        ]);

        $imagePath = $banner->image_desktop;

        if ($request->boolean('remove_image') && $imagePath) {
            if (Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = null;
        }

        if ($request->hasFile('image_desktop')) {
            if ($imagePath && Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $this->images->storeAsWebp($request->file('image_desktop'), 'banners', 1920, 1080, 84);
        }

        $banner->update([
            'title' => $validated['title'],
            'subtitle' => $validated['subtitle'] ?? null,
            'link_url' => $validated['link_url'] ?? null,
            'button_text' => $validated['button_text'] ?? null,
            'position' => $validated['position'],
            'sort_order' => $validated['sort_order'] ?? 0,
            'starts_at' => ! empty($validated['starts_at']) ? $validated['starts_at'] : null,
            'ends_at' => ! empty($validated['ends_at']) ? $validated['ends_at'] : null,
            'is_active' => $request->boolean('is_active', true),
            'image_desktop' => $imagePath,
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Banner updated successfully.' : 'تم تحديث البنر الإعلاني بنجاح.');
    }

    public function toggle(Banner $banner): RedirectResponse
    {
        $banner->update(['is_active' => ! $banner->is_active]);
        return back()->with('success', app()->getLocale() === 'en' ? 'Banner status updated.' : 'تم تحديث حالة البنر.');
    }

    public function destroy(Banner $banner): RedirectResponse
    {
        if ($banner->image_desktop && Storage::disk('public')->exists($banner->image_desktop)) {
            Storage::disk('public')->delete($banner->image_desktop);
        }
        $banner->delete();
        return back()->with('success', app()->getLocale() === 'en' ? 'Banner deleted successfully.' : 'تم حذف البنر بنجاح.');
    }
}
