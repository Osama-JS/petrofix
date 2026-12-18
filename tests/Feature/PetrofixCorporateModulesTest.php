<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\Equipment;
use App\Models\ServiceAppointment;
use App\Models\StoreService;
use App\Models\User;
use App\Models\WholesaleRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PetrofixCorporateModulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_petrofix_pages_and_seo_endpoints_render_cleanly(): void
    {
        $this->get('/services')->assertOk();
        $this->get('/equipment')->assertOk();
        $this->get('/book')->assertOk();
        $this->get('/wholesale')->assertOk();
        $this->get('/branches')->assertOk();

        $sitemap = $this->get('/sitemap.xml');
        $sitemap->assertOk();
        $this->assertStringContainsString('application/xml', (string) $sitemap->headers->get('Content-Type'));
        $sitemap->assertSee('/services');
        $sitemap->assertSee('/equipment');
        $sitemap->assertSee('/book');
        $sitemap->assertSee('/wholesale');

        $robots = $this->get('/robots.txt');
        $robots->assertOk();
        $robots->assertSee('Disallow: /admin');
        $robots->assertSee('Sitemap:');
    }

    public function test_visitor_can_book_service_appointment_and_submit_wholesale_request(): void
    {
        $branch = Branch::create([
            'name' => 'فرع الرياض - البديعة',
            'city' => 'الرياض',
            'address' => 'طريق المدينة المنورة',
            'phone' => '00966539725340',
            'is_active' => true,
        ]);

        $service = StoreService::create([
            'icon' => 'droplets',
            'title_ar' => 'تغيير زيت المحرك',
            'description_ar' => 'تغيير زيت أصلي بأسعار الجملة',
            'is_bookable' => true,
            'is_active' => true,
        ]);

        $this->post('/book', [
            'branch_id' => $branch->id,
            'store_service_id' => $service->id,
            'customer_name' => 'أحمد العتيبي',
            'customer_phone' => '0551234567',
            'vehicle_make' => 'تويوتا',
            'vehicle_model' => 'كامري',
            'vehicle_year' => '2024',
            'preferred_date' => now()->addDay()->format('Y-m-d'),
            'preferred_time_slot' => '10:00 - 12:00',
        ])->assertRedirect();

        $this->assertDatabaseHas('service_appointments', [
            'customer_name' => 'أحمد العتيبي',
            'vehicle_make' => 'تويوتا',
            'status' => 'pending',
        ]);

        $this->post('/wholesale', [
            'company_name' => 'مركز الخليج للصيانة السريعة',
            'business_type' => 'quick_service',
            'contact_name' => 'خالد الدوسري',
            'phone' => '0557654321',
            'city' => 'الرياض',
            'estimated_monthly_volume' => '30-100 cartons',
            'products_needed' => '30 كرتون زيت 5W-30 تخليقي بالكامل و50 فلتر زيت',
        ])->assertRedirect();

        $this->assertDatabaseHas('wholesale_requests', [
            'company_name' => 'مركز الخليج للصيانة السريعة',
            'status' => 'new',
        ]);
    }

    public function test_admin_pages_and_granular_rbac_permissions_work_properly(): void
    {
        Storage::fake('public');

        $superAdmin = User::factory()->create([
            'role' => UserRole::SuperAdmin,
            'is_active' => true,
        ]);

        $limitedStaff = User::factory()->create([
            'role' => UserRole::Staff,
            'permissions' => ['manage_orders'],
            'is_active' => true,
        ]);

        // Limited staff without the new permissions gets 403
        $this->actingAs($limitedStaff)->get('/admin/equipment')->assertForbidden();
        $this->actingAs($limitedStaff)->get('/admin/appointments')->assertForbidden();
        $this->actingAs($limitedStaff)->get('/admin/wholesale-requests')->assertForbidden();

        // Super admin accesses all new admin screens cleanly
        $this->actingAs($superAdmin)->get('/admin/equipment')->assertOk();
        $this->actingAs($superAdmin)->get('/admin/appointments')->assertOk();
        $this->actingAs($superAdmin)->get('/admin/wholesale-requests')->assertOk();
        $this->actingAs($superAdmin)->get('/admin/branches')->assertOk();
        $this->actingAs($superAdmin)->get('/admin/content')->assertOk();
        $this->actingAs($superAdmin)->get('/admin/settings')->assertOk();

        // Test Sitemap download from Admin Settings
        $dl = $this->actingAs($superAdmin)->get('/admin/settings/download-sitemap');
        $dl->assertOk();
        $this->assertStringContainsString('application/xml', (string) $dl->headers->get('Content-Type'));

        // Test creating Equipment with WebP image conversion
        $fakeImg = UploadedFile::fake()->image('machine.jpg', 600, 600);
        $this->actingAs($superAdmin)->post('/admin/equipment', [
            'icon' => 'gauge',
            'name_ar' => 'جهاز اختبار فحص حديث',
            'description_ar' => 'وصف تجريبي لجهاز فحص متطور',
            'benefits_text' => "ميزة 1\nميزة 2",
            'image' => $fakeImg,
            'sort_order' => 10,
            'is_active' => true,
        ])->assertRedirect();

        $createdEq = Equipment::where('name_ar', 'جهاز اختبار فحص حديث')->firstOrFail();
        $this->assertNotNull($createdEq->image);
        $this->assertStringEndsWith('.webp', $createdEq->image);
    }
}
