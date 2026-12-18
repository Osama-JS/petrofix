<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $userId = $request->input('user_id');
        $module = $request->input('module');
        $method = $request->input('method');
        $from = $request->input('from');
        $to = $request->input('to');
        $perPage = in_array((int) $request->input('per_page'), [15, 25, 50, 100], true) ? (int) $request->input('per_page') : 25;

        $logs = AdminActivityLog::query()
            ->with('user:id,name,email,role')
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('action_ar', 'like', "%{$search}%")
                    ->orWhere('action_en', 'like', "%{$search}%")
                    ->orWhere('route_name', 'like', "%{$search}%")
                    ->orWhere('url', 'like', "%{$search}%")
                    ->orWhere('ip_address', 'like', "%{$search}%");
            }))
            ->when($userId, fn ($q) => $q->where('user_id', (int) $userId))
            ->when($module, fn ($q) => $q->where('module', $module))
            ->when($method, fn ($q) => $q->where('method', strtoupper($method)))
            ->when($from, fn ($q) => $q->whereDate('created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('created_at', '<=', $to))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        $adminRoles = [UserRole::SuperAdmin->value, UserRole::Admin->value, UserRole::Staff->value];
        $admins = User::whereIn('role', $adminRoles)->orderBy('name')->get(['id', 'name', 'email']);
        $modules = AdminActivityLog::query()->select('module')->distinct()->orderBy('module')->pluck('module');

        $stats = [
            'total' => AdminActivityLog::count(),
            'today' => AdminActivityLog::whereDate('created_at', today())->count(),
            'deletes' => AdminActivityLog::where('method', 'DELETE')->count(),
            'unique_admins' => AdminActivityLog::distinct('user_id')->count('user_id'),
        ];

        return Inertia::render('Admin/AuditLogs/Index', [
            'logs' => $logs,
            'admins' => $admins,
            'modules' => $modules,
            'stats' => $stats,
            'filters' => $request->only(['search', 'user_id', 'module', 'method', 'from', 'to', 'per_page']),
        ]);
    }
}
