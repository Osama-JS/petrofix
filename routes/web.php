<?php

use App\Http\Controllers\Admin\AboutPageController;
use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Admin\AppointmentController;
use App\Http\Controllers\Admin\AttributeController;
use App\Http\Controllers\Admin\BannerController;
use App\Http\Controllers\Admin\BranchController as AdminBranchController;
use App\Http\Controllers\Admin\BrandController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\BankTransferController;
use App\Http\Controllers\Admin\ContactMessageController;
use App\Http\Controllers\Admin\ContentManagementController;
use App\Http\Controllers\Admin\CustomerController;
use App\Http\Controllers\Admin\EquipmentController;
use App\Http\Controllers\Admin\NotificationManagementController;
use App\Http\Controllers\Admin\ProfileController as AdminProfileController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\StaffController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\NotificationFeedController;
use App\Http\Controllers\SecureMediaController;
use App\Http\Controllers\SeoController;
use App\Http\Controllers\Admin\CouponController;
use App\Http\Controllers\Admin\GlobalSearchController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\PaymentSettingController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Admin\StoreSettingController;
use App\Http\Controllers\Admin\SystemController;
use App\Http\Controllers\Admin\TrafficController;
use App\Http\Controllers\Admin\VehicleController as AdminVehicleController;
use App\Http\Controllers\Admin\WholesaleRequestController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Customer\AddressController;
use App\Http\Controllers\Customer\OrderController as CustomerOrderController;
use App\Http\Controllers\Customer\ProfileController;
use App\Http\Controllers\Customer\WishlistController;
use App\Http\Controllers\Shared\OrderChatController;
use App\Http\Controllers\Storefront\AboutController as StorefrontAboutController;
use App\Http\Controllers\Storefront\BranchController as StorefrontBranchController;
use App\Http\Controllers\Storefront\CartController;
use App\Http\Controllers\Storefront\CatalogController;
use App\Http\Controllers\Storefront\CheckoutController;
use App\Http\Controllers\Storefront\HomeController;
use App\Http\Controllers\Storefront\LegalAndContactController;
use App\Http\Controllers\Storefront\PaymentController;
use App\Http\Controllers\Storefront\PetrofixPagesController;
use App\Http\Controllers\Storefront\ReviewController as StorefrontReviewController;
use App\Http\Controllers\Storefront\VehicleFinderController;
use App\Models\ComingSoonSubscriber;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Technical SEO Endpoints (Dynamic XML Sitemap & Robots)
Route::get('/sitemap.xml', [SeoController::class, 'sitemap'])->name('seo.sitemap');
Route::get('/robots.txt', [SeoController::class, 'robots'])->name('seo.robots');

// Storefront Public Routes
Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/about', [StorefrontAboutController::class, 'index'])->name('about.index');
Route::get('/services', [PetrofixPagesController::class, 'services'])->name('services.index');
Route::get('/equipment', [PetrofixPagesController::class, 'equipment'])->name('equipment.index');
Route::get('/book', [PetrofixPagesController::class, 'bookingForm'])->name('booking.index');
Route::post('/book', [PetrofixPagesController::class, 'storeBooking'])->middleware('throttle:6,1')->name('booking.store');
Route::get('/wholesale', [PetrofixPagesController::class, 'wholesaleForm'])->name('wholesale.index');
Route::post('/wholesale', [PetrofixPagesController::class, 'storeWholesale'])->middleware('throttle:6,1')->name('wholesale.store');
Route::get('/vehicles', [VehicleFinderController::class, 'index'])->name('vehicles.index');
Route::get('/vehicles/years', [VehicleFinderController::class, 'years'])->name('vehicles.years');
Route::get('/vehicles/fitments', [VehicleFinderController::class, 'fitments'])->name('vehicles.fitments');
Route::post('/vehicles/parse-description', [VehicleFinderController::class, 'parseDescription'])->middleware('throttle:30,1')->name('vehicles.parse-description');
Route::post('/vehicles/add-bundle', [VehicleFinderController::class, 'addBundleToCart'])->middleware('throttle:20,1')->name('vehicles.add-bundle');
Route::get('/return-policy', [LegalAndContactController::class, 'returnPolicy'])->name('policy.return');
Route::get('/privacy-policy', [LegalAndContactController::class, 'privacyPolicy'])->name('policy.privacy');
Route::get('/terms', [LegalAndContactController::class, 'terms'])->name('policy.terms');
Route::get('/contact', [LegalAndContactController::class, 'contact'])->name('contact.index');
Route::post('/contact', [LegalAndContactController::class, 'submitContact'])->middleware('throttle:5,1')->name('contact.store');
Route::get('/products', [CatalogController::class, 'index'])->name('products.index');
Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('products.show');
Route::get('/search/live', [CatalogController::class, 'liveSearch'])->name('search.live');

// Cart Routes
Route::get('/cart', [CartController::class, 'index'])->name('cart.index');
Route::get('/cart/mini', [CartController::class, 'mini'])->name('cart.mini');
Route::post('/cart/add', [CartController::class, 'add'])->name('cart.add');
Route::patch('/cart/items/{cartItem}', [CartController::class, 'updateItem'])->name('cart.items.update');
Route::delete('/cart/items/{cartItem}', [CartController::class, 'removeItem'])->name('cart.items.destroy');
Route::delete('/cart/bundles/{fitmentId}', [CartController::class, 'removeBundle'])->name('cart.bundles.destroy');
Route::delete('/cart/clear', [CartController::class, 'clear'])->name('cart.clear');
Route::post('/cart/coupon', [CartController::class, 'applyCoupon'])->middleware('throttle:10,1')->name('cart.coupon.apply');
Route::delete('/cart/coupon', [CartController::class, 'removeCoupon'])->name('cart.coupon.remove');

// Checkout & Payments (Authenticated)
Route::middleware('auth')->group(function () {
    Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
    Route::post('/checkout', [CheckoutController::class, 'store'])->name('checkout.store');

    Route::get('/payments/{order}/initiate', [PaymentController::class, 'initiate'])->middleware('throttle:15,1')->name('payments.initiate');
    Route::get('/payments/{order}/hyperpay', [PaymentController::class, 'hyperpayWidget'])->name('payments.hyperpay.widget');
    Route::get('/payments/{gateway}/callback/{order}', [PaymentController::class, 'callback'])->name('payments.callback');

    // Per-Order Live Chat (Laravel Reverb)
    Route::get('/orders/{order}/messages', [OrderChatController::class, 'index'])->name('orders.messages.index');
    Route::post('/orders/{order}/messages', [OrderChatController::class, 'store'])->middleware('throttle:30,1')->name('orders.messages.store');
    Route::post('/orders/{order}/messages/read', [OrderChatController::class, 'markRead'])->name('orders.messages.read');

    // ZATCA-Compliant Printable Tax Invoice (PDF)
    Route::get('/orders/{order}/invoice', [InvoiceController::class, 'show'])->name('orders.invoice');

    // Authorized Private Media Streaming (Bank Transfer Receipts, COD Receipts, Chat Attachments)
    Route::get('/secure-files/bank-transfers/{bankTransfer}/receipt', [SecureMediaController::class, 'bankTransferReceipt'])->name('secure-files.bank-transfer');
    Route::get('/secure-files/orders/{order}/cod-receipt', [SecureMediaController::class, 'codReceipt'])->name('secure-files.cod-receipt');
    Route::get('/secure-files/order-messages/{orderMessage}/attachment', [SecureMediaController::class, 'orderMessageAttachment'])->name('secure-files.order-message');
});

// Payment Webhooks (CSRF Exempt, Rate Limited)
Route::post('/webhooks/payments/{gateway}', [PaymentController::class, 'webhook'])->middleware('throttle:60,1')->name('webhooks.payment');

// Storefront Branches & Reviews (Phase 10)
Route::get('/branches', [StorefrontBranchController::class, 'index'])->name('branches.index');
Route::post('/products/{product}/reviews', [StorefrontReviewController::class, 'store'])->middleware('auth')->name('products.reviews.store');

Route::post('/coming-soon/subscribe', function (Request $request) {
    $validated = $request->validate([
        'email' => ['required', 'email', 'max:190'],
    ], [
        'email.required' => 'يرجى إدخال البريد الإلكتروني.',
        'email.email' => 'صيغة البريد الإلكتروني غير صحيحة.',
    ]);

    ComingSoonSubscriber::firstOrCreate(['email' => $validated['email']]);

    return back()->with('success', 'تم تسجيل بريدك بنجاح، سنُعلمك فور افتتاح المتجر!');
})->middleware('throttle:10,1')->name('coming-soon.subscribe');

Route::post('/locale', function (Request $request) {
    $validated = $request->validate([
        'locale' => ['required', 'in:ar,en'],
    ]);

    $locale = $validated['locale'];
    $request->session()->put('locale', $locale);

    return back()->withCookie(cookie('locale', $locale, 60 * 24 * 365));
})->name('locale.switch');

// Authentication Routes
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('login.store');
    if (app()->environment('local', 'testing') && (bool) env('ALLOW_DEV_QUICK_LOGIN', false)) {
        Route::post('/dev/quick-login/{role}', [AuthController::class, 'quickLogin'])->name('dev.quick-login');
    }
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1')->name('register.store');

    // Registration Email OTP Verification
    Route::get('/verify-email-otp', [AuthController::class, 'showVerifyOtp'])->name('otp.verify.show');
    Route::post('/verify-email-otp', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1')->name('otp.verify.submit');
    Route::post('/verify-email-otp/resend', [AuthController::class, 'resendOtp'])->middleware('throttle:5,1')->name('otp.verify.resend');

    // Forgot & Reset Password via Email OTP
    Route::get('/forgot-password', [AuthController::class, 'showForgotPassword'])->name('password.request');
    Route::post('/forgot-password', [AuthController::class, 'sendPasswordResetOtp'])->middleware('throttle:5,1')->name('password.email');
    Route::get('/reset-password', [AuthController::class, 'showResetPassword'])->name('password.reset');
    Route::post('/reset-password', [AuthController::class, 'resetPasswordWithOtp'])->middleware('throttle:5,1')->name('password.update');
});

Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

// Customer Dashboard Routes (Phase 7)
Route::middleware('auth')->prefix('account')->name('customer.')->group(function () {
    Route::get('/', function (Request $request) {
        $user = $request->user();
        return Inertia::render('Customer/Dashboard', [
            'stats' => [
                'orders_count' => $user->orders()->count(),
                'active_orders_count' => $user->orders()->whereNotIn('status', ['delivered', 'cancelled', 'returned'])->count(),
                'wishlist_count' => \App\Models\Wishlist::where('user_id', $user->id)->count(),
                'addresses_count' => $user->addresses()->count(),
            ],
            'recentOrders' => $user->orders()->withCount('items')->latest()->take(5)->get(),
        ]);
    })->name('dashboard');

    Route::get('/orders', [CustomerOrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order}', [CustomerOrderController::class, 'show'])->name('orders.show');
    Route::post('/orders/{order}/cancel', [CustomerOrderController::class, 'cancel'])->name('orders.cancel');

    Route::get('/wishlist', [WishlistController::class, 'index'])->name('wishlist.index');
    Route::post('/wishlist/{product}', [WishlistController::class, 'toggle'])->name('wishlist.toggle');

    Route::get('/addresses', [AddressController::class, 'index'])->name('addresses.index');
    Route::post('/addresses', [AddressController::class, 'store'])->name('addresses.store');
    Route::patch('/addresses/{address}/default', [AddressController::class, 'setDefault'])->name('addresses.default');
    Route::delete('/addresses/{address}', [AddressController::class, 'destroy'])->name('addresses.destroy');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.index');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');
});

// Authenticated User Notifications Feed (In-App + Browser Polling/Read)
Route::middleware('auth')->prefix('notifications')->name('notifications.')->group(function () {
    Route::get('/feed', [NotificationFeedController::class, 'feed'])->name('feed');
    Route::post('/read-all', [NotificationFeedController::class, 'markAllAsRead'])->name('read-all');
    Route::post('/{notification}/read', [NotificationFeedController::class, 'markAsRead'])->name('read');
    Route::delete('/{notification}', [NotificationFeedController::class, 'destroy'])->name('destroy');
});

// Admin Panel Routes
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', function () {
        $last7Days = collect(range(6, 0))->map(function ($daysAgo) {
            $date = now()->subDays($daysAgo)->toDateString();
            $dayOrders = Order::whereDate('created_at', $date)->where('status', '!=', 'cancelled');
            return [
                'date' => now()->subDays($daysAgo)->format('m/d'),
                'revenue' => round((float) (clone $dayOrders)->sum('total'), 2),
                'orders' => (clone $dayOrders)->count(),
            ];
        })->values();

        $statusBreakdown = Order::query()
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        $lowStockProducts = Product::query()
            ->where('track_stock', true)
            ->whereColumn('stock_quantity', '<=', 'low_stock_threshold')
            ->orderBy('stock_quantity')
            ->take(5)
            ->get(['id', 'name', 'sku', 'stock_quantity', 'low_stock_threshold']);

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'total_sales' => round((float) Order::where('status', '!=', 'cancelled')->sum('total'), 2),
                'paid_sales' => round((float) Order::where('payment_status', 'paid')->sum('total'), 2),
                'orders_count' => Order::count(),
                'pending_orders' => Order::where('status', 'pending')->count(),
                'products_count' => Product::count(),
                'active_products' => Product::where('is_active', true)->count(),
                'customers_count' => User::where('role', 'customer')->count(),
                'unread_chats' => \App\Models\OrderMessage::where('sender_type', 'customer')->where('is_read', false)->count(),
            ],
            'salesChart' => $last7Days,
            'statusBreakdown' => $statusBreakdown,
            'lowStockProducts' => $lowStockProducts,
            'recentOrders' => Order::with('user:id,name')->withCount('items')->latest()->take(6)->get(),
        ]);
    })->name('dashboard');

    // Store Analytics, Reports & Traffic (permission:view_analytics)
    Route::middleware('permission:view_analytics')->group(function () {
        Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');
        Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('/reports/print', [ReportController::class, 'print'])->name('reports.print');
        Route::get('/traffic', [TrafficController::class, 'index'])->name('traffic.index');
    });

    // Global Admin Search
    Route::get('/global-search', GlobalSearchController::class)->name('global-search');

    // Store Settings & Payment Gateways (permission:manage_settings)
    Route::middleware('permission:manage_settings')->group(function () {
        Route::get('/settings', [StoreSettingController::class, 'index'])->name('settings.index');
        Route::post('/settings', [StoreSettingController::class, 'update'])->name('settings.update');
        Route::post('/settings/reset-theme', [StoreSettingController::class, 'resetTheme'])->name('settings.reset-theme');
        Route::post('/settings/test-mail', [StoreSettingController::class, 'testMail'])->name('settings.test-mail');
        Route::post('/settings/refresh-sitemap', [StoreSettingController::class, 'refreshSitemap'])->name('settings.refresh-sitemap');
        Route::get('/settings/download-sitemap', [StoreSettingController::class, 'downloadSitemap'])->name('settings.download-sitemap');
        Route::get('/settings/payments', [PaymentSettingController::class, 'index'])->name('settings.payments');
        Route::post('/settings/payments', [PaymentSettingController::class, 'update'])->name('settings.payments.update');
    });

    // System, Hosting, Server Health & Audit Logs (permission:manage_system)
    Route::middleware('permission:manage_system')->group(function () {
        Route::get('/system', [SystemController::class, 'index'])->name('system.index');
        Route::post('/system/action', [SystemController::class, 'action'])->name('system.action');
        Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
    });

    // Notifications Management Center (permission:manage_notifications)
    Route::middleware('permission:manage_notifications')->group(function () {
        Route::get('/notifications', [NotificationManagementController::class, 'index'])->name('notifications.index');
        Route::post('/notifications/send', [NotificationManagementController::class, 'send'])->name('notifications.send');
        Route::post('/notifications/routing', [NotificationManagementController::class, 'updateRouting'])->name('notifications.routing.update');
        Route::delete('/notifications/batches/{batchKey}', [NotificationManagementController::class, 'destroyBatch'])->name('notifications.batches.destroy');
    });

    // Customers Management (permission:manage_customers)
    Route::middleware('permission:manage_customers')->group(function () {
        Route::get('/customers', [CustomerController::class, 'index'])->name('customers.index');
        Route::get('/customers/{customer}', [CustomerController::class, 'show'])->name('customers.show');
        Route::post('/customers/{customer}/notify', [CustomerController::class, 'sendNotification'])->name('customers.notify');
        Route::put('/customers/{customer}', [CustomerController::class, 'update'])->name('customers.update');
        Route::patch('/customers/{customer}/toggle', [CustomerController::class, 'toggle'])->name('customers.toggle');
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])->name('customers.destroy');
    });

    // Admin Users & Permissions Management (permission:manage_staff)
    Route::middleware('permission:manage_staff')->group(function () {
        Route::get('/staff', [StaffController::class, 'index'])->name('staff.index');
        Route::post('/staff', [StaffController::class, 'store'])->name('staff.store');
        Route::put('/staff/{staff}', [StaffController::class, 'update'])->name('staff.update');
        Route::patch('/staff/{staff}/toggle', [StaffController::class, 'toggle'])->name('staff.toggle');
        Route::delete('/staff/{staff}', [StaffController::class, 'destroy'])->name('staff.destroy');
    });

    // Admin Profile & Password (available to every authenticated admin)
    Route::get('/profile', [AdminProfileController::class, 'edit'])->name('profile.index');
    Route::patch('/profile', [AdminProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [AdminProfileController::class, 'updatePassword'])->name('profile.password');

    // Orders & Bank Transfers (permission:manage_orders)
    Route::middleware('permission:manage_orders')->group(function () {
        Route::get('/orders', [AdminOrderController::class, 'index'])->name('orders.index');
        Route::get('/orders/{order}', [AdminOrderController::class, 'show'])->name('orders.show');
        Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.update-status');
        Route::post('/orders/{order}/cod-settle', [AdminOrderController::class, 'settleCod'])->name('orders.cod-settle');

        Route::get('/bank-transfers', [BankTransferController::class, 'index'])->name('bank-transfers.index');
        Route::post('/bank-transfers/{bankTransfer}/approve', [BankTransferController::class, 'approve'])->name('bank-transfers.approve');
        Route::post('/bank-transfers/{bankTransfer}/reject', [BankTransferController::class, 'reject'])->name('bank-transfers.reject');
    });

    // Catalog: Categories, Brands, Attributes & Products (permission:manage_products)
    Route::middleware('permission:manage_products')->group(function () {
        Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::post('/categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

        Route::post('/brands', [BrandController::class, 'store'])->name('brands.store');
        Route::delete('/brands/{brand}', [BrandController::class, 'destroy'])->name('brands.destroy');

        Route::post('/attributes', [AttributeController::class, 'store'])->name('attributes.store');
        Route::delete('/attributes/{attribute}', [AttributeController::class, 'destroy'])->name('attributes.destroy');
        Route::post('/attributes/{attribute}/values', [AttributeController::class, 'storeValue'])->name('attributes.values.store');
        Route::delete('/attribute-values/{attributeValue}', [AttributeController::class, 'destroyValue'])->name('attributes.values.destroy');

        Route::get('/products', [ProductController::class, 'index'])->name('products.index');
        Route::get('/products/create', [ProductController::class, 'create'])->name('products.create');
        Route::post('/products', [ProductController::class, 'store'])->name('products.store');
        Route::get('/products/{product}/edit', [ProductController::class, 'edit'])->name('products.edit');
        Route::post('/products/{product}', [ProductController::class, 'update'])->name('products.update');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');
        Route::delete('/products/{product}/images/{imageId}', [ProductController::class, 'destroyImage'])->name('products.images.destroy');
    });

    // Coupons (permission:manage_coupons)
    Route::middleware('permission:manage_coupons')->group(function () {
        Route::get('/coupons', [CouponController::class, 'index'])->name('coupons.index');
        Route::post('/coupons', [CouponController::class, 'store'])->name('coupons.store');
        Route::put('/coupons/{coupon}', [CouponController::class, 'update'])->name('coupons.update');
        Route::patch('/coupons/{coupon}/toggle', [CouponController::class, 'toggle'])->name('coupons.toggle');
        Route::delete('/coupons/{coupon}', [CouponController::class, 'destroy'])->name('coupons.destroy');
    });

    // Banners (permission:manage_banners)
    Route::middleware('permission:manage_banners')->group(function () {
        Route::get('/banners', [BannerController::class, 'index'])->name('banners.index');
        Route::post('/banners', [BannerController::class, 'store'])->name('banners.store');
        Route::post('/banners/{banner}', [BannerController::class, 'update'])->name('banners.update');
        Route::patch('/banners/{banner}/toggle', [BannerController::class, 'toggle'])->name('banners.toggle');
        Route::delete('/banners/{banner}', [BannerController::class, 'destroy'])->name('banners.destroy');
    });

    // About Us, Site Content & Branches (permission:manage_content)
    Route::middleware('permission:manage_content')->group(function () {
        Route::get('/about', [AboutPageController::class, 'index'])->name('about.index');
        Route::post('/about/header', [AboutPageController::class, 'updateHeader'])->name('about.header.update');
        Route::post('/about/sections', [AboutPageController::class, 'storeSection'])->name('about.sections.store');
        Route::post('/about/sections/{aboutSection}', [AboutPageController::class, 'updateSection'])->name('about.sections.update');
        Route::patch('/about/sections/{aboutSection}/toggle', [AboutPageController::class, 'toggleSection'])->name('about.sections.toggle');
        Route::delete('/about/sections/{aboutSection}', [AboutPageController::class, 'destroySection'])->name('about.sections.destroy');

        Route::get('/content', [ContentManagementController::class, 'index'])->name('content.index');
        Route::post('/content/services', [ContentManagementController::class, 'storeService'])->name('content.services.store');
        Route::post('/content/services/{service}', [ContentManagementController::class, 'updateService'])->name('content.services.update');
        Route::patch('/content/services/{service}/toggle', [ContentManagementController::class, 'toggleService'])->name('content.services.toggle');
        Route::delete('/content/services/{service}', [ContentManagementController::class, 'destroyService'])->name('content.services.destroy');

        Route::post('/content/equipment', [ContentManagementController::class, 'storeEquipment'])->name('content.equipment.store');
        Route::post('/content/equipment/{equipment}', [ContentManagementController::class, 'updateEquipment'])->name('content.equipment.update');
        Route::patch('/content/equipment/{equipment}/toggle', [ContentManagementController::class, 'toggleEquipment'])->name('content.equipment.toggle');
        Route::delete('/content/equipment/{equipment}', [ContentManagementController::class, 'destroyEquipment'])->name('content.equipment.destroy');

        Route::post('/content/faqs', [ContentManagementController::class, 'storeFaq'])->name('content.faqs.store');
        Route::post('/content/faqs/{faq}', [ContentManagementController::class, 'updateFaq'])->name('content.faqs.update');
        Route::patch('/content/faqs/{faq}/toggle', [ContentManagementController::class, 'toggleFaq'])->name('content.faqs.toggle');
        Route::delete('/content/faqs/{faq}', [ContentManagementController::class, 'destroyFaq'])->name('content.faqs.destroy');

        Route::post('/content/pillars', [ContentManagementController::class, 'storePillar'])->name('content.pillars.store');
        Route::post('/content/pillars/{pillar}', [ContentManagementController::class, 'updatePillar'])->name('content.pillars.update');
        Route::patch('/content/pillars/{pillar}/toggle', [ContentManagementController::class, 'togglePillar'])->name('content.pillars.toggle');
        Route::delete('/content/pillars/{pillar}', [ContentManagementController::class, 'destroyPillar'])->name('content.pillars.destroy');

        Route::get('/branches', [AdminBranchController::class, 'index'])->name('branches.index');
        Route::post('/branches', [AdminBranchController::class, 'store'])->name('branches.store');
        Route::put('/branches/{branch}', [AdminBranchController::class, 'update'])->name('branches.update');
        Route::delete('/branches/{branch}', [AdminBranchController::class, 'destroy'])->name('branches.destroy');

        Route::get('/messages', [ContactMessageController::class, 'index'])->name('messages.index');
        Route::post('/messages/{contactMessage}/reply', [ContactMessageController::class, 'reply'])->name('messages.reply');
        Route::delete('/messages/{contactMessage}', [ContactMessageController::class, 'destroy'])->name('messages.destroy');
    });

    // Equipment & Machines (permission:manage_equipment)
    Route::middleware('permission:manage_equipment')->group(function () {
        Route::get('/equipment', [EquipmentController::class, 'index'])->name('equipment.index');
        Route::post('/equipment', [EquipmentController::class, 'store'])->name('equipment.store');
        Route::post('/equipment/{equipment}', [EquipmentController::class, 'update'])->name('equipment.update');
        Route::patch('/equipment/{equipment}/toggle', [EquipmentController::class, 'toggle'])->name('equipment.toggle');
        Route::delete('/equipment/{equipment}', [EquipmentController::class, 'destroy'])->name('equipment.destroy');
    });

    // Vehicle Service Bundles (permission:manage_vehicles)
    Route::middleware('permission:manage_vehicles')->group(function () {
        Route::get('/vehicles', [AdminVehicleController::class, 'index'])->name('vehicles.index');

        Route::post('/vehicles/makes', [AdminVehicleController::class, 'storeMake'])->name('vehicles.makes.store');
        Route::post('/vehicles/makes/{make}', [AdminVehicleController::class, 'updateMake'])->name('vehicles.makes.update');
        Route::patch('/vehicles/makes/{make}/toggle', [AdminVehicleController::class, 'toggleMake'])->name('vehicles.makes.toggle');
        Route::delete('/vehicles/makes/{make}', [AdminVehicleController::class, 'destroyMake'])->name('vehicles.makes.destroy');

        Route::post('/vehicles/models', [AdminVehicleController::class, 'storeModel'])->name('vehicles.models.store');
        Route::post('/vehicles/models/{model}', [AdminVehicleController::class, 'updateModel'])->name('vehicles.models.update');
        Route::patch('/vehicles/models/{model}/toggle', [AdminVehicleController::class, 'toggleModel'])->name('vehicles.models.toggle');
        Route::delete('/vehicles/models/{model}', [AdminVehicleController::class, 'destroyModel'])->name('vehicles.models.destroy');

        Route::post('/vehicles/fitments', [AdminVehicleController::class, 'storeFitment'])->name('vehicles.fitments.store');
        Route::post('/vehicles/fitments/{fitment}', [AdminVehicleController::class, 'updateFitment'])->name('vehicles.fitments.update');
        Route::patch('/vehicles/fitments/{fitment}/verify', [AdminVehicleController::class, 'toggleVerify'])->name('vehicles.fitments.toggle-verify');
        Route::delete('/vehicles/fitments/{fitment}', [AdminVehicleController::class, 'destroyFitment'])->name('vehicles.fitments.destroy');
    });

    // Service Appointments (permission:manage_appointments)
    Route::middleware('permission:manage_appointments')->group(function () {
        Route::get('/appointments', [AppointmentController::class, 'index'])->name('appointments.index');
        Route::patch('/appointments/{appointment}/status', [AppointmentController::class, 'updateStatus'])->name('appointments.update-status');
        Route::delete('/appointments/{appointment}', [AppointmentController::class, 'destroy'])->name('appointments.destroy');
    });

    // Wholesale B2B Requests (permission:manage_wholesale)
    Route::middleware('permission:manage_wholesale')->group(function () {
        Route::get('/wholesale-requests', [WholesaleRequestController::class, 'index'])->name('wholesale.index');
        Route::patch('/wholesale-requests/{wholesaleRequest}/status', [WholesaleRequestController::class, 'updateStatus'])->name('wholesale.update-status');
        Route::delete('/wholesale-requests/{wholesaleRequest}', [WholesaleRequestController::class, 'destroy'])->name('wholesale.destroy');
    });

    // Reviews & Testimonials (permission:manage_reviews)
    Route::middleware('permission:manage_reviews')->group(function () {
        Route::get('/reviews', [AdminReviewController::class, 'index'])->name('reviews.index');
        Route::patch('/reviews/{review}/approve', [AdminReviewController::class, 'toggleApprove'])->name('reviews.approve');
        Route::patch('/reviews/{review}/featured', [AdminReviewController::class, 'toggleFeatured'])->name('reviews.featured');
        Route::patch('/reviews/{review}/reply', [AdminReviewController::class, 'reply'])->name('reviews.reply');
        Route::delete('/reviews/{review}', [AdminReviewController::class, 'destroy'])->name('reviews.destroy');
    });
});
