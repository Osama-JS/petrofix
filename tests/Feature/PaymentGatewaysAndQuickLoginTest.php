<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PaymentGatewaysAndQuickLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_payment_secrets_are_encrypted_and_never_exposed_in_plaintext(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        $this->actingAs($admin)->post(route('admin.settings.payments.update'), [
            'gateway' => 'hyperpay',
            'enabled' => true,
            'mode' => 'sandbox',
            'access_token' => 'SUPER_SECRET_HYPERPAY_TOKEN',
            'entity_id_mada' => '8ac7a4c7123456',
            'webhook_secret' => 'WH_SECRET_999',
        ])->assertRedirect();

        $stored = StoreSetting::where('key', 'payment_hyperpay_access_token')->firstOrFail();
        $this->assertNotSame('SUPER_SECRET_HYPERPAY_TOKEN', $stored->value);
        $this->assertSame('encrypted', $stored->type);

        // Ensure plaintext token is never leaked to Inertia HTML
        $this->actingAs($admin)
            ->get(route('admin.settings.payments'))
            ->assertStatus(200)
            ->assertDontSee('SUPER_SECRET_HYPERPAY_TOKEN');
    }

    public function test_tamara_webhook_verification_and_idempotency(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $this->actingAs($admin)->post(route('admin.settings.payments.update'), [
            'gateway' => 'tamara',
            'enabled' => true,
            'mode' => 'sandbox',
            'api_token' => 'TAMARA_API_KEY',
            'notification_token' => 'TAMARA_WH_TOKEN',
        ]);

        $order = Order::create([
            'order_number' => 'ORD-2026-TAM01',
            'user_id' => $customer->id,
            'status' => OrderStatus::Pending,
            'payment_status' => PaymentStatus::Pending,
            'payment_method' => PaymentGateway::Tamara,
            'currency' => 'SAR',
            'subtotal' => 200,
            'total' => 230,
            'shipping_address_json' => ['recipient_name' => 'Test', 'phone' => '0500000000', 'city' => 'Riyadh', 'street' => 'Main'],
        ]);

        // Invalid token -> 401
        $this->postJson(route('webhooks.payment', ['gateway' => 'tamara']), [
            'event_type' => 'order_approved',
            'order_reference_id' => $order->order_number,
            'order_id' => 'tam-999',
        ])->assertStatus(401);

        // Valid token -> marks paid
        $this->postJson(route('webhooks.payment', ['gateway' => 'tamara', 'tamaraToken' => 'TAMARA_WH_TOKEN']), [
            'event_type' => 'order_approved',
            'order_reference_id' => $order->order_number,
            'order_id' => 'tam-999',
        ])->assertStatus(200);

        $this->assertSame(PaymentStatus::Paid, $order->fresh()->payment_status);
        $this->assertSame(1, PaymentTransaction::where('order_id', $order->id)->count());

        // Duplicate webhook -> idempotent (still 1 transaction)
        $this->postJson(route('webhooks.payment', ['gateway' => 'tamara', 'tamaraToken' => 'TAMARA_WH_TOKEN']), [
            'event_type' => 'order_approved',
            'order_reference_id' => $order->order_number,
            'order_id' => 'tam-999',
        ])->assertStatus(200);

        $this->assertSame(1, PaymentTransaction::where('order_id', $order->id)->count());
    }

    public function test_hyperpay_mocked_initiation_and_callback_flow(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $this->actingAs($admin)->post(route('admin.settings.payments.update'), [
            'gateway' => 'hyperpay',
            'enabled' => true,
            'mode' => 'sandbox',
            'access_token' => 'HP_TOKEN',
            'entity_id_mada' => 'HP_ENTITY',
        ]);

        $order = Order::create([
            'order_number' => 'ORD-2026-HP01',
            'user_id' => $customer->id,
            'status' => OrderStatus::Pending,
            'payment_status' => PaymentStatus::Pending,
            'payment_method' => PaymentGateway::HyperPay,
            'currency' => 'SAR',
            'subtotal' => 100,
            'total' => 115,
            'shipping_address_json' => ['recipient_name' => 'Test', 'phone' => '0500000000', 'city' => 'Riyadh', 'street' => 'Main'],
        ]);

        Http::fake([
            'https://eu-test.oppwa.com/v1/checkouts' => Http::response(['id' => 'CHK-12345'], 200),
            'https://eu-test.oppwa.com/v1/checkouts/CHK-12345/payment*' => Http::response([
                'id' => 'HP-TX-999',
                'result' => ['code' => '000.100.110', 'description' => 'Request successfully processed'],
            ], 200),
        ]);

        $this->actingAs($customer)
            ->get(route('payments.initiate', $order))
            ->assertRedirect();

        $this->actingAs($customer)
            ->get(route('payments.callback', ['gateway' => 'hyperpay', 'order' => $order->id, 'resourcePath' => '/v1/checkouts/CHK-12345/payment']))
            ->assertRedirect(route('customer.orders.show', $order));

        $this->assertSame(PaymentStatus::Paid, $order->fresh()->payment_status);
    }

    public function test_tamara_and_tabby_mocked_initiation_and_callback_flows(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $this->actingAs($admin)->post(route('admin.settings.payments.update'), [
            'gateway' => 'tamara',
            'enabled' => true,
            'mode' => 'sandbox',
            'api_token' => 'TAMARA_TEST_TOKEN',
        ]);

        $this->actingAs($admin)->post(route('admin.settings.payments.update'), [
            'gateway' => 'tabby',
            'enabled' => true,
            'mode' => 'sandbox',
            'public_key' => 'TABBY_PK_TEST',
            'secret_key' => 'TABBY_SK_TEST',
            'merchant_code' => 'SA',
        ]);

        $tamaraOrder = Order::create([
            'order_number' => 'ORD-2026-TAM02',
            'user_id' => $customer->id,
            'status' => OrderStatus::Pending,
            'payment_status' => PaymentStatus::Pending,
            'payment_method' => PaymentGateway::Tamara,
            'currency' => 'SAR',
            'subtotal' => 300,
            'total' => 300,
            'shipping_address_json' => ['recipient_name' => 'أحمد علي', 'phone' => '0551234567', 'city' => 'الرياض', 'street' => 'طريق الملك فهد'],
        ]);

        $tabbyOrder = Order::create([
            'order_number' => 'ORD-2026-TAB01',
            'user_id' => $customer->id,
            'status' => OrderStatus::Pending,
            'payment_status' => PaymentStatus::Pending,
            'payment_method' => PaymentGateway::Tabby,
            'currency' => 'SAR',
            'subtotal' => 400,
            'total' => 400,
            'shipping_address_json' => ['recipient_name' => 'أحمد علي', 'phone' => '0551234567', 'city' => 'الرياض', 'street' => 'طريق الملك فهد'],
        ]);

        Http::fake([
            'https://api-sandbox.tamara.co/checkout' => Http::response([
                'order_id' => 'TAM-ORD-123',
                'checkout_id' => 'TAM-CHK-123',
                'checkout_url' => 'https://checkout-sandbox.tamara.co/checkout/TAM-CHK-123',
            ], 200),
            'https://api-sandbox.tamara.co/orders/TAM-ORD-123/authorise' => Http::response([
                'status' => 'authorised',
            ], 200),
            'https://api.tabby.ai/api/v2/checkout' => Http::response([
                'id' => 'TAB-SES-123',
                'payment' => ['id' => 'TAB-PAY-123'],
                'configuration' => [
                    'available_products' => [
                        'installments' => [['web_url' => 'https://checkout.tabby.ai/TAB-SES-123']],
                    ],
                ],
            ], 200),
            'https://api.tabby.ai/api/v2/payments/TAB-PAY-123' => Http::response([
                'id' => 'TAB-PAY-123',
                'status' => 'AUTHORIZED',
                'amount' => '400.00',
            ], 200),
            'https://api.tabby.ai/api/v2/payments/TAB-PAY-123/captures' => Http::response([
                'id' => 'CAP-1',
            ], 200),
        ]);

        // Tamara initiation redirects to external Tamara URL
        $this->actingAs($customer)
            ->get(route('payments.initiate', $tamaraOrder))
            ->assertRedirect('https://checkout-sandbox.tamara.co/checkout/TAM-CHK-123');

        // Tamara callback authorises and marks paid
        $this->actingAs($customer)
            ->get(route('payments.callback', ['gateway' => 'tamara', 'order' => $tamaraOrder->id, 'orderId' => 'TAM-ORD-123', 'status' => 'success']))
            ->assertRedirect(route('customer.orders.show', $tamaraOrder));
        $this->assertSame(PaymentStatus::Paid, $tamaraOrder->fresh()->payment_status);

        // Tabby initiation redirects to external Tabby URL
        $this->actingAs($customer)
            ->get(route('payments.initiate', $tabbyOrder))
            ->assertRedirect('https://checkout.tabby.ai/TAB-SES-123');

        // Tabby callback verifies, auto-captures, and marks paid
        $this->actingAs($customer)
            ->get(route('payments.callback', ['gateway' => 'tabby', 'order' => $tabbyOrder->id, 'payment_id' => 'TAB-PAY-123', 'status' => 'success']))
            ->assertRedirect(route('customer.orders.show', $tabbyOrder));
        $this->assertSame(PaymentStatus::Paid, $tabbyOrder->fresh()->payment_status);
    }

    public function test_dev_quick_login_works_for_admin_and_customer(): void
    {
        $this->post(route('dev.quick-login', 'admin'))
            ->assertRedirect(route('admin.dashboard'));
        $this->assertAuthenticated();
        $this->assertTrue(auth()->user()->isAdmin());

        auth()->logout();

        $this->post(route('dev.quick-login', 'customer'))
            ->assertRedirect(route('customer.dashboard'));
        $this->assertAuthenticated();
        $this->assertFalse(auth()->user()->isAdmin());
    }
}
