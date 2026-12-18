<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\ServiceAppointment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class AppointmentController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ServiceAppointment::query()
            ->with(['branch:id,name,city', 'service:id,title_ar,title_en'])
            ->latest();

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('reference_code', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%")
                    ->orWhere('vehicle_make', 'like', "%{$search}%")
                    ->orWhere('vehicle_model', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($branchId = $request->integer('branch_id')) {
            $query->where('branch_id', $branchId);
        }

        $appointments = $query->paginate(15)->withQueryString();
        $branches = Branch::orderBy('name')->get(['id', 'name', 'city']);

        $stats = [
            'pending' => ServiceAppointment::where('status', 'pending')->count(),
            'confirmed' => ServiceAppointment::where('status', 'confirmed')->count(),
            'completed' => ServiceAppointment::where('status', 'completed')->count(),
            'today' => ServiceAppointment::whereDate('preferred_date', today())->count(),
        ];

        return Inertia::render('Admin/Appointments/Index', [
            'appointments' => $appointments,
            'branches' => $branches,
            'stats' => $stats,
            'filters' => [
                'search' => (string) $request->query('search', ''),
                'status' => (string) $request->query('status', ''),
                'branch_id' => (string) $request->query('branch_id', ''),
            ],
        ]);
    }

    public function updateStatus(Request $request, ServiceAppointment $appointment): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,completed,cancelled'],
            'admin_notes' => ['nullable', 'string', 'max:1500'],
        ]);

        $appointment->update($validated);
        Cache::forget('admin.sidebar_badges.v1');

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Appointment status updated.'
            : 'تم تحديث حالة موعد الصيانة بنجاح.');
    }

    public function destroy(ServiceAppointment $appointment): RedirectResponse
    {
        $appointment->delete();
        Cache::forget('admin.sidebar_badges.v1');

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Appointment deleted.'
            : 'تم حذف موعد الصيانة.');
    }
}
