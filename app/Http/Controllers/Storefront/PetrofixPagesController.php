<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Equipment;
use App\Models\ServiceAppointment;
use App\Models\StoreService;
use App\Models\WholesaleRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PetrofixPagesController extends Controller
{
    public function services(): Response
    {
        $services = StoreService::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $equipmentPreview = Equipment::where('is_active', true)
            ->orderBy('sort_order')
            ->take(4)
            ->get();

        $branchesCount = Branch::where('is_active', true)->count();

        return Inertia::render('Storefront/Services', [
            'services' => $services,
            'equipmentPreview' => $equipmentPreview,
            'branchesCount' => $branchesCount,
        ]);
    }

    public function equipment(): Response
    {
        $equipment = Equipment::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return Inertia::render('Storefront/Equipment', [
            'equipment' => $equipment,
        ]);
    }

    public function bookingForm(Request $request): Response
    {
        $branches = Branch::where('is_active', true)
            ->orderByDesc('is_main')
            ->orderBy('sort_order')
            ->get(['id', 'name', 'city', 'address', 'phone', 'whatsapp', 'working_hours', 'is_main']);

        $services = StoreService::where('is_active', true)
            ->where('is_bookable', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'icon', 'title_ar', 'title_en', 'price_label_ar', 'price_label_en', 'duration_minutes']);

        return Inertia::render('Storefront/BookAppointment', [
            'branches' => $branches,
            'services' => $services,
            'preselectedServiceId' => $request->integer('service') ?: null,
            'preselectedBranchId' => $request->integer('branch') ?: null,
        ]);
    }

    public function storeBooking(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'branch_id' => ['required', 'integer', 'exists:branches,id'],
            'store_service_id' => ['required', 'integer', 'exists:store_services,id'],
            'customer_name' => ['required', 'string', 'max:150'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:190'],
            'vehicle_make' => ['required', 'string', 'max:80'],
            'vehicle_model' => ['required', 'string', 'max:80'],
            'vehicle_year' => ['nullable', 'string', 'max:10'],
            'plate_number' => ['nullable', 'string', 'max:30'],
            'preferred_date' => ['required', 'date', 'after_or_equal:today'],
            'preferred_time_slot' => ['required', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $ref = 'PFX-' . now()->format('Ymd') . '-' . strtoupper(Str::random(4));

        ServiceAppointment::create([
            ...$validated,
            'reference_code' => $ref,
            'user_id' => $request->user()?->id,
            'status' => 'pending',
        ]);

        Cache::forget('admin.sidebar_badges.v1');

        $msg = app()->getLocale() === 'en'
            ? "Appointment booked successfully! Reference #{$ref}. Our branch team will confirm shortly."
            : "تم استلام حجز موعد الصيانة بنجاح! رقم المرجع: {$ref} — سيتواصل معك فريق الفرع للتأكيد قريباً.";

        return back()->with('success', $msg);
    }

    public function wholesaleForm(): Response
    {
        return Inertia::render('Storefront/Wholesale');
    }

    public function storeWholesale(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'company_name' => ['required', 'string', 'max:180'],
            'business_type' => ['required', 'in:workshop,quick_service,fleet,distributor,individual_bulk'],
            'contact_name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'min:8', 'max:30'],
            'email' => ['nullable', 'email', 'max:190'],
            'city' => ['required', 'string', 'max:100'],
            'cr_number' => ['nullable', 'string', 'max:40'],
            'estimated_monthly_volume' => ['nullable', 'string', 'max:100'],
            'products_needed' => ['required', 'string', 'min:10', 'max:3000'],
        ]);

        $ref = 'B2B-' . now()->format('Ymd') . '-' . strtoupper(Str::random(4));

        WholesaleRequest::create([
            ...$validated,
            'reference_code' => $ref,
            'status' => 'new',
        ]);

        Cache::forget('admin.sidebar_badges.v1');

        $msg = app()->getLocale() === 'en'
            ? "Wholesale quote request received! Reference #{$ref}. Our B2B sales team will contact you shortly."
            : "تم استلام طلب مبيعات الجملة بنجاح! رقم المرجع: {$ref} — سيتواصل معك فريق مبيعات الجملة بأفضل عرض سعر قريباً.";

        return back()->with('success', $msg);
    }
}
