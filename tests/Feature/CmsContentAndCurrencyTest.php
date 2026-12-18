<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Faq;
use App\Models\StoreService;
use App\Models\TrustPillar;
use App\Models\User;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsContentAndCurrencyTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): User
    {
        return User::factory()->create([
            'role' => UserRole::SuperAdmin->value,
            'is_active' => true,
        ]);
    }

    public function test_admin_can_crud_services_faqs_and_trust_pillars(): void
    {
        $admin = $this->createAdmin();

        // Create Service
        $this->actingAs($admin)
            ->post(route('admin.content.services.store'), [
                'icon' => 'droplets',
                'title_ar' => 'توريد زيوت صناعية',
                'title_en' => 'Industrial Oil Supply',
                'description_ar' => 'توريد منتظم للمصانع والورش.',
                'description_en' => 'Regular supply for factories and workshops.',
                'sort_order' => 1,
                'is_active' => true,
            ])
            ->assertRedirect();

        $service = StoreService::firstOrFail();
        $this->assertEquals('توريد زيوت صناعية', $service->title_ar);

        // Update Service
        $this->actingAs($admin)
            ->post(route('admin.content.services.update', $service), [
                'icon' => 'truck',
                'title_ar' => 'توريد سريع للورش',
                'title_en' => 'Fast Workshop Supply',
                'description_ar' => 'شحن خلال 24 ساعة.',
                'description_en' => '24-hour delivery.',
                'sort_order' => 2,
                'is_active' => true,
            ])
            ->assertRedirect();

        $this->assertEquals('توريد سريع للورش', $service->fresh()->title_ar);

        // Create FAQ
        $this->actingAs($admin)
            ->post(route('admin.content.faqs.store'), [
                'question_ar' => 'هل الزيوت معتمدة؟',
                'question_en' => 'Are the oils certified?',
                'answer_ar' => 'نعم، جميعها معتمدة من الوكيل.',
                'answer_en' => 'Yes, all are authorized.',
                'sort_order' => 1,
                'is_active' => true,
            ])
            ->assertRedirect();

        $faq = Faq::firstOrFail();

        // Toggle FAQ
        $this->actingAs($admin)
            ->patch(route('admin.content.faqs.toggle', $faq))
            ->assertRedirect();
        $this->assertFalse($faq->fresh()->is_active);

        // Create Trust Pillar
        $this->actingAs($admin)
            ->post(route('admin.content.pillars.store'), [
                'icon' => 'shield',
                'title_ar' => 'ضمان الأصالة',
                'title_en' => 'Authenticity Guarantee',
                'description_ar' => 'استرجاع كامل عند عدم المطابقة.',
                'description_en' => 'Full refund if not genuine.',
                'sort_order' => 1,
                'is_active' => true,
            ])
            ->assertRedirect();

        $pillar = TrustPillar::firstOrFail();

        // Delete all
        $this->actingAs($admin)->delete(route('admin.content.services.destroy', $service))->assertRedirect();
        $this->actingAs($admin)->delete(route('admin.content.faqs.destroy', $faq))->assertRedirect();
        $this->actingAs($admin)->delete(route('admin.content.pillars.destroy', $pillar))->assertRedirect();

        $this->assertDatabaseCount('store_services', 0);
        $this->assertDatabaseCount('faqs', 0);
        $this->assertDatabaseCount('trust_pillars', 0);
    }

    public function test_home_page_renders_active_cms_content_and_hides_inactive_items(): void
    {
        StoreService::create([
            'icon' => 'droplets',
            'title_ar' => 'خدمة ظاهرة للزوار',
            'title_en' => 'Visible Service',
            'description_ar' => 'وصف ظاهر',
            'description_en' => 'Visible description',
            'sort_order' => 1,
            'is_active' => true,
        ]);
        StoreService::create([
            'icon' => 'droplets',
            'title_ar' => 'خدمة مخفية تماماً',
            'title_en' => 'Hidden Service',
            'description_ar' => 'وصف مخفي',
            'description_en' => 'Hidden description',
            'sort_order' => 2,
            'is_active' => false,
        ]);

        Faq::create([
            'question_ar' => 'سؤال ظاهر في الرئيسية؟',
            'question_en' => 'Visible FAQ?',
            'answer_ar' => 'إجابة واضحة.',
            'answer_en' => 'Clear answer.',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        TrustPillar::create([
            'icon' => 'shield',
            'title_ar' => 'ركيزة ثقة مفعلة',
            'title_en' => 'Active Trust Pillar',
            'description_ar' => 'تفاصيل الركيزة.',
            'description_en' => 'Pillar details.',
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $response = $this->get(route('home'));
        $response->assertOk();
        $response->assertSee('Visible Service', false);
        $response->assertDontSee('Hidden Service', false);
        $response->assertSee('Visible FAQ?', false);
        $response->assertSee('Active Trust Pillar', false);
    }

    public function test_admin_can_configure_currency_display_mode_for_new_saudi_riyal_symbol(): void
    {
        $admin = $this->createAdmin();

        $this->actingAs($admin)
            ->post(route('admin.settings.update'), [
                'currency_code' => 'SAR',
                'currency_symbol' => 'ر.س',
                'currency_display_mode' => 'sar_new_symbol',
                'currency_position' => 'after',
            ])
            ->assertRedirect();

        $public = app(StoreSettingsService::class)->publicSettings();
        $this->assertEquals('SAR', $public['currency_code']);
        $this->assertEquals('sar_new_symbol', $public['currency_display_mode']);
    }
}
