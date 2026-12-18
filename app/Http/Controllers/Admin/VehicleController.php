<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\VehicleFitment;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use App\Services\Media\ImageOptimizationService;
use App\Services\Vehicles\VehicleBundleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class VehicleController extends Controller
{
    public function __construct(
        private readonly VehicleBundleService $bundles,
        private readonly ImageOptimizationService $images
    ) {
    }

    public function index(Request $request): Response
    {
        $tab = in_array($request->query('tab'), ['bundles', 'makes', 'models'], true)
            ? (string) $request->query('tab')
            : 'bundles';

        $perPage = (int) $request->query('per_page', 15);
        if (! in_array($perPage, [10, 15, 25, 50, 100], true)) {
            $perPage = 15;
        }

        // All makes with models (for dropdowns & modal cascades)
        $makes = VehicleMake::with(['models' => fn ($q) => $q->withCount('fitments')->orderBy('sort_order')->orderBy('name_ar')])
            ->withCount(['models', 'fitments'])
            ->orderBy('sort_order')
            ->orderBy('name_ar')
            ->get();

        // Paginated Makes (Makes Tab)
        $makesSearch = trim((string) $request->query('makes_search', ''));
        $makesQuery = VehicleMake::query()
            ->withCount(['models', 'fitments'])
            ->orderBy('sort_order')
            ->orderBy('name_ar');

        if ($makesSearch !== '') {
            $makesQuery->where(function ($q) use ($makesSearch) {
                $q->where('name_ar', 'like', "%{$makesSearch}%")
                    ->orWhere('name_en', 'like', "%{$makesSearch}%")
                    ->orWhere('slug', 'like', "%{$makesSearch}%");
            });
        }

        $makesPaginated = $makesQuery->paginate($perPage, ['*'], 'makes_page')->withQueryString();

        // Paginated Fitments (Bundles Tab)
        $fitmentQuery = VehicleFitment::query()
            ->with([
                'model.make',
                'oilProduct:id,name,sku,price,sale_price,stock_quantity,track_stock,is_active',
                'oilFilterProduct:id,name,sku,price,sale_price,stock_quantity,track_stock,is_active',
                'airFilterProduct:id,name,sku,price,sale_price,stock_quantity,track_stock,is_active',
                'cabinFilterProduct:id,name,sku,price,sale_price,stock_quantity,track_stock,is_active',
            ])
            ->latest();

        $search = trim((string) $request->query('search', ''));
        $makeId = $request->integer('make_id');
        $verified = (string) $request->query('verified', '');

        if ($search !== '') {
            $fitmentQuery->where(function ($q) use ($search) {
                $q->where('engine_label_ar', 'like', "%{$search}%")
                    ->orWhere('engine_label_en', 'like', "%{$search}%")
                    ->orWhere('trim_label_ar', 'like', "%{$search}%")
                    ->orWhere('oil_viscosity', 'like', "%{$search}%")
                    ->orWhere('verification_source', 'like', "%{$search}%")
                    ->orWhereHas('model', fn ($mq) => $mq->where('name_ar', 'like', "%{$search}%")->orWhere('name_en', 'like', "%{$search}%"))
                    ->orWhereHas('model.make', fn ($mk) => $mk->where('name_ar', 'like', "%{$search}%")->orWhere('name_en', 'like', "%{$search}%"))
                    ->orWhereHas('oilProduct', fn ($pq) => $pq->where('sku', 'like', "%{$search}%")->orWhere('name', 'like', "%{$search}%"))
                    ->orWhereHas('oilFilterProduct', fn ($pq) => $pq->where('sku', 'like', "%{$search}%")->orWhere('name', 'like', "%{$search}%"));
            });
        }

        if ($makeId > 0) {
            $fitmentQuery->whereHas('model', fn ($q) => $q->where('vehicle_make_id', $makeId));
        }

        if ($verified === '1') {
            $fitmentQuery->where('is_verified', true);
        } elseif ($verified === '0') {
            $fitmentQuery->where('is_verified', false);
        }

        $fitments = $fitmentQuery->paginate($perPage)->withQueryString();
        $fitments->getCollection()->transform(function (VehicleFitment $f) {
            $f->setAttribute('computed_bundle', $this->bundles->buildBundlePayload($f));

            return $f;
        });

        // Paginated Models (Models Tab)
        $modelsSearch = trim((string) $request->query('models_search', ''));
        $modelsMakeId = $request->integer('models_make_id');
        $modelsQuery = VehicleModel::query()
            ->with(['make:id,name_ar,name_en,slug,logo'])
            ->withCount('fitments')
            ->orderBy('vehicle_make_id')
            ->orderBy('sort_order')
            ->orderBy('name_ar');

        if ($modelsSearch !== '') {
            $modelsQuery->where(function ($q) use ($modelsSearch) {
                $q->where('name_ar', 'like', "%{$modelsSearch}%")
                    ->orWhere('name_en', 'like', "%{$modelsSearch}%")
                    ->orWhereHas('make', fn ($mk) => $mk->where('name_ar', 'like', "%{$modelsSearch}%")->orWhere('name_en', 'like', "%{$modelsSearch}%"));
            });
        }

        if ($modelsMakeId > 0) {
            $modelsQuery->where('vehicle_make_id', $modelsMakeId);
        }

        $modelsPaginated = $modelsQuery->paginate($perPage, ['*'], 'models_page')->withQueryString();

        $products = Product::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'sku', 'price', 'sale_price', 'stock_quantity', 'track_stock']);

        $stats = [
            'makes' => VehicleMake::count(),
            'models' => VehicleModel::count(),
            'fitments' => VehicleFitment::count(),
            'verified' => VehicleFitment::where('is_verified', true)->count(),
        ];

        return Inertia::render('Admin/Vehicles/Index', [
            'makes' => $makes,
            'makesPaginated' => $makesPaginated,
            'fitments' => $fitments,
            'modelsPaginated' => $modelsPaginated,
            'products' => $products,
            'stats' => $stats,
            'filters' => [
                'tab' => $tab,
                'per_page' => $perPage,
                'search' => $search,
                'make_id' => $makeId ? (string) $makeId : '',
                'verified' => $verified,
                'makes_search' => $makesSearch,
                'models_search' => $modelsSearch,
                'models_make_id' => $modelsMakeId ? (string) $modelsMakeId : '',
            ],
        ]);
    }

    // ==================== MAKES CRUD ====================

    public function storeMake(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name_ar' => ['required', 'string', 'max:100'],
            'name_en' => ['nullable', 'string', 'max:100'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $slug = Str::slug($validated['name_en'] ?: $validated['name_ar']) ?: ('make-' . Str::random(5));
        $baseSlug = $slug;
        $i = 1;
        while (VehicleMake::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$i}";
            $i++;
        }

        $logoPath = $request->hasFile('logo')
            ? $this->images->storeAsWebp($request->file('logo'), 'vehicles/makes', 400, 400, 85)
            : null;

        VehicleMake::create([
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'slug' => $slug,
            'logo' => $logoPath,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تمت إضافة ماركة السيارة بنجاح.');
    }

    public function updateMake(Request $request, VehicleMake $make): RedirectResponse
    {
        $validated = $request->validate([
            'name_ar' => ['required', 'string', 'max:100'],
            'name_en' => ['nullable', 'string', 'max:100'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $logoPath = $make->logo;
        if ($request->hasFile('logo')) {
            if ($make->logo) {
                Storage::disk('public')->delete($make->logo);
            }
            $logoPath = $this->images->storeAsWebp($request->file('logo'), 'vehicles/makes', 400, 400, 85);
        }

        $make->update([
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'logo' => $logoPath,
            'sort_order' => $validated['sort_order'] ?? $make->sort_order,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تم تحديث بيانات الماركة بنجاح.');
    }

    public function toggleMake(VehicleMake $make): RedirectResponse
    {
        $make->update(['is_active' => ! $make->is_active]);

        return back()->with('success', $make->is_active ? 'تم تفعيل الماركة.' : 'تم تعطيل الماركة.');
    }

    public function destroyMake(VehicleMake $make): RedirectResponse
    {
        if ($make->logo) {
            Storage::disk('public')->delete($make->logo);
        }
        $make->delete();

        return back()->with('success', 'تم حذف الماركة وجميع موديلاتها وباقاتها بنجاح.');
    }

    // ==================== MODELS CRUD ====================

    public function storeModel(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'vehicle_make_id' => ['required', 'integer', 'exists:vehicle_makes,id'],
            'name_ar' => ['required', 'string', 'max:120'],
            'name_en' => ['nullable', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $slug = Str::slug($validated['name_en'] ?: $validated['name_ar']) ?: ('model-' . Str::random(5));

        VehicleModel::firstOrCreate(
            ['vehicle_make_id' => $validated['vehicle_make_id'], 'slug' => $slug],
            [
                'name_ar' => $validated['name_ar'],
                'name_en' => $validated['name_en'] ?? null,
                'sort_order' => $validated['sort_order'] ?? 0,
                'is_active' => $request->boolean('is_active', true),
            ]
        );

        return back()->with('success', 'تمت إضافة اسم السيارة بنجاح.');
    }

    public function updateModel(Request $request, VehicleModel $model): RedirectResponse
    {
        $validated = $request->validate([
            'vehicle_make_id' => ['required', 'integer', 'exists:vehicle_makes,id'],
            'name_ar' => ['required', 'string', 'max:120'],
            'name_en' => ['nullable', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $model->update([
            'vehicle_make_id' => $validated['vehicle_make_id'],
            'name_ar' => $validated['name_ar'],
            'name_en' => $validated['name_en'] ?? null,
            'sort_order' => $validated['sort_order'] ?? $model->sort_order,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تم تحديث بيانات السيارة بنجاح.');
    }

    public function toggleModel(VehicleModel $model): RedirectResponse
    {
        $model->update(['is_active' => ! $model->is_active]);

        return back()->with('success', $model->is_active ? 'تم تفعيل السيارة.' : 'تم تعطيل السيارة.');
    }

    public function destroyModel(VehicleModel $model): RedirectResponse
    {
        $model->delete();

        return back()->with('success', 'تم حذف السيارة وجميع باقاتها بنجاح.');
    }

    // ==================== FITMENTS (BUNDLES) CRUD ====================

    public function storeFitment(Request $request): RedirectResponse
    {
        $validated = $this->validateFitment($request);

        VehicleFitment::create([
            ...$validated,
            'is_verified' => $request->boolean('is_verified', false),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تمت إضافة نسخة السيارة وباقتها بنجاح.');
    }

    public function updateFitment(Request $request, VehicleFitment $fitment): RedirectResponse
    {
        $validated = $this->validateFitment($request);

        $fitment->update([
            ...$validated,
            'is_verified' => $request->boolean('is_verified', false),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تم تحديث باقة السيارة بنجاح.');
    }

    public function toggleVerify(VehicleFitment $fitment): RedirectResponse
    {
        $fitment->update(['is_verified' => ! $fitment->is_verified]);

        return back()->with('success', $fitment->is_verified ? 'تم اعتماد مطابقة الباقة بنجاح.' : 'تم إلغاء اعتماد الباقة.');
    }

    public function destroyFitment(VehicleFitment $fitment): RedirectResponse
    {
        $fitment->delete();

        return back()->with('success', 'تم حذف نسخة السيارة بنجاح.');
    }

    private function validateFitment(Request $request): array
    {
        $data = $request->validate([
            'vehicle_model_id' => ['required', 'integer', 'exists:vehicle_models,id'],
            'year_from' => ['required', 'integer', 'min:1990', 'max:2035'],
            'year_to' => ['required', 'integer', 'gte:year_from', 'max:2035'],
            'engine_label_ar' => ['nullable', 'string', 'max:140'],
            'engine_label_en' => ['nullable', 'string', 'max:140'],
            'trim_label_ar' => ['nullable', 'string', 'max:120'],
            'trim_label_en' => ['nullable', 'string', 'max:120'],
            'oil_product_id' => ['nullable', 'integer', 'exists:products,id'],
            'oil_viscosity' => ['nullable', 'string', 'max:40'],
            'oil_spec' => ['nullable', 'string', 'max:160'],
            'oil_capacity_liters' => ['required', 'numeric', 'min:0.5', 'max:30'],
            'oil_pack_size_liters' => ['required', 'numeric', 'min:0.25', 'max:25'],
            'oil_filter_product_id' => ['nullable', 'integer', 'exists:products,id'],
            'oil_filter_qty' => ['nullable', 'integer', 'min:1', 'max:20'],
            'air_filter_product_id' => ['nullable', 'integer', 'exists:products,id'],
            'air_filter_qty' => ['nullable', 'integer', 'min:1', 'max:20'],
            'cabin_filter_product_id' => ['nullable', 'integer', 'exists:products,id'],
            'cabin_filter_qty' => ['nullable', 'integer', 'min:1', 'max:20'],
            'extra_items' => ['nullable', 'array', 'max:20'],
            'extra_items.*.label_ar' => ['required', 'string', 'max:100'],
            'extra_items.*.label_en' => ['nullable', 'string', 'max:100'],
            'extra_items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'extra_items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'verification_source' => ['nullable', 'string', 'max:200'],
            'is_verified' => ['boolean'],
            'is_active' => ['boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $data['oil_filter_qty'] = max(1, (int) ($data['oil_filter_qty'] ?? 1));
        $data['air_filter_qty'] = max(1, (int) ($data['air_filter_qty'] ?? 1));
        $data['cabin_filter_qty'] = max(1, (int) ($data['cabin_filter_qty'] ?? 1));
        $data['extra_items'] = array_values(array_map(fn ($item) => [
            'label_ar' => trim((string) $item['label_ar']),
            'label_en' => trim((string) ($item['label_en'] ?? '')) ?: null,
            'product_id' => (int) $item['product_id'],
            'quantity' => max(1, (int) $item['quantity']),
        ], $data['extra_items'] ?? []));

        return $data;
    }
}
