<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class VehicleMake extends Model
{
    protected $fillable = [
        'name_ar',
        'name_en',
        'slug',
        'logo',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function models(): HasMany
    {
        return $this->hasMany(VehicleModel::class)->orderBy('sort_order')->orderBy('name_ar');
    }

    public function fitments(): HasManyThrough
    {
        return $this->hasManyThrough(VehicleFitment::class, VehicleModel::class, 'vehicle_make_id', 'vehicle_model_id');
    }
}
