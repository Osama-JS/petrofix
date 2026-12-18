<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\Mail\DynamicMailConfigurator;
use App\Services\Notifications\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class NotificationManagementController extends Controller
{
    public function __construct(private readonly NotificationService $notifications)
    {
    }

    public function index(Request $request): Response
    {
        $adminRoles = [UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value];

        $allUsers = User::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role'])
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role?->value ?? 'customer',
                'is_admin' => $u->isAdmin(),
            ])
            ->values();

        $audienceStats = [
            'all_users' => User::where('is_active', true)->count(),
            'all_customers' => User::where('is_active', true)->where('role', UserRole::Customer->value)->count(),
            'all_admins' => User::where('is_active', true)->whereIn('role', $adminRoles)->count(),
        ];

        $inbox = UserNotification::query()
            ->where('user_id', $request->user()->id)
            ->latest('id')
            ->take(30)
            ->get();

        // Grouped broadcast / system batch log
        $sentBatches = UserNotification::query()
            ->whereNotNull('batch_key')
            ->select([
                'batch_key',
                DB::raw('MAX(title_ar) as title_ar'),
                DB::raw('MAX(title_en) as title_en'),
                DB::raw('MAX(body_ar) as body_ar'),
                DB::raw('MAX(category) as category'),
                DB::raw('MAX(event_key) as event_key'),
                DB::raw('MAX(sender_id) as sender_id'),
                DB::raw('COUNT(*) as recipients_count'),
                DB::raw('SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read_count'),
                DB::raw('MAX(created_at) as created_at'),
            ])
            ->groupBy('batch_key')
            ->orderByDesc('created_at')
            ->take(30)
            ->get();

        $senderIds = $sentBatches->pluck('sender_id')->filter()->unique()->values();
        $senders = User::whereIn('id', $senderIds)->pluck('name', 'id');

        $sentLog = $sentBatches->map(fn ($row) => [
            'batch_key' => $row->batch_key,
            'title_ar' => $row->title_ar,
            'title_en' => $row->title_en,
            'body_ar' => $row->body_ar,
            'category' => $row->category,
            'event_key' => $row->event_key,
            'sender_name' => $row->sender_id ? ($senders[$row->sender_id] ?? 'Admin') : null,
            'recipients_count' => (int) $row->recipients_count,
            'read_count' => (int) $row->read_count,
            'created_at' => $row->created_at,
        ])->values();

        return Inertia::render('Admin/Notifications/Index', [
            'systemEvents' => NotificationService::SYSTEM_EVENTS,
            'routingMatrix' => $this->notifications->getAdminRoutingMatrix(),
            'allUsers' => $allUsers,
            'audienceStats' => $audienceStats,
            'inbox' => $inbox,
            'sentLog' => $sentLog,
            'mailConfigured' => app(DynamicMailConfigurator::class)->isConfigured(),
        ]);
    }

    public function send(Request $request): RedirectResponse|JsonResponse
    {
        $data = $request->validate([
            'audience' => ['required', 'in:all_users,all_customers,all_admins,specific_users'],
            'user_ids' => ['nullable', 'array'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'category' => ['required', 'in:announcement,offer,order,system,alert'],
            'title_ar' => ['required', 'string', 'max:200'],
            'title_en' => ['nullable', 'string', 'max:200'],
            'body_ar' => ['required', 'string', 'max:2000'],
            'body_en' => ['nullable', 'string', 'max:2000'],
            'action_url' => ['nullable', 'string', 'max:500'],
            'send_browser' => ['nullable', 'boolean'],
            'send_email' => ['nullable', 'boolean'],
        ]);

        if ($data['audience'] === 'specific_users' && empty($data['user_ids'])) {
            $errMsg = app()->getLocale() === 'en'
                ? 'Please select at least one recipient.'
                : 'يرجى اختيار مستخدم واحد على الأقل.';

            if ($request->expectsJson()) {
                return response()->json(['message' => $errMsg, 'errors' => ['user_ids' => [$errMsg]]], 422);
            }

            return back()->withErrors(['user_ids' => $errMsg]);
        }

        $count = $this->notifications->sendBroadcast(
            $data['audience'],
            $data['user_ids'] ?? [],
            [
                'category' => $data['category'],
                'title_ar' => $data['title_ar'],
                'title_en' => $data['title_en'] ?: $data['title_ar'],
                'body_ar' => $data['body_ar'],
                'body_en' => $data['body_en'] ?: $data['body_ar'],
                'action_url' => $data['action_url'] ?: null,
                'send_browser' => (bool) ($data['send_browser'] ?? true),
                'send_email' => (bool) ($data['send_email'] ?? false),
            ],
            $request->user()->id
        );

        $msg = app()->getLocale() === 'en'
            ? "Notification sent successfully to {$count} recipient(s)."
            : "تم إرسال الإشعار بنجاح إلى {$count} مستخدم.";

        if ($request->expectsJson()) {
            $latestBatch = UserNotification::query()
                ->where('sender_id', $request->user()->id)
                ->whereNotNull('batch_key')
                ->latest('id')
                ->first();

            return response()->json([
                'success' => true,
                'message' => $msg,
                'sent_count' => $count,
                'batch' => $latestBatch ? [
                    'batch_key' => $latestBatch->batch_key,
                    'title_ar' => $latestBatch->title_ar,
                    'title_en' => $latestBatch->title_en,
                    'body_ar' => $latestBatch->body_ar,
                    'category' => $latestBatch->category,
                    'event_key' => $latestBatch->event_key,
                    'sender_name' => $request->user()->name,
                    'recipients_count' => $count,
                    'read_count' => 0,
                    'created_at' => $latestBatch->created_at?->toIso8601String(),
                ] : null,
            ]);
        }

        return back()->with('success', $msg);
    }

    public function updateRouting(Request $request): RedirectResponse|JsonResponse
    {
        $data = $request->validate([
            'rules' => ['required', 'array'],
            'rules.*.user_id' => ['required', 'integer', 'exists:users,id'],
            'rules.*.event_key' => ['required', 'string', 'max:60'],
            'rules.*.in_app_enabled' => ['required', 'boolean'],
            'rules.*.browser_enabled' => ['required', 'boolean'],
        ]);

        $this->notifications->saveAdminRoutingMatrix($data['rules']);

        $msg = app()->getLocale() === 'en'
            ? 'Admin notification routing rules updated.'
            : 'تم حفظ قواعد توجيه الإشعارات للمستخدمين الإداريين بنجاح.';

        if ($request->expectsJson()) {
            return response()->json(['success' => true, 'message' => $msg]);
        }

        return back()->with('success', $msg);
    }

    public function destroyBatch(string $batchKey): RedirectResponse
    {
        UserNotification::where('batch_key', $batchKey)->delete();

        return back()->with(
            'success',
            app()->getLocale() === 'en'
                ? 'Notification batch deleted.'
                : 'تم حذف سجل الإشعار بنجاح.'
        );
    }
}
