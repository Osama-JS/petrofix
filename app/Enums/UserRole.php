<?php

namespace App\Enums;

enum UserRole: string
{
    case SuperAdmin = 'super_admin';
    case Admin = 'admin';
    case Staff = 'staff';
    case Customer = 'customer';

    public function label(): string
    {
        return match ($this) {
            self::SuperAdmin => 'مدير عام',
            self::Admin => 'مدير متجر',
            self::Staff => 'موظف',
            self::Customer => 'عميل',
        };
    }

    public function isAdminPanelRole(): bool
    {
        return in_array($this, [self::SuperAdmin, self::Admin, self::Staff], true);
    }
}
