<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Cart;
use App\Models\Order;
use App\Models\SiteVisit;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class TrafficAnalyticsService
{
    public function getOverview(int $days = 30): array
    {
        $isEn = app()->getLocale() === 'en';
        $days = in_array($days, [7, 30, 90, 365], true) ? $days : 30;
        $now = now();
        $from = $now->copy()->subDays($days - 1)->startOfDay();
        $prevFrom = $from->copy()->subDays($days);
        $prevTo = $from->copy()->subSecond();
        $onlineThreshold = $now->copy()->subMinutes(5);

        // 1. Live Online Sessions (last 5 minutes)
        $latestVisitIdsPerSession = SiteVisit::query()
            ->select(DB::raw('MAX(id) as max_id'))
            ->where('visited_at', '>=', $onlineThreshold)
            ->groupBy('session_id')
            ->pluck('max_id');

        $liveVisits = SiteVisit::query()
            ->with(['user' => fn ($q) => $q->withCount('orders')])
            ->whereIn('id', $latestVisitIdsPerSession)
            ->orderByDesc('visited_at')
            ->get();

        // Group online registered users (deduplicate if same user has 2 tabs/devices)
        $onlineCustomers = $liveVisits
            ->filter(fn (SiteVisit $v) => $v->user !== null)
            ->unique('user_id')
            ->values()
            ->map(fn (SiteVisit $v) => [
                'id' => $v->user->id,
                'name' => $v->user->name,
                'email' => $v->user->email,
                'phone' => $v->user->phone,
                'role' => $v->user->role?->value ?? (string) $v->user->role,
                'orders_count' => (int) ($v->user->orders_count ?? 0),
                'path' => $v->path,
                'page_title' => $this->localizePageTitle($v->page_title, $v->path, $isEn),
                'device_type' => $v->device_type,
                'browser' => $v->browser ?: ($isEn ? 'Unknown' : 'غير معروف'),
                'ip_address' => $v->ip_address,
                'last_seen_at' => $v->visited_at->toIso8601String(),
                'last_seen_human' => $this->formatAgo($v->visited_at, $now, $isEn),
            ]);

        $onlineGuests = $liveVisits
            ->filter(fn (SiteVisit $v) => $v->user === null)
            ->take(20)
            ->values()
            ->map(fn (SiteVisit $v) => [
                'session_short' => strtoupper(substr($v->session_id, 0, 8)),
                'path' => $v->path,
                'page_title' => $this->localizePageTitle($v->page_title, $v->path, $isEn),
                'device_type' => $v->device_type,
                'browser' => $v->browser ?: ($isEn ? 'Unknown' : 'غير معروف'),
                'referer_host' => $this->localizeRefererHost($v->referer_host, $isEn),
                'ip_address' => $v->ip_address,
                'last_seen_human' => $this->formatAgo($v->visited_at, $now, $isEn),
            ]);

        $onlineCustomersCount = $onlineCustomers->count();
        $onlineGuestsCount = $liveVisits->filter(fn (SiteVisit $v) => $v->user === null)->count();
        $onlineTotal = $onlineCustomersCount + $onlineGuestsCount;

        // 2. Period Traffic & Acquisition KPIs
        $totalVisits = SiteVisit::where('visited_at', '>=', $from)->count();
        $prevTotalVisits = SiteVisit::whereBetween('visited_at', [$prevFrom, $prevTo])->count();

        $uniqueVisitors = (int) SiteVisit::where('visited_at', '>=', $from)
            ->distinct('session_id')
            ->count('session_id');

        $prevUniqueVisitors = (int) SiteVisit::whereBetween('visited_at', [$prevFrom, $prevTo])
            ->distinct('session_id')
            ->count('session_id');

        $newAccounts = User::where('role', UserRole::Customer)
            ->where('created_at', '>=', $from)
            ->count();

        $prevNewAccounts = User::where('role', UserRole::Customer)
            ->whereBetween('created_at', [$prevFrom, $prevTo])
            ->count();

        $totalCustomersAllTime = User::where('role', UserRole::Customer)->count();

        $periodOrdersCount = Order::where('created_at', '>=', $from)
            ->where('status', '!=', 'cancelled')
            ->count();

        $orderingCustomersCount = (int) Order::where('created_at', '>=', $from)
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('user_id')
            ->distinct('user_id')
            ->count('user_id');

        $productViewers = (int) SiteVisit::where('visited_at', '>=', $from)
            ->where('path', 'like', '/products%')
            ->distinct('session_id')
            ->count('session_id');

        // Returning customers rate (all-time customers with >= 2 non-cancelled orders)
        $customersWithAnyOrder = (int) Order::where('status', '!=', 'cancelled')
            ->whereNotNull('user_id')
            ->distinct('user_id')
            ->count('user_id');

        $returningCustomersCount = (int) DB::table('orders')
            ->select('user_id')
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('user_id')
            ->groupBy('user_id')
            ->havingRaw('COUNT(*) >= 2')
            ->get()
            ->count();

        $activeCartsCount = Cart::where('updated_at', '>=', $now->copy()->subHours(24))
            ->whereHas('items')
            ->count();

        $acquisitionRate = $uniqueVisitors > 0 ? round(($newAccounts / $uniqueVisitors) * 100, 1) : 0.0;
        $buyerConversionRate = $uniqueVisitors > 0 ? round(($periodOrdersCount / $uniqueVisitors) * 100, 1) : 0.0;
        $returningRate = $customersWithAnyOrder > 0 ? round(($returningCustomersCount / $customersWithAnyOrder) * 100, 1) : 0.0;
        $avgPagesPerVisit = $uniqueVisitors > 0 ? round($totalVisits / $uniqueVisitors, 1) : 0.0;

        $visitsGrowth = $this->calcGrowthPercent($totalVisits, $prevTotalVisits);
        $accountsGrowth = $this->calcGrowthPercent($newAccounts, $prevNewAccounts);
        $uniqueGrowth = $this->calcGrowthPercent($uniqueVisitors, $prevUniqueVisitors);

        // 3. Time-series: Visits, Unique Visitors, New Accounts, Orders
        $acquisitionSeries = $this->buildSeries($days, $from, $now);

        // 4. Conversion Funnel
        $funnel = [
            [
                'stage' => $isEn ? 'Unique Store Visitors' : 'زوار فريدون للمتجر',
                'count' => $uniqueVisitors,
                'percent' => 100,
            ],
            [
                'stage' => $isEn ? 'Viewed Product Pages' : 'تصفحوا صفحات المنتجات',
                'count' => $productViewers,
                'percent' => $uniqueVisitors > 0 ? min(100, round(($productViewers / $uniqueVisitors) * 100, 1)) : 0,
            ],
            [
                'stage' => $isEn ? 'Created a New Account' : 'أنشأوا حساباً جديداً',
                'count' => $newAccounts,
                'percent' => $uniqueVisitors > 0 ? min(100, round(($newAccounts / $uniqueVisitors) * 100, 1)) : 0,
            ],
            [
                'stage' => $isEn ? 'Completed an Order' : 'عملاء أتمّوا طلباً',
                'count' => $orderingCustomersCount,
                'percent' => $uniqueVisitors > 0 ? min(100, round(($orderingCustomersCount / $uniqueVisitors) * 100, 1)) : 0,
            ],
        ];

        // 5. Device Breakdown
        $deviceLabels = $isEn
            ? [
                'mobile' => 'Mobile',
                'desktop' => 'Desktop',
                'tablet' => 'Tablet',
            ]
            : [
                'mobile' => 'جوال',
                'desktop' => 'كمبيوتر',
                'tablet' => 'تابلت',
            ];
        $deviceBreakdown = SiteVisit::query()
            ->select('device_type', DB::raw('COUNT(*) as visits'), DB::raw('COUNT(DISTINCT session_id) as unique_visitors'))
            ->where('visited_at', '>=', $from)
            ->groupBy('device_type')
            ->orderByDesc('visits')
            ->get()
            ->map(fn ($row) => [
                'key' => $row->device_type,
                'name' => $deviceLabels[$row->device_type] ?? $row->device_type,
                'visits' => (int) $row->visits,
                'unique_visitors' => (int) $row->unique_visitors,
            ])
            ->values();

        // 6. Traffic Sources (exclude internal navigation so external/direct sources stand out)
        $trafficSources = SiteVisit::query()
            ->select('referer_host', DB::raw('COUNT(*) as visits'), DB::raw('COUNT(DISTINCT session_id) as unique_visitors'))
            ->where('visited_at', '>=', $from)
            ->whereNotNull('referer_host')
            ->whereNotIn('referer_host', ['تصفح داخلي', 'Internal'])
            ->groupBy('referer_host')
            ->orderByDesc('visits')
            ->limit(7)
            ->get()
            ->map(fn ($row) => [
                'source' => $this->localizeRefererHost($row->referer_host, $isEn),
                'visits' => (int) $row->visits,
                'unique_visitors' => (int) $row->unique_visitors,
            ])
            ->values();

        // 7. Top Visited Pages
        $topPages = SiteVisit::query()
            ->select(
                'path',
                DB::raw('MAX(page_title) as page_title'),
                DB::raw('COUNT(*) as visits'),
                DB::raw('COUNT(DISTINCT session_id) as unique_visitors')
            )
            ->where('visited_at', '>=', $from)
            ->groupBy('path')
            ->orderByDesc('visits')
            ->limit(8)
            ->get()
            ->map(fn ($row) => [
                'path' => $row->path,
                'page_title' => $this->localizePageTitle($row->page_title, $row->path, $isEn),
                'visits' => (int) $row->visits,
                'unique_visitors' => (int) $row->unique_visitors,
                'share' => $totalVisits > 0 ? round(($row->visits / $totalVisits) * 100, 1) : 0,
            ])
            ->values();

        // 8. Recent Account Registrations
        $onlineUserIds = $onlineCustomers->pluck('id')->all();
        $recentAccounts = User::query()
            ->where('role', UserRole::Customer)
            ->withCount('orders')
            ->latest()
            ->limit(8)
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone,
                'orders_count' => (int) $u->orders_count,
                'is_online' => in_array($u->id, $onlineUserIds, true),
                'created_at' => $u->created_at->format('Y/m/d H:i'),
                'created_human' => $this->formatAgo($u->created_at, $now, $isEn),
            ])
            ->values();

        return [
            'days' => $days,
            'lastUpdated' => $now->format('H:i:s'),
            'kpis' => [
                'online_total' => $onlineTotal,
                'online_customers_count' => $onlineCustomersCount,
                'online_guests_count' => $onlineGuestsCount,
                'total_visits' => $totalVisits,
                'visits_growth' => $visitsGrowth,
                'unique_visitors' => $uniqueVisitors,
                'unique_growth' => $uniqueGrowth,
                'new_accounts' => $newAccounts,
                'accounts_growth' => $accountsGrowth,
                'total_customers' => $totalCustomersAllTime,
                'acquisition_rate' => $acquisitionRate,
                'buyer_conversion_rate' => $buyerConversionRate,
                'returning_rate' => $returningRate,
                'avg_pages_per_visit' => $avgPagesPerVisit,
                'active_carts_count' => $activeCartsCount,
            ],
            'acquisitionSeries' => $acquisitionSeries,
            'funnel' => $funnel,
            'onlineCustomers' => $onlineCustomers,
            'onlineGuests' => $onlineGuests,
            'deviceBreakdown' => $deviceBreakdown,
            'trafficSources' => $trafficSources,
            'topPages' => $topPages,
            'recentAccounts' => $recentAccounts,
        ];
    }

    protected function buildSeries(int $days, Carbon $from, Carbon $now): array
    {
        $useMonthly = $days >= 365;
        $dateFormat = $useMonthly ? '%Y-%m' : '%Y-%m-%d';
        $isSqlite = DB::getDriverName() === 'sqlite';

        $bucketExpr = fn (string $col) => $isSqlite
            ? "strftime('{$dateFormat}', {$col})"
            : "DATE_FORMAT({$col}, '{$dateFormat}')";

        $visitsGrouped = SiteVisit::query()
            ->selectRaw("{$bucketExpr('visited_at')} as bucket, COUNT(*) as visits, COUNT(DISTINCT session_id) as unique_visitors")
            ->where('visited_at', '>=', $from)
            ->groupBy('bucket')
            ->get()
            ->keyBy('bucket');

        $accountsGrouped = User::query()
            ->selectRaw("{$bucketExpr('created_at')} as bucket, COUNT(*) as registrations")
            ->where('role', UserRole::Customer)
            ->where('created_at', '>=', $from)
            ->groupBy('bucket')
            ->get()
            ->keyBy('bucket');

        $ordersGrouped = Order::query()
            ->selectRaw("{$bucketExpr('created_at')} as bucket, COUNT(*) as orders")
            ->where('created_at', '>=', $from)
            ->where('status', '!=', 'cancelled')
            ->groupBy('bucket')
            ->get()
            ->keyBy('bucket');

        $series = [];

        if ($useMonthly) {
            for ($i = 11; $i >= 0; $i--) {
                $dt = $now->copy()->subMonths($i);
                $bucket = $dt->format('Y-m');
                $series[] = [
                    'label' => $dt->format('Y/m'),
                    'visits' => (int) ($visitsGrouped[$bucket]->visits ?? 0),
                    'unique_visitors' => (int) ($visitsGrouped[$bucket]->unique_visitors ?? 0),
                    'registrations' => (int) ($accountsGrouped[$bucket]->registrations ?? 0),
                    'orders' => (int) ($ordersGrouped[$bucket]->orders ?? 0),
                ];
            }
        } else {
            for ($i = $days - 1; $i >= 0; $i--) {
                $dt = $now->copy()->subDays($i);
                $bucket = $dt->format('Y-m-d');
                $series[] = [
                    'label' => $dt->format('m/d'),
                    'visits' => (int) ($visitsGrouped[$bucket]->visits ?? 0),
                    'unique_visitors' => (int) ($visitsGrouped[$bucket]->unique_visitors ?? 0),
                    'registrations' => (int) ($accountsGrouped[$bucket]->registrations ?? 0),
                    'orders' => (int) ($ordersGrouped[$bucket]->orders ?? 0),
                ];
            }
        }

        return $series;
    }

    protected function calcGrowthPercent(int $current, int $previous): ?float
    {
        if ($previous <= 0) {
            return $current > 0 ? 100.0 : 0.0;
        }
        return round((($current - $previous) / $previous) * 100, 1);
    }

    protected function formatAgo(Carbon $time, Carbon $now, bool $isEn = false): string
    {
        $seconds = max(0, (int) $time->diffInSeconds($now));
        if ($seconds < 45) {
            return $isEn ? 'Just now' : 'الآن';
        }
        if ($seconds < 3600) {
            $mins = (int) floor($seconds / 60);
            if ($isEn) {
                return $mins === 1 ? '1 min ago' : "{$mins} mins ago";
            }
            return $mins === 1 ? 'منذ دقيقة' : ($mins === 2 ? 'منذ دقيقتين' : "منذ {$mins} دقائق");
        }
        if ($seconds < 86400) {
            $hours = (int) floor($seconds / 3600);
            if ($isEn) {
                return $hours === 1 ? '1 hour ago' : "{$hours} hours ago";
            }
            return $hours === 1 ? 'منذ ساعة' : ($hours === 2 ? 'منذ ساعتين' : "منذ {$hours} ساعات");
        }
        $days = (int) floor($seconds / 86400);
        if ($isEn) {
            return $days === 1 ? '1 day ago' : "{$days} days ago";
        }
        return $days === 1 ? 'منذ يوم' : ($days === 2 ? 'منذ يومين' : "منذ {$days} أيام");
    }

    protected function localizeRefererHost(?string $refererHost, bool $isEn): string
    {
        if (!$refererHost || $refererHost === 'مباشر' || $refererHost === 'Direct') {
            return $isEn ? 'Direct' : 'مباشر';
        }
        if ($refererHost === 'تصفح داخلي' || $refererHost === 'Internal') {
            return $isEn ? 'Internal' : 'تصفح داخلي';
        }
        return $refererHost;
    }

    protected function localizePageTitle(?string $pageTitle, string $path, bool $isEn): string
    {
        $title = $pageTitle ?: $path;
        if (!$isEn) {
            return $title;
        }

        $exactMap = [
            'الرئيسية' => 'Home',
            'الصفحة الرئيسية' => 'Home',
            'المنتجات' => 'Products',
            'صفحة المنتجات' => 'Products Page',
            'كتالوج المنتجات' => 'Products Page',
            'سلة التسوق' => 'Shopping Cart',
            'السلة' => 'Shopping Cart',
            'إتمام الطلب' => 'Checkout',
            'المفضلة' => 'Wishlist',
            'قائمة المفضلة' => 'Wishlist',
            'طلباتي' => 'My Orders',
            'حسابي' => 'My Account',
            'الملف الشخصي' => 'Profile',
            'تسجيل الدخول' => 'Sign In',
            'إنشاء حساب' => 'Create Account',
            'العروض' => 'Deals & Offers',
            'الأقسام' => 'Categories',
            'الفروع' => 'Branches',
            'تواصل معنا' => 'Contact Us',
            'تفاصيل المنتج' => 'Product Details',
            'تفاصيل الطلب' => 'Order Details',
        ];

        if (isset($exactMap[$title])) {
            return $exactMap[$title];
        }

        if ($path === '/' || $path === '') {
            return 'Home';
        }
        if (str_starts_with($path, '/products/')) {
            return 'Product Details';
        }
        if ($path === '/products') {
            return 'Products';
        }
        if (str_starts_with($path, '/cart')) {
            return 'Shopping Cart';
        }
        if (str_starts_with($path, '/checkout')) {
            return 'Checkout';
        }
        if (str_starts_with($path, '/wishlist')) {
            return 'Wishlist';
        }
        if (str_starts_with($path, '/orders')) {
            return 'My Orders';
        }
        if (str_starts_with($path, '/login')) {
            return 'Sign In';
        }
        if (str_starts_with($path, '/register')) {
            return 'Create Account';
        }

        return $title;
    }
}
