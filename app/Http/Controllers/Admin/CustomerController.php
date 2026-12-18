<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\SiteVisit;
use App\Models\User;
use App\Services\Catalog\CartService;
use App\Services\Mail\DynamicMailConfigurator;
use App\Services\Notifications\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $status = $request->input('status');
        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;

        $customers = User::query()
            ->where('role', UserRole::Customer->value)
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            }))
            ->when($status !== null && $status !== '', fn ($q) => $q->where('is_active', (bool) $status))
            ->withCount('orders')
            ->withSum(['orders as total_spent' => fn ($q) => $q->where('status', '!=', 'cancelled')], 'total')
            ->with(['orders' => fn ($q) => $q->latest()->take(5)->select('id', 'user_id', 'order_number', 'status', 'total', 'created_at')])
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $base = User::where('role', UserRole::Customer->value);
        $stats = [
            'total' => (clone $base)->count(),
            'active' => (clone $base)->where('is_active', true)->count(),
            'inactive' => (clone $base)->where('is_active', false)->count(),
            'with_orders' => (clone $base)->has('orders')->count(),
        ];

        return Inertia::render('Admin/Customers/Index', [
            'customers' => $customers,
            'stats' => $stats,
            'filters' => $request->only(['search', 'status', 'per_page']),
        ]);
    }

    public function show(User $customer, CartService $cartService, DynamicMailConfigurator $mailConfigurator): Response
    {
        abort_unless($customer->role === UserRole::Customer, 404);

        $orders = $customer->orders()
            ->withCount('items')
            ->latest()
            ->get();

        $addresses = $customer->addresses()->latest()->get();

        $cartModel = Cart::where('user_id', $customer->id)->first();
        $currentCart = $cartModel ? $cartService->summary($cartModel) : [
            'items' => [],
            'items_count' => 0,
            'subtotal' => 0,
            'total' => 0,
        ];

        $recentVisits = Schema::hasTable('site_visits')
            ? SiteVisit::where('user_id', $customer->id)->latest('visited_at')->take(25)->get([
                'id', 'path', 'device_type', 'browser', 'ip_address', 'visited_at',
            ])
            : collect();

        $visitsCount = Schema::hasTable('site_visits')
            ? SiteVisit::where('user_id', $customer->id)->count()
            : 0;

        // Determine if customer is currently active/online (within last 5 minutes)
        $fiveMinAgo = now()->subMinutes(5);
        $onlineViaVisit = Schema::hasTable('site_visits')
            && SiteVisit::where('user_id', $customer->id)->where('visited_at', '>=', $fiveMinAgo)->exists();
        $onlineViaSession = Schema::hasTable('sessions')
            && DB::table('sessions')
                ->where('user_id', $customer->id)
                ->where('last_activity', '>=', $fiveMinAgo->timestamp)
                ->exists();

        $isOnline = $onlineViaVisit || $onlineViaSession;
        $lastSeenAt = $recentVisits->first()?->visited_at ?? $customer->last_login_at;

        $summary = [
            'orders_count' => $orders->count(),
            'completed_orders' => $orders->filter(fn ($o) => (is_object($o->status) ? $o->status->value : $o->status) === 'delivered')->count(),
            'total_spent' => round((float) $orders->filter(fn ($o) => (is_object($o->status) ? $o->status->value : $o->status) !== 'cancelled')->sum('total'), 2),
            'cart_items_count' => (int) ($currentCart['items_count'] ?? 0),
            'visits_count' => $visitsCount,
        ];

        return Inertia::render('Admin/Customers/Show', [
            'customer' => [
                'id' => $customer->id,
                'name' => $customer->name,
                'email' => $customer->email,
                'phone' => $customer->phone,
                'is_active' => (bool) $customer->is_active,
                'is_online' => $isOnline,
                'last_seen_at' => $lastSeenAt?->toIso8601String(),
                'created_at' => $customer->created_at?->toIso8601String(),
            ],
            'summary' => $summary,
            'orders' => $orders,
            'addresses' => $addresses,
            'currentCart' => $currentCart,
            'recentVisits' => $recentVisits,
            'mailConfigured' => $mailConfigurator->isConfigured(),
        ]);
    }

    public function sendNotification(Request $request, User $customer, NotificationService $notifications): RedirectResponse|JsonResponse
    {
        abort_unless($customer->role === UserRole::Customer, 404);

        $data = $request->validate([
            'category' => ['required', 'in:announcement,offer,order,system,alert'],
            'title_ar' => ['required', 'string', 'max:200'],
            'title_en' => ['nullable', 'string', 'max:200'],
            'body_ar' => ['required', 'string', 'max:2000'],
            'body_en' => ['nullable', 'string', 'max:2000'],
            'action_url' => ['nullable', 'string', 'max:500'],
            'send_in_app' => ['nullable', 'boolean'],
            'send_browser' => ['nullable', 'boolean'],
            'send_email' => ['nullable', 'boolean'],
        ]);

        $sendInApp = (bool) ($data['send_in_app'] ?? false);
        $sendBrowser = (bool) ($data['send_browser'] ?? false);
        $sendEmail = (bool) ($data['send_email'] ?? false);

        if (! $sendInApp && ! $sendBrowser && ! $sendEmail) {
            $err = app()->getLocale() === 'en'
                ? 'Please select at least one delivery channel.'
                : 'يرجى اختيار قناة إرسال واحدة على الأقل (داخلي أو متصفح أو إيميل).';

            return $request->expectsJson()
                ? response()->json(['success' => false, 'message' => $err], 422)
                : back()->with('error', $err);
        }

        $notifications->sendToUser($customer, [
            'category' => $data['category'],
            'title_ar' => $data['title_ar'],
            'title_en' => $data['title_en'] ?: $data['title_ar'],
            'body_ar' => $data['body_ar'],
            'body_en' => $data['body_en'] ?: $data['body_ar'],
            'action_url' => $data['action_url'] ?: null,
            'send_in_app' => $sendInApp,
            'send_browser' => $sendBrowser,
            'send_email' => $sendEmail,
        ], $request->user()->id);

        $msg = app()->getLocale() === 'en'
            ? "Direct notification sent to {$customer->name}."
            : "تم إرسال الإشعار المباشر إلى {$customer->name} بنجاح.";

        if ($request->expectsJson()) {
            return response()->json(['success' => true, 'message' => $msg]);
        }

        return back()->with('success', $msg);
    }

    public function update(Request $request, User $customer): RedirectResponse
    {
        abort_unless($customer->role === UserRole::Customer, 404);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($customer->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', 'min:8'],
            'is_active' => ['boolean'],
        ]);

        $payload = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?: null,
            'is_active' => $request->boolean('is_active', $customer->is_active),
        ];

        if (! empty($data['password'])) {
            $payload['password'] = Hash::make($data['password']);
        }

        $customer->update($payload);

        return back()->with('success', 'تم تحديث بيانات العميل بنجاح.');
    }

    public function toggle(User $customer): RedirectResponse
    {
        abort_unless($customer->role === UserRole::Customer, 404);

        $customer->update(['is_active' => ! $customer->is_active]);

        return back()->with('success', $customer->is_active ? 'تم تفعيل حساب العميل.' : 'تم إيقاف حساب العميل.');
    }

    public function destroy(User $customer): RedirectResponse
    {
        abort_unless($customer->role === UserRole::Customer, 404);

        if ($customer->orders()->exists()) {
            return back()->with('error', 'لا يمكن حذف عميل لديه طلبات مسجلة. يمكنك إيقاف حسابه بدلاً من ذلك.');
        }

        $customer->delete();

        return back()->with('success', 'تم حذف حساب العميل بنجاح.');
    }
}
