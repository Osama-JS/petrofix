<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\VehicleFitment;
use App\Models\VehicleMake;
use App\Services\Catalog\CartService;
use App\Services\Vehicles\VehicleBundleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class VehicleFinderController extends Controller
{
    public function __construct(
        private readonly VehicleBundleService $bundles,
        private readonly CartService $cartService
    ) {
    }

    public function index(): Response
    {
        $makes = VehicleMake::where('is_active', true)
            ->with(['models' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order')->orderBy('name_ar')])
            ->orderBy('sort_order')
            ->orderBy('name_ar')
            ->get(['id', 'name_ar', 'name_en', 'slug', 'logo']);

        return Inertia::render('Storefront/VehicleFinder', [
            'makes' => $makes,
        ]);
    }

    /**
     * Return all available model years for a selected vehicle model (cascading selector).
     */
    public function years(Request $request): JsonResponse
    {
        $modelId = $request->integer('model_id');
        if (! $modelId) {
            return response()->json(['years' => []]);
        }

        $fitments = VehicleFitment::where('vehicle_model_id', $modelId)
            ->where('is_active', true)
            ->get(['year_from', 'year_to']);

        $years = [];
        foreach ($fitments as $f) {
            $from = max(1990, min(2035, (int) $f->year_from));
            $to = max($from, min(2035, (int) $f->year_to));
            for ($y = $from; $y <= $to; $y++) {
                $years[$y] = $y;
            }
        }

        rsort($years);

        return response()->json(['years' => array_values($years)]);
    }

    /**
     * Return all matching fitments/bundles for a selected (model_id, year).
     * If multiple engines/trims match, returns all of them so the user picks the exact variant.
     */
    public function fitments(Request $request): JsonResponse
    {
        $modelId = $request->integer('model_id');
        $year = $request->integer('year');

        if (! $modelId || ! $year) {
            return response()->json(['fitments' => []]);
        }

        $rows = VehicleFitment::where('vehicle_model_id', $modelId)
            ->where('is_active', true)
            ->where('year_from', '<=', $year)
            ->where('year_to', '>=', $year)
            ->with([
                'model.make',
                'oilProduct.images',
                'oilFilterProduct.images',
                'airFilterProduct.images',
                'cabinFilterProduct.images',
            ])
            ->orderBy('id')
            ->get();

        $payloads = $rows->map(fn (VehicleFitment $f) => $this->bundles->buildBundlePayload($f, $year))->values();

        return response()->json([
            'fitments' => $payloads,
            'requires_engine_selection' => $payloads->count() > 1,
        ]);
    }

    /**
     * Parse a free-text Arabic/English car description and return step-by-step tree targets.
     */
    public function parseDescription(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'description' => ['required', 'string', 'max:240'],
        ], [
            'description.required' => 'يرجى كتابة وصف مختصر لسيارتك.',
        ]);

        return response()->json(
            $this->bundles->parseDescription($validated['description'])
        );
    }

    /**
     * Add all components of a verified, in-stock vehicle service bundle to the cart in one click.
     */
    public function addBundleToCart(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fitment_id' => ['required', 'integer', 'exists:vehicle_fitments,id'],
            'year' => ['nullable', 'integer', 'min:1990', 'max:2035'],
        ]);

        $fitment = VehicleFitment::where('is_active', true)->findOrFail($validated['fitment_id']);

        try {
            $bundle = $this->bundles->addBundleToCart($request, $fitment, $validated['year'] ?? null);
            $cart = $this->cartService->getOrCreateCart($request);
            $summary = $this->cartService->summary($cart);

            $cartItemsMap = [];
            foreach ($summary['items'] as $ci) {
                $pid = (string) $ci->product_id;
                $cartItemsMap[$pid] = [
                    'item_id' => $ci->id,
                    'quantity' => (int) $ci->quantity,
                ];
            }

            return response()->json([
                'success' => true,
                'message' => app()->getLocale() === 'en'
                    ? "Complete service bundle for {$bundle['vehicle_label_en']} added to your cart."
                    : "تمت إضافة باقة صيانة ({$bundle['vehicle_label_ar']}) كاملة إلى سلة المشتريات بنجاح.",
                'cartCount' => (int) $summary['items_count'],
                'cartItemsMap' => $cartItemsMap,
            ]);
        } catch (RuntimeException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }
}
