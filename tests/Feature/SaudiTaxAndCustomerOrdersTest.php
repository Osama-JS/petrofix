<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use App\Services\Catalog\CartService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SaudiTaxAndCustomerOrdersTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_toggle_and_configure_saudi_tax_settings_and_cart_respects_them(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $category = Category::create([
            'name' => 'زيوت محركات',
            'slug' => 'oils-tax-test',
            'is_active' => true,
        ]);

        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'زيت شل هيلكس 5W-30',
            'slug' => 'shell-helix-tax-test',
            'sku' => 'SH-5W30-T',
            'price' => 100,
            'stock' => 50,
            'is_active' => true,
        ]);

        $cart = Cart::create(['user_id' => $customer->id]);
        $cart->items()->create([
            'product_id' => $product->id,
            'quantity' => 1,
            'unit_price' => 100,
        ]);

        // 1) Disable VAT completely
        $this->actingAs($admin)
            ->post(route('admin.settings.update'), [
                'tab' => 'tax',
                'tax_enabled' => false,
                'vat_rate' => 15,
                'tax_included_in_price' => false,
                'tax_apply_to_shipping' => false,
                'vat_number' => '310123456700003',
                'cr_number' => '1010998877',
            ])
            ->assertRedirect();

        $cartService = app(CartService::class);
        $summaryDisabled = $cartService->summary($cart->fresh());
        $this->assertFalse($summaryDisabled['tax_enabled']);
        $this->assertEquals(0.0, $summaryDisabled['tax_amount']);

        // 2) Enable 15% Tax-Exclusive VAT
        $this->actingAs($admin)
            ->post(route('admin.settings.update'), [
                'tab' => 'tax',
                'tax_enabled' => true,
                'vat_rate' => 15,
                'tax_included_in_price' => false,
                'tax_apply_to_shipping' => false,
                'vat_number' => '310123456700003',
                'cr_number' => '1010998877',
            ])
            ->assertRedirect();

        $summaryExclusive = $cartService->summary($cart->fresh());
        $this->assertTrue($summaryExclusive['tax_enabled']);
        $this->assertEquals(15.0, $summaryExclusive['tax_amount']);
        $this->assertEquals(100 + 15 + $summaryExclusive['shipping_cost'], $summaryExclusive['total']);

        // 3) Enable 15% Tax-Inclusive VAT (price already includes 15% VAT)
        $this->actingAs($admin)
            ->post(route('admin.settings.update'), [
                'tab' => 'tax',
                'tax_enabled' => true,
                'vat_rate' => 15,
                'tax_included_in_price' => true,
                'tax_apply_to_shipping' => false,
                'vat_number' => '310123456700003',
                'cr_number' => '1010998877',
            ])
            ->assertRedirect();

        $summaryInclusive = $cartService->summary($cart->fresh());
        $this->assertTrue($summaryInclusive['tax_enabled']);
        $this->assertTrue($summaryInclusive['tax_included_in_price']);
        $this->assertEquals(13.04, $summaryInclusive['tax_amount']);
        $this->assertEquals(100 + $summaryInclusive['shipping_cost'], $summaryInclusive['total']);
    }

    public function test_cancelled_orders_cannot_print_invoices_and_account_orders_filters_work(): void
    {
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        $cancelledOrder = Order::create([
            'order_number' => 'ORD-CANCEL-100',
            'user_id' => $customer->id,
            'status' => OrderStatus::Cancelled,
            'payment_method' => PaymentGateway::Cod,
            'payment_status' => PaymentStatus::Pending,
            'subtotal' => 100,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'shipping_cost' => 0,
            'total' => 100,
            'shipping_address_json' => ['recipient_name' => $customer->name, 'city' => 'الرياض', 'street' => 'شارع العليا'],
        ]);

        $activeOrder = Order::create([
            'order_number' => 'ORD-VALID-200',
            'user_id' => $customer->id,
            'status' => OrderStatus::Delivered,
            'payment_method' => PaymentGateway::BankTransfer,
            'payment_status' => PaymentStatus::Paid,
            'subtotal' => 200,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'shipping_cost' => 0,
            'total' => 200,
            'shipping_address_json' => ['recipient_name' => $customer->name, 'city' => 'الرياض', 'street' => 'شارع العليا'],
        ]);

        // Cancelled order invoice must be blocked for both customer and admin
        $this->actingAs($customer)
            ->get(route('orders.invoice', $cancelledOrder->id))
            ->assertForbidden();

        $this->actingAs($admin)
            ->get(route('orders.invoice', $cancelledOrder->id))
            ->assertForbidden();

        // Active order invoice when tax is disabled renders standard Sales Invoice
        $settings = app(StoreSettingsService::class);
        $settings->set('tax_enabled', false, 'tax', 'boolean');

        $this->actingAs($customer)
            ->get(route('orders.invoice', $activeOrder->id))
            ->assertOk()
            ->assertSee('فاتورة مبيعات');

        // Customer /account/orders filters & pagination
        $this->actingAs($customer)
            ->get(route('customer.orders.index', [
                'search' => 'ORD-VALID-200',
                'status' => 'delivered',
                'payment_status' => 'paid',
                'payment_method' => 'bank_transfer',
                'per_page' => 5,
            ]))
            ->assertOk();
    }
}
