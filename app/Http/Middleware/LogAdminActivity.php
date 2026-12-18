<?php

namespace App\Http\Middleware;

use App\Models\AdminActivityLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class LogAdminActivity
{
    private const REDACTED_KEYS = [
        'password',
        'password_confirmation',
        'current_password',
        'mail_password',
        'access_token',
        'api_token',
        'secret_key',
        'webhook_secret',
        'notification_token',
        'entity_id_mada',
        'entity_id_visa_master',
        'entity_id_applepay',
        '_token',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        try {
            $user = $request->user();
            if (
                ! $user
                || ! $user->isAdmin()
                || ! $request->is('admin/*')
                || ! in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)
                || ! Schema::hasTable('admin_activity_logs')
            ) {
                return $response;
            }

            $routeName = $request->route()?->getName() ?? '';
            $module = $this->resolveModule($routeName, $request->path());
            [$actionAr, $actionEn] = $this->resolveActionLabels($request->method(), $routeName, $module);

            $payload = $this->sanitizePayload($request->except(self::REDACTED_KEYS));

            AdminActivityLog::create([
                'user_id' => $user->id,
                'method' => $request->method(),
                'module' => $module,
                'route_name' => $routeName ?: null,
                'action_ar' => $actionAr,
                'action_en' => $actionEn,
                'url' => mb_substr($request->fullUrl(), 0, 500),
                'ip_address' => $request->ip(),
                'user_agent' => mb_substr((string) $request->userAgent(), 0, 500),
                'payload_json' => empty($payload) ? null : $payload,
                'status_code' => $response->getStatusCode(),
            ]);
        } catch (Throwable) {
            // Never interrupt an admin action if audit logging fails
        }

        return $response;
    }

    private function resolveModule(string $routeName, string $path): string
    {
        if (str_starts_with($routeName, 'admin.')) {
            $parts = explode('.', $routeName);
            return $parts[1] ?? 'general';
        }

        $segments = explode('/', trim($path, '/'));
        return $segments[1] ?? 'general';
    }

    private function resolveActionLabels(string $method, string $routeName, string $module): array
    {
        $moduleAr = match ($module) {
            'products' => 'المنتجات',
            'categories', 'brands', 'attributes' => 'الأقسام والعلامات',
            'orders' => 'الطلبات',
            'customers' => 'العملاء',
            'staff' => 'الإداريين والصلاحيات',
            'coupons' => 'الكوبونات',
            'banners' => 'الإعلانات والبنرات',
            'reviews' => 'التقييمات',
            'branches' => 'الفروع',
            'about', 'content' => 'محتوى الموقع',
            'notifications' => 'الإشعارات',
            'settings' => 'إعدادات المتجر والدفع',
            'bank-transfers' => 'التحويلات البنكية',
            'profile' => 'الملف الشخصي',
            'system' => 'النظام والسيرفر',
            default => $module,
        };

        $verb = match ($method) {
            'POST' => ['إضافة / تنفيذ عملية في', 'Created / Executed in'],
            'PUT', 'PATCH' => ['تحديث بيانات في', 'Updated in'],
            'DELETE' => ['حذف عنصر من', 'Deleted from'],
            default => ['عملية في', 'Action in'],
        };

        $suffix = $routeName ? " ({$routeName})" : '';

        return [
            "{$verb[0]} {$moduleAr}",
            "{$verb[1]} {$module}{$suffix}",
        ];
    }

    private function sanitizePayload(array $input): array
    {
        $clean = [];
        foreach ($input as $k => $v) {
            $lower = strtolower((string) $k);
            if (
                str_contains($lower, 'password')
                || str_contains($lower, 'secret')
                || str_contains($lower, 'token')
            ) {
                $clean[$k] = '[REDACTED]';
                continue;
            }
            if (is_array($v)) {
                $clean[$k] = count($v) > 20 ? ['_count' => count($v)] : $this->sanitizePayload($v);
            } elseif (is_object($v)) {
                $clean[$k] = '[FILE]';
            } elseif (is_string($v) && mb_strlen($v) > 220) {
                $clean[$k] = mb_substr($v, 0, 220) . '…';
            } else {
                $clean[$k] = $v;
            }
        }

        return $clean;
    }
}
