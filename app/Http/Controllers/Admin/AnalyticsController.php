<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    public function index(Request $request): Response
    {
        $days = in_array((int) $request->input('days'), [7, 30, 90, 365], true)
            ? (int) $request->input('days')
            : 30;

        $startDate = now()->subDays($days - 1)->startOfDay();

        $periodOrders = Order::where('created_at', '>=', $startDate);
        $validOrders = (clone $periodOrders)->where('status', '!=', 'cancelled');

        $totalRevenue = round((float) (clone $validOrders)->sum('total'), 2);
        $paidRevenue = round((float) (clone $periodOrders)->where('payment_status', 'paid')->sum('total'), 2);
        $ordersCount = (clone $periodOrders)->count();
        $deliveredCount = (clone $periodOrders)->where('status', 'delivered')->count();
        $validCount = (clone $validOrders)->count();
        $avgOrderValue = $validCount > 0 ? round($totalRevenue / $validCount, 2) : 0;
        $completionRate = $ordersCount > 0 ? round(($deliveredCount / $ordersCount) * 100, 1) : 0;
        $newCustomers = User::where('role', 'customer')->where('created_at', '>=', $startDate)->count();
        $itemsSold = (int) OrderItem::whereHas('order', fn ($q) => $q->where('created_at', '>=', $startDate)->where('status', '!=', 'cancelled'))->sum('quantity');

        // Revenue & Orders Time Series
        $buckets = $days <= 30 ? $days : 12;
        $revenueSeries = [];

        if ($days <= 30) {
            $rawDaily = Order::query()
                ->where('created_at', '>=', $startDate)
                ->where('status', '!=', 'cancelled')
                ->selectRaw('DATE(created_at) as day, SUM(total) as revenue, COUNT(*) as orders')
                ->groupBy('day')
                ->get()
                ->keyBy('day');

            for ($i = $days - 1; $i >= 0; $i--) {
                $d = now()->subDays($i);
                $key = $d->toDateString();
                $row = $rawDaily->get($key);
                $revenueSeries[] = [
                    'label' => $d->format('m/d'),
                    'revenue' => round((float) ($row->revenue ?? 0), 2),
                    'orders' => (int) ($row->orders ?? 0),
                ];
            }
        } else {
            $stepDays = (int) ceil($days / $buckets);
            for ($i = $buckets - 1; $i >= 0; $i--) {
                $from = now()->subDays(($i + 1) * $stepDays)->startOfDay();
                $to = now()->subDays($i * $stepDays)->endOfDay();
                $agg = Order::query()
                    ->whereBetween('created_at', [$from, $to])
                    ->where('status', '!=', 'cancelled')
                    ->selectRaw('COALESCE(SUM(total), 0) as revenue, COUNT(*) as orders')
                    ->first();
                $revenueSeries[] = [
                    'label' => $to->format('m/d'),
                    'revenue' => round((float) ($agg->revenue ?? 0), 2),
                    'orders' => (int) ($agg->orders ?? 0),
                ];
            }
        }

        $isEn = app()->getLocale() === 'en';

        // Order Status Distribution
        $statusLabels = $isEn
            ? [
                'pending' => 'Pending',
                'confirmed' => 'Confirmed',
                'processing' => 'Processing',
                'out_for_delivery' => 'Out for Delivery',
                'delivered' => 'Delivered',
                'cancelled' => 'Cancelled',
                'returned' => 'Returned',
            ]
            : [
                'pending' => 'قيد الانتظار',
                'confirmed' => 'مؤكد',
                'processing' => 'قيد التجهيز',
                'out_for_delivery' => 'خرج للتوصيل',
                'delivered' => 'تم التسليم',
                'cancelled' => 'ملغي',
                'returned' => 'مسترجع',
            ];
        $statusCounts = Order::query()
            ->where('created_at', '>=', $startDate)
            ->selectRaw('status, COUNT(*) as value')
            ->groupBy('status')
            ->get()
            ->map(fn ($r) => [
                'key' => $r->status instanceof \BackedEnum ? $r->status->value : (string) $r->status,
                'name' => $statusLabels[$r->status instanceof \BackedEnum ? $r->status->value : (string) $r->status] ?? (string) $r->status,
                'value' => (int) $r->value,
            ])->values();

        // Payment Methods Breakdown
        $pmLabels = $isEn
            ? [
                'hyperpay' => 'HyperPay',
                'tamara' => 'Tamara',
                'tabby' => 'Tabby',
                'cod' => 'Cash on Delivery',
            ]
            : [
                'hyperpay' => 'هايبر باي',
                'tamara' => 'تمارا',
                'tabby' => 'تابي',
                'cod' => 'عند الاستلام',
            ];
        $paymentBreakdown = Order::query()
            ->where('created_at', '>=', $startDate)
            ->where('status', '!=', 'cancelled')
            ->selectRaw('payment_method, COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue')
            ->groupBy('payment_method')
            ->get()
            ->map(function ($r) use ($pmLabels) {
                $key = $r->payment_method instanceof \BackedEnum ? $r->payment_method->value : (string) $r->payment_method;
                return [
                    'name' => $pmLabels[$key] ?? $key,
                    'orders' => (int) $r->orders,
                    'revenue' => round((float) $r->revenue, 2),
                ];
            })->values();

        // Sales by Category
        $categorySales = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->join('categories', 'categories.id', '=', 'products.category_id')
            ->where('orders.created_at', '>=', $startDate)
            ->where('orders.status', '!=', 'cancelled')
            ->selectRaw('categories.name as name, SUM(order_items.total_price) as revenue, SUM(order_items.quantity) as units')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('revenue')
            ->take(6)
            ->get()
            ->map(fn ($r) => [
                'name' => $r->name,
                'revenue' => round((float) $r->revenue, 2),
                'units' => (int) $r->units,
            ])->values();

        // Top Selling Products
        $topProducts = Product::query()
            ->with('category:id,name')
            ->orderByDesc('sales_count')
            ->take(6)
            ->get(['id', 'category_id', 'name', 'sku', 'price', 'sale_price', 'stock_quantity', 'sales_count']);

        // Top Customers
        $topCustomers = User::query()
            ->where('role', 'customer')
            ->withCount(['orders' => fn ($q) => $q->where('status', '!=', 'cancelled')])
            ->withSum(['orders as total_spent' => fn ($q) => $q->where('status', '!=', 'cancelled')], 'total')
            ->orderByDesc('total_spent')
            ->take(5)
            ->get(['id', 'name', 'email', 'phone']);

        return Inertia::render('Admin/Analytics/Index', [
            'days' => $days,
            'kpis' => [
                'total_revenue' => $totalRevenue,
                'paid_revenue' => $paidRevenue,
                'orders_count' => $ordersCount,
                'avg_order_value' => $avgOrderValue,
                'completion_rate' => $completionRate,
                'new_customers' => $newCustomers,
                'items_sold' => $itemsSold,
            ],
            'revenueSeries' => $revenueSeries,
            'statusCounts' => $statusCounts,
            'paymentBreakdown' => $paymentBreakdown,
            'categorySales' => $categorySales,
            'topProducts' => $topProducts,
            'topCustomers' => $topCustomers,
        ]);
    }
}
