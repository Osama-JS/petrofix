<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AboutSection;
use App\Services\Media\ImageOptimizationService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AboutPageController extends Controller
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly ImageOptimizationService $images
    ) {
    }

    public function index(): Response
    {
        $sections = AboutSection::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $header = [
            'about_hero_title_ar' => $this->settings->get('about_hero_title_ar', 'من نحن'),
            'about_hero_title_en' => $this->settings->get('about_hero_title_en', 'About Us'),
            'about_hero_subtitle_ar' => $this->settings->get(
                'about_hero_subtitle_ar',
                'تعرف على قصتنا، رؤيتنا، والتزامنا بتقديم أفضل تجربة تسوق إلكتروني.'
            ),
            'about_hero_subtitle_en' => $this->settings->get(
                'about_hero_subtitle_en',
                'Discover our story, our vision, and our commitment to delivering the finest online shopping experience.'
            ),
            'about_show_categories' => (bool) $this->settings->get('about_show_categories', true),
            'about_categories_title_ar' => $this->settings->get('about_categories_title_ar', 'أقسام المتجر'),
            'about_categories_title_en' => $this->settings->get('about_categories_title_en', 'Our Store Categories'),
        ];

        $stats = [
            'total' => $sections->count(),
            'active' => $sections->where('is_active', true)->count(),
            'with_images' => $sections->whereNotNull('image_path')->count(),
        ];

        return Inertia::render('Admin/About/Index', [
            'header' => $header,
            'sections' => $sections,
            'stats' => $stats,
        ]);
    }

    public function updateHeader(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'about_hero_title_ar' => ['required', 'string', 'max:200'],
            'about_hero_title_en' => ['nullable', 'string', 'max:200'],
            'about_hero_subtitle_ar' => ['nullable', 'string', 'max:500'],
            'about_hero_subtitle_en' => ['nullable', 'string', 'max:500'],
            'about_show_categories' => ['boolean'],
            'about_categories_title_ar' => ['nullable', 'string', 'max:200'],
            'about_categories_title_en' => ['nullable', 'string', 'max:200'],
        ]);

        $validated['about_show_categories'] = $request->boolean('about_show_categories', true);

        $this->settings->setMany($validated, 'about', [
            'about_show_categories' => 'boolean',
        ]);

        return back()->with('success', app()->getLocale() === 'en'
            ? 'About page header settings saved successfully.'
            : 'تم حفظ إعدادات رأس صفحة من نحن بنجاح.');
    }

    public function storeSection(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title_ar' => ['required', 'string', 'max:200'],
            'title_en' => ['nullable', 'string', 'max:200'],
            'subtitle_ar' => ['nullable', 'string', 'max:255'],
            'subtitle_en' => ['nullable', 'string', 'max:255'],
            'content_ar' => ['required', 'string', 'max:10000'],
            'content_en' => ['nullable', 'string', 'max:10000'],
            'image_position' => ['required', 'in:start,end,top'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
        ]);

        AboutSection::create([
            'title_ar' => $validated['title_ar'],
            'title_en' => $validated['title_en'] ?? null,
            'subtitle_ar' => $validated['subtitle_ar'] ?? null,
            'subtitle_en' => $validated['subtitle_en'] ?? null,
            'content_ar' => $validated['content_ar'],
            'content_en' => $validated['content_en'] ?? null,
            'image_position' => $validated['image_position'],
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
            'image_path' => $request->hasFile('image')
                ? $this->images->storeAsWebp($request->file('image'), 'about', 1600, 1200, 84)
                : null,
        ]);

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Section added to About Us page.'
            : 'تم إضافة القسم إلى صفحة من نحن بنجاح.');
    }

    public function updateSection(Request $request, AboutSection $aboutSection): RedirectResponse
    {
        $validated = $request->validate([
            'title_ar' => ['required', 'string', 'max:200'],
            'title_en' => ['nullable', 'string', 'max:200'],
            'subtitle_ar' => ['nullable', 'string', 'max:255'],
            'subtitle_en' => ['nullable', 'string', 'max:255'],
            'content_ar' => ['required', 'string', 'max:10000'],
            'content_en' => ['nullable', 'string', 'max:10000'],
            'image_position' => ['required', 'in:start,end,top'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'remove_image' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
        ]);

        $imagePath = $aboutSection->image_path;

        if ($request->boolean('remove_image') && $imagePath) {
            if (Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = null;
        }

        if ($request->hasFile('image')) {
            if ($imagePath && Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $this->images->storeAsWebp($request->file('image'), 'about', 1600, 1200, 84);
        }

        $aboutSection->update([
            'title_ar' => $validated['title_ar'],
            'title_en' => $validated['title_en'] ?? null,
            'subtitle_ar' => $validated['subtitle_ar'] ?? null,
            'subtitle_en' => $validated['subtitle_en'] ?? null,
            'content_ar' => $validated['content_ar'],
            'content_en' => $validated['content_en'] ?? null,
            'image_position' => $validated['image_position'],
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
            'image_path' => $imagePath,
        ]);

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Section updated successfully.'
            : 'تم تحديث القسم بنجاح.');
    }

    public function toggleSection(AboutSection $aboutSection): RedirectResponse
    {
        $aboutSection->update(['is_active' => ! $aboutSection->is_active]);

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Section visibility updated.'
            : 'تم تحديث حالة ظهور القسم.');
    }

    public function destroySection(AboutSection $aboutSection): RedirectResponse
    {
        if ($aboutSection->image_path && Storage::disk('public')->exists($aboutSection->image_path)) {
            Storage::disk('public')->delete($aboutSection->image_path);
        }
        $aboutSection->delete();

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Section deleted successfully.'
            : 'تم حذف القسم بنجاح.');
    }
}
