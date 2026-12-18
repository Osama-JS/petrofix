<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UsersAndStaffManagementTest extends TestCase
{
    use RefreshDatabase;

    private function createSuperAdmin(): User
    {
        return User::factory()->create([
            'role' => UserRole::SuperAdmin->value,
            'is_active' => true,
        ]);
    }

    public function test_admin_can_manage_customers(): void
    {
        $admin = $this->createSuperAdmin();
        $customer = User::factory()->create([
            'name' => 'سالم العميل',
            'role' => UserRole::Customer->value,
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->get(route('admin.customers.index'))
            ->assertOk();

        // Update customer
        $this->actingAs($admin)
            ->put(route('admin.customers.update', $customer), [
                'name' => 'سالم المحدّث',
                'email' => $customer->email,
                'phone' => '0559998888',
                'is_active' => true,
            ])
            ->assertRedirect();

        $this->assertEquals('سالم المحدّث', $customer->fresh()->name);

        // Toggle active
        $this->actingAs($admin)
            ->patch(route('admin.customers.toggle', $customer))
            ->assertRedirect();
        $this->assertFalse($customer->fresh()->is_active);

        // Delete customer with no orders
        $this->actingAs($admin)
            ->delete(route('admin.customers.destroy', $customer))
            ->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $customer->id]);
    }

    public function test_admin_can_create_edit_and_assign_permissions_to_staff(): void
    {
        $admin = $this->createSuperAdmin();

        $this->actingAs($admin)
            ->get(route('admin.staff.index'))
            ->assertOk();

        // Create staff member with specific permissions
        $this->actingAs($admin)
            ->post(route('admin.staff.store'), [
                'name' => 'موظف الطلبات',
                'email' => 'orders.staff@oilpro.test',
                'phone' => '0501231234',
                'password' => 'Secret@12345',
                'role' => UserRole::Staff->value,
                'permissions' => ['manage_orders', 'manage_notifications'],
                'is_active' => true,
            ])
            ->assertRedirect();

        $staff = User::where('email', 'orders.staff@oilpro.test')->firstOrFail();
        $this->assertTrue($staff->hasPermission('manage_orders'));
        $this->assertTrue($staff->hasPermission('manage_notifications'));
        $this->assertFalse($staff->hasPermission('manage_settings'));

        // Update staff role & permissions
        $this->actingAs($admin)
            ->put(route('admin.staff.update', $staff), [
                'name' => 'مدير العمليات',
                'email' => 'orders.staff@oilpro.test',
                'phone' => '0501231234',
                'role' => UserRole::Admin->value,
                'permissions' => ['manage_orders', 'manage_products', 'manage_customers'],
                'is_active' => true,
            ])
            ->assertRedirect();

        $staff->refresh();
        $this->assertEquals(UserRole::Admin, $staff->role);
        $this->assertTrue($staff->hasPermission('manage_customers'));

        // Cannot delete self
        $this->actingAs($admin)
            ->delete(route('admin.staff.destroy', $admin))
            ->assertRedirect();
        $this->assertDatabaseHas('users', ['id' => $admin->id]);

        // Can delete created staff
        $this->actingAs($admin)
            ->delete(route('admin.staff.destroy', $staff))
            ->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $staff->id]);
    }
}
