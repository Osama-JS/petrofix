<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\PaymentGateway;
use App\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    protected $fillable = [
        'order_number', 'user_id', 'status', 'payment_status', 'payment_method',
        'currency', 'subtotal', 'discount_amount', 'coupon_code', 'tax_amount',
        'shipping_cost', 'total', 'shipping_address_json', 'shipping_company',
        'tracking_number', 'tracking_url', 'customer_notes', 'admin_notes',
        'stock_restored', 'paid_at', 'shipped_at', 'delivered_at', 'cancelled_at',
        'cod_collected_amount', 'cod_receipt_path', 'cod_collected_at', 'cod_collected_by', 'cod_notes',
    ];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'payment_status' => PaymentStatus::class,
            'payment_method' => PaymentGateway::class,
            'subtotal' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'shipping_cost' => 'decimal:2',
            'total' => 'decimal:2',
            'cod_collected_amount' => 'decimal:2',
            'shipping_address_json' => 'array',
            'stock_restored' => 'boolean',
            'paid_at' => 'datetime',
            'shipped_at' => 'datetime',
            'delivered_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'cod_collected_at' => 'datetime',
        ];
    }

    public function bankTransfer(): HasOne
    {
        return $this->hasOne(BankTransfer::class)->latestOfMany();
    }

    public function codCollector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cod_collected_by');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class)->orderByDesc('created_at');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(OrderMessage::class)->orderBy('created_at');
    }
}
