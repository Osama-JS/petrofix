<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderMessage extends Model
{
    protected $fillable = [
        'order_id', 'sender_id', 'sender_type', 'message',
        'attachment_path', 'is_read', 'read_at',
    ];

    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
            'read_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function toBroadcastArray(): array
    {
        return [
            'id' => $this->id,
            'order_id' => $this->order_id,
            'sender_id' => $this->sender_id,
            'sender_type' => $this->sender_type,
            'sender_name' => $this->sender?->name ?? ($this->sender_type === 'admin' ? 'إدارة المتجر' : 'العميل'),
            'message' => $this->message,
            'attachment_path' => $this->attachment_path,
            'attachment_url' => $this->attachment_path ? route('secure-files.order-message', $this->id, false) : null,
            'is_read' => (bool) $this->is_read,
            'created_at' => $this->created_at?->toIso8601String(),
            'time_formatted' => $this->created_at?->format('H:i'),
        ];
    }
}
