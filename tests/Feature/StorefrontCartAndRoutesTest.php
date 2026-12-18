<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StorefrontCartAndRoutesTest extends TestCase
{
    use RefreshDatabase;

    public function test_all_primary_storefront_customer_and_admin_routes_return_200(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        // Public routes
        $this->get(route('home'))->assertStatus(200);
        $this->get(route('products.index'))->assertStatus(200);
        $this->get(route('cart.index'))->assertStatus(200);
        $this->get(route('branches.index'))->assertStatus(200);
        $this->get(route('login'))->assertStatus(200);
        $this->get(route('register'))->assertStatus(200);

        // Customer routes
        $this->actingAs($customer)->get(route('customer.dashboard'))->assertStatus(200);
        $this->actingAs($customer)->get(route('customer.orders.index'))->assertStatus(200);
        $this->actingAs($customer)->get(route('customer.wishlist.index'))->assertStatus(200);
        $this->actingAs($customer)->get(route('customer.addresses.index'))->assertStatus(200);
        $this->actingAs($customer)->get(route('customer.profile.index'))->assertStatus(200);

        // Admin routes
        $this->actingAs($admin)->get(route('admin.dashboard'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.analytics.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.analytics.index', ['days' => 7]))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.orders.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.products.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.categories.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.coupons.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.banners.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.reviews.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.branches.index'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.settings.payments'))->assertStatus(200);
        $this->actingAs($admin)->get(route('admin.settings.index'))->assertStatus(200);
    }

    public function test_catalog_filters_and_cart_with_coupon_work(): void
    {
        $cat = Category::create(['name' => 'ساعات', 'slug' => 'watches', 'is_active' => true]);
        $product = Product::create([
            'category_id' => $cat->id,
            'type' => 'simple',
            'name' => 'ساعة ذكية برو',
            'slug' => 'smart-watch-pro',
            'price' => 400,
            'sale_price' => 300,
            'stock_quantity' => 10,
            'is_active' => true,
        ]);

        Coupon::create([
            'code' => 'SAVE10',
            'type' => 'percent',
            'value' => 10,
            'min_order_amount' => 100,
            'is_active' => true,
        ]);

        $this->get(route('products.index', ['category' => 'watches', 'on_sale' => 1, 'max_price' => 350]))
            ->assertStatus(200)
            ->assertSee('smart-watch-pro');

        $this->getJson(route('search.live', ['q' => 'ساعة']))
            ->assertStatus(200)
            ->assertJsonPath('products.0.slug', 'smart-watch-pro');

        $this->get(route('products.show', $product->slug))->assertStatus(200);

        $this->post(route('cart.add'), ['product_id' => $product->id, 'quantity' => 2])->assertRedirect();
        $this->post(route('cart.coupon.apply'), ['code' => 'SAVE10'])->assertRedirect();
        $this->get(route('cart.index'))->assertStatus(200)->assertSee('SAVE10');

        // AJAX JSON add/update/remove cart flow (zero page refresh)
        $addRes = $this->postJson(route('cart.add'), ['product_id' => $product->id, 'quantity' => 1])
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('cartCount', 3);

        $itemId = $addRes->json("cartItemsMap.{$product->id}.item_id");
        $this->assertNotNull($itemId);

        $this->patchJson(route('cart.items.update', $itemId), ['quantity' => 5])
            ->assertStatus(200)
            ->assertJsonPath('cartCount', 5);

        $this->deleteJson(route('cart.items.destroy', $itemId))
            ->assertStatus(200)
            ->assertJsonPath('cartCount', 0);
    }
}
