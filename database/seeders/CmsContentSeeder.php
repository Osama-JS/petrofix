<?php

namespace Database\Seeders;

use App\Models\Faq;
use App\Models\StoreService;
use App\Models\TrustPillar;
use Illuminate\Database\Seeder;

class CmsContentSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        if (StoreService::count() === 0) {
            StoreService::insert([
                [
                    'icon' => 'droplets',
                    'title_ar' => 'بيع الزيوت الأصلية للأفراد',
                    'title_en' => 'Genuine Retail Motor Oils',
                    'description_ar' => 'زيوت محركات تخليقية وشبه تخليقية وفلاتر أصلية مختومة من الوكيل مع توصيل سريع لباب المنزل.',
                    'description_en' => 'Factory-sealed synthetic & semi-synthetic oils and filters delivered directly to your door.',
                    'sort_order' => 1,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'icon' => 'building',
                    'title_ar' => 'توريد الجملة للورش والشركات (B2B)',
                    'title_en' => 'Wholesale & Fleet Supply (B2B)',
                    'description_ar' => 'أسعار خاصة وتوريد منتظم لمراكز الصيانة والورش وأساطيل الشركات بكراتين وعبوات معتمدة.',
                    'description_en' => 'Dedicated B2B pricing and reliable bulk supply for workshops, service centers, and fleets.',
                    'sort_order' => 2,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'icon' => 'gauge',
                    'title_ar' => 'استشارة اختيار اللزوجة المناسبة',
                    'title_en' => 'OEM Viscosity Consultation',
                    'description_ar' => 'نساعدك في تحديد درجة اللزوجة والمعيار المطابق لكتيب سيارتك لحماية مثالية للمحرك.',
                    'description_en' => 'Expert guidance matching your vehicle with the exact OEM-approved viscosity and specification.',
                    'sort_order' => 3,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'icon' => 'map-pin',
                    'title_ar' => 'فروعنا وخدمة الاستلام السريع',
                    'title_en' => 'Branches & Fast Pickup',
                    'description_ar' => 'شبكة فروع ومستودعات مبردة لضمان جودة التخزين وإمكانية الاستلام المباشر أو التوصيل الفوري.',
                    'description_en' => 'Climate-controlled branches and pickup hubs ensuring peak oil quality and rapid dispatch.',
                    'sort_order' => 4,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }

        if (Faq::count() === 0) {
            Faq::insert([
                [
                    'question_ar' => 'كل كم كيلومتر يُنصح بتغيير زيت المحرك؟',
                    'question_en' => 'How often should I change my engine oil?',
                    'answer_ar' => 'الزيوت التخليقية بالكامل (Full Synthetic) مثل 0W-20 و 5W-30 و 5W-40 تدوم عادةً من 10,000 إلى 12,000 كم، بينما الزيوت شبه التخليقية مثل 10W-40 تدوم من 5,000 إلى 7,000 كم حسب ظروف القيادة وكتيب الوكالة.',
                    'answer_en' => 'Full Synthetic oils (0W-20, 5W-30, 5W-40) typically last 10,000–12,000 km, while Semi-Synthetic oils (10W-40) last 5,000–7,000 km depending on driving conditions and your owner manual.',
                    'sort_order' => 1,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'question_ar' => 'كيف أضمن أن الزيوت أصلية 100% وليست مقلدة؟',
                    'question_en' => 'How do I verify that the motor oils are 100% genuine?',
                    'answer_ar' => 'جميع عبواتنا مصدرها المباشر الوكلاء المعتمدون وتصل مختومة بختم المصنع وباركود التحقق الأصلي، مع فاتورة إلكترونية وضمان الاسترجاع الكامل.',
                    'answer_en' => 'All our lubricants are sourced directly from authorized distributors, arrive factory-sealed with verification barcodes, and include an official invoice and full authenticity guarantee.',
                    'sort_order' => 2,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'question_ar' => 'ما الفرق بين لزوجة 5W-30 و 5W-40 و 0W-20؟',
                    'question_en' => 'What is the difference between 0W-20, 5W-30, and 5W-40?',
                    'answer_ar' => 'الرقم الأول يوضح سيولة الزيت عند التشغيل البارد والرقم الثاني يوضح سماكته عند حرارة التشغيل؛ 0W-20 مثالي للسيارات الحديثة والهايبرد، 5W-30 الأكثر شيوعاً لمعظم السيارات، و 5W-40 مخصص للمحركات الأوروبية والتيربو.',
                    'answer_en' => 'The first number indicates cold-start flow and the second indicates viscosity at operating temperature: 0W-20 suits modern & hybrid engines, 5W-30 fits most daily vehicles, and 5W-40 is ideal for European & turbocharged engines.',
                    'sort_order' => 3,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'question_ar' => 'هل توفرون توريد بالجملة للورش ومراكز تغيير الزيت؟',
                    'question_en' => 'Do you offer wholesale supply for workshops and service centers?',
                    'answer_ar' => 'نعم، نوفر كراتين وجملة بأسعار تنافسية وتوريد مستمر للورش والشركات، يمكنك التواصل معنا مباشرة عبر الواتساب أو الهاتف أو زيارة أقرب فرع.',
                    'answer_en' => 'Yes, we provide competitive wholesale carton pricing and scheduled delivery for workshops and fleets. Contact us directly via WhatsApp, phone, or visit your nearest branch.',
                    'sort_order' => 4,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }

        if (TrustPillar::count() === 0) {
            TrustPillar::insert([
                [
                    'icon' => 'shield',
                    'title_ar' => 'زيوت أصلية 100%',
                    'title_en' => '100% Genuine Oils',
                    'description_ar' => 'عبوات مختومة مباشرة من الوكيل المعتمد بضمان الاسترجاع الكامل.',
                    'description_en' => 'Factory-sealed directly from authorized distributors with authenticity guarantee.',
                    'sort_order' => 1,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'icon' => 'gauge',
                    'title_ar' => 'مطابقة لكتيب الوكالة',
                    'title_en' => 'OEM Spec Compliant',
                    'description_ar' => 'زيوت معتمدة وفق أحدث معايير API SP و ILSAC GF-6A و ACEA.',
                    'description_en' => 'Certified to the latest API SP, ILSAC GF-6A, and European ACEA standards.',
                    'sort_order' => 2,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'icon' => 'truck',
                    'title_ar' => 'شحن سريع وتغليف محكم',
                    'title_en' => 'Leak-Proof Express Shipping',
                    'description_ar' => 'تغليف خاص وآمن للعبوات مع رابط تتبع مباشر حتى باب منزلك.',
                    'description_en' => 'Specialized leak-proof packaging with live courier tracking to your door.',
                    'sort_order' => 3,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'icon' => 'headphones',
                    'title_ar' => 'شات حي مع خبراء الزيوت',
                    'title_en' => 'Live Oil Expert Chat',
                    'description_ar' => 'تواصل مباشر داخل صفحة طلبك للاستشارة أو متابعة التوصيل.',
                    'description_en' => 'Real-time order chat with our automotive team for advice or delivery updates.',
                    'sort_order' => 4,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }
    }
}
