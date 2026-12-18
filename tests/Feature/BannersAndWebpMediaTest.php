<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Banner;
use App\Models\User;
use App\Services\Media\ImageOptimizationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BannersAndWebpMediaTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_edit_filter_banners_and_popup_is_shared_to_storefront(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        // Create popup banner with image
        $file = UploadedFile::fake()->image('promo.png', 1200, 600);
        $this->actingAs($admin)->post(route('admin.banners.store'), [
            'title' => 'Popup Welcome Deal',
            'subtitle' => 'Get 20% off today',
            'position' => 'popup',
            'button_text' => 'Shop Deals',
            'link_url' => '/products?on_sale=1',
            'is_active' => true,
            'image_desktop' => $file,
        ])->assertRedirect();

        $banner = Banner::where('title', 'Popup Welcome Deal')->firstOrFail();
        $this->assertNotNull($banner->image_desktop);
        Storage::disk('public')->assertExists($banner->image_desktop);
        if (function_exists('imagewebp')) {
            $this->assertStringEndsWith('.webp', $banner->image_desktop);
        }

        // Edit banner
        $this->actingAs($admin)->post(route('admin.banners.update', $banner), [
            'title' => 'Updated Popup Deal',
            'subtitle' => 'Save 30% now',
            'position' => 'popup',
            'button_text' => 'Claim Now',
            'link_url' => '/products',
            'sort_order' => 1,
            'is_active' => true,
        ])->assertRedirect();

        $this->assertDatabaseHas('banners', [
            'id' => $banner->id,
            'title' => 'Updated Popup Deal',
            'position' => 'popup',
        ]);

        // Filter by position tab returns 200 and includes updated popup
        $this->actingAs($admin)
            ->get(route('admin.banners.index', ['position' => 'popup', 'status' => '1']))
            ->assertStatus(200)
            ->assertSee('Updated Popup Deal');

        // Storefront receives active popupBanner prop
        $this->get(route('home'))
            ->assertStatus(200)
            ->assertSee('Updated Popup Deal');
    }

    public function test_image_optimization_service_converts_raster_images_to_webp(): void
    {
        Storage::fake('public');
        $service = app(ImageOptimizationService::class);
        $jpg = UploadedFile::fake()->image('product-photo.jpg', 2000, 1500);

        $storedPath = $service->storeAsWebp($jpg, 'products', 1200, 1200, 80);
        Storage::disk('public')->assertExists($storedPath);

        if (function_exists('imagewebp')) {
            $this->assertStringEndsWith('.webp', $storedPath);
        }
    }
}
