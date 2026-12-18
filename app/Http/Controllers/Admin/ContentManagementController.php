<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Equipment;
use App\Models\Faq;
use App\Models\StoreService;
use App\Models\TrustPillar;
use App\Services\Media\ImageOptimizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ContentManagementController extends Controller
{
    public function __construct(
        private readonly ImageOptimizationService $images
    ) {
    }
    public function index(): Response
    {
        $services = StoreService::orderBy('sort_order')->orderBy('id')->get();
        $equipment = Equipment::orderBy('sort_order')->orderBy('id')->get();
        $faqs = Faq::orderBy('sort_order')->orderBy('id')->get();
        $pillars = TrustPillar::orderBy('sort_order')->orderBy('id')->get();

        return Inertia::render('Admin/Content/Index', [
            'services' => $services,
            'equipment' => $equipment,
            'faqs' => $faqs,
            'pillars' => $pillars,
            'stats' => [
                'services' => $services->count(),
                'equipment' => $equipment->count(),
                'faqs' => $faqs->count(),
                'pillars' => $pillars->count(),
            ],
        ]);
    }

    // --- Services ---
    public function storeService(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'icon' => ['required', 'string', 'max:40'],
            'title_ar' => ['required', 'string', 'max:180'],
            'title_en' => ['nullable', 'string', 'max:180'],
            'description_ar' => ['required', 'string', 'max:1500'],
            'description_en' => ['nullable', 'string', 'max:1500'],
            'price_label_ar' => ['nullable', 'string', 'max:100'],
            'price_label_en' => ['nullable', 'string', 'max:100'],
            'duration_minutes' => ['nullable', 'integer', 'min:5', 'max:600'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
            'is_bookable' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $imagePath = $request->hasFile('image')
            ? $this->images->storeAsWebp($request->file('image'), 'services', 1200, 900, 82)
            : null;

        StoreService::create([
            ...collect($validated)->except('image')->all(),
            'image' => $imagePath,
            'is_bookable' => $request->boolean('is_bookable', true),
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Service added successfully.' : 'تمت إضافة الخدمة بنجاح.');
    }

    public function updateService(Request $request, StoreService $service): RedirectResponse
    {
        $validated = $request->validate([
            'icon' => ['required', 'string', 'max:40'],
            'title_ar' => ['required', 'string', 'max:180'],
            'title_en' => ['nullable', 'string', 'max:180'],
            'description_ar' => ['required', 'string', 'max:1500'],
            'description_en' => ['nullable', 'string', 'max:1500'],
            'price_label_ar' => ['nullable', 'string', 'max:100'],
            'price_label_en' => ['nullable', 'string', 'max:100'],
            'duration_minutes' => ['nullable', 'integer', 'min:5', 'max:600'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
            'is_bookable' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $imagePath = $service->image;
        if ($request->hasFile('image')) {
            if ($imagePath && Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $this->images->storeAsWebp($request->file('image'), 'services', 1200, 900, 82);
        }

        $service->update([
            ...collect($validated)->except('image')->all(),
            'image' => $imagePath,
            'is_bookable' => $request->boolean('is_bookable', true),
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Service updated successfully.' : 'تم تحديث الخدمة بنجاح.');
    }

    public function toggleService(StoreService $service): RedirectResponse
    {
        $service->update(['is_active' => ! $service->is_active]);
        return back()->with('success', app()->getLocale() === 'en' ? 'Service status updated.' : 'تم تحديث حالة الخدمة.');
    }

    public function destroyService(StoreService $service): RedirectResponse
    {
        if ($service->image && Storage::disk('public')->exists($service->image)) {
            Storage::disk('public')->delete($service->image);
        }
        $service->delete();
        return back()->with('success', app()->getLocale() === 'en' ? 'Service deleted.' : 'تم حذف الخدمة.');
    }

    // --- Equipment & Machines ---
    public function storeEquipment(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'icon' => ['required', 'string', 'max:40'],
            'name_ar' => ['required', 'string', 'max:180'],
            'name_en' => ['nullable', 'string', 'max:180'],
            'category_ar' => ['nullable', 'string', 'max:120'],
            'category_en' => ['nullable', 'string', 'max:120'],
            'description_ar' => ['required', 'string', 'max:2000'],
            'description_en' => ['nullable', 'string', 'max:2000'],
            'benefits_text' => ['nullable', 'string', 'max:2000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $benefits = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', (string) ($validated['benefits_text'] ?? '')))));

        Equipment::create([
            'icon' => $validated['icon'],
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'category_ar' => $validated['category_ar'] ?? null,
            'category_en' => $validated['category_en'] ?? null,
            'description_ar' => $validated['description_ar'],
            'description_en' => $validated['description_en'] ?? null,
            'benefits_json' => $benefits,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment added successfully.' : 'تمت إضافة الجهاز بنجاح.');
    }

    public function updateEquipment(Request $request, Equipment $equipment): RedirectResponse
    {
        $validated = $request->validate([
            'icon' => ['required', 'string', 'max:40'],
            'name_ar' => ['required', 'string', 'max:180'],
            'name_en' => ['nullable', 'string', 'max:180'],
            'category_ar' => ['nullable', 'string', 'max:120'],
            'category_en' => ['nullable', 'string', 'max:120'],
            'description_ar' => ['required', 'string', 'max:2000'],
            'description_en' => ['nullable', 'string', 'max:2000'],
            'benefits_text' => ['nullable', 'string', 'max:2000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $benefits = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', (string) ($validated['benefits_text'] ?? '')))));

        $equipment->update([
            'icon' => $validated['icon'],
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'category_ar' => $validated['category_ar'] ?? null,
            'category_en' => $validated['category_en'] ?? null,
            'description_ar' => $validated['description_ar'],
            'description_en' => $validated['description_en'] ?? null,
            'benefits_json' => $benefits,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment updated successfully.' : 'تم تحديث بيانات الجهاز بنجاح.');
    }

    public function toggleEquipment(Equipment $equipment): RedirectResponse
    {
        $equipment->update(['is_active' => ! $equipment->is_active]);
        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment status updated.' : 'تم تحديث حالة الجهاز.');
    }

    public function destroyEquipment(Equipment $equipment): RedirectResponse
    {
        $equipment->delete();
        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment deleted.' : 'تم حذف الجهاز.');
    }

    // --- FAQs ---
    public function storeFaq(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'question_ar' => ['required', 'string', 'max:255'],
            'question_en' => ['nullable', 'string', 'max:255'],
            'answer_ar' => ['required', 'string', 'max:3000'],
            'answer_en' => ['nullable', 'string', 'max:3000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        Faq::create([
            ...$validated,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'FAQ added successfully.' : 'تمت إضافة السؤال الشائع بنجاح.');
    }

    public function updateFaq(Request $request, Faq $faq): RedirectResponse
    {
        $validated = $request->validate([
            'question_ar' => ['required', 'string', 'max:255'],
            'question_en' => ['nullable', 'string', 'max:255'],
            'answer_ar' => ['required', 'string', 'max:3000'],
            'answer_en' => ['nullable', 'string', 'max:3000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $faq->update([
            ...$validated,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'FAQ updated successfully.' : 'تم تحديث السؤال بنجاح.');
    }

    public function toggleFaq(Faq $faq): RedirectResponse
    {
        $faq->update(['is_active' => ! $faq->is_active]);
        return back()->with('success', app()->getLocale() === 'en' ? 'FAQ status updated.' : 'تم تحديث حالة السؤال.');
    }

    public function destroyFaq(Faq $faq): RedirectResponse
    {
        $faq->delete();
        return back()->with('success', app()->getLocale() === 'en' ? 'FAQ deleted.' : 'تم حذف السؤال.');
    }

    // --- Trust Pillars ---
    public function storePillar(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'icon' => ['required', 'string', 'max:40'],
            'title_ar' => ['required', 'string', 'max:180'],
            'title_en' => ['nullable', 'string', 'max:180'],
            'description_ar' => ['required', 'string', 'max:1500'],
            'description_en' => ['nullable', 'string', 'max:1500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        TrustPillar::create([
            ...$validated,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Trust pillar added.' : 'تمت إضافة الميزة بنجاح.');
    }

    public function updatePillar(Request $request, TrustPillar $pillar): RedirectResponse
    {
        $validated = $request->validate([
            'icon' => ['required', 'string', 'max:40'],
            'title_ar' => ['required', 'string', 'max:180'],
            'title_en' => ['nullable', 'string', 'max:180'],
            'description_ar' => ['required', 'string', 'max:1500'],
            'description_en' => ['nullable', 'string', 'max:1500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $pillar->update([
            ...$validated,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Trust pillar updated.' : 'تم تحديث الميزة بنجاح.');
    }

    public function togglePillar(TrustPillar $pillar): RedirectResponse
    {
        $pillar->update(['is_active' => ! $pillar->is_active]);
        return back()->with('success', app()->getLocale() === 'en' ? 'Trust pillar status updated.' : 'تم تحديث حالة الميزة.');
    }

    public function destroyPillar(TrustPillar $pillar): RedirectResponse
    {
        $pillar->delete();
        return back()->with('success', app()->getLocale() === 'en' ? 'Trust pillar deleted.' : 'تم حذف الميزة.');
    }
}
