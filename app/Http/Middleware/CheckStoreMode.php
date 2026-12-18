<?php

namespace App\Http\Middleware;

use App\Services\Settings\StoreSettingsService;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CheckStoreMode
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        if (
            $request->is('admin', 'admin/*', 'login', 'logout', 'webhooks/*', 'up', 'broadcasting/auth', 'coming-soon/subscribe')
            || ($request->user() && $request->user()->isAdmin())
        ) {
            return $next($request);
        }

        if ($this->settings->get('maintenance_enabled', false)) {
            return Inertia::render('Storefront/Maintenance', [
                'title' => $this->settings->get('maintenance_title'),
                'message' => $this->settings->get('maintenance_message'),
            ])->toResponse($request)->setStatusCode(503);
        }

        if ($this->settings->get('coming_soon_enabled', false)) {
            return Inertia::render('Storefront/ComingSoon', [
                'title' => $this->settings->get('coming_soon_title'),
                'message' => $this->settings->get('coming_soon_message'),
                'launch_date' => $this->settings->get('coming_soon_launch_date'),
            ])->toResponse($request);
        }

        return $next($request);
    }
}
