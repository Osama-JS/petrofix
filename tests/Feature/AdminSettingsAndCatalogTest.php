<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Attribute;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSettingsAndCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_cannot_access_admin_panel(): void
    {
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $this->actingAs($customer)->get('/admin')->assertStatus(403);
        $this->actingAs($customer)->get('/admin/settings')->assertStatus(403);
        $this->actingAs($customer)->get('/admin/products')->assertStatus(403);
    }

    public function test_admin_can_update_theme_colors_and_maintenance_mode_blocks_guests_only(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        $this->actingAs($admin)->post('/admin/settings', [
            'tab' => 'theme',
            'theme_primary' => '#1D4ED8',
            'theme_bg' => '#F1F5F9',
        ])->assertRedirect();

        $settings = app(StoreSettingsService::class);
        $this->assertSame('#1D4ED8', $settings->get('theme_primary'));

        // Enable Maintenance Mode
        $this->actingAs($admin)->post('/admin/settings', [
            'tab' => 'modes',
            'maintenance_enabled' => true,
            'maintenance_title' => 'تحديثات مجدولة',
        ])->assertRedirect();

        // Admin bypasses maintenance mode
        $this->actingAs($admin)->get('/')->assertStatus(200);

        // Guest receives 503 Maintenance
        auth()->logout();
        $this->get('/')->assertStatus(503);
    }

    public function test_admin_can_create_category_and_variable_product_with_specs(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        $this->actingAs($admin)->post('/admin/categories', [
            'name' => 'الإلكترونيات',
            'is_active' => true,
            'is_featured' => true,
        ])->assertRedirect();

        $category = Category::where('name', 'الإلكترونيات')->firstOrFail();

        $attr = Attribute::create(['name' => 'اللون', 'slug' => 'color', 'type' => 'color']);
        $valRed = $attr->values()->create(['value' => 'أحمر', 'color_hex' => '#DC2626']);

        $this->actingAs($admin)->post('/admin/products', [
            'name' => 'سماعة لاسلكية احترافية',
            'type' => 'variable',
            'category_id' => $category->id,
            'price' => 299.00,
            'is_active' => true,
            'specifications' => [
                ['spec_key' => 'الضمان', 'spec_value' => 'سنتان'],
            ],
            'variants' => [
                [
                    'sku' => 'HP-RED-01',
                    'price' => 299.00,
                    'stock_quantity' => 15,
                    'attribute_value_ids' => [$valRed->id],
                ],
            ],
        ])->assertRedirect(route('admin.products.index'));

        $product = Product::with(['variants.attributeValues', 'specifications'])->where('name', 'سماعة لاسلكية احترافية')->firstOrFail();
        $this->assertCount(1, $product->variants);
        $this->assertCount(1, $product->specifications);
        $this->assertSame(15, $product->stock_quantity);
        $this->assertSame('أحمر', $product->variants->first()->attributeValues->first()->value);

        // Verify Global Admin Search finds the product & category
        $this->actingAs($admin)
            ->getJson(route('admin.global-search', ['q' => 'سماعة']))
            ->assertStatus(200)
            ->assertJsonCount(1, 'products');
    }
}
