<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminActivityLog extends Model
{
    protected $fillable = [
        'user_id',
        'method',
        'module',
        'route_name',
        'action_ar',
        'action_en',
        'url',
        'ip_address',
        'user_agent',
        'payload_json',
        'status_code',
    ];

    protected function casts(): array
    {
        return [
            'payload_json' => 'array',
            'status_code' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
