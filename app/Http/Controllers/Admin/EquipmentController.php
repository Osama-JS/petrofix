<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Equipment;
use App\Services\Media\ImageOptimizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class EquipmentController extends Controller
{
    public function __construct(
        private readonly ImageOptimizationService $images
    ) {
    }
    public function index(): Response
    {
        $equipment = Equipment::orderBy('sort_order')->orderBy('id')->get();

        return Inertia::render('Admin/Equipment/Index', [
            'equipment' => $equipment,
            'stats' => [
                'total' => $equipment->count(),
                'active' => $equipment->where('is_active', true)->count(),
                'hidden' => $equipment->where('is_active', false)->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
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
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $benefits = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', (string) ($validated['benefits_text'] ?? '')))));
        $imagePath = $request->hasFile('image')
            ? $this->images->storeAsWebp($request->file('image'), 'equipment', 1200, 900, 82)
            : null;

        Equipment::create([
            'icon' => $validated['icon'],
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'category_ar' => $validated['category_ar'] ?? null,
            'category_en' => $validated['category_en'] ?? null,
            'description_ar' => $validated['description_ar'],
            'description_en' => $validated['description_en'] ?? null,
            'benefits_json' => $benefits,
            'image' => $imagePath,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment added successfully.' : 'تمت إضافة الجهاز بنجاح.');
    }

    public function update(Request $request, Equipment $equipment): RedirectResponse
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
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $benefits = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', (string) ($validated['benefits_text'] ?? '')))));

        $imagePath = $equipment->image;
        if ($request->hasFile('image')) {
            if ($imagePath && Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $this->images->storeAsWebp($request->file('image'), 'equipment', 1200, 900, 82);
        }

        $equipment->update([
            'icon' => $validated['icon'],
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'category_ar' => $validated['category_ar'] ?? null,
            'category_en' => $validated['category_en'] ?? null,
            'description_ar' => $validated['description_ar'],
            'description_en' => $validated['description_en'] ?? null,
            'benefits_json' => $benefits,
            'image' => $imagePath,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment updated successfully.' : 'تم تحديث بيانات الجهاز بنجاح.');
    }

    public function toggle(Equipment $equipment): RedirectResponse
    {
        $equipment->update(['is_active' => ! $equipment->is_active]);

        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment status updated.' : 'تم تحديث حالة الجهاز.');
    }

    public function destroy(Equipment $equipment): RedirectResponse
    {
        if ($equipment->image && Storage::disk('public')->exists($equipment->image)) {
            Storage::disk('public')->delete($equipment->image);
        }
        $equipment->delete();

        return back()->with('success', app()->getLocale() === 'en' ? 'Equipment deleted.' : 'تم حذف الجهاز.');
    }
}
