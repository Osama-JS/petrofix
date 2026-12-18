<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Services\Media\ImageOptimizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class BranchController extends Controller
{
    public function __construct(
        private readonly ImageOptimizationService $images
    ) {
    }
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $city = $request->input('city');
        $status = $request->input('status');

        $branches = Branch::query()
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            }))
            ->when($city, fn ($q) => $q->where('city', $city))
            ->when($status !== null && $status !== '', fn ($q) => $q->where('is_active', (bool) $status))
            ->orderByDesc('is_main')
            ->orderBy('sort_order')
            ->latest()
            ->get();

        $cities = Branch::query()
            ->select('city')
            ->distinct()
            ->orderBy('city')
            ->pluck('city')
            ->map(fn ($c) => ['value' => $c, 'label' => $c]);

        $stats = [
            'total' => Branch::count(),
            'active' => Branch::where('is_active', true)->count(),
            'cities_count' => $cities->count(),
            'mapped' => Branch::whereNotNull('latitude')->whereNotNull('longitude')->count(),
        ];

        return Inertia::render('Admin/Branches/Index', [
            'branches' => $branches,
            'cities' => $cities,
            'stats' => $stats,
            'filters' => $request->only(['search', 'city', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateBranch($request);

        if ($request->boolean('is_main')) {
            Branch::query()->update(['is_main' => false]);
        }

        $imagePath = $request->hasFile('image')
            ? $this->images->storeAsWebp($request->file('image'), 'branches', 1200, 900, 82)
            : null;

        Branch::create([
            ...collect($validated)->except('image')->all(),
            'image' => $imagePath,
            'is_main' => $request->boolean('is_main', false),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تمت إضافة الفرع بنجاح.');
    }

    public function update(Request $request, Branch $branch): RedirectResponse
    {
        $validated = $this->validateBranch($request);

        if ($request->boolean('is_main')) {
            Branch::where('id', '!=', $branch->id)->update(['is_main' => false]);
        }

        $imagePath = $branch->image;
        if ($request->hasFile('image')) {
            if ($imagePath && Storage::disk('public')->exists($imagePath)) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $this->images->storeAsWebp($request->file('image'), 'branches', 1200, 900, 82);
        }

        $branch->update([
            ...collect($validated)->except('image')->all(),
            'image' => $imagePath,
            'is_main' => $request->boolean('is_main', false),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تم تحديث بيانات الفرع بنجاح.');
    }

    public function destroy(Branch $branch): RedirectResponse
    {
        if ($branch->image && Storage::disk('public')->exists($branch->image)) {
            Storage::disk('public')->delete($branch->image);
        }
        $branch->delete();
        return back()->with('success', 'تم حذف الفرع بنجاح.');
    }

    private function validateBranch(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'city' => ['required', 'string', 'max:100'],
            'image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:4096'],
            'address' => ['required', 'string', 'max:350'],
            'phone' => ['required', 'string', 'max:40'],
            'whatsapp' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:160'],
            'working_hours' => ['nullable', 'string', 'max:200'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'google_maps_url' => ['nullable', 'url', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);
    }
}
