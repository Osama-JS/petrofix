<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\SiteVisit;
use App\Models\User;
use Illuminate\Database\Seeder;

class SiteVisitSeeder extends Seeder
{
    public function run(): void
    {
        if (SiteVisit::count() > 0) {
            return;
        }

        $customers = User::where('role', UserRole::Customer)->get();
        $pages = [
            ['/', 'الصفحة الرئيسية'],
            ['/products', 'كتالوج المنتجات'],
            ['/products/smart-watch-ultra', 'تفاصيل منتج'],
            ['/products/wireless-noise-cancelling-headphones', 'تفاصيل منتج'],
            ['/cart', 'سلة التسوق'],
            ['/checkout', 'إتمام الطلب'],
            ['/branches', 'الفروع ومواقعنا'],
            ['/register', 'إنشاء حساب جديد'],
        ];
        $sources = ['مباشر', 'Google', 'Instagram', 'TikTok', 'X (Twitter)', 'Snapchat', 'WhatsApp'];
        $devices = ['mobile', 'mobile', 'mobile', 'desktop', 'desktop', 'tablet'];
        $browsers = ['Chrome', 'Safari', 'Edge', 'Firefox'];

        $rows = [];
        $now = now();

        // Historical visits over the last 30 days
        for ($d = 29; $d >= 0; $d--) {
            $day = $now->copy()->subDays($d);
            $sessionsToday = rand(8, 22);

            for ($s = 0; $s < $sessionsToday; $s++) {
                $sessionId = 'seed_' . $day->format('Ymd') . '_' . $s;
                $device = $devices[array_rand($devices)];
                $browser = $browsers[array_rand($browsers)];
                $source = $sources[array_rand($sources)];
                $userId = ($customers->isNotEmpty() && rand(1, 100) <= 30) ? $customers->random()->id : null;
                $pagesCount = rand(1, 4);

                for ($p = 0; $p < $pagesCount; $p++) {
                    [$path, $title] = $pages[array_rand($pages)];
                    $visitedAt = $day->copy()->setTime(rand(8, 23), rand(0, 59), rand(0, 59));
                    if ($visitedAt->isFuture()) {
                        $visitedAt = $now->copy()->subMinutes(rand(10, 120));
                    }

                    $rows[] = [
                        'session_id' => $sessionId,
                        'user_id' => $userId,
                        'ip_address' => '185.42.' . rand(10, 220) . '.' . rand(1, 250),
                        'path' => $path,
                        'page_title' => $title,
                        'referer_host' => $p === 0 ? $source : 'تصفح داخلي',
                        'device_type' => $device,
                        'browser' => $browser,
                        'user_agent' => 'Seeded-Browser/1.0',
                        'visited_at' => $visitedAt,
                        'created_at' => $visitedAt,
                        'updated_at' => $visitedAt,
                    ];
                }
            }
        }

        // Add live active sessions (last 1-3 minutes) so the owner sees live online data immediately
        if ($customers->isNotEmpty()) {
            foreach ($customers->take(2) as $idx => $cust) {
                $liveTime = $now->copy()->subSeconds(25 + ($idx * 55));
                $rows[] = [
                    'session_id' => 'live_customer_' . $cust->id,
                    'user_id' => $cust->id,
                    'ip_address' => '185.42.100.' . (10 + $idx),
                    'path' => $idx === 0 ? '/products' : '/cart',
                    'page_title' => $idx === 0 ? 'كتالوج المنتجات' : 'سلة التسوق',
                    'referer_host' => $idx === 0 ? 'Instagram' : 'Google',
                    'device_type' => $idx === 0 ? 'mobile' : 'desktop',
                    'browser' => $idx === 0 ? 'Safari' : 'Chrome',
                    'user_agent' => 'Seeded-Live/1.0',
                    'visited_at' => $liveTime,
                    'created_at' => $liveTime,
                    'updated_at' => $liveTime,
                ];
            }
        }

        for ($g = 1; $g <= 3; $g++) {
            $liveTime = $now->copy()->subSeconds($g * 40);
            [$path, $title] = $pages[$g % count($pages)];
            $rows[] = [
                'session_id' => 'live_guest_' . $g,
                'user_id' => null,
                'ip_address' => '95.186.14.' . (20 + $g),
                'path' => $path,
                'page_title' => $title,
                'referer_host' => $sources[$g],
                'device_type' => $g === 2 ? 'desktop' : 'mobile',
                'browser' => $g === 2 ? 'Chrome' : 'Safari',
                'user_agent' => 'Seeded-Live-Guest/1.0',
                'visited_at' => $liveTime,
                'created_at' => $liveTime,
                'updated_at' => $liveTime,
            ];
        }

        foreach (array_chunk($rows, 200) as $chunk) {
            SiteVisit::insert($chunk);
        }
    }
}
