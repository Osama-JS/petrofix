<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CouponController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $status = $request->input('status');
        $type = $request->input('type');
        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;

        $coupons = Coupon::query()
            ->when($search, fn ($q) => $q->where('code', 'like', "%{$search}%"))
            ->when($status !== null && $status !== '', fn ($q) => $q->where('is_active', (bool) $status))
            ->when($type, fn ($q) => $q->where('type', $type))
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $stats = [
            'total' => Coupon::count(),
            'active' => Coupon::where('is_active', true)->count(),
            'inactive' => Coupon::where('is_active', false)->count(),
            'total_uses' => (int) Coupon::sum('used_count'),
        ];

        return Inertia::render('Admin/Coupons/Index', [
            'coupons' => $coupons,
            'stats' => $stats,
            'filters' => $request->only(['search', 'status', 'type', 'per_page']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:60', 'unique:coupons,code'],
            'type' => ['required', 'in:percent,fixed'],
            'value' => ['required', 'numeric', 'min:0.01'],
            'max_discount' => ['nullable', 'numeric', 'min:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
        ]);

        Coupon::create([
            'code' => strtoupper(trim($validated['code'])),
            'type' => $validated['type'],
            'value' => $validated['value'],
            'max_discount' => isset($validated['max_discount']) && $validated['max_discount'] !== '' ? $validated['max_discount'] : null,
            'min_order_amount' => isset($validated['min_order_amount']) && $validated['min_order_amount'] !== '' ? $validated['min_order_amount'] : null,
            'usage_limit' => isset($validated['usage_limit']) && $validated['usage_limit'] !== '' ? $validated['usage_limit'] : null,
            'starts_at' => ! empty($validated['starts_at']) ? $validated['starts_at'] : null,
            'ends_at' => ! empty($validated['ends_at']) ? $validated['ends_at'] : null,
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', 'تم إنشاء كوبون الخصم بنجاح.');
    }

    public function update(Request $request, Coupon $coupon): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:60', 'unique:coupons,code,' . $coupon->id],
            'type' => ['required', 'in:percent,fixed'],
            'value' => ['required', 'numeric', 'min:0.01'],
            'max_discount' => ['nullable', 'numeric', 'min:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
        ]);

        $coupon->update([
            'code' => strtoupper(trim($validated['code'])),
            'type' => $validated['type'],
            'value' => $validated['value'],
            'max_discount' => isset($validated['max_discount']) && $validated['max_discount'] !== '' ? $validated['max_discount'] : null,
            'min_order_amount' => isset($validated['min_order_amount']) && $validated['min_order_amount'] !== '' ? $validated['min_order_amount'] : null,
            'usage_limit' => isset($validated['usage_limit']) && $validated['usage_limit'] !== '' ? $validated['usage_limit'] : null,
            'starts_at' => ! empty($validated['starts_at']) ? $validated['starts_at'] : null,
            'ends_at' => ! empty($validated['ends_at']) ? $validated['ends_at'] : null,
            'is_active' => $request->boolean('is_active', $coupon->is_active),
        ]);

        return back()->with('success', 'تم تحديث كوبون الخصم بنجاح.');
    }

    public function toggle(Coupon $coupon): RedirectResponse
    {
        $coupon->update(['is_active' => ! $coupon->is_active]);
        return back()->with('success', 'تم تحديث حالة الكوبون.');
    }

    public function destroy(Coupon $coupon): RedirectResponse
    {
        $coupon->delete();
        return back()->with('success', 'تم حذف الكوبون بنجاح.');
    }
}
