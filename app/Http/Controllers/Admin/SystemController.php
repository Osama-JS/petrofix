<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteVisit;
use App\Services\Settings\StoreSettingsService;
use App\Services\SystemHealthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;
use Inertia\Response;

class SystemController extends Controller
{
    public function index(SystemHealthService $health): Response
    {
        return Inertia::render('Admin/System/Index', $health->getSnapshot());
    }

    public function action(Request $request, StoreSettingsService $settings): RedirectResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'in:clear_store_cache,clear_views,clear_routes_config,optimize_clear,clear_logs,prune_old_visits,storage_link'],
        ]);

        $isEn = app()->getLocale() === 'en';
        $action = $validated['action'];

        $message = match ($action) {
            'clear_store_cache' => (function () use ($isEn) {
                Cache::forget(StoreSettingsService::CACHE_KEY);
                Cache::flush();
                Artisan::call('cache:clear');
                return $isEn
                    ? 'Store settings and application cache cleared successfully.'
                    : 'تم حذف كاش المتجر وإعداداته بنجاح.';
            })(),

            'clear_views' => (function () use ($isEn) {
                Artisan::call('view:clear');
                return $isEn
                    ? 'Compiled Blade views cleared successfully.'
                    : 'تم مسح ملفات القوالب المجمّعة (Views) بنجاح.';
            })(),

            'clear_routes_config' => (function () use ($isEn) {
                Artisan::call('route:clear');
                Artisan::call('config:clear');
                return $isEn
                    ? 'Route and configuration caches cleared successfully.'
                    : 'تم مسح كاش المسارات والإعدادات (Routes & Config) بنجاح.';
            })(),

            'optimize_clear' => (function () use ($isEn) {
                Cache::forget(StoreSettingsService::CACHE_KEY);
                Artisan::call('optimize:clear');
                return $isEn
                    ? 'All system caches have been cleared successfully.'
                    : 'تم تنظيف جميع أنواع الكاش في النظام بالكامل بنجاح.';
            })(),

            'clear_logs' => (function () use ($isEn) {
                $logPath = storage_path('logs/laravel.log');
                if (File::exists($logPath)) {
                    File::put($logPath, '');
                }
                return $isEn
                    ? 'Application log file cleared successfully.'
                    : 'تم تفريغ ملف سجلات الأخطاء (laravel.log) بنجاح.';
            })(),

            'prune_old_visits' => (function () use ($isEn) {
                $deleted = SiteVisit::where('visited_at', '<', now()->subDays(90))->delete();
                return $isEn
                    ? "Pruned {$deleted} old visit records (older than 90 days)."
                    : "تم حذف {$deleted} سجل زيارة أقدم من 90 يوماً بنجاح.";
            })(),

            'storage_link' => (function () use ($isEn) {
                if (! file_exists(public_path('storage'))) {
                    Artisan::call('storage:link');
                }
                return $isEn
                    ? 'Public storage symlink verified successfully.'
                    : 'تم التحقق من ربط مجلد التخزين العام (storage:link) بنجاح.';
            })(),
        };

        return back()->with('success', $message);
    }
}
