<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    protected $fillable = [
        'user_id',
        'sender_id',
        'batch_key',
        'category',
        'event_key',
        'title_ar',
        'title_en',
        'body_ar',
        'body_en',
        'action_url',
        'send_browser',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'send_browser' => 'boolean',
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
