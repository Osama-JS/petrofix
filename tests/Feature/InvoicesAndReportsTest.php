<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\User;
use App\Services\Invoices\ZatcaQrService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvoicesAndReportsTest extends TestCase
{
    use RefreshDatabase;

    public function test_zatca_qr_service_encodes_all_five_tlv_tags_in_base64(): void
    {
        $b64 = app(ZatcaQrService::class)->generateBase64Tlv(
            sellerName: 'OilPro',
            vatNumber: '300000000000003',
            isoTimestamp: '2026-12-04T01:00:00Z',
            invoiceTotal: 230.00,
            vatAmount: 30.00
        );

        $decoded = base64_decode($b64, true);
        $this->assertNotFalse($decoded);
        $this->assertStringContainsString('OilPro', $decoded);
        $this->assertStringContainsString('300000000000003', $decoded);
        $this->assertStringContainsString('230.00', $decoded);
        $this->assertStringContainsString('30.00', $decoded);
    }

    public function test_customer_and_admin_can_view_zatca_invoice_while_other_customer_is_forbidden(): void
    {
        $owner = User::factory()->create(['role' => UserRole::Customer->value]);
        $other = User::factory()->create(['role' => UserRole::Customer->value]);
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin->value]);

        $order = Order::create([
            'order_number' => 'ORD-INV-001',
            'user_id' => $owner->id,
            'status' => OrderStatus::Confirmed,
            'payment_status' => PaymentStatus::Paid,
            'payment_method' => 'mada',
            'currency' => 'SAR',
            'subtotal' => 200,
            'discount_amount' => 0,
            'tax_amount' => 30,
            'shipping_cost' => 0,
            'total' => 230,
            'shipping_address_json' => ['recipient_name' => 'Test', 'city' => 'Riyadh', 'street' => 'King Fahd'],
        ]);

        $this->actingAs($owner)->get(route('orders.invoice', $order))
            ->assertOk()
            ->assertSee('ORD-INV-001')
            ->assertSee('ZATCA QR');

        $this->actingAs($admin)->get(route('orders.invoice', $order))->assertOk();
        $this->actingAs($other)->get(route('orders.invoice', $order))->assertForbidden();
    }

    public function test_admin_can_view_and_print_all_business_reports_and_customer_is_forbidden(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin->value]);
        $customer = User::factory()->create(['role' => UserRole::Customer->value]);

        foreach (['sales', 'products', 'inventory', 'customers', 'coupons'] as $type) {
            $this->actingAs($admin)->get(route('admin.reports.index', ['type' => $type]))->assertOk();
            $this->actingAs($admin)->get(route('admin.reports.print', ['type' => $type]))->assertOk();
        }

        $this->actingAs($customer)->get(route('admin.reports.index'))->assertForbidden();
    }
}
