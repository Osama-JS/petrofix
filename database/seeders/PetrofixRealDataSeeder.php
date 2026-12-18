<?php

namespace Database\Seeders;

use App\Models\AboutSection;
use App\Models\Branch;
use App\Models\Equipment;
use App\Models\StoreService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class PetrofixRealDataSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Update official Petrofix contact, social, and corporate identity settings
        $settings = app(StoreSettingsService::class);
        $settings->setMany([
            'store_name' => 'بتروفكس | Petrofix',
            'store_description' => 'شركة بتروفكس لخدمات السيارات منذ عام 2017 — مراكز الخدمة السريعة لتغيير زيوت المحركات والجير بأحدث الأجهزة وبيع الزيوت والفلاتر بأسعار الجملة للأفراد والورش.',
            'contact_email' => 'petrofix.oil2@gmail.com',
            'contact_phone' => '00966539725340',
            'contact_whatsapp' => '966539725340',
            'contact_address' => 'الرياض — طريق المدينة المنورة، أمام شركة موبايلي، المملكة العربية السعودية',
            'social_snapchat' => 'https://www.snapchat.com/add/Petrofix_oil',
            'seo_meta_title' => 'بتروفكس لخدمات السيارات | Petrofix — زيوت المحركات والصيانة السريعة بأسعار الجملة',
            'seo_meta_description' => 'شركة بتروفكس لخدمات السيارات منذ 2017: تغيير زيوت المحركات والجير بأحدث الأجهزة، فلاتر أصلية، تغيير ماء الرديتر وتنظيف البخاخات، وبيع الزيوت بالجملة في الرياض والدوادمي وأبها.',
            'seo_meta_keywords' => 'بتروفكس, Petrofix, تغيير زيت السيارة, تغيير زيت القير بالجهاز, زيوت سيارات بالجملة, صيانة سريعة الرياض, فروع بتروفكس, فلاتر أصلية, تنظيف بخاخات, ماء رديتر',
        ], 'general');

        // 2. Seed Petrofix's 9 Core Quick-Service Auto Care Services
        if (Schema::hasTable('store_services')) {
            $services = [
                [
                    'icon' => 'droplets',
                    'title_ar' => 'تغيير زيوت المحركات بأسعار الجملة',
                    'title_en' => 'Wholesale-Price Engine Oil Change',
                    'description_ar' => 'تغيير زيوت المحركات لجميع السيارات القديمة والحديثة باستخدام زيوت أصلية 100% ومعتمدة عالمياً (API SP / ILSAC GF-6A) بأسعار الجملة مع فواتير ضريبية معتمدة.',
                    'description_en' => 'Full engine oil change for all modern and classic vehicles using 100% genuine certified motor oils at wholesale prices with ZATCA tax invoices.',
                    'price_label_ar' => 'بأسعار الجملة',
                    'price_label_en' => 'Wholesale Prices',
                    'duration_minutes' => 15,
                    'is_bookable' => true,
                    'sort_order' => 1,
                    'is_active' => true,
                ],
                [
                    'icon' => 'gauge',
                    'title_ar' => 'تغيير زيت الجير (القير) بأحدث الأجهزة',
                    'title_en' => 'Machine-Assisted Transmission Fluid Exchange',
                    'description_ar' => 'خدمة متخصصة لتغيير زيت ناقل الحركة الأوتوماتيك وCVT باستخدام أحدث أجهزة السحب والتعبئة لضمان استبدال الزيت القديم بالكامل وحماية القير.',
                    'description_en' => 'Precision automatic and CVT transmission oil exchange using specialized flush machines to safely replace 100% of old fluid.',
                    'price_label_ar' => 'بأحدث الأجهزة',
                    'price_label_en' => 'Machine Flush',
                    'duration_minutes' => 35,
                    'is_bookable' => true,
                    'sort_order' => 2,
                    'is_active' => true,
                ],
                [
                    'icon' => 'shield',
                    'title_ar' => 'تغيير وبيع جميع أنواع الفلاتر الأصلية',
                    'title_en' => 'Genuine Oil, Air & Transmission Filters',
                    'description_ar' => 'توفير وتركيب فلاتر الزيت (السيفونات)، فلاتر الهواء، فلاتر المكيف، وفلاتر الجير الأصلية لمختلف العلامات اليابانية والأمريكية والأوروبية والكورية.',
                    'description_en' => 'Supply and installation of OEM oil filters, air filters, cabin filters, and transmission filters for all vehicle makes.',
                    'price_label_ar' => 'أصلي 100%',
                    'price_label_en' => '100% OEM',
                    'duration_minutes' => 15,
                    'is_bookable' => true,
                    'sort_order' => 3,
                    'is_active' => true,
                ],
                [
                    'icon' => 'flame',
                    'title_ar' => 'تغيير ماء الرديتر وتنظيف دورة التبريد',
                    'title_en' => 'Radiator Coolant Flush & Replacement',
                    'description_ar' => 'سحب وتغيير ماء الرديتر بأجهزة حديثة وإضافة سائل تبريد أصلي يمنع الصدأ وارتفاع الحرارة في أجواء المملكة الصيفية.',
                    'description_en' => 'Modern coolant exchange machine service with genuine long-life antifreeze to protect your engine in extreme Saudi summer heat.',
                    'price_label_ar' => 'جهاز دورة التبريد',
                    'price_label_en' => 'Coolant Machine',
                    'duration_minutes' => 30,
                    'is_bookable' => true,
                    'sort_order' => 4,
                    'is_active' => true,
                ],
                [
                    'icon' => 'sparkles',
                    'title_ar' => 'تنظيف بخاخات الوقود',
                    'title_en' => 'Fuel Injector Cleaning',
                    'description_ar' => 'تنظيف بخاخات الوقود بأجهزة متطورة لإزالة الرواسب الكربونية وتحسين عزم المحرك وتقليل استهلاك البنزين.',
                    'description_en' => 'Advanced fuel injector cleaning service to remove carbon deposits, restore horsepower, and improve fuel economy.',
                    'price_label_ar' => 'توفير للوقود',
                    'price_label_en' => 'Fuel Saver',
                    'duration_minutes' => 40,
                    'is_bookable' => true,
                    'sort_order' => 5,
                    'is_active' => true,
                ],
                [
                    'icon' => 'wrench',
                    'title_ar' => 'تغيير البواجي (شمعات الإشعال)',
                    'title_en' => 'Spark Plugs Replacement',
                    'description_ar' => 'تبديل البواجي الأصلية (إيريديوم / بلاتينيوم) بدقة لضمان تشغيل سلس وأداء مستقر للمحرك وتقليل التفتفة.',
                    'description_en' => 'Genuine iridium and platinum spark plugs replacement for smooth ignition and stable engine performance.',
                    'price_label_ar' => 'تركيب احترافي',
                    'price_label_en' => 'Pro Service',
                    'duration_minutes' => 30,
                    'is_bookable' => true,
                    'sort_order' => 6,
                    'is_active' => true,
                ],
                [
                    'icon' => 'check',
                    'title_ar' => 'تغيير زيت الفرامل',
                    'title_en' => 'Brake Fluid Replacement',
                    'description_ar' => 'تغيير وتنسيم زيت الفرامل (DOT 3 / DOT 4) لضمان استجابة فورية وآمنة لنظام المكابح وحماية الأسطوانات.',
                    'description_en' => 'Complete brake fluid flush (DOT 3 / DOT 4) for responsive, safe braking performance.',
                    'price_label_ar' => 'أمان القيادة',
                    'price_label_en' => 'Safety First',
                    'duration_minutes' => 25,
                    'is_bookable' => true,
                    'sort_order' => 7,
                    'is_active' => true,
                ],
                [
                    'icon' => 'award',
                    'title_ar' => 'تصفية وتنظيف المحرك من الداخل (Engine Flush)',
                    'title_en' => 'Internal Engine Flush & Desludging',
                    'description_ar' => 'إزالة الرواسب والشوائب المتراكمة داخل مجاري الزيت بالمحرك قبل تعبئة الزيت الجديد لإطالة عمر المكينة.',
                    'description_en' => 'Deep internal engine oil-passage cleaning to remove sludge and deposits before filling fresh synthetic oil.',
                    'price_label_ar' => 'حماية المكينة',
                    'price_label_en' => 'Engine Care',
                    'duration_minutes' => 20,
                    'is_bookable' => true,
                    'sort_order' => 8,
                    'is_active' => true,
                ],
                [
                    'icon' => 'truck',
                    'title_ar' => 'فحص وتشييك شامل للمركبة وبيع الجملة',
                    'title_en' => 'Comprehensive Vehicle Checkup & Wholesale Supply',
                    'description_ar' => 'فحص شامل للسوائل والبطارية والفلاتر والإنارة عند كل زيارة، إضافة لتوفير الزيوت والفلاتر بأسعار الجملة للأفراد وورش الصيانة.',
                    'description_en' => 'Multi-point fluids & filter inspection on every visit, plus wholesale oil and filter supply for individuals and workshops.',
                    'price_label_ar' => 'تشييك مجاني',
                    'price_label_en' => 'Complimentary Check',
                    'duration_minutes' => 15,
                    'is_bookable' => true,
                    'sort_order' => 9,
                    'is_active' => true,
                ],
            ];

            foreach ($services as $svc) {
                StoreService::updateOrCreate(
                    ['title_ar' => $svc['title_ar']],
                    $svc
                );
            }
        }

        // 3. Seed Petrofix's Modern Equipment Showcase
        if (Schema::hasTable('equipment')) {
            $equipmentList = [
                [
                    'icon' => 'gauge',
                    'name_ar' => 'جهاز تغيير زيت الجير الأوتوماتيكي الكامل',
                    'name_en' => 'Automatic Transmission Fluid Exchange Machine',
                    'category_ar' => 'صيانة نواقل الحركة (الجير)',
                    'category_en' => 'Transmission Care',
                    'description_ar' => 'جهاز إلكتروني متطور يقوم بسحب زيت الجير القديم بالكامل (حتى من داخل طنجرة الجير والمبرد) وضخ الزيت الجديد بنفس الضغط المناسب دون تعريض الجير لأي ضرر.',
                    'description_en' => 'Electronically controlled ATF exchange station that safely flushes old fluid from the torque converter and cooler while filling fresh fluid at factory pressure.',
                    'benefits_json' => [
                        'استبدال 100% من زيت الجير القديم مقارنة بـ 40% فقط في الطريقة التقليدية',
                        'تنظيف دقيق لدورة الجير والمبرد بدون فك أو تعقيد',
                        'يدعم جميع نواقل الحركة الأوتوماتيك وCVT وDCT',
                        'يطيل عمر الجير ويمنع النتعة وتأخر التعشيق',
                    ],
                    'sort_order' => 1,
                    'is_active' => true,
                ],
                [
                    'icon' => 'flame',
                    'name_ar' => 'جهاز سحب وتغيير ماء الرديتر ودورة التبريد',
                    'name_en' => 'Radiator & Cooling System Flush Machine',
                    'category_ar' => 'أنظمة التبريد والرديتر',
                    'category_en' => 'Cooling System',
                    'description_ar' => 'جهاز مخصص لغسيل دورة التبريد بالكامل وسحب الماء القديم والصدأ وتعبئة ماء الرديتر الأصلي بضغط متوازن لمنع تكوّن فقاعات الهواء داخل المحرك.',
                    'description_en' => 'Dedicated cooling system exchange machine that removes rust, scale, and old coolant while vacuum-filling fresh antifreeze with zero air pockets.',
                    'benefits_json' => [
                        'منع ارتفاع حرارة المحرك في صيف المملكة الحار',
                        'إزالة الأملاح والصدأ من الرديتر والطرمبة',
                        'تعبئة خالية من الهواء (Air-Lock Free) خلال دقائق',
                    ],
                    'sort_order' => 2,
                    'is_active' => true,
                ],
                [
                    'icon' => 'sparkles',
                    'name_ar' => 'جهاز تنظيف بخاخات الوقود بالموجات والضغط',
                    'name_en' => 'Fuel Injector Ultrasonic & Pressure Cleaner',
                    'category_ar' => 'أنظمة الحقن والوقود',
                    'category_en' => 'Fuel Injection',
                    'description_ar' => 'تقنية حديثة لتنظيف البخاخات وغرفة الاحتراق وإزالة الترسبات الكربونية لاستعادة استجابة دواسة البنزين وخفض استهلاك الوقود.',
                    'description_en' => 'Precision injector cleaning system that removes stubborn carbon deposits to restore throttle response and reduce fuel consumption.',
                    'benefits_json' => [
                        'تحسين عزم السيارة وسلاسة التسارع',
                        'تخفيض استهلاك البنزين والانبعاثات الضارة',
                        'علاج التفتفة والاهتزاز أثناء التوقف',
                    ],
                    'sort_order' => 3,
                    'is_active' => true,
                ],
                [
                    'icon' => 'shield',
                    'name_ar' => 'جهاز تنسيم وتغيير زيت الفرامل بضغط متوازن',
                    'name_en' => 'Pressurized Brake Fluid Bleeder & Exchanger',
                    'category_ar' => 'أنظمة الأمان والمكابح',
                    'category_en' => 'Braking Safety',
                    'description_ar' => 'جهاز احترافي لتبديل زيت الفرامل وتفريغ الهواء والرطوبة من المواسير ونظام ABS بكفاءة عالية لضمان أفضل أداء للفرملة.',
                    'description_en' => 'Professional pressurized brake bleeder that replaces moisture-contaminated fluid across all calipers and ABS lines.',
                    'benefits_json' => [
                        'تجاوب أسرع وأكثر أماناً لدواسة الفرامل',
                        'حماية نظام ABS والسلندرات من التآكل الداخلي',
                        'تنفيذ نظيف وسريع بدون تسريب أو هواء في الخطوط',
                    ],
                    'sort_order' => 4,
                    'is_active' => true,
                ],
            ];

            foreach ($equipmentList as $eq) {
                Equipment::updateOrCreate(
                    ['name_ar' => $eq['name_ar']],
                    $eq
                );
            }
        }

        // 4. Seed Real Petrofix Branches (Riyadh, Dawadmi, Abha / Ahad Rafidah)
        if (Schema::hasTable('branches')) {
            $realBranches = [
                [
                    'name' => 'فرع الرياض — البديعة (طريق المدينة المنورة)',
                    'city' => 'الرياض',
                    'address' => 'حي البديعة، طريق المدينة المنورة (أمام شركة موبايلي)، الرياض',
                    'phone' => '00966539725340',
                    'whatsapp' => '966539725340',
                    'email' => 'petrofix.oil2@gmail.com',
                    'working_hours' => 'مفتوح 24 ساعة طوال أيام الأسبوع (24/7)',
                    'latitude' => 24.6025,
                    'longitude' => 46.6632,
                    'google_maps_url' => 'https://www.google.com/maps/search/?api=1&query=24.6025,46.6632',
                    'is_main' => true,
                    'is_active' => true,
                    'sort_order' => 1,
                ],
                [
                    'name' => 'فرع الرياض — المونسية (شارع النجاح)',
                    'city' => 'الرياض',
                    'address' => 'حي المونسية، شارع النجاح (أمام الدفاع المدني)، الرياض',
                    'phone' => '00966579826801',
                    'whatsapp' => '966579826801',
                    'email' => 'petrofix.oil2@gmail.com',
                    'working_hours' => 'السبت – الخميس: 8:00 ص – 11:30 م | الجمعة: 1:30 م – 11:30 م',
                    'latitude' => 24.8280,
                    'longitude' => 46.7595,
                    'google_maps_url' => 'https://www.google.com/maps/search/?api=1&query=24.8280,46.7595',
                    'is_main' => false,
                    'is_active' => true,
                    'sort_order' => 2,
                ],
                [
                    'name' => 'فرع الدوادمي — طريق الملك عبدالعزيز',
                    'city' => 'الدوادمي',
                    'address' => 'طريق الملك عبدالعزيز (أمام دوار الدريس)، الدوادمي',
                    'phone' => '00966539725340',
                    'whatsapp' => '966539725340',
                    'email' => 'petrofix.oil2@gmail.com',
                    'working_hours' => 'السبت – الخميس: 8:00 ص – 11:00 م | الجمعة: 2:00 م – 11:00 م',
                    'latitude' => 24.5071,
                    'longitude' => 44.3924,
                    'google_maps_url' => 'https://www.google.com/maps/search/?api=1&query=24.5071,44.3924',
                    'is_main' => false,
                    'is_active' => true,
                    'sort_order' => 3,
                ],
                [
                    'name' => 'فرع الدوادمي — طريق ماسل (محطة بترولينا)',
                    'city' => 'الدوادمي',
                    'address' => 'طريق ماسل، محطة بترولينا، الدوادمي',
                    'phone' => '00966539725340',
                    'whatsapp' => '966539725340',
                    'email' => 'petrofix.oil2@gmail.com',
                    'working_hours' => 'السبت – الخميس: 8:00 ص – 11:00 م | الجمعة: 2:00 م – 11:00 م',
                    'latitude' => 24.4920,
                    'longitude' => 44.3780,
                    'google_maps_url' => 'https://www.google.com/maps/search/?api=1&query=24.4920,44.3780',
                    'is_main' => false,
                    'is_active' => true,
                    'sort_order' => 4,
                ],
                [
                    'name' => 'فرع أبها / أحد رفيدة — طريق نجران',
                    'city' => 'أبها / أحد رفيدة',
                    'address' => 'أحد رفيدة، طريق نجران، منطقة عسير',
                    'phone' => '00966539725340',
                    'whatsapp' => '966539725340',
                    'email' => 'petrofix.oil2@gmail.com',
                    'working_hours' => 'السبت – الخميس: 8:00 ص – 11:00 م | الجمعة: 2:00 م – 11:00 م',
                    'latitude' => 18.2068,
                    'longitude' => 42.8377,
                    'google_maps_url' => 'https://www.google.com/maps/search/?api=1&query=18.2068,42.8377',
                    'is_main' => false,
                    'is_active' => true,
                    'sort_order' => 5,
                ],
            ];

            foreach ($realBranches as $b) {
                Branch::updateOrCreate(['name' => $b['name']], $b);
            }
        }

        // 5. Seed Petrofix About Us Corporate Story (Since 2017)
        if (Schema::hasTable('about_sections')) {
            AboutSection::updateOrCreate(
                ['title_ar' => 'عن شركة بتروفكس لخدمات السيارات (منذ 2017)'],
                [
                    'title_en' => 'About Petrofix Auto Services (Since 2017)',
                    'subtitle_ar' => 'خبرة تتجاوز 8 سنوات في العناية بالمركبات والزيوت الأصلية',
                    'subtitle_en' => 'Over 8 Years of Quick-Service Auto Care & Genuine Oils',
                    'content_ar' => "تأسست شركة بتروفكس لخدمات السيارات في عام 2017 لتقديم حلول متكاملة وعناية شاملة بالمركبات بأعلى معايير الجودة والتقنيات الحديثة في المملكة العربية السعودية.\n\nنتخصص في تغيير زيوت المحركات ونواقل الحركة (الجير) بأحدث الأجهزة، وتوفير السيفونات والفلاتر الأصلية وخدمات الصيانة السريعة، بالإضافة إلى بيع الزيوت والفلاتر بأسعار الجملة للأفراد وورش الصيانة عبر فروعنا في الرياض والدوادمي وأبها، بإشراف فنيين مؤهلين بخبرة لا تقل عن 5 سنوات.",
                    'content_en' => "Founded in 2017, Petrofix Auto Services delivers comprehensive quick-service vehicle care with modern workshop equipment and 100% genuine lubricants across Saudi Arabia.\n\nWe specialize in machine-assisted engine & transmission oil changes, OEM filters, radiator flushes, injector cleaning, and wholesale oil supply for both retail customers and workshops across Riyadh, Dawadmi, and Abha — backed by certified technicians with 5+ years of hands-on experience.",
                    'sort_order' => 1,
                    'is_active' => true,
                ]
            );
        }

        Cache::forget('storefront.home.v1');
        Cache::forget('seo.sitemap.xml.v1');
    }
}
