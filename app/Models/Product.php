<?php

namespace App\Models;

use App\Enums\ProductType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Cache;

class Product extends Model
{
    use SoftDeletes;

    protected static function booted(): void
    {
        $flushCaches = static function () {
            Cache::forget('seo.sitemap.xml.v1');
            Cache::forget('storefront.home.v1');
        };
        static::saved($flushCaches);
        static::deleted($flushCaches);
        static::restored($flushCaches);
    }

    protected $fillable = [
        'category_id', 'brand_id', 'type', 'name', 'slug', 'sku',
        'short_description', 'description', 'price', 'sale_price',
        'sale_starts_at', 'sale_ends_at', 'cost_price',
        'stock_quantity', 'low_stock_threshold', 'track_stock',
        'weight', 'dimensions_json', 'is_active', 'is_featured',
        'views_count', 'sales_count', 'average_rating', 'reviews_count',
        'meta_title', 'meta_description',
    ];

    protected function casts(): array
    {
        return [
            'type' => ProductType::class,
            'price' => 'decimal:2',
            'sale_price' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'weight' => 'decimal:2',
            'average_rating' => 'decimal:2',
            'dimensions_json' => 'array',
            'sale_starts_at' => 'datetime',
            'sale_ends_at' => 'datetime',
            'track_stock' => 'boolean',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order');
    }

    public function specifications(): HasMany
    {
        return $this->hasMany(ProductSpecification::class)->orderBy('sort_order');
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function recalculateRating(): void
    {
        $stats = $this->reviews()
            ->where('is_approved', true)
            ->selectRaw('COUNT(*) as cnt, COALESCE(AVG(rating), 0) as avg_rating')
            ->first();

        $this->update([
            'reviews_count' => (int) ($stats->cnt ?? 0),
            'average_rating' => round((float) ($stats->avg_rating ?? 0), 2),
        ]);
    }

    public function getEffectivePriceAttribute(): float
    {
        if ($this->sale_price !== null) {
            $now = now();
            $started = ! $this->sale_starts_at || $this->sale_starts_at->lte($now);
            $notEnded = ! $this->sale_ends_at || $this->sale_ends_at->gte($now);
            if ($started && $notEnded) {
                return (float) $this->sale_price;
            }
        }
        return (float) $this->price;
    }

    public function getTotalStockAttribute(): int
    {
        if ($this->type === ProductType::Variable) {
            return (int) $this->variants->where('is_active', true)->sum('stock_quantity');
        }
        return (int) $this->stock_quantity;
    }
}
