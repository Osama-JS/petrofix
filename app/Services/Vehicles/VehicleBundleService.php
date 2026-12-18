<?php

namespace App\Services\Vehicles;

use App\Models\Product;
use App\Models\VehicleFitment;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use App\Services\Catalog\CartService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class VehicleBundleService
{
    public function __construct(
        private readonly CartService $cartService
    ) {
    }

    /**
     * Build complete verified bundle payload with live prices, SKU, oil bottle calculation, and stock availability.
     */
    public function buildBundlePayload(VehicleFitment $fitment, ?int $selectedYear = null): array
    {
        $fitment->loadMissing([
            'model.make',
            'oilProduct.images',
            'oilFilterProduct.images',
            'airFilterProduct.images',
            'cabinFilterProduct.images',
        ]);

        $bottlesCount = $fitment->oilBottlesCount();
        $capacity = (float) $fitment->oil_capacity_liters;
        $packSize = (float) $fitment->oil_pack_size_liters;

        $componentDefs = [
            [
                'role' => 'engine_oil',
                'role_label_ar' => 'زيت المحرك',
                'role_label_en' => 'Engine Oil',
                'product' => $fitment->oilProduct,
                'required_qty' => $bottlesCount,
                'required' => true,
            ],
            [
                'role' => 'oil_filter',
                'role_label_ar' => 'سيفون الزيت (فلتر الزيت)',
                'role_label_en' => 'Oil Filter',
                'product' => $fitment->oilFilterProduct,
                'required_qty' => max(1, (int) ($fitment->oil_filter_qty ?: 1)),
                'required' => true,
            ],
            [
                'role' => 'air_filter',
                'role_label_ar' => 'فلتر هواء المحرك',
                'role_label_en' => 'Engine Air Filter',
                'product' => $fitment->airFilterProduct,
                'required_qty' => max(1, (int) ($fitment->air_filter_qty ?: 1)),
                'required' => true,
            ],
            [
                'role' => 'cabin_filter',
                'role_label_ar' => 'فلتر المكيف',
                'role_label_en' => 'Cabin Air Filter',
                'product' => $fitment->cabinFilterProduct,
                'required_qty' => max(1, (int) ($fitment->cabin_filter_qty ?: 1)),
                'required' => true,
            ],
        ];

        // Append admin-defined dynamic extra bundle items (spark plugs, ATF, coolant, brake pads, etc.)
        $rawExtras = is_array($fitment->extra_items) ? $fitment->extra_items : [];
        if (count($rawExtras) > 0) {
            $extraIds = collect($rawExtras)
                ->pluck('product_id')
                ->filter()
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values();

            $extraProducts = $extraIds->isNotEmpty()
                ? Product::with('images')->whereIn('id', $extraIds)->get()->keyBy('id')
                : collect();

            foreach ($rawExtras as $idx => $extra) {
                $pid = (int) ($extra['product_id'] ?? 0);
                if ($pid <= 0) {
                    continue;
                }
                $labelAr = trim((string) ($extra['label_ar'] ?? '')) ?: 'منتج إضافي';
                $labelEn = trim((string) ($extra['label_en'] ?? '')) ?: $labelAr;
                $componentDefs[] = [
                    'role' => 'extra_' . ($idx + 1),
                    'role_label_ar' => $labelAr,
                    'role_label_en' => $labelEn,
                    'product' => $extraProducts->get($pid),
                    'required_qty' => max(1, (int) ($extra['quantity'] ?? 1)),
                    'required' => true,
                ];
            }
        }

        $items = [];
        $missingComponents = [];
        $outOfStockItems = [];
        $bundleTotal = 0.0;

        foreach ($componentDefs as $def) {
            /** @var Product|null $product */
            $product = $def['product'];
            if (! $product || ! $product->is_active) {
                $missingComponents[] = $def['role_label_ar'];
                continue;
            }

            $unitPrice = (float) ($product->sale_price ?? $product->price);
            $qty = (int) $def['required_qty'];
            $lineTotal = round($unitPrice * $qty, 2);
            $availableStock = $product->track_stock ? (int) $product->stock_quantity : 9999;
            $hasEnoughStock = ! $product->track_stock || $availableStock >= $qty;

            if (! $hasEnoughStock) {
                $outOfStockItems[] = [
                    'role' => $def['role'],
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'required_qty' => $qty,
                    'available_stock' => $availableStock,
                ];
            }

            $bundleTotal = round($bundleTotal + $lineTotal, 2);

            $items[] = [
                'role' => $def['role'],
                'role_label_ar' => $def['role_label_ar'],
                'role_label_en' => $def['role_label_en'],
                'product_id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'sku' => $product->sku,
                'image' => $product->images->first()?->path,
                'unit_price' => $unitPrice,
                'required_qty' => $qty,
                'line_total' => $lineTotal,
                'track_stock' => (bool) $product->track_stock,
                'available_stock' => $availableStock,
                'in_stock' => $hasEnoughStock,
            ];
        }

        $isVerifiedAndComplete = (bool) $fitment->is_verified
            && (bool) $fitment->is_active
            && count($missingComponents) === 0;

        $isPurchasable = $isVerifiedAndComplete && count($outOfStockItems) === 0;

        return [
            'id' => $fitment->id,
            'vehicle_label_ar' => $fitment->displayLabel($selectedYear, false),
            'vehicle_label_en' => $fitment->displayLabel($selectedYear, true),
            'make_ar' => $fitment->model?->make?->name_ar,
            'make_en' => $fitment->model?->make?->name_en,
            'model_ar' => $fitment->model?->name_ar,
            'model_en' => $fitment->model?->name_en,
            'selected_year' => $selectedYear ?? $fitment->year_to,
            'year_from' => $fitment->year_from,
            'year_to' => $fitment->year_to,
            'engine_label_ar' => $fitment->engine_label_ar,
            'engine_label_en' => $fitment->engine_label_en,
            'trim_label_ar' => $fitment->trim_label_ar,
            'trim_label_en' => $fitment->trim_label_en,
            'oil_viscosity' => $fitment->oil_viscosity,
            'oil_spec' => $fitment->oil_spec,
            'oil_capacity_liters' => $capacity,
            'oil_pack_size_liters' => $packSize,
            'oil_bottles_count' => $bottlesCount,
            'verification_source' => $fitment->verification_source,
            'is_verified' => (bool) $fitment->is_verified,
            'is_complete' => count($missingComponents) === 0,
            'is_ready' => $isVerifiedAndComplete,
            'is_purchasable' => $isPurchasable,
            'missing_components' => $missingComponents,
            'out_of_stock_items' => $outOfStockItems,
            'items' => $items,
            'bundle_total' => $bundleTotal,
        ];
    }

    /**
     * Atomically validate every component's required stock and add the entire vehicle bundle to cart.
     */
    public function addBundleToCart(Request $request, VehicleFitment $fitment, ?int $selectedYear = null): array
    {
        $bundle = $this->buildBundlePayload($fitment, $selectedYear);

        if (! $bundle['is_ready']) {
            throw new RuntimeException('تواصل معنا لتأكيد الباقة المناسبة لسيارتك.');
        }

        if (! $bundle['is_purchasable']) {
            $firstShort = $bundle['out_of_stock_items'][0] ?? null;
            if ($firstShort) {
                throw new RuntimeException(
                    "الباقة غير متاحة للشراء حالياً: المنتج ({$firstShort['name']}) يتطلب {$firstShort['required_qty']} والمتوفر {$firstShort['available_stock']} فقط."
                );
            }
            throw new RuntimeException('الباقة غير متاحة للشراء حالياً لعدم توفر كامل مكوناتها في المخزون.');
        }

        return DB::transaction(function () use ($request, $bundle) {
            $cart = $this->cartService->getOrCreateCart($request);

            foreach ($bundle['items'] as $item) {
                /** @var Product|null $product */
                $product = Product::where('is_active', true)->lockForUpdate()->find($item['product_id']);
                if (! $product) {
                    throw new RuntimeException("أحد مكونات الباقة ({$item['name']}) غير متاح حالياً.");
                }

                $existing = $cart->items()
                    ->where('product_id', $product->id)
                    ->whereNull('product_variant_id')
                    ->first();

                $newQty = ($existing ? (int) $existing->quantity : 0) + (int) $item['required_qty'];

                if ($product->track_stock && (int) $product->stock_quantity < $newQty) {
                    throw new RuntimeException(
                        "الكمية المطلوبة من ({$product->name}) هي {$newQty} والمتوفر في المخزون {$product->stock_quantity} فقط."
                    );
                }

                $meta = [
                    'vehicle_fitment_id' => $bundle['id'],
                    'vehicle_label' => $bundle['vehicle_label_ar'],
                    'vehicle_label_en' => $bundle['vehicle_label_en'],
                    'bundle_role' => $item['role'],
                    'bundle_role_label' => $item['role_label_ar'],
                    'oil_capacity_liters' => $item['role'] === 'engine_oil' ? $bundle['oil_capacity_liters'] : null,
                    'oil_pack_size_liters' => $item['role'] === 'engine_oil' ? $bundle['oil_pack_size_liters'] : null,
                ];

                if ($existing) {
                    $existing->update([
                        'quantity' => $newQty,
                        'unit_price' => $item['unit_price'],
                        'bundle_meta' => $meta,
                    ]);
                } else {
                    $cart->items()->create([
                        'product_id' => $product->id,
                        'product_variant_id' => null,
                        'quantity' => (int) $item['required_qty'],
                        'unit_price' => $item['unit_price'],
                        'bundle_meta' => $meta,
                    ]);
                }
            }

            return $bundle;
        });
    }

    /**
     * Intelligently parse a free-text Arabic/English vehicle description into tree selections:
     * Make -> Model -> Year -> Engine/Trim Fitment.
     * If any level is missing or ambiguous, stops cleanly at the last matched branch.
     */
    public function parseDescription(string $rawQuery): array
    {
        $normalized = $this->normalizeText($rawQuery);
        if ($normalized === '') {
            return [
                'make_id' => null,
                'model_id' => null,
                'year' => null,
                'fitment_id' => null,
                'stopped_at' => 'none',
                'message_ar' => 'يرجى كتابة وصف مختصر لسيارتك مثل: كامري 2022 6 سلندر.',
                'message_en' => 'Please enter a brief vehicle description, e.g. Camry 2022 V6.',
            ];
        }

        $makes = VehicleMake::where('is_active', true)
            ->with(['models' => fn ($q) => $q->where('is_active', true)])
            ->get();

        // Colloquial Saudi/GCC Arabic & English brand aliases
        $makeAliases = [
            'toyota' => ['تويوتا', 'تيوتا', 'toyota'],
            'lexus' => ['لكزس', 'لكسز', 'لكسس', 'lexus'],
            'nissan' => ['نيسان', 'نيسـان', 'nissan'],
            'infiniti' => ['انفينيتي', 'انفنتي', 'infiniti'],
            'honda' => ['هوندا', 'honda'],
            'mazda' => ['مازدا', 'mazda'],
            'mitsubishi' => ['ميتسوبيشي', 'متسوبيشي', 'مستوبيشي', 'mitsubishi'],
            'subaru' => ['سوبارو', 'subaru'],
            'suzuki' => ['سوزوكي', 'سزوكي', 'suzuki'],
            'isuzu' => ['ايسوزو', 'اسوزو', 'isuzu'],
            'hyundai' => ['هيونداي', 'هونداي', 'هيوندا', 'hyundai'],
            'kia' => ['كيا', 'kia'],
            'genesis' => ['جينيسيس', 'جنسس', 'جينسس', 'genesis'],
            'ford' => ['فورد', 'ford'],
            'chevrolet' => ['شيفروليه', 'شفروليه', 'شيفروليت', 'شفر', 'شفروليت', 'chevrolet', 'chevy'],
            'gmc' => ['جي ام سي', 'جمس', 'جيمس', 'gmc'],
            'cadillac' => ['كاديلاك', 'كدلك', 'كادلك', 'cadillac'],
            'jeep' => ['جيب', 'jeep'],
            'dodge' => ['دودج', 'دوج', 'dodge'],
            'ram' => ['رام', 'ram'],
            'chrysler' => ['كرايسلر', 'كرايزلر', 'chrysler'],
            'lincoln' => ['لينكولن', 'لنكولن', 'لنكن', 'lincoln'],
            'mercedes' => ['مرسيدس', 'مرسدس', 'بنز', 'mercedes', 'benz'],
            'bmw' => ['بي ام دبليو', 'بي ام', 'bmw'],
            'audi' => ['اودي', 'audi'],
            'volkswagen' => ['فولكس واجن', 'فولكس فاجن', 'فولكس', 'فوكس واجن', 'volkswagen', 'vw'],
            'porsche' => ['بورشه', 'بورش', 'porsche'],
            'landrover' => ['لاند روفر', 'لاندروفر', 'رنج روفر', 'رنج', 'land rover', 'landrover', 'range rover'],
            'jaguar' => ['جاكوار', 'جاغوار', 'جاقوار', 'jaguar'],
            'volvo' => ['فولفو', 'volvo'],
            'peugeot' => ['بيجو', 'peugeot'],
            'renault' => ['رينو', 'renault'],
            'mini' => ['ميني كوبر', 'ميني', 'mini'],
            'fiat' => ['فيات', 'fiat'],
            'alfaromeo' => ['الفا روميو', 'الفا', 'alfa romeo', 'alfaromeo'],
            'skoda' => ['سكودا', 'skoda'],
            'changan' => ['شانجان', 'شنقان', 'changan'],
            'geely' => ['جيلي', 'geely'],
            'mg' => ['ام جي', 'mg'],
            'haval' => ['هافال', 'هفال', 'haval'],
            'chery' => ['شيري', 'chery'],
            'jetour' => ['جيتور', 'جتور', 'jetour'],
            'gac' => ['جي ايه سي', 'جاك', 'gac'],
            'byd' => ['بي واي دي', 'byd'],
        ];

        $modelAliases = [
            'land-cruiser' => ['لاندكروزر', 'لاند كروزر', 'لاند', 'شاص', 'ربع', 'land cruiser', 'landcruiser'],
            'hilux' => ['هايلوكس', 'هايلكس', 'هيلكس', 'hilux'],
            'rav4' => ['راف فور', 'راف4', 'راف 4', 'rav4', 'rav 4'],
            'fortuner' => ['فورتشنر', 'فورتشينر', 'fortuner'],
            'camry' => ['كامري', 'camry'],
            'corolla' => ['كورولا', 'كرولا', 'corolla'],
            'yaris' => ['يارس', 'ياريس', 'yaris'],
            'prado' => ['برادو', 'prado'],
            'patrol' => ['باترول', 'بطل الدروب', 'فتك', 'patrol'],
            'altima' => ['التيما', 'altima'],
            'sunny' => ['صني', 'سني', 'sunny'],
            'x-trail' => ['اكس تريل', 'اكستريل', 'xtrail', 'x-trail', 'x trail'],
            'sonata' => ['سوناتا', 'سناتا', 'sonata'],
            'elantra' => ['النترا', 'النتر', 'elantra'],
            'accent' => ['اكسنت', 'accent'],
            'tucson' => ['توسان', 'tucson'],
            'azera' => ['ازيرا', 'azera'],
            'palisade' => ['باليسيد', 'باليسايد', 'palisade'],
            'santa-fe' => ['سانتافي', 'سنتافي', 'سانتا في', 'santafe', 'santa fe'],
            'yukon' => ['يوكن', 'يوكون', 'yukon'],
            'tahoe' => ['تاهو', 'tahoe'],
            'suburban' => ['سوبربان', 'سبربان', 'suburban'],
            'silverado' => ['سيلفرادو', 'سلفرادو', 'silverado'],
            'sierra' => ['سييرا', 'سيرا', 'sierra'],
            'escalade' => ['اسكاليد', 'اسكليد', 'escalade'],
            'grand-cherokee' => ['جراند شيروكي', 'قراند شيروكي', 'شيروكي', 'grand cherokee', 'cherokee'],
            'wrangler' => ['رانجلر', 'رانقلر', 'wrangler'],
            'charger' => ['تشارجر', 'شارجر', 'charger'],
            'challenger' => ['تشالنجر', 'شالنجر', 'challenger'],
            'durango' => ['دورانجو', 'دورانقو', 'durango'],
            'taurus' => ['تورس', 'توروس', 'taurus'],
            'territory' => ['تيريتوري', 'تيرتوري', 'territory'],
            'expedition' => ['اكسبيديشن', 'اكسبدشن', 'expedition'],
            'explorer' => ['اكسبلورر', 'اكسبلور', 'explorer'],
            'f-150' => ['اف 150', 'f150', 'f-150', 'رابتر', 'raptor'],
            'mustang' => ['موستانج', 'موستنج', 'موستنق', 'mustang'],
            'bronco' => ['برونكو', 'bronco'],
            'accord' => ['اكورد', 'accord'],
            'civic' => ['سيفيك', 'سيفك', 'civic'],
            'range-rover' => ['رنج روفر', 'رنج', 'range rover'],
            'range-rover-sport' => ['رنج روفر سبورت', 'رنج سبورت', 'range rover sport'],
            'defender' => ['ديفندر', 'دفندر', 'defender'],
            'cayenne' => ['كايين', 'كايان', 'cayenne'],
            'monjaro' => ['مونجارو', 'منجارو', 'monjaro'],
            'coolray' => ['كولراي', 'كول راي', 'coolray'],
            'd-max' => ['ديماكس', 'دي ماكس', 'dmax', 'd-max'],
        ];

        // 1. Try matching Make directly
        /** @var VehicleMake|null $matchedMake */
        $matchedMake = null;
        $bestMakeLen = 0;

        foreach ($makes as $make) {
            $candidates = array_merge(
                [$make->name_ar, $make->name_en, $make->slug],
                $makeAliases[$make->slug] ?? []
            );
            foreach ($candidates as $cand) {
                $normCand = $this->normalizeText((string) $cand);
                if ($normCand !== '' && $this->containsToken($normalized, $normCand) && mb_strlen($normCand) > $bestMakeLen) {
                    $bestMakeLen = mb_strlen($normCand);
                    $matchedMake = $make;
                }
            }
        }

        // 2. Match Model (within matchedMake, or globally if user omitted Make like "كامري 2022")
        /** @var VehicleModel|null $matchedModel */
        $matchedModel = null;
        $bestModelLen = 0;
        $modelsPool = $matchedMake
            ? $matchedMake->models
            : $makes->flatMap(fn (VehicleMake $mk) => $mk->models->each(fn ($m) => $m->setRelation('make', $mk)));

        foreach ($modelsPool as $model) {
            $candidates = array_merge(
                [$model->name_ar, $model->name_en, str_replace('-', ' ', (string) $model->slug)],
                $modelAliases[$model->slug] ?? []
            );
            foreach ($candidates as $cand) {
                $normCand = $this->normalizeText((string) $cand);
                if ($normCand !== '' && $this->containsToken($normalized, $normCand) && mb_strlen($normCand) > $bestModelLen) {
                    $bestModelLen = mb_strlen($normCand);
                    $matchedModel = $model;
                }
            }
        }

        // Infer Make from Model if Make wasn't explicitly typed
        if (! $matchedMake && $matchedModel) {
            $matchedMake = $makes->firstWhere('id', $matchedModel->vehicle_make_id);
        }

        if (! $matchedMake) {
            return [
                'make_id' => null,
                'model_id' => null,
                'year' => null,
                'fitment_id' => null,
                'stopped_at' => 'none',
                'message_ar' => 'لم نتمكن من التعرف على ماركة أو نوع السيارة من الوصف. جرّب كتابة مثل: تويوتا كامري 2022 أو جمس يوكن 2023.',
                'message_en' => 'Could not identify the vehicle brand or model. Try something like: Toyota Camry 2022.',
            ];
        }

        if (! $matchedModel) {
            return [
                'make_id' => $matchedMake->id,
                'model_id' => null,
                'year' => null,
                'fitment_id' => null,
                'stopped_at' => 'make',
                'message_ar' => "تم تحديد الماركة ({$matchedMake->name_ar}) — اختر نوع السيارة من الفروع الظاهرة.",
                'message_en' => "Brand selected ({$matchedMake->name_en}) — please choose your model from the tree.",
            ];
        }

        // 3. Extract Year & verify against available fitment years for this model
        $fitmentsForModel = VehicleFitment::where('vehicle_model_id', $matchedModel->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get();

        $availableYears = [];
        foreach ($fitmentsForModel as $f) {
            $from = max(1990, min(2035, (int) $f->year_from));
            $to = max($from, min(2035, (int) $f->year_to));
            for ($y = $from; $y <= $to; $y++) {
                $availableYears[$y] = $y;
            }
        }

        $extractedYear = null;
        if (preg_match('/\b(199\d|20[0-3]\d)\b/', $normalized, $m)) {
            $extractedYear = (int) $m[1];
        } elseif (preg_match('/(?:موديل|م)\s*(\d{2})\b/u', $normalized, $m)) {
            $two = (int) $m[1];
            $extractedYear = $two >= 90 ? 1900 + $two : 2000 + $two;
        }

        if (! $extractedYear || ! isset($availableYears[$extractedYear])) {
            $reasonAr = $extractedYear
                ? "تم تحديد ({$matchedMake->name_ar} {$matchedModel->name_ar})، لكن سنة {$extractedYear} غير متوفرة — اختر السنة المناسبة من الشجرة."
                : "تم تحديد ({$matchedMake->name_ar} {$matchedModel->name_ar}) — اختر سنة الموديل من الشجرة.";
            $reasonEn = "Selected ({$matchedMake->name_en} {$matchedModel->name_en}) — please pick the model year from the tree.";

            return [
                'make_id' => $matchedMake->id,
                'model_id' => $matchedModel->id,
                'year' => null,
                'fitment_id' => null,
                'stopped_at' => 'model',
                'message_ar' => $reasonAr,
                'message_en' => $reasonEn,
            ];
        }

        // 4. Match Engine / Trim Fitment for (model, year)
        $yearFitments = $fitmentsForModel
            ->filter(fn (VehicleFitment $f) => (int) $f->year_from <= $extractedYear && (int) $f->year_to >= $extractedYear)
            ->values();

        if ($yearFitments->count() === 1) {
            $only = $yearFitments->first();
            return [
                'make_id' => $matchedMake->id,
                'model_id' => $matchedModel->id,
                'year' => $extractedYear,
                'fitment_id' => $only->id,
                'stopped_at' => 'complete',
                'message_ar' => "تم تحديد سيارتك بالكامل: {$matchedMake->name_ar} {$matchedModel->name_ar} {$extractedYear} وعرض باقتها المعتمدة.",
                'message_en' => "Matched your vehicle: {$matchedMake->name_en} {$matchedModel->name_en} {$extractedYear}.",
            ];
        }

        // Multiple engines/trims for this year -> score each fitment against user description
        $scores = [];
        foreach ($yearFitments as $f) {
            $scores[$f->id] = $this->scoreFitmentMatch($normalized, $f);
        }
        arsort($scores);
        $ids = array_keys($scores);
        $topId = $ids[0] ?? null;
        $topScore = $topId ? $scores[$topId] : 0;
        $secondScore = isset($ids[1]) ? $scores[$ids[1]] : 0;

        if ($topId && $topScore > 0 && $topScore > $secondScore) {
            $matchedFitment = $yearFitments->firstWhere('id', $topId);
            return [
                'make_id' => $matchedMake->id,
                'model_id' => $matchedModel->id,
                'year' => $extractedYear,
                'fitment_id' => $matchedFitment->id,
                'stopped_at' => 'complete',
                'message_ar' => "تم تحديد سيارتك بالكامل: {$matchedMake->name_ar} {$matchedModel->name_ar} {$extractedYear} ({$matchedFitment->engine_label_ar}).",
                'message_en' => "Matched your vehicle: {$matchedMake->name_en} {$matchedModel->name_en} {$extractedYear}.",
            ];
        }

        // Ambiguous or unmentioned engine/trim -> stop cleanly at Year so user taps the exact engine branch
        return [
            'make_id' => $matchedMake->id,
            'model_id' => $matchedModel->id,
            'year' => $extractedYear,
            'fitment_id' => null,
            'stopped_at' => 'year',
            'message_ar' => "تم الوصول إلى ({$matchedMake->name_ar} {$matchedModel->name_ar} {$extractedYear}) — اختر المحرك أو الفئة المناسبة من الشجرة.",
            'message_en' => "Reached {$matchedMake->name_en} {$matchedModel->name_en} {$extractedYear} — please select your engine/trim from the tree.",
        ];
    }

    private function scoreFitmentMatch(string $normQuery, VehicleFitment $f): int
    {
        $score = 0;
        $label = $this->normalizeText(implode(' ', array_filter([
            $f->engine_label_ar,
            $f->engine_label_en,
            $f->trim_label_ar,
            $f->trim_label_en,
        ])));

        // Engine displacement match (e.g. 2.5, 3.5, 5.3, 6.2, 1.5, 2.0)
        if (preg_match_all('/\b(\d\.\d)\b/', $label, $lm)) {
            foreach ($lm[1] as $disp) {
                if (str_contains($normQuery, $disp)) {
                    $score += 6;
                }
            }
        }

        // Cylinder count patterns
        $cylGroups = [
            ['label' => ['v6', '6 سلندر', '6-cyl'], 'query' => ['v6', '6 سلندر', '6سلندر', 'سته سلندر', 'سته', 'ست سلندر']],
            ['label' => ['v8', '8 سلندر', '8-cyl'], 'query' => ['v8', '8 سلندر', '8سلندر', 'ثمانيه سلندر', 'ثمانيه', 'ثمان سلندر']],
            ['label' => ['4 سلندر', '4-cyl', '4-cylinder', 'i4'], 'query' => ['4 سلندر', '4سلندر', 'اربعه سلندر', 'اربعه', 'اربع سلندر', 'i4']],
            ['label' => ['3 سلندر', '3-cyl'], 'query' => ['3 سلندر', '3سلندر', 'ثلاثه سلندر']],
            ['label' => ['i6', '6 سلندر'], 'query' => ['6 سلندر', 'i6', 'سته']],
        ];
        foreach ($cylGroups as $grp) {
            $inLabel = false;
            foreach ($grp['label'] as $tk) {
                if (str_contains($label, $this->normalizeText($tk))) {
                    $inLabel = true;
                    break;
                }
            }
            if ($inLabel) {
                foreach ($grp['query'] as $qtk) {
                    if (str_contains($normQuery, $this->normalizeText($qtk))) {
                        $score += 5;
                        break;
                    }
                }
            }
        }

        // Induction / fuel / performance keywords
        $featureGroups = [
            ['هايبرد', 'هجين', 'hybrid', 'hev', 'dm-i'],
            ['ديزل', 'diesel'],
            ['تيربو', 'turbo', 'ecoboost', 'tsi', 'tfsi'],
            ['سوبر تشارج', 'سوبرتشارج', 'supercharged', 'trx', 'svr'],
            ['دينالي', 'denali'],
            ['قراندي', 'جراندي', 'grande'],
            ['سبورت', 'sport', 'n-line', 'gt', 'st', 'amg', 'm sport', 'f-sport'],
            ['بلاتينيوم', 'platinum'],
            ['رابتر', 'raptor'],
            ['هيمي', 'hemi', 'r/t', 'rt', 'srt', 'scat'],
            ['كاليجرافي', 'calligraphy'],
        ];
        foreach ($featureGroups as $synonyms) {
            $inLabel = false;
            foreach ($synonyms as $syn) {
                if (str_contains($label, $this->normalizeText($syn))) {
                    $inLabel = true;
                    break;
                }
            }
            if ($inLabel) {
                foreach ($synonyms as $syn) {
                    if (str_contains($normQuery, $this->normalizeText($syn))) {
                        $score += 5;
                        break;
                    }
                }
            }
        }

        // Direct trim token overlap (words >= 2 chars)
        $trimText = $this->normalizeText(implode(' ', array_filter([$f->trim_label_ar, $f->trim_label_en])));
        foreach (preg_split('/[\s\/\-]+/u', $trimText) ?: [] as $tok) {
            if (mb_strlen($tok) >= 2 && $this->containsToken($normQuery, $tok)) {
                $score += 3;
            }
        }

        return $score;
    }

    private function normalizeText(string $text): string
    {
        // Convert Arabic-Indic & Persian digits to Western digits
        $arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        $westernDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
        $text = str_replace($arabicDigits, $westernDigits, $text);

        // Strip Arabic diacritics & tatweel
        $text = preg_replace('/[\x{064B}-\x{065F}\x{0670}\x{0640}]/u', '', $text) ?? $text;

        // Normalize Arabic letter variants
        $text = str_replace(['أ', 'إ', 'آ'], 'ا', $text);
        $text = str_replace('ى', 'ي', $text);
        $text = str_replace('ة', 'ه', $text);

        $text = mb_strtolower(trim($text), 'UTF-8');
        $text = preg_replace('/[^\p{L}\p{N}\.\-\/]+/u', ' ', $text) ?? $text;

        return trim(preg_replace('/\s+/u', ' ', $text) ?? $text);
    }

    private function containsToken(string $haystack, string $needle): bool
    {
        if ($needle === '') {
            return false;
        }
        // For short 2-3 char ASCII tokens like "mg", "es", "is", "rx", "k5", "t2", enforce word boundaries
        if (preg_match('/^[a-z0-9]{1,3}$/', $needle)) {
            return (bool) preg_match('/(?:^|\s)' . preg_quote($needle, '/') . '(?:$|\s)/u', $haystack);
        }

        return str_contains($haystack, $needle);
    }
}
