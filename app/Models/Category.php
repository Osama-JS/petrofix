<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Cache;

class Category extends Model
{
    protected static function booted(): void
    {
        $flushCaches = static function () {
            Cache::forget('seo.sitemap.xml.v1');
            Cache::forget('storefront.home.v1');
            Cache::forget('storefront.nav_categories.v1');
        };
        static::saved($flushCaches);
        static::deleted($flushCaches);
    }
    protected $fillable = [
        'parent_id', 'name', 'slug', 'description', 'image', 'icon',
        'sort_order', 'is_active', 'is_featured', 'meta_title', 'meta_description',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort_order');
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function descendantIds(): array
    {
        $ids = [$this->id];
        foreach ($this->children()->with('children')->get() as $child) {
            $ids = array_merge($ids, $child->descendantIds());
        }
        return array_values(array_unique($ids));
    }
}
