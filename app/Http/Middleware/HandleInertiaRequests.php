<?php

namespace App\Http\Middleware;

use App\Enums\BannerPosition;
use App\Enums\UserRole;
use App\Models\Banner;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderMessage;
use App\Models\Product;
use App\Models\Review;
use App\Models\ServiceAppointment;
use App\Models\User;
use App\Models\WholesaleRequest;
use App\Models\Wishlist;
use App\Services\Notifications\NotificationService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly NotificationService $notifications
    ) {
    }

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $locale = app()->getLocale() === 'en' ? 'en' : 'ar';
        $isAdminRoute = $request->is('admin') || $request->is('admin/*');

        $roleLabel = match ($user?->role?->value) {
            'super_admin' => $locale === 'en' ? 'Super Admin' : 'المدير العام',
            'manager' => $locale === 'en' ? 'Manager' : 'مدير المتجر',
            'staff' => $locale === 'en' ? 'Staff' : 'موظف',
            default => $locale === 'en' ? 'Customer' : 'عميل',
        };

        // Single cart lookup per storefront request (skipped completely on /admin/*)
        $cartSnapshot = $isAdminRoute
            ? ['count' => 0, 'map' => []]
            : $this->resolveCartSnapshot($request);

        return [
            ...parent::share($request),
            'locale' => $locale,
            'dir' => $locale === 'en' ? 'ltr' : 'rtl',
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'role' => $user->role?->value ?? 'customer',
                    'role_label' => $roleLabel,
                    'is_admin' => $user->isAdmin(),
                    'permissions' => $user->role === UserRole::SuperAdmin
                        ? array_keys(User::AVAILABLE_PERMISSIONS)
                        : (is_array($user->permissions) ? $user->permissions : []),
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
            'storeSettings' => fn () => $this->settings->publicSettings(),
            'cartCount' => $cartSnapshot['count'],
            'cartItemsMap' => $cartSnapshot['map'],
            'topBarBanner' => fn () => $isAdminRoute ? null : Cache::remember(
                'storefront.banner.topbar.v1',
                120,
                fn () => Banner::currentlyActive()->where('position', BannerPosition::TopBar->value)->first()
            ),
            'popupBanner' => fn () => $isAdminRoute ? null : Cache::remember(
                'storefront.banner.popup.v1',
                120,
                fn () => Banner::currentlyActive()->where('position', BannerPosition::Popup->value)->first()
            ),
            'navCategories' => fn () => $isAdminRoute ? [] : Cache::remember(
                'storefront.nav_categories.v1',
                300,
                fn () => Category::where('is_active', true)
                    ->whereNull('parent_id')
                    ->orderBy('sort_order')
                    ->take(7)
                    ->get(['id', 'name', 'slug'])
            ),
            'adminBadges' => fn () => ($isAdminRoute && $user && $user->isAdmin())
                ? Cache::remember('admin.sidebar_badges.v1', 20, fn () => $this->resolveAdminBadges())
                : null,
            'userNotifications' => fn () => $user
                ? $this->notifications->latestForUser($user, 15)
                : ['unread_count' => 0, 'items' => []],
            'wishlistProductIds' => fn () => (! $isAdminRoute && $user)
                ? Wishlist::where('user_id', $user->id)->pluck('product_id')->map(fn ($id) => (int) $id)->values()->all()
                : [],
        ];
    }

    private function resolveCartSnapshot(Request $request): array
    {
        $cartToken = $request->session()->get('cart_token');
        $cart = $request->user()
            ? Cart::where('user_id', $request->user()->id)->first(['id'])
            : ($cartToken ? Cart::whereNull('user_id')->where('session_id', $cartToken)->first(['id']) : null);

        if (! $cart) {
            return ['count' => 0, 'map' => []];
        }

        $count = 0;
        $map = [];
        foreach ($cart->items()->get(['id', 'product_id', 'quantity']) as $item) {
            $qty = (int) $item->quantity;
            $count += $qty;
            $pid = (string) $item->product_id;
            if (! isset($map[$pid])) {
                $map[$pid] = [
                    'item_id' => $item->id,
                    'quantity' => $qty,
                ];
            } else {
                $map[$pid]['quantity'] += $qty;
            }
        }

        return ['count' => $count, 'map' => $map];
    }

    private function resolveAdminBadges(): array
    {
        return [
            'pending_orders' => Order::where('status', 'pending')->count(),
            'unread_messages' => OrderMessage::where('sender_type', 'customer')->where('is_read', false)->count(),
            'pending_reviews' => Review::where('is_approved', false)->count(),
            'low_stock' => Product::where('track_stock', true)->whereColumn('stock_quantity', '<=', 'low_stock_threshold')->count(),
            'pending_appointments' => ServiceAppointment::where('status', 'pending')->count(),
            'new_wholesale' => WholesaleRequest::where('status', 'new')->count(),
        ];
    }
}
