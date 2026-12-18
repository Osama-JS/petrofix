<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\Notifications\NotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationsSystemTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(UserRole $role = UserRole::Customer): User
    {
        return User::factory()->create([
            'role' => $role->value,
            'is_active' => true,
        ]);
    }

    public function test_admin_can_broadcast_notifications_to_all_users_and_customers_can_read_feed(): void
    {
        $admin = $this->createUser(UserRole::SuperAdmin);
        $customer1 = $this->createUser(UserRole::Customer);
        $customer2 = $this->createUser(UserRole::Customer);

        $this->actingAs($admin)
            ->get(route('admin.notifications.index'))
            ->assertOk();

        // Broadcast to ALL users (admin + 2 customers = 3)
        $this->actingAs($admin)
            ->post(route('admin.notifications.send'), [
                'audience' => 'all_users',
                'category' => 'offer',
                'title_ar' => 'عرض خاص على زيوت 5W-30',
                'title_en' => 'Special 5W-30 Oil Offer',
                'body_ar' => 'خصم 20% لفترة محدودة.',
                'body_en' => '20% off for a limited time.',
                'action_url' => '/products?on_sale=1',
                'send_browser' => true,
            ])
            ->assertRedirect();

        $this->assertDatabaseCount('user_notifications', 3);

        // Customer 1 fetches feed
        $feed = $this->actingAs($customer1)
            ->getJson(route('notifications.feed'))
            ->assertOk()
            ->json();

        $this->assertEquals(1, $feed['unread_count']);
        $notifId = $feed['items'][0]['id'];

        // Customer 2 cannot mark Customer 1's notification as read
        $this->actingAs($customer2)
            ->postJson(route('notifications.read', $notifId))
            ->assertForbidden();

        // Customer 1 marks own notification as read
        $this->actingAs($customer1)
            ->postJson(route('notifications.read', $notifId))
            ->assertOk()
            ->assertJson(['unread_count' => 0]);

        // Customer 1 deletes own notification
        $this->actingAs($customer1)
            ->deleteJson(route('notifications.destroy', $notifId))
            ->assertOk();

        $this->assertDatabaseMissing('user_notifications', ['id' => $notifId]);
    }

    public function test_admin_routing_matrix_controls_which_admins_receive_system_events(): void
    {
        $superAdmin = $this->createUser(UserRole::SuperAdmin);
        $staffUser = $this->createUser(UserRole::Staff);

        // Disable new_order for staffUser, keep enabled for superAdmin
        $this->actingAs($superAdmin)
            ->post(route('admin.notifications.routing.update'), [
                'rules' => [
                    [
                        'user_id' => $superAdmin->id,
                        'event_key' => 'new_order',
                        'in_app_enabled' => true,
                        'browser_enabled' => true,
                    ],
                    [
                        'user_id' => $staffUser->id,
                        'event_key' => 'new_order',
                        'in_app_enabled' => false,
                        'browser_enabled' => false,
                    ],
                ],
            ])
            ->assertRedirect();

        $sent = app(NotificationService::class)->dispatchSystemEvent('new_order', [
            'category' => 'order',
            'title_ar' => 'طلب جديد #ORD-TEST',
            'title_en' => 'New Order #ORD-TEST',
            'body_ar' => 'تم استلام طلب جديد.',
            'body_en' => 'A new order has been received.',
            'action_url' => '/admin/orders',
        ]);

        $this->assertEquals(1, $sent);
        $this->assertEquals(1, UserNotification::where('user_id', $superAdmin->id)->count());
        $this->assertEquals(0, UserNotification::where('user_id', $staffUser->id)->count());
    }
}
