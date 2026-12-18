<?php

namespace App\Http\Controllers\Shared;

use App\Events\OrderMessageSent;
use App\Events\OrderMessagesRead;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderChatController extends Controller
{
    public function index(Request $request, Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        $readerType = $request->user()->isAdmin() ? 'admin' : 'customer';
        $oppositeType = $readerType === 'admin' ? 'customer' : 'admin';

        $updated = $order->messages()
            ->where('sender_type', $oppositeType)
            ->where('is_read', false)
            ->update(['is_read' => true, 'read_at' => now()]);

        if ($updated > 0) {
            broadcast(new OrderMessagesRead($order->id, $readerType))->toOthers();
        }

        $messages = $order->messages()
            ->with('sender:id,name')
            ->get()
            ->map(fn ($m) => $m->toBroadcastArray());

        return response()->json(['messages' => $messages]);
    }

    public function store(Request $request, Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        $validated = $request->validate([
            'message' => ['required_without:attachment', 'nullable', 'string', 'max:2000'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ], [
            'message.required_without' => 'يرجى كتابة رسالة أو إرفاق ملف.',
            'attachment.mimes' => 'يُسمح فقط بملفات الصور (JPG, PNG, WEBP) أو PDF.',
            'attachment.max' => 'الحد الأقصى لحجم المرفق هو 5 ميجابايت.',
        ]);

        $attachmentPath = $request->hasFile('attachment')
            ? app(\App\Services\Media\ImageOptimizationService::class)->storeAsWebp($request->file('attachment'), "private/order-chats/{$order->id}", 1400, 1400, 80, 'local')
            : null;

        $senderType = $request->user()->isAdmin() ? 'admin' : 'customer';

        $msg = $order->messages()->create([
            'sender_id' => $request->user()->id,
            'sender_type' => $senderType,
            'message' => $validated['message'] ?? null,
            'attachment_path' => $attachmentPath,
            'is_read' => false,
        ]);

        $msg->load('sender:id,name');

        broadcast(new OrderMessageSent($msg))->toOthers();

        return response()->json([
            'message' => $msg->toBroadcastArray(),
        ], 201);
    }

    public function markRead(Request $request, Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        $readerType = $request->user()->isAdmin() ? 'admin' : 'customer';
        $oppositeType = $readerType === 'admin' ? 'customer' : 'admin';

        $updated = $order->messages()
            ->where('sender_type', $oppositeType)
            ->where('is_read', false)
            ->update(['is_read' => true, 'read_at' => now()]);

        if ($updated > 0) {
            broadcast(new OrderMessagesRead($order->id, $readerType))->toOthers();
        }

        return response()->json(['ok' => true]);
    }
}
