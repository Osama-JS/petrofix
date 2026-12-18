<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Product;
use App\Models\SiteVisit;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Throwable;

class SystemHealthService
{
    public function getSnapshot(): array
    {
        $isEn = app()->getLocale() === 'en';

        return [
            'checkedAt' => now()->format('Y/m/d H:i:s'),
            'healthChecks' => $this->runHealthChecks($isEn),
            'server' => $this->getServerInfo(),
            'disk' => $this->getDiskInfo(),
            'database' => $this->getDatabaseMetrics(),
            'logs' => $this->getLogInfo(),
            'extensions' => $this->getPhpExtensions(),
        ];
    }

    protected function runHealthChecks(bool $isEn): array
    {
        $checks = [];

        // 1. Database check
        $dbStart = microtime(true);
        try {
            DB::select('SELECT 1');
            $ms = round((microtime(true) - $dbStart) * 1000, 1);
            $checks[] = [
                'key' => 'database',
                'name' => $isEn ? 'Database Connection' : 'اتصال قاعدة البيانات',
                'status' => 'ok',
                'detail' => $isEn
                    ? "Connected ({$ms} ms) — " . strtoupper((string) config('database.default'))
                    : "متصل بنجاح ({$ms} مللي ثانية) — " . strtoupper((string) config('database.default')),
            ];
        } catch (Throwable $e) {
            $checks[] = [
                'key' => 'database',
                'name' => $isEn ? 'Database Connection' : 'اتصال قاعدة البيانات',
                'status' => 'error',
                'detail' => $e->getMessage(),
            ];
        }

        // 2. Cache check
        try {
            $probeKey = 'store_s_health_probe';
            Cache::put($probeKey, 'ok', 10);
            $val = Cache::get($probeKey);
            Cache::forget($probeKey);
            $ok = $val === 'ok';
            $driver = (string) config('cache.default');
            $checks[] = [
                'key' => 'cache',
                'name' => $isEn ? 'Cache Engine' : 'نظام الكاش (Cache)',
                'status' => $ok ? 'ok' : 'warning',
                'detail' => $ok
                    ? ($isEn ? "Operational (Driver: {$driver})" : "يعمل بكفاءة (المشغّل: {$driver})")
                    : ($isEn ? "Unexpected cache response ({$driver})" : "استجابة غير متوقعة للكاش ({$driver})"),
            ];
        } catch (Throwable $e) {
            $checks[] = [
                'key' => 'cache',
                'name' => $isEn ? 'Cache Engine' : 'نظام الكاش (Cache)',
                'status' => 'error',
                'detail' => $e->getMessage(),
            ];
        }

        // 3. Storage & symlink check
        $storageWritable = is_writable(storage_path());
        $logsWritable = is_writable(storage_path('logs'));
        $publicLinkExists = file_exists(public_path('storage'));
        $storageOk = $storageWritable && $logsWritable && $publicLinkExists;
        $checks[] = [
            'key' => 'storage',
            'name' => $isEn ? 'Storage & Public Symlink' : 'التخزين ورابط الملفات العامة',
            'status' => $storageOk ? 'ok' : ($storageWritable ? 'warning' : 'error'),
            'detail' => $storageOk
                ? ($isEn ? 'Writable & public/storage linked' : 'قابل للكتابة ورابط public/storage فعّال')
                : (! $publicLinkExists
                    ? ($isEn ? 'public/storage symlink is missing' : 'رابط public/storage غير موجود')
                    : ($isEn ? 'Storage directory is not writable' : 'مجلد storage غير قابل للكتابة')),
        ];

        // 4. Reverb / WebSockets check
        $broadcastDriver = (string) config('broadcasting.default', 'log');
        $reverbHost = (string) config('reverb.servers.reverb.host', env('REVERB_HOST', '127.0.0.1'));
        $reverbPort = (int) config('reverb.servers.reverb.port', env('REVERB_PORT', 8080));
        $reverbReachable = false;
        if ($broadcastDriver === 'reverb') {
            $targetHost = $reverbHost === '0.0.0.0' ? '127.0.0.1' : $reverbHost;
            $fp = @fsockopen($targetHost, $reverbPort, $errno, $errstr, 0.3);
            if ($fp) {
                $reverbReachable = true;
                fclose($fp);
            }
        }
        $checks[] = [
            'key' => 'reverb',
            'name' => $isEn ? 'Realtime WebSockets (Reverb)' : 'البث الفوري للشات (Reverb)',
            'status' => $broadcastDriver !== 'reverb' ? 'warning' : ($reverbReachable ? 'ok' : 'warning'),
            'detail' => $broadcastDriver !== 'reverb'
                ? ($isEn ? "Driver is '{$broadcastDriver}'" : "المشغّل الحالي: {$broadcastDriver}")
                : ($reverbReachable
                    ? ($isEn ? "Listening on {$reverbHost}:{$reverbPort}" : "يعمل ومستمع على المنفذ {$reverbPort}")
                    : ($isEn ? "Configured on port {$reverbPort} (server offline)" : "مُعدّ على المنفذ {$reverbPort} (الخادم غير مشغّل حالياً)")),
        ];

        return $checks;
    }

    protected function getServerInfo(): array
    {
        return [
            'laravel_version' => app()->version(),
            'php_version' => PHP_VERSION,
            'environment' => app()->environment(),
            'debug_mode' => (bool) config('app.debug'),
            'timezone' => (string) config('app.timezone'),
            'locale' => app()->getLocale(),
            'os' => php_uname('s') . ' ' . php_uname('r'),
            'server_software' => $_SERVER['SERVER_SOFTWARE'] ?? php_sapi_name(),
            'memory_limit' => (string) ini_get('memory_limit'),
            'memory_usage_mb' => round(memory_get_usage(true) / 1048576, 1),
            'upload_max_filesize' => (string) ini_get('upload_max_filesize'),
            'post_max_size' => (string) ini_get('post_max_size'),
            'max_execution_time' => (string) ini_get('max_execution_time') . 's',
            'cache_driver' => (string) config('cache.default'),
            'session_driver' => (string) config('session.driver'),
            'queue_driver' => (string) config('queue.default'),
            'broadcast_driver' => (string) config('broadcasting.default'),
            'mail_driver' => (string) config('mail.default'),
        ];
    }

    protected function getDiskInfo(): array
    {
        $path = base_path();
        $total = @disk_total_space($path) ?: 0;
        $free = @disk_free_space($path) ?: 0;
        $used = max(0, $total - $free);
        $usedPercent = $total > 0 ? round(($used / $total) * 100, 1) : 0;

        $uploadsBytes = $this->directorySize(storage_path('app/public'));

        return [
            'total_gb' => round($total / 1073741824, 2),
            'free_gb' => round($free / 1073741824, 2),
            'used_gb' => round($used / 1073741824, 2),
            'used_percent' => $usedPercent,
            'uploads_mb' => round($uploadsBytes / 1048576, 2),
        ];
    }

    protected function getDatabaseMetrics(): array
    {
        $driver = DB::getDriverName();
        $version = null;
        $sizeMb = null;

        try {
            if ($driver === 'mysql') {
                $version = DB::selectOne('SELECT VERSION() as v')->v ?? null;
                $dbName = config('database.connections.mysql.database');
                $sizeRow = DB::selectOne(
                    'SELECT ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_mb FROM information_schema.TABLES WHERE table_schema = ?',
                    [$dbName]
                );
                $sizeMb = $sizeRow?->size_mb !== null ? (float) $sizeRow->size_mb : null;
            } elseif ($driver === 'sqlite') {
                $version = DB::selectOne('SELECT sqlite_version() as v')->v ?? null;
            }
        } catch (Throwable) {
            // Keep graceful defaults
        }

        return [
            'driver' => strtoupper($driver),
            'name' => config("database.connections.{$driver}.database"),
            'version' => $version,
            'size_mb' => $sizeMb,
            'counts' => [
                'products' => Schema::hasTable('products') ? Product::count() : 0,
                'orders' => Schema::hasTable('orders') ? Order::count() : 0,
                'users' => Schema::hasTable('users') ? User::count() : 0,
                'visits' => Schema::hasTable('site_visits') ? SiteVisit::count() : 0,
                'failed_jobs' => Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0,
                'pending_jobs' => Schema::hasTable('jobs') ? DB::table('jobs')->count() : 0,
            ],
        ];
    }

    protected function getLogInfo(): array
    {
        $logPath = storage_path('logs/laravel.log');
        if (! File::exists($logPath)) {
            return [
                'exists' => false,
                'size_kb' => 0,
                'modified_at' => null,
            ];
        }

        return [
            'exists' => true,
            'size_kb' => round(File::size($logPath) / 1024, 1),
            'modified_at' => date('Y/m/d H:i:s', File::lastModified($logPath)),
        ];
    }

    protected function getPhpExtensions(): array
    {
        $required = ['pdo_mysql', 'mbstring', 'openssl', 'curl', 'fileinfo', 'gd', 'bcmath', 'intl', 'zip', 'json'];

        return collect($required)->map(fn (string $ext) => [
            'name' => $ext,
            'loaded' => extension_loaded($ext),
        ])->all();
    }

    protected function directorySize(string $dir): int
    {
        if (! is_dir($dir)) {
            return 0;
        }
        $size = 0;
        try {
            foreach (File::allFiles($dir) as $file) {
                $size += $file->getSize();
            }
        } catch (Throwable) {
            return 0;
        }
        return $size;
    }
}
