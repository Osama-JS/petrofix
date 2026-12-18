<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\WholesaleRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class WholesaleRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $query = WholesaleRequest::query()->latest();

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('reference_code', 'like', "%{$search}%")
                    ->orWhere('company_name', 'like', "%{$search}%")
                    ->orWhere('contact_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($businessType = $request->query('business_type')) {
            $query->where('business_type', $businessType);
        }

        $requests = $query->paginate(15)->withQueryString();

        $stats = [
            'new' => WholesaleRequest::where('status', 'new')->count(),
            'contacted' => WholesaleRequest::where('status', 'contacted')->count(),
            'quoted' => WholesaleRequest::where('status', 'quoted')->count(),
            'approved' => WholesaleRequest::where('status', 'approved')->count(),
        ];

        return Inertia::render('Admin/Wholesale/Index', [
            'requests' => $requests,
            'stats' => $stats,
            'filters' => [
                'search' => (string) $request->query('search', ''),
                'status' => (string) $request->query('status', ''),
                'business_type' => (string) $request->query('business_type', ''),
            ],
        ]);
    }

    public function updateStatus(Request $request, WholesaleRequest $wholesaleRequest): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:new,contacted,quoted,approved,closed'],
            'admin_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $wholesaleRequest->update($validated);
        Cache::forget('admin.sidebar_badges.v1');

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Wholesale request updated.'
            : 'تم تحديث حالة طلب الجملة بنجاح.');
    }

    public function destroy(WholesaleRequest $wholesaleRequest): RedirectResponse
    {
        $wholesaleRequest->delete();
        Cache::forget('admin.sidebar_badges.v1');

        return back()->with('success', app()->getLocale() === 'en'
            ? 'Wholesale request deleted.'
            : 'تم حذف طلب الجملة.');
    }
}
