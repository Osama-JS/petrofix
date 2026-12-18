<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\SiteVisit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SystemHealthTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_system_health_in_ar_and_en_and_customer_is_forbidden(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $this->actingAs($customer)->get(route('admin.system.index'))->assertStatus(403);
        $this->actingAs($customer)->post(route('admin.system.action'), ['action' => 'clear_store_cache'])->assertStatus(403);

        $this->actingAs($admin)->get(route('admin.system.index'))
            ->assertStatus(200)
            ->assertSee('lang="ar" dir="rtl"', false);

        $this->actingAs($admin)->withSession(['locale' => 'en'])
            ->get(route('admin.system.index'))
            ->assertStatus(200)
            ->assertSee('lang="en" dir="ltr"', false);
    }

    public function test_admin_can_clear_store_cache_and_prune_old_visits(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        SiteVisit::create([
            'session_id' => 'old_session',
            'path' => '/',
            'device_type' => 'desktop',
            'visited_at' => now()->subDays(120),
        ]);

        SiteVisit::create([
            'session_id' => 'recent_session',
            'path' => '/',
            'device_type' => 'mobile',
            'visited_at' => now()->subDays(5),
        ]);

        $this->actingAs($admin)
            ->post(route('admin.system.action'), ['action' => 'clear_store_cache'])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->actingAs($admin)
            ->post(route('admin.system.action'), ['action' => 'prune_old_visits'])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('site_visits', ['session_id' => 'old_session']);
        $this->assertDatabaseHas('site_visits', ['session_id' => 'recent_session']);

        $this->actingAs($admin)
            ->post(route('admin.system.action'), ['action' => 'invalid_action'])
            ->assertSessionHasErrors('action');
    }
}
