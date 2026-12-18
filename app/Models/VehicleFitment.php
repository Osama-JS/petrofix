<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VehicleFitment extends Model
{
    protected $fillable = [
        'vehicle_model_id',
        'year_from',
        'year_to',
        'engine_label_ar',
        'engine_label_en',
        'trim_label_ar',
        'trim_label_en',
        'oil_product_id',
        'oil_viscosity',
        'oil_spec',
        'oil_capacity_liters',
        'oil_pack_size_liters',
        'oil_filter_product_id',
        'oil_filter_qty',
        'air_filter_product_id',
        'air_filter_qty',
        'cabin_filter_product_id',
        'cabin_filter_qty',
        'extra_items',
        'verification_source',
        'is_verified',
        'is_active',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'year_from' => 'integer',
            'year_to' => 'integer',
            'oil_capacity_liters' => 'float',
            'oil_pack_size_liters' => 'float',
            'oil_filter_qty' => 'integer',
            'air_filter_qty' => 'integer',
            'cabin_filter_qty' => 'integer',
            'extra_items' => 'array',
            'is_verified' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function model(): BelongsTo
    {
        return $this->belongsTo(VehicleModel::class, 'vehicle_model_id');
    }

    public function oilProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'oil_product_id');
    }

    public function oilFilterProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'oil_filter_product_id');
    }

    public function airFilterProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'air_filter_product_id');
    }

    public function cabinFilterProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'cabin_filter_product_id');
    }

    /**
     * Calculate exact oil bottles needed: ceil(oil_capacity_liters / oil_pack_size_liters).
     */
    public function oilBottlesCount(): int
    {
        $capacity = max(0.1, (float) $this->oil_capacity_liters);
        $packSize = max(0.1, (float) $this->oil_pack_size_liters);

        return (int) ceil(round($capacity / $packSize, 4));
    }

    public function displayLabel(?int $selectedYear = null, bool $isEn = false): string
    {
        $make = $isEn
            ? ($this->model?->make?->name_en ?: $this->model?->make?->name_ar)
            : $this->model?->make?->name_ar;
        $model = $isEn
            ? ($this->model?->name_en ?: $this->model?->name_ar)
            : $this->model?->name_ar;
        $yearStr = $selectedYear
            ? (string) $selectedYear
            : ($this->year_from === $this->year_to ? (string) $this->year_from : "{$this->year_from}-{$this->year_to}");
        $engine = $isEn
            ? ($this->engine_label_en ?: $this->engine_label_ar)
            : $this->engine_label_ar;
        $trim = $isEn
            ? ($this->trim_label_en ?: $this->trim_label_ar)
            : $this->trim_label_ar;

        $base = trim(implode(' ', array_filter([$make, $model, $yearStr])));
        $extra = trim(implode(' - ', array_filter([$engine, $trim])));

        return $extra !== '' ? "{$base} ({$extra})" : $base;
    }
}
