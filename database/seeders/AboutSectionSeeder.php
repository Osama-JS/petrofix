<?php

namespace Database\Seeders;

use App\Models\AboutSection;
use Illuminate\Database\Seeder;

class AboutSectionSeeder extends Seeder
{
    public function run(): void
    {
        if (AboutSection::count() > 0) {
            return;
        }

        AboutSection::insert([
            [
                'title_ar' => 'قصتنا ورؤيتنا',
                'title_en' => 'Our Story & Vision',
                'subtitle_ar' => 'من نحن',
                'subtitle_en' => 'Who We Are',
                'content_ar' => "انطلق متجرنا برؤية واضحة تهدف إلى تقديم تجربة تسوق إلكتروني عصرية وموثوقة تجمع بين جودة المنتجات الأصلية وسهولة الطلب وسرعة التوصيل.\nنحرص على انتقاء تشكيلة متجددة تلبي احتياجات عملائنا اليومية بأعلى معايير الاحترافية والشفافية.",
                'content_en' => "Our store launched with a clear vision: to deliver a modern, trustworthy online shopping experience combining authentic quality products, effortless ordering, and fast delivery.\nWe carefully curate an ever-evolving catalog tailored to our customers' everyday needs with full transparency.",
                'image_path' => null,
                'image_position' => 'end',
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title_ar' => 'تجربة دفع آمنة وتواصل مباشر',
                'title_en' => 'Secure Payments & Direct Support',
                'subtitle_ar' => 'ثقة وأمان',
                'subtitle_en' => 'Trust & Security',
                'content_ar' => "نوفر خيارات دفع إلكتروني مرنة وآمنة تشمل مدى، فيزا، ماستركارد، Apple Pay، وخدمات التقسيط عبر تمارا وتابي، بالإضافة إلى الدفع عند الاستلام.\nكما يتميز متجرنا بمحادثة حية ومباشرة داخل كل طلب لتتبع شحنتك والتواصل الفوري مع فريق الدعم.",
                'content_en' => "We offer flexible, secure payment options including Mada, Visa, Mastercard, Apple Pay, and interest-free installments via Tamara and Tabby, alongside Cash on Delivery.\nEvery order also includes real-time live chat with our support team for seamless tracking and assistance.",
                'image_path' => null,
                'image_position' => 'start',
                'sort_order' => 2,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title_ar' => 'التزامنا تجاه عملائنا',
                'title_en' => 'Our Commitment to Customers',
                'subtitle_ar' => 'الجودة أولاً',
                'subtitle_en' => 'Quality First',
                'content_ar' => "رضا عملائنا هو مقياس نجاحنا الأول. نلتزم بسياسات واضحة للضمان والاستبدال، وتغليف آمن للطلبات، وخدمة عملاء مستمرة قبل وبعد الشراء لضمان تجربة تسوق استثنائية في كل مرة.",
                'content_en' => "Customer satisfaction is our primary measure of success. We uphold clear warranty and exchange policies, secure packaging, and dedicated pre- and post-purchase support to ensure an exceptional experience every time.",
                'image_path' => null,
                'image_position' => 'end',
                'sort_order' => 3,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }
}
