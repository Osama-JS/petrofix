<?php

namespace App\Http\Controllers\Customer;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\Orders\CheckoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function __construct(private readonly CheckoutService $checkoutService)
    {
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $search = trim((string) $request->input('search', ''));
        $status = $request->input('status');
        $paymentStatus = $request->input('payment_status');
        $paymentMethod = $request->input('payment_method');
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        $perPage = (int) $request->input('per_page', 10);
        if (! in_array($perPage, [5, 10, 20, 50], true)) {
            $perPage = 10;
        }

        $orders = $user->orders()
            ->withCount('items')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('order_number', 'like', "%{$search}%")
                        ->orWhereHas('items', fn ($iq) => $iq->where('product_name', 'like', "%{$search}%"));
                });
            })
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($paymentStatus, fn ($q) => $q->where('payment_status', $paymentStatus))
            ->when($paymentMethod, fn ($q) => $q->where('payment_method', $paymentMethod))
            ->when($dateFrom, fn ($q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo, fn ($q) => $q->whereDate('created_at', '<=', $dateTo))
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $rawCounts = $user->orders()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $statusCounts = [
            'all' => array_sum($rawCounts),
            'pending' => (int) ($rawCounts['pending'] ?? 0),
            'confirmed' => (int) ($rawCounts['confirmed'] ?? 0),
            'processing' => (int) ($rawCounts['processing'] ?? 0),
            'out_for_delivery' => (int) ($rawCounts['out_for_delivery'] ?? 0),
            'delivered' => (int) ($rawCounts['delivered'] ?? 0),
            'cancelled' => (int) ($rawCounts['cancelled'] ?? 0),
        ];

        return Inertia::render('Customer/Orders/Index', [
            'orders' => $orders,
            'statusCounts' => $statusCounts,
            'filters' => [
                'search' => $search,
                'status' => $status ?: '',
                'payment_status' => $paymentStatus ?: '',
                'payment_method' => $paymentMethod ?: '',
                'date_from' => $dateFrom ?: '',
                'date_to' => $dateTo ?: '',
                'per_page' => $perPage,
            ],
        ]);
    }

    public function show(Order $order): Response
    {
        $this->authorize('view', $order);

        $order->load(['items', 'statusHistories.changedBy:id,name']);

        return Inertia::render('Customer/Orders/Show', [
            'order' => $order,
        ]);
    }

    public function cancel(Request $request, Order $order): RedirectResponse
    {
        $this->authorize('cancel', $order);

        $order->update([
            'status' => OrderStatus::Cancelled,
            'cancelled_at' => now(),
        ]);

        $order->statusHistories()->create([
            'status' => OrderStatus::Cancelled->value,
            'note' => 'تم إلغاء الطلب بناءً على طلب العميل.',
            'changed_by_user_id' => $request->user()->id,
        ]);

        $this->checkoutService->restoreStockForCancelledOrder($order);

        return back()->with('info', 'تم إلغاء الطلب واسترجاع الكميات للمخزون.');
    }
}
