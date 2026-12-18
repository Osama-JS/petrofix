<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\AdminActivityLog;
use App\Models\BankTransfer;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AuditLogsBankTransferAndCodTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_update_profile_and_password_and_activity_is_logged(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::SuperAdmin,
            'is_active' => true,
            'password' => Hash::make('OldPassword123!'),
        ]);

        $this->actingAs($admin)
            ->get(route('admin.profile.index'))
            ->assertOk();

        $this->actingAs($admin)
            ->put(route('admin.profile.update'), [
                'name' => 'المدير المحدث',
                'email' => $admin->email,
                'phone' => '0551234567',
            ])
            ->assertRedirect();

        $admin->refresh();
        $this->assertSame('المدير المحدث', $admin->name);
        $this->assertDatabaseHas('admin_activity_logs', [
            'user_id' => $admin->id,
            'method' => 'PUT',
        ]);

        $this->actingAs($admin)
            ->put(route('admin.profile.password'), [
                'current_password' => 'OldPassword123!',
                'password' => 'NewPassword123!',
                'password_confirmation' => 'NewPassword123!',
            ])
            ->assertRedirect();

        $admin->refresh();
        $this->assertTrue(Hash::check('NewPassword123!', $admin->password));

        // Ensure password values were redacted from audit logs
        $latestLog = AdminActivityLog::latest('id')->first();
        $this->assertNotNull($latestLog);
        $this->assertSame('[REDACTED]', $latestLog->payload_json['password'] ?? null);

        $this->actingAs($admin)
            ->get(route('admin.audit-logs.index'))
            ->assertOk();
    }

    public function test_admin_can_approve_bank_transfer_and_mark_order_paid(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $order = Order::create([
            'order_number' => 'ORD-BT-1001',
            'user_id' => $customer->id,
            'status' => OrderStatus::Pending,
            'payment_method' => PaymentGateway::BankTransfer,
            'payment_status' => PaymentStatus::Pending,
            'subtotal' => 200,
            'discount_amount' => 0,
            'tax_amount' => 30,
            'shipping_cost' => 0,
            'total' => 230,
            'shipping_address_json' => [
                'recipient_name' => $customer->name,
                'phone' => '0550000000',
                'city' => 'الرياض',
                'street' => 'طريق الملك فهد',
            ],
        ]);

        $transfer = BankTransfer::create([
            'order_id' => $order->id,
            'user_id' => $customer->id,
            'sender_name' => 'أحمد محمد',
            'bank_name' => 'مصرف الراجحي',
            'reference_number' => 'TRF-998877',
            'amount' => 230,
            'receipt_path' => 'bank-transfers/sample.jpg',
            'status' => 'pending',
        ]);

        $this->actingAs($admin)
            ->get(route('admin.bank-transfers.index'))
            ->assertOk();

        $this->actingAs($admin)
            ->post(route('admin.bank-transfers.approve', $transfer->id), [
                'admin_notes' => 'تم التحقق من الحساب البنكي',
            ])
            ->assertRedirect();

        $transfer->refresh();
        $order->refresh();

        $this->assertSame('approved', $transfer->status);
        $this->assertSame(PaymentStatus::Paid, $order->payment_status);
        $this->assertSame(OrderStatus::Confirmed, $order->status);
        $this->assertNotNull($order->paid_at);
    }

    public function test_admin_can_settle_cod_order_with_receipt_and_render_zatca_invoice(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $category = Category::create([
            'name' => 'زيوت محركات',
            'slug' => 'motor-oils-test',
            'is_active' => true,
        ]);

        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'زيت موبيل 1 5W-30',
            'slug' => 'mobil-1-5w30-test',
            'sku' => 'MOB-5W30-T1',
            'price' => 150,
            'stock' => 20,
            'is_active' => true,
        ]);

        $order = Order::create([
            'order_number' => 'ORD-COD-2001',
            'user_id' => $customer->id,
            'status' => OrderStatus::OutForDelivery,
            'payment_method' => PaymentGateway::Cod,
            'payment_status' => PaymentStatus::Pending,
            'subtotal' => 150,
            'discount_amount' => 0,
            'tax_amount' => 22.5,
            'shipping_cost' => 0,
            'total' => 172.5,
            'shipping_address_json' => [
                'recipient_name' => $customer->name,
                'phone' => '0550000001',
                'city' => 'جدة',
                'street' => 'شارع التحلية',
            ],
        ]);

        OrderItem::create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'sku' => $product->sku,
            'unit_price' => 150,
            'quantity' => 1,
            'total_price' => 150,
        ]);

        $receipt = UploadedFile::fake()->image('cod-receipt.jpg', 400, 300);

        $this->actingAs($admin)
            ->post(route('admin.orders.cod-settle', $order->id), [
                'cod_collected_amount' => 172.5,
                'cod_receipt_file' => $receipt,
                'cod_notes' => 'تم الاستلام نقداً عند التسليم',
            ])
            ->assertRedirect();

        $order->refresh();

        $this->assertSame(PaymentStatus::Paid, $order->payment_status);
        $this->assertSame(OrderStatus::Delivered, $order->status);
        $this->assertEquals(172.5, (float) $order->cod_collected_amount);
        $this->assertSame($admin->id, $order->cod_collected_by);
        $this->assertNotNull($order->cod_collected_at);
        $this->assertNotNull($order->cod_receipt_path);
        Storage::disk('public')->assertExists($order->cod_receipt_path);

        // Verify ZATCA Tax Invoice renders cleanly without PaymentGateway enum string conversion error
        StoreSetting::setValue('store_name', 'أويل برو', 'general');
        StoreSetting::setValue('vat_number', '300000000000003', 'general');

        $this->actingAs($customer)
            ->get(route('orders.invoice', $order->id))
            ->assertOk()
            ->assertSee('ORD-COD-2001');
    }
}
