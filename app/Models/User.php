<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public const AVAILABLE_PERMISSIONS = [
        'manage_products' => ['ar' => 'إدارة المنتجات والأقسام', 'en' => 'Manage Products & Categories'],
        'manage_orders' => ['ar' => 'إدارة الطلبات والشحن والشات', 'en' => 'Manage Orders, Shipping & Chat'],
        'manage_customers' => ['ar' => 'إدارة العملاء', 'en' => 'Manage Customers'],
        'manage_coupons' => ['ar' => 'إدارة الكوبونات والعروض', 'en' => 'Manage Coupons & Offers'],
        'manage_banners' => ['ar' => 'إدارة الإعلانات والبنرات', 'en' => 'Manage Ads & Banners'],
        'manage_reviews' => ['ar' => 'إدارة التقييمات والآراء', 'en' => 'Manage Reviews'],
        'manage_content' => ['ar' => 'إدارة محتوى الموقع ومن نحن', 'en' => 'Manage Site Content & About Us'],
        'manage_equipment' => ['ar' => 'إدارة الأجهزة والتقنيات', 'en' => 'Manage Equipment & Machines'],
        'manage_vehicles' => ['ar' => 'إدارة السيارات وباقات الصيانة', 'en' => 'Manage Vehicles & Service Bundles'],
        'manage_appointments' => ['ar' => 'إدارة حجوزات الصيانة', 'en' => 'Manage Service Appointments'],
        'manage_wholesale' => ['ar' => 'إدارة طلبات الجملة (B2B)', 'en' => 'Manage Wholesale Requests (B2B)'],
        'manage_notifications' => ['ar' => 'إدارة وإرسال الإشعارات', 'en' => 'Manage & Broadcast Notifications'],
        'view_analytics' => ['ar' => 'عرض الإحصائيات والزيارات', 'en' => 'View Analytics & Traffic'],
        'manage_settings' => ['ar' => 'إدارة إعدادات المتجر والدفع', 'en' => 'Manage Settings & Payments'],
        'manage_staff' => ['ar' => 'إدارة الإداريين والصلاحيات', 'en' => 'Manage Admins & Permissions'],
        'manage_system' => ['ar' => 'إدارة النظام والسيرفر', 'en' => 'Manage System & Server'],
    ];

    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'role',
        'permissions',
        'avatar',
        'is_active',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'permissions' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role instanceof UserRole
            ? $this->role->isAdminPanelRole()
            : in_array($this->role, ['super_admin', 'admin', 'staff'], true);
    }

    public function hasPermission(string $permission): bool
    {
        if (! $this->isAdmin() || ! $this->is_active) {
            return false;
        }
        if ($this->role === UserRole::SuperAdmin) {
            return true;
        }
        if (! is_array($this->permissions)) {
            return false;
        }

        return in_array($permission, $this->permissions, true);
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(CustomerAddress::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
