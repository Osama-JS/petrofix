<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Events\OrderMessageSent;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class OrderLiveChatTest extends TestCase
{
    use RefreshDatabase;

    public function test_order_owner_and_admin_can_exchange_messages_and_broadcast_via_reverb(): void
    {
        Event::fake([OrderMessageSent::class]);

        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);
        $intruder = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $order = Order::create([
            'order_number' => 'ORD-CHAT-001',
            'user_id' => $customer->id,
            'status' => OrderStatus::Processing,
            'payment_status' => PaymentStatus::Paid,
            'payment_method' => PaymentGateway::Cod,
            'currency' => 'SAR',
            'subtotal' => 100,
            'total' => 115,
            'shipping_address_json' => ['recipient_name' => 'أحمد', 'phone' => '0500000000', 'city' => 'الرياض', 'street' => 'العليا'],
        ]);

        // Intruder cannot read or post to this order's chat
        $this->actingAs($intruder)->getJson(route('orders.messages.index', $order))->assertStatus(403);
        $this->actingAs($intruder)->postJson(route('orders.messages.store', $order), ['message' => 'مرحباً'])->assertStatus(403);

        // Customer sends message
        $this->actingAs($customer)
            ->postJson(route('orders.messages.store', $order), ['message' => 'متى سيصل طلبي؟'])
            ->assertStatus(201)
            ->assertJsonPath('message.sender_type', 'customer');

        Event::assertDispatched(OrderMessageSent::class, fn ($e) => $e->message->order_id === $order->id);

        // Admin reads messages (marks customer message as read) & replies
        $this->actingAs($admin)
            ->getJson(route('orders.messages.index', $order))
            ->assertStatus(200)
            ->assertJsonCount(1, 'messages');

        $this->assertTrue($order->messages()->first()->is_read);

        $this->actingAs($admin)
            ->postJson(route('orders.messages.store', $order), ['message' => 'سيصل اليوم الساعة 5 مساءً.'])
            ->assertStatus(201)
            ->assertJsonPath('message.sender_type', 'admin');
    }
}
