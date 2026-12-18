<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrdersAndTrackingTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_deducts_stock_and_admin_can_add_delivery_tracking_link(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $otherCustomer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $product = Product::create([
            'type' => 'simple',
            'name' => 'عطر فاخر',
            'slug' => 'luxury-perfume',
            'price' => 200,
            'stock_quantity' => 5,
            'track_stock' => true,
            'is_active' => true,
        ]);

        // Add to cart & place order
        $this->actingAs($customer)->post(route('cart.add'), ['product_id' => $product->id, 'quantity' => 2])->assertRedirect();

        $this->actingAs($customer)->post(route('checkout.store'), [
            'recipient_name' => 'أحمد محمد',
            'phone' => '0501234567',
            'city' => 'الرياض',
            'street' => 'طريق الملك فهد',
            'payment_method' => 'cod',
            'save_address' => true,
        ])->assertRedirect();

        $product->refresh();
        $this->assertSame(3, $product->stock_quantity);

        $order = Order::firstOrFail();
        $this->assertSame($customer->id, $order->user_id);

        // Other customer cannot view this order
        $this->actingAs($otherCustomer)->get(route('customer.orders.show', $order))->assertStatus(403);

        // Admin marks order out_for_delivery with tracking URL
        $trackingUrl = 'https://tracking.smsaexpress.com/track/123456789';
        $this->actingAs($admin)->patch(route('admin.orders.update-status', $order), [
            'status' => OrderStatus::OutForDelivery->value,
            'shipping_company' => 'سمسا إكسبرس',
            'tracking_number' => '123456789',
            'tracking_url' => $trackingUrl,
        ])->assertRedirect();

        $order->refresh();
        $this->assertSame(OrderStatus::OutForDelivery, $order->status);
        $this->assertSame($trackingUrl, $order->tracking_url);

        // Customer sees the tracking link on their order detail page
        $this->actingAs($customer)
            ->get(route('customer.orders.show', $order))
            ->assertStatus(200)
            ->assertSee('123456789');
    }

    public function test_cancelling_order_restores_stock(): void
    {
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $product = Product::create([
            'type' => 'simple',
            'name' => 'حقيبة جلدية',
            'slug' => 'leather-bag',
            'price' => 150,
            'stock_quantity' => 4,
            'track_stock' => true,
            'is_active' => true,
        ]);

        $this->actingAs($customer)->post(route('cart.add'), ['product_id' => $product->id, 'quantity' => 2]);
        $this->actingAs($customer)->post(route('checkout.store'), [
            'recipient_name' => 'سارة',
            'phone' => '0551112222',
            'city' => 'جدة',
            'street' => 'شارع التحلية',
            'payment_method' => 'cod',
        ]);

        $this->assertSame(2, $product->fresh()->stock_quantity);

        $order = Order::firstOrFail();
        $this->actingAs($customer)->post(route('customer.orders.cancel', $order))->assertRedirect();

        $this->assertSame(OrderStatus::Cancelled, $order->fresh()->status);
        $this->assertSame(4, $product->fresh()->stock_quantity);
    }
}
