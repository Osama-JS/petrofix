<?php

namespace App\Services\Notifications;

use App\Enums\UserRole;
use App\Events\UserNotificationCreated;
use App\Mail\SystemNotificationMail;
use App\Models\NotificationRoutingRule;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\Mail\DynamicMailConfigurator;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class NotificationService
{
    public const SYSTEM_EVENTS = [
        'new_order' => [
            'label_ar' => 'طلب جديد',
            'label_en' => 'New Order Placed',
            'desc_ar' => 'عند قيام عميل بإتمام طلب جديد في المتجر',
            'desc_en' => 'When a customer submits a new order',
        ],
        'order_cancelled' => [
            'label_ar' => 'إلغاء طلب',
            'label_en' => 'Order Cancelled',
            'desc_ar' => 'عند إلغاء طلب من العميل أو الإدارة',
            'desc_en' => 'When an order is cancelled',
        ],
        'payment_confirmed' => [
            'label_ar' => 'تأكيد الدفع الإلكتروني',
            'label_en' => 'Online Payment Confirmed',
            'desc_ar' => 'عند نجاح عملية دفع عبر مدى أو تمارا أو تابي',
            'desc_en' => 'When an online payment succeeds via HyperPay, Tamara, or Tabby',
        ],
        'new_chat_message' => [
            'label_ar' => 'رسالة شات جديدة',
            'label_en' => 'New Order Chat Message',
            'desc_ar' => 'عند إرسال العميل رسالة جديدة في محادثة الطلب',
            'desc_en' => 'When a customer sends a message in an order chat',
        ],
        'new_review' => [
            'label_ar' => 'تقييم منتج جديد',
            'label_en' => 'New Product Review',
            'desc_ar' => 'عند إضافة تقييم جديد ينتظر المراجعة والاعتماد',
            'desc_en' => 'When a new customer review awaits moderation',
        ],
        'low_stock' => [
            'label_ar' => 'تنبيه انخفاض المخزون',
            'label_en' => 'Low Stock Alert',
            'desc_ar' => 'عند وصول كمية منتج إلى حد التنبيه المنخفض',
            'desc_en' => 'When product stock drops to low-stock threshold',
        ],
    ];

    public function sendToUser(User|int $user, array $payload, ?int $senderId = null, ?string $batchKey = null): ?UserNotification
    {
        $userModel = $user instanceof User ? $user : User::find($user);
        $userId = $userModel ? $userModel->id : (int) $user;

        $sendInApp = (bool) ($payload['send_in_app'] ?? true);
        $sendBrowser = (bool) ($payload['send_browser'] ?? true);
        $sendEmail = (bool) ($payload['send_email'] ?? false);

        $notification = null;
        if ($sendInApp || $sendBrowser) {
            $notification = UserNotification::create([
                'user_id' => $userId,
                'sender_id' => $senderId,
                'batch_key' => $batchKey,
                'category' => $payload['category'] ?? 'system',
                'event_key' => $payload['event_key'] ?? null,
                'title_ar' => $payload['title_ar'],
                'title_en' => $payload['title_en'] ?? $payload['title_ar'],
                'body_ar' => $payload['body_ar'],
                'body_en' => $payload['body_en'] ?? $payload['body_ar'],
                'action_url' => $payload['action_url'] ?? null,
                'send_browser' => $sendBrowser,
            ]);

            $this->safeBroadcast($notification);
        }

        if ($sendEmail && $userModel && ! empty($userModel->email)) {
            $this->safeSendEmail($userModel->email, $payload);
        }

        return $notification;
    }

    private function safeSendEmail(string $email, array $payload): void
    {
        try {
            $configurator = app(DynamicMailConfigurator::class);
            if (! $configurator->apply()) {
                return;
            }
            $storeName = (string) app(StoreSettingsService::class)->get('store_name', 'OilPro');
            Mail::to($email)->send(new SystemNotificationMail(
                subjectText: (string) ($payload['title_ar'] ?? $payload['title_en'] ?? $storeName),
                titleText: (string) ($payload['title_ar'] ?? $payload['title_en'] ?? ''),
                bodyText: (string) ($payload['body_ar'] ?? $payload['body_en'] ?? ''),
                actionUrl: $payload['action_url'] ?? null,
                storeName: $storeName,
            ));
        } catch (Throwable) {
            // Never block in-app notification delivery if SMTP server is unreachable
        }
    }

    /**
     * Send notification to a target audience: all_users, all_customers, all_admins, or specific_users.
     */
    public function sendBroadcast(string $audience, array $specificUserIds, array $payload, ?int $senderId = null): int
    {
        $adminRoles = [UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value];

        $query = User::query()->where('is_active', true);

        if ($audience === 'all_customers') {
            $query->where('role', UserRole::Customer->value);
        } elseif ($audience === 'all_admins') {
            $query->whereIn('role', $adminRoles);
        } elseif ($audience === 'specific_users') {
            $ids = array_values(array_filter(array_map('intval', $specificUserIds)));
            if (empty($ids)) {
                return 0;
            }
            $query->whereIn('id', $ids);
        }
        // 'all_users' targets all active users (customers + admins)

        $recipients = $query->get(['id']);
        if ($recipients->isEmpty()) {
            return 0;
        }

        $batchKey = 'bc_' . Str::lower(Str::random(12));
        $count = 0;

        foreach ($recipients as $recipient) {
            $this->sendToUser($recipient->id, $payload, $senderId, $batchKey);
            $count++;
        }

        return $count;
    }

    /**
     * Dispatch a system event to all Admin/Staff users who are enabled for this event in the routing matrix.
     */
    public function dispatchSystemEvent(string $eventKey, array $payload, ?int $excludeUserId = null): int
    {
        if (! Schema::hasTable('user_notifications') || ! Schema::hasTable('notification_routing_rules')) {
            return 0;
        }

        $adminRoles = [UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value];
        $admins = User::query()
            ->where('is_active', true)
            ->whereIn('role', $adminRoles)
            ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
            ->get(['id']);

        if ($admins->isEmpty()) {
            return 0;
        }

        $rules = NotificationRoutingRule::query()
            ->where('event_key', $eventKey)
            ->whereIn('user_id', $admins->pluck('id'))
            ->get()
            ->keyBy('user_id');

        $batchKey = 'ev_' . $eventKey . '_' . Str::lower(Str::random(8));
        $sent = 0;

        foreach ($admins as $admin) {
            $rule = $rules->get($admin->id);
            $inAppEnabled = $rule ? (bool) $rule->in_app_enabled : true;
            $browserEnabled = $rule ? (bool) $rule->browser_enabled : true;

            if (! $inAppEnabled && ! $browserEnabled) {
                continue;
            }

            $this->sendToUser($admin->id, [
                ...$payload,
                'event_key' => $eventKey,
                'send_browser' => $browserEnabled,
            ], null, $batchKey);

            $sent++;
        }

        return $sent;
    }

    public function getAdminRoutingMatrix(): array
    {
        $adminRoles = [UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value];
        $admins = User::query()
            ->whereIn('role', $adminRoles)
            ->orderBy('id')
            ->get(['id', 'name', 'email', 'role', 'is_active']);

        $existing = NotificationRoutingRule::query()
            ->whereIn('user_id', $admins->pluck('id'))
            ->get()
            ->groupBy('user_id');

        return $admins->map(function (User $admin) use ($existing) {
            $userRules = ($existing->get($admin->id) ?? collect())->keyBy('event_key');
            $events = [];

            foreach (array_keys(self::SYSTEM_EVENTS) as $eventKey) {
                $r = $userRules->get($eventKey);
                $events[$eventKey] = [
                    'in_app_enabled' => $r ? (bool) $r->in_app_enabled : true,
                    'browser_enabled' => $r ? (bool) $r->browser_enabled : true,
                ];
            }

            return [
                'id' => $admin->id,
                'name' => $admin->name,
                'email' => $admin->email,
                'role' => $admin->role?->value ?? 'staff',
                'is_active' => (bool) $admin->is_active,
                'events' => $events,
            ];
        })->values()->all();
    }

    /**
     * @param  array<int, array{user_id: int, event_key: string, in_app_enabled: bool, browser_enabled: bool}>  $rules
     */
    public function saveAdminRoutingMatrix(array $rules): void
    {
        $validEventKeys = array_keys(self::SYSTEM_EVENTS);

        DB::transaction(function () use ($rules, $validEventKeys) {
            foreach ($rules as $rule) {
                if (! in_array($rule['event_key'] ?? '', $validEventKeys, true)) {
                    continue;
                }

                NotificationRoutingRule::updateOrCreate(
                    [
                        'user_id' => (int) $rule['user_id'],
                        'event_key' => $rule['event_key'],
                    ],
                    [
                        'in_app_enabled' => (bool) ($rule['in_app_enabled'] ?? false),
                        'browser_enabled' => (bool) ($rule['browser_enabled'] ?? false),
                    ]
                );
            }
        });
    }

    public function latestForUser(User $user, int $limit = 15): array
    {
        if (! Schema::hasTable('user_notifications')) {
            return ['unread_count' => 0, 'items' => []];
        }

        $unreadCount = UserNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->count();

        $items = UserNotification::query()
            ->where('user_id', $user->id)
            ->latest('id')
            ->take($limit)
            ->get()
            ->map(fn (UserNotification $n) => [
                'id' => $n->id,
                'category' => $n->category,
                'event_key' => $n->event_key,
                'title_ar' => $n->title_ar,
                'title_en' => $n->title_en,
                'body_ar' => $n->body_ar,
                'body_en' => $n->body_en,
                'action_url' => $n->action_url,
                'send_browser' => (bool) $n->send_browser,
                'read_at' => $n->read_at?->toIso8601String(),
                'created_at' => $n->created_at?->toIso8601String(),
            ])
            ->all();

        return [
            'unread_count' => $unreadCount,
            'items' => $items,
        ];
    }

    private function safeBroadcast(UserNotification $notification): void
    {
        try {
            broadcast(new UserNotificationCreated($notification));
        } catch (Throwable) {
            // Do not fail request if WebSocket/Reverb server is offline
        }
    }
}
