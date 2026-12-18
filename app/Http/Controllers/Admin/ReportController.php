<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use App\Services\Settings\StoreSettingsService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function index(Request $request): Response
    {
        $payload = $this->buildReportPayload($request);

        return Inertia::render('Admin/Reports/Index', $payload);
    }

    public function print(Request $request): View
    {
        $payload = $this->buildReportPayload($request);

        return view('reports.print', [
            ...$payload,
            'storeName' => (string) $this->settings->get('store_name', 'أويل برو | OilPro'),
            'storeAddress' => (string) $this->settings->get('contact_address', 'المملكة العربية السعودية'),
            'storePhone' => (string) $this->settings->get('contact_phone', ''),
            'autoPrint' => $request->boolean('download', true),
        ]);
    }

    private function buildReportPayload(Request $request): array
    {
        $type = in_array($request->input('type'), ['sales', 'products', 'inventory', 'customers', 'coupons'], true)
            ? $request->input('type')
            : 'sales';

        $fromInput = $request->input('from');
        $toInput = $request->input('to');

        $from = $fromInput ? Carbon::parse($fromInput)->startOfDay() : now()->subDays(30)->startOfDay();
        $to = $toInput ? Carbon::parse($toInput)->endOfDay() : now()->endOfDay();

        // 1. Sales, Revenue & VAT Report (Single Aggregated Query)
        $validOrders = Order::query()
            ->whereBetween('created_at', [$from, $to])
            ->where('status', '!=', 'cancelled');

        $agg = (clone $validOrders)
            ->selectRaw("
                COUNT(*) as orders_count,
                COALESCE(SUM(total), 0) as gross_sales,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total ELSE 0 END), 0) as paid_sales,
                COALESCE(SUM(tax_amount), 0) as vat_collected,
                COALESCE(SUM(discount_amount), 0) as total_discounts,
                COALESCE(SUM(shipping_cost), 0) as shipping_revenue
            ")
            ->first();

        $ordersCount = (int) ($agg->orders_count ?? 0);
        $grossSales = round((float) ($agg->gross_sales ?? 0), 2);
        $paidSales = round((float) ($agg->paid_sales ?? 0), 2);
        $vatCollected = round((float) ($agg->vat_collected ?? 0), 2);
        $totalDiscounts = round((float) ($agg->total_discounts ?? 0), 2);
        $shippingRevenue = round((float) ($agg->shipping_revenue ?? 0), 2);
        $avgOrderValue = $ordersCount > 0 ? round($grossSales / $ordersCount, 2) : 0;

        $paymentBreakdown = (clone $validOrders)
            ->selectRaw('payment_method, COUNT(*) as orders_count, SUM(total) as total_amount')
            ->groupBy('payment_method')
            ->get();

        $dailySales = (clone $validOrders)
            ->selectRaw('DATE(created_at) as day, COUNT(*) as orders_count, SUM(subtotal) as subtotal, SUM(tax_amount) as vat, SUM(discount_amount) as discount, SUM(total) as total')
            ->groupBy('day')
            ->orderByDesc('day')
            ->take(31)
            ->get();

        // 2. Top Selling Products Report
        $topProducts = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereBetween('orders.created_at', [$from, $to])
            ->where('orders.status', '!=', 'cancelled')
            ->selectRaw('order_items.product_id, MAX(order_items.product_name) as product_name, MAX(order_items.sku) as sku, SUM(order_items.quantity) as units_sold, SUM(order_items.total_price) as revenue')
            ->groupBy('order_items.product_id')
            ->orderByDesc('revenue')
            ->take(25)
            ->get();

        // 3. Inventory & Low-Stock Replenishment Report
        $inventoryProducts = Product::query()
            ->with('category:id,name')
            ->where('track_stock', true)
            ->orderBy('stock_quantity')
            ->take(40)
            ->get(['id', 'name', 'sku', 'category_id', 'price', 'stock_quantity', 'low_stock_threshold', 'sales_count']);

        $inventoryStats = [
            'total_skus' => Product::count(),
            'out_of_stock' => Product::where('track_stock', true)->where('stock_quantity', '<=', 0)->count(),
            'low_stock' => Product::where('track_stock', true)->where('stock_quantity', '>', 0)->whereColumn('stock_quantity', '<=', 'low_stock_threshold')->count(),
            'stock_valuation' => round((float) Product::where('track_stock', true)->selectRaw('SUM(price * stock_quantity) as val')->value('val'), 2),
        ];

        // 4. Top Customers & Retention Report
        $topCustomers = User::query()
            ->where('role', UserRole::Customer->value)
            ->withCount(['orders as orders_count' => fn ($q) => $q->whereBetween('created_at', [$from, $to])->where('status', '!=', 'cancelled')])
            ->withSum(['orders as total_spent' => fn ($q) => $q->whereBetween('created_at', [$from, $to])->where('status', '!=', 'cancelled')], 'total')
            ->orderByDesc('total_spent')
            ->take(25)
            ->get(['id', 'name', 'email', 'phone', 'created_at']);

        $totalCustomers = User::where('role', UserRole::Customer->value)->count();
        $repeatCustomers = DB::table('orders')
            ->where('status', '!=', 'cancelled')
            ->select('user_id')
            ->groupBy('user_id')
            ->havingRaw('COUNT(*) >= 2')
            ->get()
            ->count();

        // 5. Coupons & Promotions ROI Report (Single Grouped Query — Zero N+1)
        $couponPeriodStats = Order::query()
            ->whereNotNull('coupon_code')
            ->whereBetween('created_at', [$from, $to])
            ->where('status', '!=', 'cancelled')
            ->selectRaw('coupon_code, COUNT(*) as period_orders, COALESCE(SUM(discount_amount), 0) as period_discount, COALESCE(SUM(total), 0) as period_revenue')
            ->groupBy('coupon_code')
            ->get()
            ->keyBy('coupon_code');

        $couponsReport = Coupon::query()
            ->orderByDesc('used_count')
            ->get()
            ->map(function (Coupon $c) use ($couponPeriodStats) {
                $stat = $couponPeriodStats->get($c->code);

                return [
                    'id' => $c->id,
                    'code' => $c->code,
                    'type' => $c->type,
                    'value' => $c->value,
                    'is_active' => (bool) $c->is_active,
                    'used_count' => (int) $c->used_count,
                    'period_orders' => (int) ($stat->period_orders ?? 0),
                    'period_discount' => round((float) ($stat->period_discount ?? 0), 2),
                    'period_revenue' => round((float) ($stat->period_revenue ?? 0), 2),
                ];
            });

        return [
            'activeType' => $type,
            'filters' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'type' => $type,
            ],
            'salesSummary' => [
                'orders_count' => $ordersCount,
                'gross_sales' => $grossSales,
                'paid_sales' => $paidSales,
                'vat_collected' => $vatCollected,
                'total_discounts' => $totalDiscounts,
                'shipping_revenue' => $shippingRevenue,
                'avg_order_value' => $avgOrderValue,
            ],
            'paymentBreakdown' => $paymentBreakdown,
            'dailySales' => $dailySales,
            'topProducts' => $topProducts,
            'inventoryProducts' => $inventoryProducts,
            'inventoryStats' => $inventoryStats,
            'topCustomers' => $topCustomers,
            'customerStats' => [
                'total_customers' => $totalCustomers,
                'repeat_customers' => $repeatCustomers,
                'retention_rate' => $totalCustomers > 0 ? round(($repeatCustomers / $totalCustomers) * 100, 1) : 0,
            ],
            'couponsReport' => $couponsReport,
        ];
    }
}
