<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $adminRoles = [UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value];
        $search = $request->string('search')->toString();
        $role = $request->input('role');

        $staff = User::query()
            ->whereIn('role', $adminRoles)
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            }))
            ->when($role && in_array($role, $adminRoles, true), fn ($q) => $q->where('role', $role))
            ->orderBy('id')
            ->get(['id', 'name', 'email', 'phone', 'role', 'permissions', 'is_active', 'last_login_at', 'created_at']);

        $stats = [
            'total' => User::whereIn('role', $adminRoles)->count(),
            'super_admins' => User::where('role', UserRole::SuperAdmin->value)->count(),
            'admins' => User::where('role', UserRole::Admin->value)->count(),
            'staff' => User::where('role', UserRole::Staff->value)->count(),
        ];

        return Inertia::render('Admin/Staff/Index', [
            'staff' => $staff,
            'stats' => $stats,
            'availablePermissions' => User::AVAILABLE_PERMISSIONS,
            'filters' => $request->only(['search', 'role']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validPerms = array_keys(User::AVAILABLE_PERMISSIONS);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in([UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value])],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', Rule::in($validPerms)],
            'is_active' => ['boolean'],
        ]);

        $actor = $request->user();
        if ($data['role'] === UserRole::SuperAdmin->value && $actor->role !== UserRole::SuperAdmin) {
            abort(403, 'فقط المدير العام (Super Admin) يمكنه إنشاء حساب مدير عام.');
        }

        User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?: null,
            'password' => Hash::make($data['password']),
            'role' => $data['role'],
            'permissions' => $data['role'] === UserRole::SuperAdmin->value
                ? $validPerms
                : array_values(array_unique($data['permissions'] ?? [])),
            'is_active' => $request->boolean('is_active', true),
            'email_verified_at' => now(),
        ]);

        return back()->with('success', 'تم إنشاء حساب المستخدم الإداري بنجاح.');
    }

    public function update(Request $request, User $staff): RedirectResponse
    {
        abort_unless($staff->isAdmin(), 404);
        $validPerms = array_keys(User::AVAILABLE_PERMISSIONS);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($staff->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', 'min:8'],
            'role' => ['required', Rule::in([UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value])],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', Rule::in($validPerms)],
            'is_active' => ['boolean'],
        ]);

        $actor = $request->user();

        // Prevent self-escalation of role or permissions
        if ((int) $staff->id === (int) $actor->id && $actor->role !== UserRole::SuperAdmin) {
            abort(403, 'لا يمكنك تعديل رتبتك أو صلاحياتك بنفسك.');
        }

        // Only SuperAdmin can edit or assign SuperAdmin role
        if (
            ($staff->role === UserRole::SuperAdmin || $data['role'] === UserRole::SuperAdmin->value)
            && $actor->role !== UserRole::SuperAdmin
        ) {
            abort(403, 'فقط المدير العام (Super Admin) يمكنه تعديل أو منح رتبة المدير العام.');
        }

        // Prevent demoting or deactivating the last SuperAdmin
        if (
            $staff->role === UserRole::SuperAdmin
            && ($data['role'] !== UserRole::SuperAdmin->value || ! $request->boolean('is_active', true))
            && User::where('role', UserRole::SuperAdmin->value)->where('is_active', true)->count() <= 1
        ) {
            return back()->with('error', 'لا يمكن تخفيض رتبة أو إيقاف المدير العام الوحيد في النظام.');
        }

        $payload = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?: null,
            'role' => $data['role'],
            'permissions' => $data['role'] === UserRole::SuperAdmin->value
                ? $validPerms
                : array_values(array_unique($data['permissions'] ?? [])),
            'is_active' => $request->boolean('is_active', $staff->is_active),
        ];

        if (! empty($data['password'])) {
            $payload['password'] = Hash::make($data['password']);
        }

        $staff->update($payload);

        return back()->with('success', 'تم تحديث بيانات وصلاحيات المستخدم الإداري بنجاح.');
    }

    public function toggle(Request $request, User $staff): RedirectResponse
    {
        abort_unless($staff->isAdmin(), 404);

        if ($staff->role === UserRole::SuperAdmin && $request->user()->role !== UserRole::SuperAdmin) {
            abort(403, 'فقط المدير العام يمكنه تعديل حالة حساب مدير عام.');
        }

        if ((int) $staff->id === (int) $request->user()->id) {
            return back()->with('error', 'لا يمكنك إيقاف حسابك الشخصي أثناء تسجيل الدخول.');
        }

        if (
            $staff->role === UserRole::SuperAdmin
            && $staff->is_active
            && User::where('role', UserRole::SuperAdmin->value)->where('is_active', true)->count() <= 1
        ) {
            return back()->with('error', 'لا يمكن إيقاف المدير العام الوحيد في النظام.');
        }

        $staff->update(['is_active' => ! $staff->is_active]);

        return back()->with('success', $staff->is_active ? 'تم تفعيل الحساب الإداري.' : 'تم إيقاف الحساب الإداري.');
    }

    public function destroy(Request $request, User $staff): RedirectResponse
    {
        abort_unless($staff->isAdmin(), 404);

        if ($staff->role === UserRole::SuperAdmin && $request->user()->role !== UserRole::SuperAdmin) {
            abort(403, 'فقط المدير العام يمكنه حذف حساب مدير عام.');
        }

        if ((int) $staff->id === (int) $request->user()->id) {
            return back()->with('error', 'لا يمكنك حذف حسابك الشخصي.');
        }

        if (
            $staff->role === UserRole::SuperAdmin
            && User::where('role', UserRole::SuperAdmin->value)->count() <= 1
        ) {
            return back()->with('error', 'لا يمكن حذف المدير العام الوحيد في النظام.');
        }

        $staff->delete();

        return back()->with('success', 'تم حذف الحساب الإداري بنجاح.');
    }
}
