<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Models\BankTransfer;
use App\Services\Notifications\NotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class BankTransferController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $status = $request->input('status');
        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;

        $transfers = BankTransfer::query()
            ->with(['order:id,order_number,total,status,payment_status', 'user:id,name,email,phone', 'reviewer:id,name'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('reference_number', 'like', "%{$search}%")
                    ->orWhere('sender_name', 'like', "%{$search}%")
                    ->orWhereHas('order', fn ($oq) => $oq->where('order_number', 'like', "%{$search}%"));
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        $stats = [
            'total' => BankTransfer::count(),
            'pending' => BankTransfer::where('status', 'pending')->count(),
            'approved' => BankTransfer::where('status', 'approved')->count(),
            'rejected' => BankTransfer::where('status', 'rejected')->count(),
        ];

        return Inertia::render('Admin/BankTransfers/Index', [
            'transfers' => $transfers,
            'stats' => $stats,
            'filters' => $request->only(['search', 'status', 'per_page']),
        ]);
    }

    public function approve(Request $request, BankTransfer $bankTransfer, NotificationService $notifications): RedirectResponse
    {
        $data = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($request, $bankTransfer, $data) {
            $bankTransfer->update([
                'status' => 'approved',
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
                'admin_notes' => $data['admin_notes'] ?? null,
            ]);

            $order = $bankTransfer->order;
            if ($order) {
                $updates = [
                    'payment_status' => PaymentStatus::Paid,
                    'paid_at' => now(),
                ];
                if ($order->status === OrderStatus::Pending) {
                    $updates['status'] = OrderStatus::Confirmed;
                }
                $order->update($updates);

                $order->statusHistories()->create([
                    'status' => $order->status->value,
                    'note' => "تمت مراجعة واعتماد الحوالة البنكية (مرجع: {$bankTransfer->reference_number}) وتأكيد السداد.",
                    'changed_by_user_id' => $request->user()->id,
                ]);
            }
        });

        if ($bankTransfer->user) {
            $notifications->sendToUser($bankTransfer->user, [
                'category' => 'order',
                'title_ar' => "تم اعتماد حوالتك البنكية للطلب {$bankTransfer->order?->order_number}",
                'title_en' => "Bank Transfer Approved for #{$bankTransfer->order?->order_number}",
                'body_ar' => 'تمت مراجعة إيصال التحويل البنكي واعتماد عملية البيع بنجاح. يجري الآن تجهيز طلبك.',
                'body_en' => 'Your bank transfer receipt has been verified and your order is now confirmed.',
                'action_url' => $bankTransfer->order ? route('customer.orders.show', $bankTransfer->order->id, false) : null,
                'send_in_app' => true,
                'send_browser' => true,
            ], $request->user()->id);
        }

        return back()->with('success', 'تم اعتماد الحوالة البنكية وتأكيد سداد الطلب بنجاح.');
    }

    public function reject(Request $request, BankTransfer $bankTransfer, NotificationService $notifications): RedirectResponse
    {
        $data = $request->validate([
            'admin_notes' => ['required', 'string', 'max:1000'],
        ], [
            'admin_notes.required' => 'يرجى كتابة سبب رفض الحوالة البنكية.',
        ]);

        $bankTransfer->update([
            'status' => 'rejected',
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'admin_notes' => $data['admin_notes'],
        ]);

        if ($bankTransfer->order) {
            $bankTransfer->order->statusHistories()->create([
                'status' => $bankTransfer->order->status->value,
                'note' => "تم رفض الحوالة البنكية (مرجع: {$bankTransfer->reference_number}). السبب: {$data['admin_notes']}",
                'changed_by_user_id' => $request->user()->id,
            ]);
        }

        if ($bankTransfer->user) {
            $notifications->sendToUser($bankTransfer->user, [
                'category' => 'alert',
                'title_ar' => "ملاحظة بخصوص الحوالة البنكية للطلب {$bankTransfer->order?->order_number}",
                'title_en' => "Bank Transfer Rejected for #{$bankTransfer->order?->order_number}",
                'body_ar' => "لم يتم اعتماد الحوالة البنكية. السبب: {$data['admin_notes']}",
                'body_en' => "Your bank transfer could not be approved. Reason: {$data['admin_notes']}",
                'action_url' => $bankTransfer->order ? route('customer.orders.show', $bankTransfer->order->id, false) : null,
                'send_in_app' => true,
                'send_browser' => true,
            ], $request->user()->id);
        }

        return back()->with('info', 'تم رفض الحوالة البنكية وإشعار العميل بالسبب.');
    }
}
