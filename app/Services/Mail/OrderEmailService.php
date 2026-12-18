<?php

namespace App\Services\Mail;

use App\Mail\SystemNotificationMail;
use App\Models\Order;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class OrderEmailService
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly DynamicMailConfigurator $mailConfigurator
    ) {
    }

    public function sendOrderCreated(Order $order): void
    {
        if (! (bool) $this->settings->get('order_emails_enabled', true)) {
            return;
        }

        $order->loadMissing('user');
        if (! $order->user?->email) {
            return;
        }

        try {
            if (! $this->mailConfigurator->apply()) {
                return;
            }

            $storeName = (string) $this->settings->get('store_name', 'أويل برو | OilPro');
            Mail::to($order->user->email)->send(new SystemNotificationMail(
                subjectText: "تأكيد استلام طلبك رقم {$order->order_number} — {$storeName}",
                titleText: "شكراً لطلبك من {$storeName}!",
                bodyText: "مرحباً {$order->user->name}،\n\nتم استلام طلبك رقم {$order->order_number} بنجاح بقيمة إجمالية {$order->total} {$order->currency}. يمكنك متابعة حالة الطلب وتحميل الفاتورة الضريبية من حسابك في أي وقت.",
                actionUrl: route('customer.orders.show', $order->id),
                storeName: $storeName,
            ));
        } catch (Throwable $e) {
            Log::error('OrderEmailService::sendOrderCreated failed', ['order' => $order->order_number, 'error' => $e->getMessage()]);
        }
    }

    public function sendOrderStatusUpdated(Order $order, ?string $note = null): void
    {
        if (! (bool) $this->settings->get('order_emails_enabled', true)) {
            return;
        }

        $order->loadMissing('user');
        if (! $order->user?->email) {
            return;
        }

        try {
            if (! $this->mailConfigurator->apply()) {
                return;
            }

            $storeName = (string) $this->settings->get('store_name', 'أويل برو | OilPro');
            $statusVal = is_object($order->status) ? $order->status->value : (string) $order->status;
            $statusAr = match ($statusVal) {
                'confirmed' => 'تم تأكيد الطلب',
                'processing' => 'قيد التجهيز',
                'out_for_delivery' => 'خرج للتوصيل',
                'delivered' => 'تم التسليم',
                'cancelled' => 'ملغي',
                'returned' => 'مسترجع',
                default => 'قيد الانتظار',
            };

            $body = "مرحباً {$order->user->name}،\n\nتم تحديث حالة طلبك رقم {$order->order_number} إلى: {$statusAr}.";
            if ($order->tracking_number) {
                $body .= "\nرقم الشحنة: {$order->tracking_number}" . ($order->shipping_company ? " ({$order->shipping_company})" : '');
            }
            if ($note) {
                $body .= "\nملاحظة: {$note}";
            }

            Mail::to($order->user->email)->send(new SystemNotificationMail(
                subjectText: "تحديث حالة الطلب {$order->order_number}: {$statusAr} — {$storeName}",
                titleText: "تحديث على طلبك #{$order->order_number}",
                bodyText: $body,
                actionUrl: $order->tracking_url ?: route('customer.orders.show', $order->id),
                storeName: $storeName,
            ));
        } catch (Throwable $e) {
            Log::error('OrderEmailService::sendOrderStatusUpdated failed', ['order' => $order->order_number, 'error' => $e->getMessage()]);
        }
    }
}
