<?php

namespace Database\Seeders;

use App\Enums\BannerPosition;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Models\AboutSection;
use App\Models\Attribute;
use App\Models\AttributeValue;
use App\Models\Banner;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class MotorOilStoreSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Update Store Branding & Automotive Solid Theme Colors
        $settings = app(StoreSettingsService::class);
        $settings->setMany([
            'store_name' => 'أويل برو | OilPro',
            'store_description' => 'متجرك المتخصص في زيوت المحركات التخليقية الأصلية، زيوت القير، الفلاتر، وسوائل العناية بالسيارات — ضمان الأصالة 100% وشحن سريع لجميع مناطق المملكة.',
            'currency_code' => 'SAR',
            'currency_symbol' => 'ر.س',
            'currency_display_mode' => 'sar_new_symbol',
            'theme_primary' => '#B45309',
            'theme_primary_hover' => '#92400E',
            'theme_primary_foreground' => '#FFFFFF',
            'theme_secondary' => '#0F172A',
            'theme_secondary_foreground' => '#FFFFFF',
            'theme_accent' => '#D97706',
            'theme_bg' => '#F4F5F7',
            'theme_surface' => '#FFFFFF',
            'theme_border' => '#E2E8F0',
            'theme_text' => '#0F172A',
            'theme_text_muted' => '#64748B',
            'seo_meta_title' => 'أويل برو | متجر زيوت السيارات وفلاتر المحرك الأصلية',
            'seo_meta_description' => 'تسوق زيوت السيارات الأصلية 5W-30، 5W-40، 0W-20 من موبيل 1 وكاسترول وشل وليكوي مولي وبترومين مع توصيل سريع ودفع آمن.',
            'about_hero_title_ar' => 'عن أويل برو — خبراء زيوت السيارات والعناية بالمحرك',
            'about_hero_title_en' => 'About OilPro — Automotive Lubricants & Engine Care Experts',
            'about_hero_subtitle_ar' => 'نوفر لك زيوت محركات أصلية 100% من الوكلاء المعتمدين مع استشارات لاختيار اللزوجة المناسبة لسيارتك وتوصيل سريع لباب منزلك أو الورشة.',
            'about_hero_subtitle_en' => '100% authentic factory-sealed motor oils from authorized distributors, viscosity guidance for every engine, and fast delivery across the Kingdom.',
            'about_show_categories' => true,
            'about_categories_title_ar' => 'تصفح أقسام زيوت وفلاتر السيارات',
            'about_categories_title_en' => 'Explore Automotive Oil & Filter Categories',
        ], 'branding', [
            'about_show_categories' => 'boolean',
        ]);

        // 2. Real Motor Oil & Automotive Lubricant Categories (with optimized WebP images)
        $categoriesData = [
            [
                'name' => 'زيوت محركات تخليقية',
                'slug' => 'synthetic-engine-oils',
                'image' => 'categories/cat-synthetic-oils.webp',
                'sort_order' => 1,
                'is_featured' => true,
                'description' => 'زيوت تخليقية بالكامل (Full Synthetic) لأعلى حماية للمحركات الحديثة والتيربو والهايبرد.',
            ],
            [
                'name' => 'زيوت شبه تخليقية',
                'slug' => 'semi-synthetic-oils',
                'image' => 'categories/cat-semi-synthetic.webp',
                'sort_order' => 2,
                'is_featured' => true,
                'description' => 'توازن مثالي بين الأداء القوي والسعر الاقتصادي للاستخدام اليومي والممشى العالي.',
            ],
            [
                'name' => 'زيوت القير وناقل الحركة',
                'slug' => 'transmission-atf-oils',
                'image' => 'categories/cat-transmission.webp',
                'sort_order' => 3,
                'is_featured' => true,
                'description' => 'زيوت ATF و CVT و DCT الأصلية لتبديلات سلسة وحماية تروس ناقل الحركة.',
            ],
            [
                'name' => 'زيوت الديزل والشاحنات',
                'slug' => 'diesel-heavy-oils',
                'image' => 'categories/cat-diesel-oils.webp',
                'sort_order' => 4,
                'is_featured' => true,
                'description' => 'زيوت ديزل عالية التحمل 15W-40 للخدمة الشاقة والسيارات التجارية والدفع الرباعي.',
            ],
            [
                'name' => 'فلاتر الزيت والهواء',
                'slug' => 'oil-air-filters',
                'image' => 'categories/cat-filters.webp',
                'sort_order' => 5,
                'is_featured' => true,
                'description' => 'فلاتر أصلية عالية الكفاءة لتنقية الزيت والهواء وحماية المحرك من الشوائب.',
            ],
            [
                'name' => 'سوائل التبريد والإضافات',
                'slug' => 'coolants-and-additives',
                'image' => 'categories/cat-coolants.webp',
                'sort_order' => 6,
                'is_featured' => true,
                'description' => 'مياه رديتر أصلية ومنظفات البخاخات ومعالجات الاحتكاك لأقصى كفاءة للمحرك.',
            ],
        ];

        $validCategorySlugs = array_column($categoriesData, 'slug');
        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[$cat['slug']] = Category::updateOrCreate(
                ['slug' => $cat['slug']],
                [...$cat, 'is_active' => true]
            );
        }

        // 3. Global Automotive Oil Brands
        $brandsData = [
            ['name' => 'Mobil 1', 'slug' => 'mobil-1', 'description' => 'الرائد العالمي في الزيوت التخليقية بالكامل'],
            ['name' => 'Castrol', 'slug' => 'castrol', 'description' => 'تقنية Fluid TITANIUM لحماية المحرك تحت الضغط العالي'],
            ['name' => 'Shell Helix', 'slug' => 'shell-helix', 'description' => 'زيوت PurePlus المصنوعة من الغاز الطبيعي لنقاء فائق'],
            ['name' => 'Liqui Moly', 'slug' => 'liqui-moly', 'description' => 'زيوت وإضافات ألمانية فائقة الجودة'],
            ['name' => 'Petromin', 'slug' => 'petromin', 'description' => 'زيوت سعودية معتمدة ومصممة لأجواء الخليج'],
            ['name' => 'Motul', 'slug' => 'motul', 'description' => 'زيوت الأداء الرياضي وناقل الحركة عالي التحمل'],
            ['name' => 'TotalEnergies', 'slug' => 'total-energies', 'description' => 'زيوت كوارتز الفرنسية بتقنية Age-Resistance لحماية المحرك'],
            ['name' => 'Valvoline', 'slug' => 'valvoline', 'description' => 'زيوت أمريكية رائدة لحماية المحركات الحديثة وعالية الممشى'],
        ];

        $validBrandSlugs = array_column($brandsData, 'slug');
        $brands = [];
        foreach ($brandsData as $b) {
            $brands[$b['slug']] = Brand::updateOrCreate(
                ['slug' => $b['slug']],
                [...$b, 'is_active' => true]
            );
        }

        // 4. Automotive Attributes (Viscosity & Pack Size) — remove legacy color attribute
        Attribute::where('slug', 'color')->delete();
        $viscosityAttr = Attribute::firstOrCreate(['slug' => 'viscosity'], ['name' => 'درجة اللزوجة', 'type' => 'select']);
        $packAttr = Attribute::firstOrCreate(['slug' => 'pack-size'], ['name' => 'سعة العبوة', 'type' => 'select']);

        foreach (['0W-20', '5W-30', '5W-40', '10W-40', '15W-40'] as $grade) {
            AttributeValue::firstOrCreate(['attribute_id' => $viscosityAttr->id, 'value' => $grade]);
        }
        foreach (['1 لتر', '4 لتر', '5 لتر', 'كرتون 12 لتر'] as $size) {
            AttributeValue::firstOrCreate(['attribute_id' => $packAttr->id, 'value' => $size]);
        }

        // 5. Real Authentic Motor Oil & Lubricant Products (14 products, each with real WebP studio photo)
        $productsData = [
            [
                'slug' => 'mobil-1-extended-performance-5w30-4l',
                'name' => 'موبيل 1 إكستندد بيرفورمانس 5W-30 تخليقي بالكامل — 4 لتر',
                'sku' => 'OIL-MOB-5W30-4L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'mobil-1',
                'image' => 'products/oil-synthetic-5w30.webp',
                'price' => 179.00,
                'sale_price' => 149.00,
                'stock' => 45,
                'sales_count' => 148,
                'featured' => true,
                'short' => 'زيت محرك تخليقي بالكامل API SP / ILSAC GF-6A لحماية تمتد حتى 10,000 كم.',
                'desc' => 'موبيل 1 إكستندد بيرفورمانس 5W-30 التخليقي بالكامل يوفر حماية متقدمة ضد التآكل والرواسب في درجات الحرارة العالية، ومثالي لمعظم السيارات اليابانية والأمريكية والكورية الحديثة.',
                'specs' => [
                    ['درجة اللزوجة', '5W-30'],
                    ['نوع الزيت', 'تخليقي بالكامل (Full Synthetic)'],
                    ['المعيار العالمي', 'API SP / ILSAC GF-6A'],
                    ['سعة العبوة', '4 لتر'],
                    ['مسافة التغيير الموصى بها', '10,000 كم'],
                ],
            ],
            [
                'slug' => 'castrol-edge-5w40-4l',
                'name' => 'كاسترول إيدج 5W-40 تخليقي بالكامل — 4 لتر',
                'sku' => 'OIL-CAS-5W40-4L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'castrol',
                'image' => 'products/oil-synthetic-5w40.webp',
                'price' => 189.00,
                'sale_price' => 159.00,
                'stock' => 38,
                'sales_count' => 122,
                'featured' => true,
                'short' => 'معزز بتقنية Fluid TITANIUM لمحركات التيربو والسيارات الأوروبية عالية الأداء.',
                'desc' => 'كاسترول إيدج 5W-40 مصمم لمقاومة الضغط الشديد داخل المحرك وتقليل الاحتكاك بنسبة 20%، معتمد لمحركات مرسيدس وبي إم دبليو وفولكس واجن وأودي.',
                'specs' => [
                    ['درجة اللزوجة', '5W-40'],
                    ['نوع الزيت', 'تخليقي بالكامل (Full Synthetic)'],
                    ['المعيار العالمي', 'API SP / ACEA A3/B4'],
                    ['سعة العبوة', '4 لتر'],
                    ['مسافة التغيير الموصى بها', '10,000 كم'],
                ],
            ],
            [
                'slug' => 'shell-helix-ultra-0w20-4l',
                'name' => 'شل هيلكس ألترا 0W-20 تخليقي بالكامل — 4 لتر',
                'sku' => 'OIL-SHL-0W20-4L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'shell-helix',
                'image' => 'products/oil-synthetic-0w20.webp',
                'price' => 169.00,
                'sale_price' => 139.00,
                'stock' => 52,
                'sales_count' => 136,
                'featured' => true,
                'short' => 'مثالي لسيارات تويوتا ولكزس وهوندا والهايبرد لتوفير الوقود ونظافة المحرك.',
                'desc' => 'مصنوع بتقنية Shell PurePlus من الغاز الطبيعي ليحافظ على نظافة المكابس ويمنح استجابة فورية عند التشغيل البارد وتوفيراً ملحوظاً في استهلاك البنزين.',
                'specs' => [
                    ['درجة اللزوجة', '0W-20'],
                    ['نوع الزيت', 'تخليقي بالكامل (PurePlus)'],
                    ['المعيار العالمي', 'API SP / ILSAC GF-6A'],
                    ['سعة العبوة', '4 لتر'],
                    ['مسافة التغيير الموصى بها', '10,000 كم'],
                ],
            ],
            [
                'slug' => 'liqui-moly-top-tec-4200-5w30-5l',
                'name' => 'ليكوي مولي توب تيك 4200 — 5W-30 ألماني 5 لتر',
                'sku' => 'OIL-LM-5W30-5L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'liqui-moly',
                'image' => 'products/oil-german-5w30.webp',
                'price' => 269.00,
                'sale_price' => 229.00,
                'stock' => 24,
                'sales_count' => 91,
                'featured' => true,
                'short' => 'زيت ألماني أصلي Longlife III معتمد لمحركات البنزين والديزل الحديثة.',
                'desc' => 'صُنع وعُبّئ في ألمانيا. يمنح حماية فائقة لمحركات التيربو والحقن المباشر مع ثبات ممتاز للزوجة في الأجواء شديدة الحرارة.',
                'specs' => [
                    ['درجة اللزوجة', '5W-30'],
                    ['بلد المنشأ', 'ألمانيا (Made in Germany)'],
                    ['المعيار العالمي', 'ACEA C3 / VW 504 00 / MB 229.51'],
                    ['سعة العبوة', '5 لتر'],
                    ['مسافة التغيير الموصى بها', '10,000 - 15,000 كم'],
                ],
            ],
            [
                'slug' => 'petromin-a1-5w30-4l',
                'name' => 'بترومين A1 تخليقي بالكامل 5W-30 — 4 لتر',
                'sku' => 'OIL-PET-5W30-4L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'petromin',
                'image' => 'products/oil-synthetic-5w30.webp',
                'price' => 135.00,
                'sale_price' => 115.00,
                'stock' => 70,
                'sales_count' => 164,
                'featured' => true,
                'short' => 'خيار سعودي موثوق ومصمم خصيصاً لتحمل حرارة الصيف في الخليج.',
                'desc' => 'زيت بترومين A1 التخليقي بالكامل يمنح محرك سيارتك ثباتاً ممتازاً ضد الأكسدة والتبخر مع حماية ممتازة لمسافات تصل إلى 10,000 كم.',
                'specs' => [
                    ['درجة اللزوجة', '5W-30'],
                    ['نوع الزيت', 'تخليقي بالكامل'],
                    ['المعيار العالمي', 'API SP / Dexos1 Gen 3'],
                    ['سعة العبوة', '4 لتر'],
                    ['مسافة التغيير الموصى بها', '10,000 كم'],
                ],
            ],
            [
                'slug' => 'motul-8100-x-cess-5w40-4l',
                'name' => 'موتول 8100 إكس-سيس 5W-40 تخليقي رياضي — 4 لتر',
                'sku' => 'OIL-MOT-5W40-4L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'motul',
                'image' => 'products/oil-synthetic-5w40.webp',
                'price' => 215.00,
                'sale_price' => 185.00,
                'stock' => 30,
                'sales_count' => 67,
                'featured' => true,
                'short' => 'زيت فرنسي تخليقي عالي الأداء لمحركات التيربو والقيادة الرياضية.',
                'desc' => 'معتمد من مرسيدس وبورش وبي إم دبليو، يوفر طبقة زيتية متينة تحمي الأجزاء الداخلية تحت أقصى درجات الحرارة والضغط.',
                'specs' => [
                    ['درجة اللزوجة', '5W-40'],
                    ['نوع الزيت', 'تخليقي بالكامل 100%'],
                    ['المعيار العالمي', 'API SP / ACEA A3/B4 / Porsche A40'],
                    ['سعة العبوة', '4 لتر'],
                ],
            ],
            [
                'slug' => 'total-quartz-9000-future-0w20-4l',
                'name' => 'توتال كوارتز 9000 فيوتشر 0W-20 تخليقي بالكامل — 4 لتر',
                'sku' => 'OIL-TOT-0W20-4L',
                'category' => 'synthetic-engine-oils',
                'brand' => 'total-energies',
                'image' => 'products/oil-synthetic-0w20.webp',
                'price' => 155.00,
                'sale_price' => null,
                'stock' => 44,
                'sales_count' => 58,
                'featured' => false,
                'short' => 'تقنية Age-Resistance لتقليل الاحتكاك وتوفير الوقود في السيارات الحديثة.',
                'desc' => 'مصمم للمحركات الحديثة والهايبرد، يقلل رواسب المحرك ويوفر حماية استثنائية من التآكل عند التشغيل البارد.',
                'specs' => [
                    ['درجة اللزوجة', '0W-20'],
                    ['نوع الزيت', 'تخليقي بالكامل'],
                    ['المعيار العالمي', 'API SP / ILSAC GF-6A'],
                    ['سعة العبوة', '4 لتر'],
                ],
            ],
            [
                'slug' => 'shell-helix-hx7-10w40-4l',
                'name' => 'شل هيلكس HX7 شبه تخليقي 10W-40 — 4 لتر',
                'sku' => 'OIL-SHL-10W40-4L',
                'category' => 'semi-synthetic-oils',
                'brand' => 'shell-helix',
                'image' => 'products/oil-semi-10w40.webp',
                'price' => 112.00,
                'sale_price' => 94.00,
                'stock' => 60,
                'sales_count' => 109,
                'featured' => true,
                'short' => 'زيت شبه تخليقي ممتاز للسيارات ذات الممشى العالي والقيادة داخل المدينة.',
                'desc' => 'يساعد على تنظيف المحرك من الرواسب وتقليل الضوضاء والاهتزازات في المحركات ذات المسافات المقطوعة العالية.',
                'specs' => [
                    ['درجة اللزوجة', '10W-40'],
                    ['نوع الزيت', 'شبه تخليقي (Semi-Synthetic)'],
                    ['المعيار العالمي', 'API SN PLUS / ACEA A3/B4'],
                    ['سعة العبوة', '4 لتر'],
                    ['مسافة التغيير الموصى بها', '7,000 كم'],
                ],
            ],
            [
                'slug' => 'valvoline-maxlife-10w40-4l',
                'name' => 'فالفولين ماكس لايف 10W-40 للمحركات عالية الممشى — 4 لتر',
                'sku' => 'OIL-VAL-10W40-4L',
                'category' => 'semi-synthetic-oils',
                'brand' => 'valvoline',
                'image' => 'products/oil-semi-10w40.webp',
                'price' => 125.00,
                'sale_price' => null,
                'stock' => 35,
                'sales_count' => 54,
                'featured' => false,
                'short' => 'تركيبة مخصصة للسيارات التي تجاوزت 100,000 كم لتقليل تبخر الزيت.',
                'desc' => 'يحتوي على إضافات مخصصة لترطيب الجلد والمانعات وتقليل استهلاك الزيت وحماية المحركات القديمة والحديثة.',
                'specs' => [
                    ['درجة اللزوجة', '10W-40'],
                    ['نوع الزيت', 'شبه تخليقي (High Mileage)'],
                    ['المعيار العالمي', 'API SP / ACEA A3/B4'],
                    ['سعة العبوة', '4 لتر'],
                ],
            ],
            [
                'slug' => 'shell-rimula-r4x-diesel-15w40-5l',
                'name' => 'شل ريمولا R4 X ديزل 15W-40 للخدمة الشاقة — 5 لتر',
                'sku' => 'OIL-SHL-15W40-5L',
                'category' => 'diesel-heavy-oils',
                'brand' => 'shell-helix',
                'image' => 'products/oil-diesel-15w40.webp',
                'price' => 145.00,
                'sale_price' => 124.00,
                'stock' => 48,
                'sales_count' => 73,
                'featured' => true,
                'short' => 'حماية ثلاثية لمحركات الديزل التيربو وسيارات البيك أب والشاحنات.',
                'desc' => 'مصمم لتحمل الأحمال العالية ومقاومة الأحماض والرواسب الناتجة عن احتراق الديزل، مثالي لسيارات الهايلكس والدينا والشاحنات.',
                'specs' => [
                    ['درجة اللزوجة', '15W-40'],
                    ['الاستخدام', 'محركات الديزل والتيربو ديزل'],
                    ['المعيار العالمي', 'API CI-4 / ACEA E7'],
                    ['سعة العبوة', '5 لتر'],
                ],
            ],
            [
                'slug' => 'motul-atf-vi-transmission-oil-1l',
                'name' => 'زيت قير أوتوماتيك موتول ATF VI تخليقي — 1 لتر',
                'sku' => 'OIL-MOT-ATF6-1L',
                'category' => 'transmission-atf-oils',
                'brand' => 'motul',
                'image' => 'products/oil-atf-transmission.webp',
                'price' => 68.00,
                'sale_price' => null,
                'stock' => 55,
                'sales_count' => 88,
                'featured' => true,
                'short' => 'زيت ناقل حركة أوتوماتيك منخفض اللزوجة لتبديلات ناعمة وحماية التروس.',
                'desc' => 'متوافق مع مواصفات Dexron VI و Toyota WS و Mercon LV لحماية ناقل الحركة الأوتوماتيكي الحديث من الحرارة والاهتراء.',
                'specs' => [
                    ['النوع', 'ATF VI تخليقي بالكامل'],
                    ['التوافق', 'Dexron VI / Toyota WS / Mercon LV'],
                    ['سعة العبوة', '1 لتر'],
                ],
            ],
            [
                'slug' => 'oem-oil-and-air-filter-service-kit',
                'name' => 'طقم فلتر زيت وهواء محرك أصلي (OEM) — جودة الوكالة',
                'sku' => 'FLT-OEM-KIT-01',
                'category' => 'oil-air-filters',
                'brand' => 'petromin',
                'image' => 'products/oil-filter-oem.webp',
                'price' => 75.00,
                'sale_price' => 59.00,
                'stock' => 90,
                'sales_count' => 115,
                'featured' => true,
                'short' => 'تنقية عالية الكفاءة للشوائب المعدنية والغبار لحماية المحرك مع كل غيار زيت.',
                'desc' => 'فلتر زيت معدني مزود بصمام عدم رجوع عالي الجودة مع فلتر هواء محرك بطيات كثيفة لضمان تدفق هواء نقي واحتراق مثالي.',
                'specs' => [
                    ['المحتوى', 'فلتر زيت + فلتر هواء محرك'],
                    ['كفاءة الترشيح', '99.4% للشوائب الدقيقة'],
                    ['التوصية', 'يُستبدل مع كل تغيير زيت محرك'],
                ],
            ],
            [
                'slug' => 'longlife-radiator-coolant-antifreeze-4l',
                'name' => 'سائل تبريد ورديتر أصلي طويل الأمد (أحمر 50/50) — 4 لتر',
                'sku' => 'CLN-PRO-RED-4L',
                'category' => 'coolants-and-additives',
                'brand' => 'valvoline',
                'image' => 'products/oil-coolant-antifreeze.webp',
                'price' => 78.00,
                'sale_price' => 65.00,
                'stock' => 64,
                'sales_count' => 79,
                'featured' => false,
                'short' => 'جاهز للاستخدام الفوري ومضاد للغليان والصدأ في أجواء الصيف الحارة.',
                'desc' => 'سائل تبريد عضوي OAT خالٍ من السيليكات والفوسفات، يحمي الرديتر وطرمبة الماء من التآكل والترسبات حتى 129° مئوية.',
                'specs' => [
                    ['التركيز', 'جاهز للاستخدام (50/50 Premixed)'],
                    ['اللون', 'أحمر / وردي طويل الأمد'],
                    ['سعة العبوة', '4 لتر'],
                ],
            ],
            [
                'slug' => 'liqui-moly-injection-cleaner-300ml',
                'name' => 'منظف بخاخات ودورة الوقود ليكوي مولي — 300 مل',
                'sku' => 'ADD-LM-INJ-300',
                'category' => 'coolants-and-additives',
                'brand' => 'liqui-moly',
                'image' => 'products/oil-fuel-additive.webp',
                'price' => 58.00,
                'sale_price' => 45.00,
                'stock' => 85,
                'sales_count' => 132,
                'featured' => true,
                'short' => 'يزيل رواسب الكربون من البخاخات ويحسن عزم المحرك واستهلاك البنزين.',
                'desc' => 'يُضاف مباشرة إلى خزان الوقود لتنظيف نظام الحقن بالكامل واستعادة الأداء السلس للمحرك وتقليل التفتفة والانبعاثات.',
                'specs' => [
                    ['السعة', '300 مل (يكفي حتى 70 لتر وقود)'],
                    ['بلد المنشأ', 'ألمانيا'],
                    ['الاستخدام', 'محركات البنزين'],
                ],
            ],
        ];

        $validProductSlugs = array_column($productsData, 'slug');
        $seededProducts = [];

        foreach ($productsData as $item) {
            $product = Product::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'category_id' => $categories[$item['category']]->id,
                    'brand_id' => $brands[$item['brand']]->id,
                    'type' => ProductType::Simple,
                    'name' => $item['name'],
                    'sku' => $item['sku'],
                    'short_description' => $item['short'],
                    'description' => $item['desc'],
                    'price' => $item['price'],
                    'sale_price' => $item['sale_price'],
                    'stock_quantity' => $item['stock'],
                    'low_stock_threshold' => 8,
                    'track_stock' => true,
                    'is_active' => true,
                    'is_featured' => $item['featured'],
                    'sales_count' => $item['sales_count'],
                ]
            );

            // Attach real WebP primary product image
            $product->images()->delete();
            $product->images()->create([
                'path' => $item['image'],
                'alt_text' => $item['name'],
                'is_primary' => true,
                'sort_order' => 1,
            ]);

            $product->specifications()->delete();
            foreach ($item['specs'] as $idx => [$key, $val]) {
                $product->specifications()->create([
                    'spec_key' => $key,
                    'spec_value' => $val,
                    'sort_order' => $idx + 1,
                ]);
            }

            $seededProducts[$item['slug']] = $product;
        }

        // 6. Purge ALL old non-oil products, categories, and brands cleanly
        Product::whereNotIn('slug', $validProductSlugs)->delete();
        Category::whereNotIn('slug', $validCategorySlugs)->delete();
        Brand::whereNotIn('slug', $validBrandSlugs)->delete();

        // 7. Seed 6 Verified Motor Oil Customer Reviews for the Testimonials Carousel
        $reviewers = [
            ['email' => 'customer@store-s.test', 'name' => 'أحمد العتيبي', 'phone' => '0555555555'],
            ['email' => 'fahad.alqahtani@oilpro.test', 'name' => 'فهد القحطاني', 'phone' => '0551112233'],
            ['email' => 'saad.aldosari@oilpro.test', 'name' => 'سعد الدوسري', 'phone' => '0552223344'],
            ['email' => 'khalid.alharbi@oilpro.test', 'name' => 'خالد الحربي', 'phone' => '0553334455'],
            ['email' => 'omar.alzahrani@oilpro.test', 'name' => 'عمر الزهراني', 'phone' => '0554445566'],
            ['email' => 'nasser.alshammari@oilpro.test', 'name' => 'ناصر الشمري', 'phone' => '0556667788'],
        ];

        $reviewerUsers = [];
        foreach ($reviewers as $rev) {
            $reviewerUsers[] = User::firstOrCreate(
                ['email' => $rev['email']],
                [
                    'name' => $rev['name'],
                    'phone' => $rev['phone'],
                    'password' => Hash::make('Customer@12345'),
                    'role' => UserRole::Customer,
                    'is_active' => true,
                    'email_verified_at' => now(),
                ]
            );
        }

        $reviewsSeed = [
            [
                'product' => 'mobil-1-extended-performance-5w30-4l',
                'user_idx' => 0,
                'rating' => 5,
                'title' => 'زيت موبيل 1 أصلي 100% وتوصيل سريع',
                'comment' => 'وصلت العبوة مختومة بختم المصنع والباركود الأصلي، ولاحظت هدوءاً واضحاً في صوت المحرك بعد التغيير. شكراً أويل برو على المصداقية.',
            ],
            [
                'product' => 'shell-helix-ultra-0w20-4l',
                'user_idx' => 1,
                'rating' => 5,
                'title' => 'الأفضل لسيارات تويوتا والهايبرد',
                'comment' => 'استخدمته لسيارتي كامري هايبرد، التغليف كان محكماً ضد التسرب والشحن وصلني خلال 24 ساعة للرياض.',
            ],
            [
                'product' => 'liqui-moly-top-tec-4200-5w30-5l',
                'user_idx' => 2,
                'rating' => 5,
                'title' => 'جودة ألمانية لا يُعلى عليها',
                'comment' => 'ممتاز جداً لمحرك سيارتي الأوروبية التيربو، ثبات حرارة رائع وأداء سلس حتى مع حرارة الصيف.',
            ],
            [
                'product' => 'castrol-edge-5w40-4l',
                'user_idx' => 3,
                'rating' => 5,
                'title' => 'سعر منافس وضمان أصالة',
                'comment' => 'أرخص من البناشر وأضمن بكثير أن الزيت أصلي ومخزن بشكل سليم. طلبت معه فلتر الزيت ومنظف البخاخات.',
            ],
            [
                'product' => 'liqui-moly-injection-cleaner-300ml',
                'user_idx' => 4,
                'rating' => 5,
                'title' => 'فرق واضح في عزم السيارة وصرفية البنزين',
                'comment' => 'بعد استخدام عبوة واحدة مع تانكي البنزين اختفت التفتفة البسيطة وتحسّن استجابة الدعسة بشكل ملحوظ.',
            ],
            [
                'product' => 'petromin-a1-5w30-4l',
                'user_idx' => 5,
                'rating' => 5,
                'title' => 'خيار اقتصادي وممتاز للورش والأفراد',
                'comment' => 'اطلب منهم باستمرار كراتين بترومين A1 للورشة، تعاملهم راقٍ وتوصيلهم دائماً على الموعد.',
            ],
        ];

        Review::query()->delete();
        foreach ($reviewsSeed as $r) {
            $prod = $seededProducts[$r['product']] ?? null;
            $usr = $reviewerUsers[$r['user_idx']] ?? null;
            if (! $prod || ! $usr) {
                continue;
            }
            Review::create([
                'product_id' => $prod->id,
                'user_id' => $usr->id,
                'rating' => $r['rating'],
                'title' => $r['title'],
                'comment' => $r['comment'],
                'is_verified_purchase' => true,
                'is_approved' => true,
                'is_featured_testimonial' => true,
            ]);
            $prod->recalculateRating();
        }

        // 8. Refresh Banners to Automotive Motor Oil Promos
        Banner::query()->delete();
        Banner::insert([
            [
                'title' => 'زيوت محركات أصلية 100% — حماية فائقة لمحرك سيارتك',
                'subtitle' => 'اختر اللزوجة المناسبة لسيارتك (0W-20، 5W-30، 5W-40) من موبيل 1، كاسترول، شل هيلكس، وليكوي مولي مع شحن سريع ومضمون.',
                'image_desktop' => 'banners/hero-oil-1.webp',
                'link_url' => '/products?on_sale=1',
                'button_text' => 'تسوق عروض الزيوت',
                'position' => BannerPosition::HeroSlider->value,
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'عروض كراتين الزيوت التخليقية — وفّر حتى 25%',
                'subtitle' => 'تجهيزات متكاملة لتغيير الزيت (جالون + فلتر + منظف بخاخات) بأفضل سعر في المملكة.',
                'image_desktop' => 'banners/hero-oil-2.webp',
                'link_url' => '/products?category=synthetic-engine-oils',
                'button_text' => 'تصفح الزيوت التخليقية',
                'position' => BannerPosition::HeroSlider->value,
                'sort_order' => 2,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'شحن مجاني للطلبات فوق 300 ر.س — جميع زيوتنا أصلية ومختومة 100%',
                'subtitle' => null,
                'link_url' => '/products?on_sale=1',
                'button_text' => 'استفد من العروض',
                'position' => BannerPosition::TopBar->value,
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'زيوت القير الأوتوماتيك (ATF / CVT)',
                'subtitle' => 'حافظ على نعومة تبديلات القير بزيوت موتول وأصلية معتمدة من مصنّعي السيارات.',
                'link_url' => '/products?category=transmission-atf-oils',
                'button_text' => 'تسوق زيوت القير',
                'position' => BannerPosition::MidPromo->value,
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'منظفات البخاخات وسوائل التبريد الأصلية',
                'subtitle' => 'ارفع كفاءة استهلاك الوقود واحمِ محركك في أجواء الصيف بمنتجات ألمانية وأمريكية أصلية.',
                'link_url' => '/products?category=coolants-and-additives',
                'button_text' => 'اكتشف الإضافات',
                'position' => BannerPosition::MidPromo->value,
                'sort_order' => 2,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'خصم خاص 15% على أول طلب زيت محرك',
                'subtitle' => 'استخدم كوبون WELCOME15 عند إتمام الطلب واحصل على شحن سريع ومضمون لباب منزلك.',
                'link_url' => '/products?on_sale=1',
                'button_text' => 'تسوق الآن',
                'position' => BannerPosition::Sidebar->value,
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        // 9. Refresh About Us Sections for Automotive Identity
        AboutSection::query()->delete();
        AboutSection::insert([
            [
                'title_ar' => 'لماذا تختار أويل برو لسيارتك؟',
                'title_en' => 'Why Choose OilPro for Your Vehicle?',
                'subtitle_ar' => 'ضمان الأصالة 100%',
                'subtitle_en' => '100% Authenticity Guarantee',
                'content_ar' => "في أويل برو ندرك أن زيت المحرك هو شريان الحياة لسيارتك، لذلك نوفر زيوتاً أصلية 100% مباشرة من الوكلاء المعتمدين ومختومة بباركود التحقق.\nنخزّن جميع الزيوت والسوائل في مستودعات مبردة ومطابقة للمواصفات القياسية للحفاظ على خصائص اللزوجة وجودة الإضافات الكيميائية.",
                'content_en' => "At OilPro, we know motor oil is the lifeblood of your engine. Every bottle we sell is 100% genuine, factory-sealed, and sourced directly from authorized distributors.\nAll lubricants and fluids are stored in climate-controlled warehouses to preserve viscosity stability and additive performance.",
                'image_path' => 'categories/cat-synthetic-oils.webp',
                'image_position' => 'end',
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title_ar' => 'خبرة في اختيار اللزوجة المناسبة لمحركك',
                'title_en' => 'Precision Viscosity Guidance for Every Engine',
                'subtitle_ar' => 'معايير API SP و ACEA',
                'subtitle_en' => 'API SP & ACEA Certified',
                'content_ar' => "سواء كانت سيارتك يابانية حديثة تحتاج لزوجة 0W-20، أو سيارة عائلية تحتاج 5W-30، أو محركاً أوروبياً بتيربو يتطلب 5W-40، نساعدك في الوصول للزيت المطابق تماماً لكتيب الوكالة مع فلاتر أصلية وتوصيل سريع لجميع مناطق المملكة.",
                'content_en' => "Whether you drive a modern Japanese hybrid needing 0W-20, a daily sedan requiring 5W-30, or a turbocharged European engine needing 5W-40, we match your vehicle with exact OEM-approved lubricants and filters with fast nationwide delivery.",
                'image_path' => 'categories/cat-transmission.webp',
                'image_position' => 'start',
                'sort_order' => 2,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }
}
