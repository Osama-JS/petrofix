<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\AboutSection;
use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AboutPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_manage_bilingual_about_page_and_visitors_see_sections_and_categories(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        Category::create(['name' => 'Electronics', 'slug' => 'electronics', 'is_active' => true]);

        // Customer forbidden from admin about management
        $this->actingAs($customer)->get(route('admin.about.index'))->assertStatus(403);

        // Admin updates bilingual header
        $this->actingAs($admin)->post(route('admin.about.header.update'), [
            'about_hero_title_ar' => 'عن متجرنا المميز',
            'about_hero_title_en' => 'About Our Flagship Store',
            'about_hero_subtitle_ar' => 'قصة نجاح متواصلة',
            'about_hero_subtitle_en' => 'A story of continuous excellence',
            'about_show_categories' => true,
            'about_categories_title_ar' => 'أقسامنا',
            'about_categories_title_en' => 'Browse Categories',
        ])->assertRedirect();

        // Admin creates bilingual section with image (auto WebP)
        $img = UploadedFile::fake()->image('team.jpg', 1200, 800);
        $this->actingAs($admin)->post(route('admin.about.sections.store'), [
            'title_ar' => 'فريقنا وخبراتنا',
            'title_en' => 'Our Team & Expertise',
            'subtitle_ar' => 'احترافية',
            'subtitle_en' => 'Expertise',
            'content_ar' => 'نعمل بشغف لخدمتكم.',
            'content_en' => 'We work passionately to serve you.',
            'image_position' => 'end',
            'sort_order' => 1,
            'is_active' => true,
            'image' => $img,
        ])->assertRedirect();

        $section = AboutSection::firstOrFail();
        $this->assertNotNull($section->image_path);
        Storage::disk('public')->assertExists($section->image_path);
        if (function_exists('imagewebp')) {
            $this->assertStringEndsWith('.webp', $section->image_path);
        }

        // Visitor views /about in English and sees English header, section & category
        $this->withSession(['locale' => 'en'])
            ->get(route('about.index'))
            ->assertStatus(200)
            ->assertSee('About Our Flagship Store')
            ->assertSee('Our Team & Expertise', false)
            ->assertSee('Electronics');

        // Admin toggles section off -> hidden on storefront
        $this->actingAs($admin)->patch(route('admin.about.sections.toggle', $section))->assertRedirect();
        $this->assertFalse($section->fresh()->is_active);
    }
}
