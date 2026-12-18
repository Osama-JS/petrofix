<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\Coupon;
use App\Models\User;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@store-s.test'],
            [
                'name' => 'مدير المتجر',
                'phone' => '0500000000',
                'password' => Hash::make('Admin@12345'),
                'role' => UserRole::SuperAdmin,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['email' => 'customer@store-s.test'],
            [
                'name' => 'أحمد العتيبي',
                'phone' => '0555555555',
                'password' => Hash::make('Customer@12345'),
                'role' => UserRole::Customer,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $settings = app(StoreSettingsService::class);
        if (!$settings->get('store_name')) {
            $settings->setMany(StoreSettingsService::defaults(), 'general');
        }

        Coupon::firstOrCreate(
            ['code' => 'WELCOME15'],
            ['type' => 'percent', 'value' => 15, 'max_discount' => 150, 'min_order_amount' => 100, 'is_active' => true]
        );

        Branch::firstOrCreate(
            ['name' => 'الفرع الرئيسي — الرياض'],
            [
                'city' => 'الرياض',
                'address' => 'طريق الملك فهد، حي العليا، مركز أويل برو',
                'phone' => '0112345678',
                'whatsapp' => '966500000000',
                'email' => 'riyadh@oilpro.test',
                'working_hours' => 'السبت - الخميس: 9:00 صباحاً حتى 11:00 مساءً',
                'latitude' => 24.7136,
                'longitude' => 46.6753,
                'is_main' => true,
                'is_active' => true,
            ]
        );

        Branch::firstOrCreate(
            ['name' => 'فرع جدة — التحلية'],
            [
                'city' => 'جدة',
                'address' => 'شارع الأمير محمد بن عبدالعزيز (التحلية)',
                'phone' => '0126543210',
                'whatsapp' => '966555555555',
                'email' => 'jeddah@oilpro.test',
                'working_hours' => 'يومياً: 10:00 صباحاً حتى 11:30 مساءً',
                'latitude' => 21.5433,
                'longitude' => 39.1728,
                'is_main' => false,
                'is_active' => true,
            ]
        );

        // Seed 100% authentic Motor Oil catalog, brands, WebP images, banners, reviews, About sections & World Vehicle Bundles
        $this->call([
            MotorOilStoreSeeder::class,
            CmsContentSeeder::class,
            SiteVisitSeeder::class,
            WorldVehiclesCatalogSeeder::class,
        ]);
    }
}
