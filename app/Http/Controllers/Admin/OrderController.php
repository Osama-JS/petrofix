<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\Media\ImageOptimizationService;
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
        $search = $request->string('search')->toString();
        $status = $request->input('status');
        $paymentStatus = $request->input('payment_status');
        $paymentMethod = $request->input('payment_method');
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;
        $sortBy = in_array($request->input('sort_by'), ['order_number', 'total', 'created_at'], true)
            ? $request->input('sort_by')
            : 'created_at';
        $sortDir = $request->input('sort_dir') === 'asc' ? 'asc' : 'desc';

        $orders = Order::query()
            ->with(['user:id,name,email,phone'])
            ->withCount('items')
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%")->orWhere('phone', 'like', "%{$search}%"));
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($paymentStatus, fn ($q) => $q->where('payment_status', $paymentStatus))
            ->when($paymentMethod, fn ($q) => $q->where('payment_method', $paymentMethod))
            ->when($dateFrom, fn ($q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo, fn ($q) => $q->whereDate('created_at', '<=', $dateTo))
            ->orderBy($sortBy, $sortDir)
            ->paginate($perPage)
            ->withQueryString();

        $statsRow = Order::query()
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status IN ('confirmed', 'processing', 'out_for_delivery') THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered,
                COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) as revenue
            ")
            ->first();

        $stats = [
            'total' => (int) ($statsRow->total ?? 0),
            'pending' => (int) ($statsRow->pending ?? 0),
            'in_progress' => (int) ($statsRow->in_progress ?? 0),
            'delivered' => (int) ($statsRow->delivered ?? 0),
            'revenue' => round((float) ($statsRow->revenue ?? 0), 2),
        ];

        return Inertia::render('Admin/Orders/Index', [
            'orders' => $orders,
            'stats' => $stats,
            'filters' => $request->only(['search', 'status', 'payment_status', 'payment_method', 'date_from', 'date_to', 'sort_by', 'sort_dir', 'per_page']),
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load(['user:id,name,email,phone', 'items', 'statusHistories.changedBy:id,name', 'codCollector:id,name', 'bankTransfer']);

        return Inertia::render('Admin/Orders/Show', [
            'order' => $order,
        ]);
    }

    public function updateStatus(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,processing,out_for_delivery,delivered,cancelled,returned'],
            'payment_status' => ['nullable', 'in:pending,authorized,paid,failed,refunded'],
            'shipping_company' => ['nullable', 'string', 'max:120'],
            'tracking_number' => ['nullable', 'string', 'max:120'],
            'tracking_url' => ['nullable', 'url', 'max:500'],
            'note' => ['nullable', 'string', 'max:500'],
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'tracking_url.url' => 'يرجى إدخال رابط تتبع صحيح يبدأ بـ http:// أو https://',
        ]);

        $previousStatus = $order->status->value;
        $newStatus = $validated['status'];

        $updateData = [
            'status' => $newStatus,
            'shipping_company' => $validated['shipping_company'] ?? $order->shipping_company,
            'tracking_number' => $validated['tracking_number'] ?? $order->tracking_number,
            'tracking_url' => $validated['tracking_url'] ?? $order->tracking_url,
            'admin_notes' => $validated['admin_notes'] ?? $order->admin_notes,
        ];

        if (! empty($validated['payment_status'])) {
            $updateData['payment_status'] = $validated['payment_status'];
        }

        if ($newStatus === OrderStatus::OutForDelivery->value && ! $order->shipped_at) {
            $updateData['shipped_at'] = now();
        }
        if ($newStatus === OrderStatus::Delivered->value && ! $order->delivered_at) {
            $updateData['delivered_at'] = now();
        }
        if ($newStatus === OrderStatus::Cancelled->value && ! $order->cancelled_at) {
            $updateData['cancelled_at'] = now();
        }

        $order->update($updateData);

        if ($previousStatus !== $newStatus || ! empty($validated['note']) || ! empty($validated['tracking_url'])) {
            $order->statusHistories()->create([
                'status' => $newStatus,
                'note' => ! empty($validated['note']) ? $validated['note'] : ($newStatus === OrderStatus::OutForDelivery->value && $order->tracking_url
                    ? "خرج الطلب للتوصيل عبر {$order->shipping_company}."
                    : null),
                'changed_by_user_id' => $request->user()->id,
            ]);
        }

        if ($newStatus === OrderStatus::Cancelled->value) {
            $this->checkoutService->restoreStockForCancelledOrder($order);
        }

        if ($previousStatus !== $newStatus) {
            app(\App\Services\Mail\OrderEmailService::class)->sendOrderStatusUpdated($order->fresh(), $validated['note'] ?? null);
        }

        return back()->with('success', 'تم تحديث حالة الطلب وبيانات التوصيل بنجاح.');
    }

    public function settleCod(Request $request, Order $order): RedirectResponse
    {
        abort_unless($order->payment_method === PaymentGateway::Cod, 422, 'هذا الطلب ليس بنظام الدفع عند الاستلام.');

        $validated = $request->validate([
            'cod_collected_amount' => ['required', 'numeric', 'min:0.01'],
            'cod_receipt_file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
            'cod_notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'cod_collected_amount.required' => 'يرجى إدخال المبلغ المستلم.',
            'cod_receipt_file.required' => 'يرجى رفع صورة أو ملف إيصال الاستلام والسداد.',
        ]);

        $file = $request->file('cod_receipt_file');
        $ext = strtolower($file->getClientOriginalExtension());
        $receiptPath = $ext === 'pdf'
            ? $file->store('private/cod-receipts', 'local')
            : app(ImageOptimizationService::class)->storeAsWebp($file, 'private/cod-receipts', 1400, 1400, 85, 'local');

        $order->update([
            'status' => OrderStatus::Delivered,
            'payment_status' => PaymentStatus::Paid,
            'paid_at' => now(),
            'delivered_at' => $order->delivered_at ?? now(),
            'cod_collected_amount' => $validated['cod_collected_amount'],
            'cod_receipt_path' => $receiptPath,
            'cod_collected_at' => now(),
            'cod_collected_by' => $request->user()->id,
            'cod_notes' => $validated['cod_notes'] ?: null,
        ]);

        $order->statusHistories()->create([
            'status' => OrderStatus::Delivered->value,
            'note' => "تم تسليم الطلب وتحصيل مبلغ {$validated['cod_collected_amount']} {$order->currency} عبر الدفع عند الاستلام وتوثيق الإيصال.",
            'changed_by_user_id' => $request->user()->id,
        ]);

        return back()->with('success', 'تم توثيق سداد الدفع عند الاستلام ورفع الإيصال وتسليم الطلب بنجاح.');
    }
}
