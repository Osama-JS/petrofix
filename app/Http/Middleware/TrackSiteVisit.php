<?php

namespace App\Http\Middleware;

use App\Models\SiteVisit;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TrackSiteVisit
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($this->shouldTrack($request, $response)) {
            $this->recordVisit($request);
        }

        return $response;
    }

    protected function shouldTrack(Request $request, Response $response): bool
    {
        if (! $request->isMethod('GET')) {
            return false;
        }

        if ($response->getStatusCode() >= 400) {
            return false;
        }

        // Skip non-Inertia JSON/AJAX API requests
        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return false;
        }

        $path = ltrim($request->path(), '/');

        $excludedPrefixes = [
            'admin',
            'webhooks',
            'broadcasting',
            'up',
            'sitemap.xml',
            'storage',
            'build',
            'favicon',
            '_debugbar',
        ];

        foreach ($excludedPrefixes as $prefix) {
            if ($path === $prefix || str_starts_with($path, $prefix . '/')) {
                return false;
            }
        }

        return true;
    }

    protected function recordVisit(Request $request): void
    {
        try {
            $sessionId = $request->hasSession() ? $request->session()->getId() : md5(($request->ip() ?? '') . ($request->userAgent() ?? ''));
            $path = '/' . ltrim($request->path(), '/');
            $userId = $request->user()?->id;
            $now = now();

            // Throttle duplicate hits to the exact same path within 60 seconds
            $recent = SiteVisit::query()
                ->where('session_id', $sessionId)
                ->where('path', $path)
                ->where('visited_at', '>=', $now->copy()->subSeconds(60))
                ->latest('visited_at')
                ->first();

            if ($recent) {
                $recent->update([
                    'visited_at' => $now,
                    'user_id' => $userId ?? $recent->user_id,
                ]);
                return;
            }

            $ua = (string) $request->userAgent();

            SiteVisit::create([
                'session_id' => $sessionId,
                'user_id' => $userId,
                'ip_address' => $request->ip(),
                'path' => mb_substr($path, 0, 255),
                'page_title' => $this->resolvePageTitle($path),
                'referer_host' => $this->resolveRefererHost($request),
                'device_type' => $this->detectDevice($ua),
                'browser' => $this->detectBrowser($ua),
                'user_agent' => mb_substr($ua, 0, 500),
                'visited_at' => $now,
            ]);
        } catch (\Throwable) {
            // Never disrupt user navigation if visit tracking fails
        }
    }

    protected function resolvePageTitle(string $path): string
    {
        return match (true) {
            $path === '/' => 'الصفحة الرئيسية',
            $path === '/about' => 'من نحن',
            $path === '/products' => 'صفحة المنتجات',
            str_starts_with($path, '/products/') => 'تفاصيل منتج',
            $path === '/cart' => 'سلة التسوق',
            str_starts_with($path, '/checkout') => 'إتمام الطلب',
            $path === '/branches' => 'الفروع ومواقعنا',
            $path === '/login' => 'تسجيل الدخول',
            $path === '/register' => 'إنشاء حساب جديد',
            $path === '/account' => 'لوحة حساب العميل',
            str_starts_with($path, '/account/orders') => 'طلبات العميل',
            str_starts_with($path, '/account/wishlist') => 'قائمة المفضلة',
            str_starts_with($path, '/account/addresses') => 'عناوين التوصيل',
            str_starts_with($path, '/account/profile') => 'الملف الشخصي',
            default => $path,
        };
    }

    protected function resolveRefererHost(Request $request): string
    {
        $referer = $request->headers->get('referer');
        if (! $referer) {
            return 'مباشر';
        }

        $host = parse_url($referer, PHP_URL_HOST);
        if (! $host || $host === $request->getHost()) {
            return 'تصفح داخلي';
        }

        $host = preg_replace('/^www\./i', '', strtolower($host));

        return match (true) {
            str_contains($host, 'google.') => 'Google',
            str_contains($host, 'instagram.') => 'Instagram',
            str_contains($host, 'tiktok.') => 'TikTok',
            str_contains($host, 'snapchat.') => 'Snapchat',
            str_contains($host, 'twitter.') || str_contains($host, 'x.com') || $host === 't.co' => 'X (Twitter)',
            str_contains($host, 'facebook.') || str_contains($host, 'fb.') => 'Facebook',
            str_contains($host, 'whatsapp.') => 'WhatsApp',
            default => mb_substr($host, 0, 120),
        };
    }

    protected function detectDevice(string $ua): string
    {
        $lower = strtolower($ua);
        if (str_contains($lower, 'ipad') || str_contains($lower, 'tablet')) {
            return 'tablet';
        }
        if (preg_match('/mobile|android|iphone|ipod|blackberry|opera mini|iemobile/i', $ua)) {
            return 'mobile';
        }
        return 'desktop';
    }

    protected function detectBrowser(string $ua): string
    {
        return match (true) {
            str_contains($ua, 'Edg/') => 'Edge',
            str_contains($ua, 'OPR/') || str_contains($ua, 'Opera') => 'Opera',
            str_contains($ua, 'Chrome/') => 'Chrome',
            str_contains($ua, 'Firefox/') => 'Firefox',
            str_contains($ua, 'Safari/') => 'Safari',
            default => 'أخرى',
        };
    }
}
