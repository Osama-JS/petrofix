<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class StoreService extends Model
{
    protected static function booted(): void
    {
        $flush = static fn () => Cache::forget('storefront.home.v1');
        static::saved($flush);
        static::deleted($flush);
    }

    protected $fillable = [
        'icon',
        'title_ar',
        'title_en',
        'description_ar',
        'description_en',
        'price_label_ar',
        'price_label_en',
        'duration_minutes',
        'image',
        'is_bookable',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'duration_minutes' => 'integer',
            'is_bookable' => 'boolean',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
