<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceAppointment extends Model
{
    protected $fillable = [
        'reference_code',
        'user_id',
        'branch_id',
        'store_service_id',
        'customer_name',
        'customer_phone',
        'customer_email',
        'vehicle_make',
        'vehicle_model',
        'vehicle_year',
        'plate_number',
        'preferred_date',
        'preferred_time_slot',
        'notes',
        'status',
        'admin_notes',
    ];

    protected function casts(): array
    {
        return [
            'preferred_date' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(StoreService::class, 'store_service_id');
    }
}
