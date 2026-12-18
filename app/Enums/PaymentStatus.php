<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Pending = 'pending';
    case Authorized = 'authorized';
    case Paid = 'paid';
    case Failed = 'failed';
    case Refunded = 'refunded';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'بانتظار الدفع',
            self::Authorized => 'مفوّض',
            self::Paid => 'مدفوع',
            self::Failed => 'فشل الدفع',
            self::Refunded => 'مسترد',
        };
    }
}
