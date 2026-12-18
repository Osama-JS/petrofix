<?php

namespace App\Enums;

enum PaymentGateway: string
{
    case HyperPay = 'hyperpay';
    case Tamara = 'tamara';
    case Tabby = 'tabby';
    case BankTransfer = 'bank_transfer';
    case Cod = 'cod';

    public function label(): string
    {
        return match ($this) {
            self::HyperPay => 'هايبر باي (مدى / فيزا / ماستركارد)',
            self::Tamara => 'تمارا (قسّمها على دفعات)',
            self::Tabby => 'تابي (قسّمها على 4 دفعات)',
            self::BankTransfer => 'التحويل البنكي',
            self::Cod => 'الدفع عند الاستلام',
        };
    }
}
