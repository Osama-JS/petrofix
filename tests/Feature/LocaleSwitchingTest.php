<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LocaleSwitchingTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_locale_is_arabic_rtl_and_can_switch_to_english_ltr(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        // Default is Arabic RTL
        $this->get(route('home'))
            ->assertStatus(200)
            ->assertSee('lang="ar" dir="rtl"', false);

        // Switch to English
        $this->post(route('locale.switch'), ['locale' => 'en'])
            ->assertRedirect()
            ->assertSessionHas('locale', 'en')
            ->assertCookie('locale', 'en');

        // Storefront now renders English LTR
        $this->get(route('home'))
            ->assertStatus(200)
            ->assertSee('lang="en" dir="ltr"', false);

        // Admin panel and traffic analytics render English LTR
        $this->actingAs($admin)
            ->get(route('admin.dashboard'))
            ->assertStatus(200)
            ->assertSee('lang="en" dir="ltr"', false);

        $this->actingAs($admin)
            ->get(route('admin.traffic.index'))
            ->assertStatus(200)
            ->assertSee('lang="en" dir="ltr"', false);

        $this->actingAs($admin)
            ->get(route('admin.analytics.index'))
            ->assertStatus(200)
            ->assertSee('lang="en" dir="ltr"', false);

        // Switch back to Arabic
        $this->post(route('locale.switch'), ['locale' => 'ar'])
            ->assertRedirect()
            ->assertSessionHas('locale', 'ar');

        $this->get(route('home'))
            ->assertStatus(200)
            ->assertSee('lang="ar" dir="rtl"', false);
    }

    public function test_invalid_locale_is_rejected(): void
    {
        $this->post(route('locale.switch'), ['locale' => 'fr'])
            ->assertSessionHasErrors('locale');
    }
}
