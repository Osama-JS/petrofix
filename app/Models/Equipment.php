<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Equipment extends Model
{
    protected $table = 'equipment';

    protected $fillable = [
        'icon',
        'name_ar',
        'name_en',
        'category_ar',
        'category_en',
        'description_ar',
        'description_en',
        'benefits_json',
        'image',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'benefits_json' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
