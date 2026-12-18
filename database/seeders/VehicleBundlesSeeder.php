<?php

namespace Database\Seeders;

use App\Enums\ProductType;
use App\Models\Category;
use App\Models\Product;
use App\Models\VehicleFitment;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use Illuminate\Database\Seeder;

class VehicleBundlesSeeder extends Seeder
{
    public function run(): void
    {
        $oilCat = Category::firstOrCreate(
            ['slug' => 'synthetic-motor-oils'],
            ['name' => 'زيوت تخليقية بالكامل', 'is_active' => true, 'sort_order' => 1]
        );
        $filterCat = Category::firstOrCreate(
            ['slug' => 'oil-air-filters'],
            ['name' => 'فلاتر الزيت والهواء والمكيف', 'is_active' => true, 'sort_order' => 2]
        );

        // Ensure real SKU-based products exist in catalog
        $oil0w20 = Product::firstOrCreate(
            ['sku' => 'PFX-OIL-0W20-1L'],
            [
                'category_id' => $oilCat->id,
                'type' => ProductType::Simple,
                'name' => 'زيت محرك بتروفكس تخليقي بالكامل 0W-20 (1 لتر)',
                'slug' => 'petrofix-full-synthetic-0w20-1l',
                'short_description' => 'زيت محرك تخليقي بالكامل 0W-20 معتمد API SP / ILSAC GF-6A.',
                'description' => 'زيت محرك تخليقي بالكامل مصمم لمحركات تويوتا ولكزس الحديثة.',
                'price' => 42.00,
                'sale_price' => 38.00,
                'stock_quantity' => 80,
                'track_stock' => true,
                'is_active' => true,
            ]
        );

        $oil5w30 = Product::firstOrCreate(
            ['sku' => 'PFX-OIL-5W30-1L'],
            [
                'category_id' => $oilCat->id,
                'type' => ProductType::Simple,
                'name' => 'زيت محرك بتروفكس تخليقي بالكامل 5W-30 (1 لتر)',
                'slug' => 'petrofix-full-synthetic-5w30-1l',
                'short_description' => 'زيت محرك تخليقي بالكامل 5W-30 لمحركات V6 والمحركات التيربو.',
                'description' => 'حماية فائقة في الأجواء الحارة لمحركات V6 و4 سلندر.',
                'price' => 45.00,
                'sale_price' => 40.00,
                'stock_quantity' => 80,
                'track_stock' => true,
                'is_active' => true,
            ]
        );

        // Toyota 2.5L 4-Cyl Filters
        $toyOilFilter4 = Product::firstOrCreate(
            ['sku' => '90915-YZZN1'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'سيفون زيت تويوتا أصلي 4 سلندر',
                'slug' => 'toyota-oem-oil-filter-90915-yzzn1',
                'price' => 35.00,
                'stock_quantity' => 50,
                'track_stock' => true,
                'is_active' => true,
            ]
        );
        $toyAirFilter4 = Product::firstOrCreate(
            ['sku' => '17801-F0050'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'فلتر هواء محرك تويوتا كامري 4 سلندر أصلي',
                'slug' => 'toyota-camry-air-filter-17801-f0050',
                'price' => 85.00,
                'stock_quantity' => 40,
                'track_stock' => true,
                'is_active' => true,
            ]
        );
        $toyCabinFilter = Product::firstOrCreate(
            ['sku' => '87139-0E040'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'فلتر مكيف تويوتا أصلي',
                'slug' => 'toyota-cabin-filter-87139-0e040',
                'price' => 75.00,
                'stock_quantity' => 45,
                'track_stock' => true,
                'is_active' => true,
            ]
        );

        // Toyota 3.5L V6 Filters (distinct oil filter & air filter, shares cabin filter SKU!)
        $toyOilFilterV6 = Product::firstOrCreate(
            ['sku' => '04152-YZZA1'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'سيفون زيت تويوتا أصلي V6 (3.5L)',
                'slug' => 'toyota-oem-oil-filter-v6-04152-yzza1',
                'price' => 45.00,
                'stock_quantity' => 35,
                'track_stock' => true,
                'is_active' => true,
            ]
        );
        $toyAirFilterV6 = Product::firstOrCreate(
            ['sku' => '17801-0P051'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'فلتر هواء محرك تويوتا كامري V6 أصلي',
                'slug' => 'toyota-camry-v6-air-filter-17801-0p051',
                'price' => 110.00,
                'stock_quantity' => 30,
                'track_stock' => true,
                'is_active' => true,
            ]
        );

        // Hyundai Filters
        $hyuOilFilter = Product::firstOrCreate(
            ['sku' => '26350-2S000'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'سيفون زيت هيونداي سوناتا أصلي',
                'slug' => 'hyundai-sonata-oil-filter-26350-2s000',
                'price' => 38.00,
                'stock_quantity' => 40,
                'track_stock' => true,
                'is_active' => true,
            ]
        );
        $hyuAirFilter = Product::firstOrCreate(
            ['sku' => '28113-L1000'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'فلتر هواء هيونداي سوناتا أصلي',
                'slug' => 'hyundai-sonata-air-filter-28113-l1000',
                'price' => 78.00,
                'stock_quantity' => 35,
                'track_stock' => true,
                'is_active' => true,
            ]
        );
        $hyuCabinFilter = Product::firstOrCreate(
            ['sku' => '97133-L1000'],
            [
                'category_id' => $filterCat->id,
                'type' => ProductType::Simple,
                'name' => 'فلتر مكيف هيونداي سوناتا أصلي',
                'slug' => 'hyundai-sonata-cabin-filter-97133-l1000',
                'price' => 65.00,
                'stock_quantity' => 35,
                'track_stock' => true,
                'is_active' => true,
            ]
        );

        // Makes & Models
        $toyota = VehicleMake::firstOrCreate(
            ['slug' => 'toyota'],
            ['name_ar' => 'تويوتا', 'name_en' => 'Toyota', 'sort_order' => 1, 'is_active' => true]
        );
        $hyundai = VehicleMake::firstOrCreate(
            ['slug' => 'hyundai'],
            ['name_ar' => 'هيونداي', 'name_en' => 'Hyundai', 'sort_order' => 2, 'is_active' => true]
        );

        $camry = VehicleModel::firstOrCreate(
            ['vehicle_make_id' => $toyota->id, 'slug' => 'camry'],
            ['name_ar' => 'كامري', 'name_en' => 'Camry', 'sort_order' => 1, 'is_active' => true]
        );
        $sonata = VehicleModel::firstOrCreate(
            ['vehicle_make_id' => $hyundai->id, 'slug' => 'sonata'],
            ['name_ar' => 'سوناتا', 'name_en' => 'Sonata', 'sort_order' => 1, 'is_active' => true]
        );

        // Acceptance Scenario: Toyota Camry 2018-2024 with TWO distinct engines in the same year!
        VehicleFitment::updateOrCreate(
            [
                'vehicle_model_id' => $camry->id,
                'year_from' => 2018,
                'year_to' => 2024,
                'engine_label_ar' => '2.5L — 4 سلندر',
            ],
            [
                'engine_label_en' => '2.5L 4-Cylinder',
                'trim_label_ar' => 'LE / GLE',
                'trim_label_en' => 'LE / GLE',
                'oil_product_id' => $oil0w20->id,
                'oil_viscosity' => '0W-20',
                'oil_spec' => 'API SP / ILSAC GF-6A',
                'oil_capacity_liters' => 4.30, // ceil(4.3 / 1.0) = 5 bottles
                'oil_pack_size_liters' => 1.00,
                'oil_filter_product_id' => $toyOilFilter4->id,
                'air_filter_product_id' => $toyAirFilter4->id,
                'cabin_filter_product_id' => $toyCabinFilter->id,
                'verification_source' => 'دليل المالك وكتالوج تويوتا الرسمي',
                'is_verified' => true,
                'is_active' => true,
            ]
        );

        VehicleFitment::updateOrCreate(
            [
                'vehicle_model_id' => $camry->id,
                'year_from' => 2018,
                'year_to' => 2024,
                'engine_label_ar' => '3.5L — V6 (6 سلندر)',
            ],
            [
                'engine_label_en' => '3.5L V6',
                'trim_label_ar' => 'Grande / SE V6',
                'trim_label_en' => 'Grande / SE V6',
                'oil_product_id' => $oil5w30->id,
                'oil_viscosity' => '5W-30',
                'oil_spec' => 'API SP / ILSAC GF-6A',
                'oil_capacity_liters' => 5.40, // ceil(5.4 / 1.0) = 6 bottles
                'oil_pack_size_liters' => 1.00,
                'oil_filter_product_id' => $toyOilFilterV6->id,
                'air_filter_product_id' => $toyAirFilterV6->id,
                'cabin_filter_product_id' => $toyCabinFilter->id, // Shared SKU across engines!
                'verification_source' => 'دليل المالك وكتالوج تويوتا الرسمي',
                'is_verified' => true,
                'is_active' => true,
            ]
        );

        // Hyundai Sonata 2020-2024 (Single engine — displays bundle directly without extra question)
        VehicleFitment::updateOrCreate(
            [
                'vehicle_model_id' => $sonata->id,
                'year_from' => 2020,
                'year_to' => 2024,
                'engine_label_ar' => '2.5L — 4 سلندر',
            ],
            [
                'engine_label_en' => '2.5L 4-Cylinder',
                'oil_product_id' => $oil5w30->id,
                'oil_viscosity' => '5W-30',
                'oil_spec' => 'API SP / ILSAC GF-6A',
                'oil_capacity_liters' => 4.80, // ceil(4.8 / 1.0) = 5 bottles
                'oil_pack_size_liters' => 1.00,
                'oil_filter_product_id' => $hyuOilFilter->id,
                'air_filter_product_id' => $hyuAirFilter->id,
                'cabin_filter_product_id' => $hyuCabinFilter->id,
                'verification_source' => 'دليل صيانة هيونداي ومطابقة بتروفكس',
                'is_verified' => true,
                'is_active' => true,
            ]
        );
    }
}
