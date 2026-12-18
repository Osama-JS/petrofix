<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\SiteVisit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TrafficAndOnlineUsersTest extends TestCase
{
    use RefreshDatabase;

    public function test_storefront_visits_are_tracked_and_admin_visits_are_excluded(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        // Guest visits home
        $this->get(route('home'))->assertStatus(200);
        $this->assertDatabaseHas('site_visits', ['path' => '/']);

        // Logged-in customer visits products
        $this->actingAs($customer)->get(route('products.index'))->assertStatus(200);
        $this->assertDatabaseHas('site_visits', [
            'user_id' => $customer->id,
            'path' => '/products',
        ]);

        // Admin visiting /admin/traffic should NOT be logged as a storefront site_visit
        $beforeCount = SiteVisit::count();
        $this->actingAs($admin)->get(route('admin.traffic.index'))->assertStatus(200);
        $this->assertSame($beforeCount, SiteVisit::count());
    }

    public function test_admin_can_view_traffic_analytics_across_periods_and_customer_is_forbidden(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $this->actingAs($customer)->get(route('admin.traffic.index'))->assertStatus(403);

        $this->actingAs($admin)->get(route('admin.traffic.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.traffic.index', ['days' => 7]))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.traffic.index', ['days' => 365]))->assertStatus(200);
    }
}
