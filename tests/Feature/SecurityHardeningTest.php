<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\BankTransfer;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\User;
use App\Services\Catalog\CouponService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_without_permission_cannot_access_staff_or_system_or_escalate_privileges(): void
    {
        $staff = User::factory()->create([
            'role' => UserRole::Staff,
            'permissions' => ['manage_orders'],
            'is_active' => true,
        ]);

        // Allowed section
        $this->actingAs($staff)
            ->get(route('admin.orders.index'))
            ->assertOk();

        // Forbidden sections
        $this->actingAs($staff)
            ->get(route('admin.staff.index'))
            ->assertForbidden();

        $this->actingAs($staff)
            ->get(route('admin.system.index'))
            ->assertForbidden();

        $this->actingAs($staff)
            ->put(route('admin.staff.update', $staff->id), [
                'name' => $staff->name,
                'email' => $staff->email,
                'role' => UserRole::SuperAdmin->value,
            ])
            ->assertForbidden();
    }

    public function test_webhooks_fail_closed_when_secret_is_not_configured(): void
    {
        foreach (['hyperpay', 'tamara', 'tabby'] as $gateway) {
            $this->postJson(route('webhooks.payment', ['gateway' => $gateway]), [
                'order_reference_id' => 'ORD-FAKE-1',
                'event_type' => 'order_approved',
                'status' => 'closed',
            ])->assertUnauthorized();
        }
    }

    public function test_payment_callback_prevents_idor_and_paid_order_downgrade(): void
    {
        $owner = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $otherUser = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $paidOrder = Order::create([
            'order_number' => 'ORD-PAID-500',
            'user_id' => $owner->id,
            'status' => OrderStatus::Confirmed,
            'payment_method' => PaymentGateway::HyperPay,
            'payment_status' => PaymentStatus::Paid,
            'subtotal' => 100,
            'discount_amount' => 0,
            'tax_amount' => 15,
            'shipping_cost' => 0,
            'total' => 115,
            'shipping_address_json' => ['recipient_name' => $owner->name, 'city' => 'الرياض', 'street' => 'شارع العليا'],
        ]);

        // Another user cannot hit callback for someone else's order
        $this->actingAs($otherUser)
            ->get(route('payments.callback', ['gateway' => 'hyperpay', 'order' => $paidOrder->id]))
            ->assertForbidden();

        // Even owner hitting callback on an already-paid order must NOT downgrade status to Failed
        $this->actingAs($owner)
            ->get(route('payments.callback', ['gateway' => 'hyperpay', 'order' => $paidOrder->id]))
            ->assertRedirect(route('customer.orders.show', $paidOrder));

        $this->assertSame(PaymentStatus::Paid, $paidOrder->fresh()->payment_status);
    }

    public function test_private_receipts_are_authorized_only_for_owner_and_authorized_admin(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('private/bank-transfers/receipt-1.pdf', '%PDF-1.4 sample');

        $owner = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $intruder = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $ordersAdmin = User::factory()->create([
            'role' => UserRole::Staff,
            'permissions' => ['manage_orders'],
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-PRIV-700',
            'user_id' => $owner->id,
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentGateway::BankTransfer,
            'payment_status' => PaymentStatus::Pending,
            'subtotal' => 100,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'shipping_cost' => 0,
            'total' => 100,
            'shipping_address_json' => ['recipient_name' => $owner->name, 'city' => 'جدة', 'street' => 'التحلية'],
        ]);

        $transfer = BankTransfer::create([
            'order_id' => $order->id,
            'user_id' => $owner->id,
            'sender_name' => $owner->name,
            'bank_name' => 'مصرف الراجحي',
            'reference_number' => 'REF-700',
            'amount' => 100,
            'receipt_path' => 'private/bank-transfers/receipt-1.pdf',
            'status' => 'pending',
        ]);

        // Unauthenticated guest redirected to login
        $this->get(route('secure-files.bank-transfer', $transfer->id))
            ->assertRedirect(route('login'));

        // Another customer gets 403 Forbidden
        $this->actingAs($intruder)
            ->get(route('secure-files.bank-transfer', $transfer->id))
            ->assertForbidden();

        // Owner gets 200 OK with private no-store header
        $this->actingAs($owner)
            ->get(route('secure-files.bank-transfer', $transfer->id))
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        // Authorized admin gets 200 OK
        $this->actingAs($ordersAdmin)
            ->get(route('secure-files.bank-transfer', $transfer->id))
            ->assertOk();
    }

    public function test_coupon_usage_per_user_and_security_headers_are_enforced(): void
    {
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        Coupon::create([
            'code' => 'ONCE20',
            'type' => 'fixed',
            'value' => 20,
            'usage_per_user' => 1,
            'is_active' => true,
        ]);

        Order::create([
            'order_number' => 'ORD-CPN-1',
            'user_id' => $customer->id,
            'status' => OrderStatus::Confirmed,
            'payment_method' => PaymentGateway::Cod,
            'payment_status' => PaymentStatus::Pending,
            'subtotal' => 100,
            'discount_amount' => 20,
            'coupon_code' => 'ONCE20',
            'tax_amount' => 0,
            'shipping_cost' => 0,
            'total' => 80,
            'shipping_address_json' => ['recipient_name' => $customer->name, 'city' => 'الرياض', 'street' => 'الملك فهد'],
        ]);

        $res = app(CouponService::class)->validateAndCalculate('ONCE20', 100.0, $customer->id);
        $this->assertFalse($res['valid']);

        // Verify Security Headers on web response
        $this->get(route('login'))
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }
}
