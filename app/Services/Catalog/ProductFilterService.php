<?php

namespace App\Services\Catalog;

use App\Models\Category;
use Illuminate\Database\Eloquent\Builder;

class ProductFilterService
{
    public function apply(Builder $query, array $filters): Builder
    {
        $query->where('is_active', true);

        if (! empty($filters['q'])) {
            $term = trim((string) $filters['q']);
            $query->where(function (Builder $sub) use ($term) {
                $sub->where('name', 'like', "%{$term}%")
                    ->orWhere('sku', 'like', "%{$term}%")
                    ->orWhere('short_description', 'like', "%{$term}%");
            });
        }

        if (! empty($filters['category'])) {
            $cat = Category::where('slug', $filters['category'])->orWhere('id', $filters['category'])->first();
            if ($cat) {
                $query->whereIn('category_id', $cat->descendantIds());
            }
        }

        if (! empty($filters['brands'])) {
            $brandIds = is_array($filters['brands']) ? $filters['brands'] : explode(',', (string) $filters['brands']);
            $brandIds = array_filter($brandIds);
            if ($brandIds) {
                $query->whereIn('brand_id', $brandIds);
            }
        }

        if (isset($filters['min_price']) && $filters['min_price'] !== '' && is_numeric($filters['min_price'])) {
            $min = (float) $filters['min_price'];
            $query->whereRaw('COALESCE(sale_price, price) >= ?', [$min]);
        }

        if (isset($filters['max_price']) && $filters['max_price'] !== '' && is_numeric($filters['max_price'])) {
            $max = (float) $filters['max_price'];
            $query->whereRaw('COALESCE(sale_price, price) <= ?', [$max]);
        }

        if (! empty($filters['attributes'])) {
            $attrValIds = is_array($filters['attributes']) ? $filters['attributes'] : explode(',', (string) $filters['attributes']);
            $attrValIds = array_filter($attrValIds);
            if ($attrValIds) {
                $query->whereHas('variants', function (Builder $vq) use ($attrValIds) {
                    $vq->where('is_active', true)
                        ->whereHas('attributeValues', fn (Builder $aq) => $aq->whereIn('attribute_values.id', $attrValIds));
                });
            }
        }

        if (! empty($filters['in_stock'])) {
            $query->where('stock_quantity', '>', 0);
        }

        if (! empty($filters['on_sale'])) {
            $query->whereNotNull('sale_price')->whereColumn('sale_price', '<', 'price');
        }

        if (! empty($filters['min_rating']) && is_numeric($filters['min_rating'])) {
            $query->where('average_rating', '>=', (float) $filters['min_rating']);
        }

        $sort = $filters['sort'] ?? 'newest';
        match ($sort) {
            'price_asc' => $query->orderByRaw('COALESCE(sale_price, price) ASC'),
            'price_desc' => $query->orderByRaw('COALESCE(sale_price, price) DESC'),
            'top_rated' => $query->orderByDesc('average_rating')->orderByDesc('reviews_count'),
            'best_selling' => $query->orderByDesc('sales_count'),
            default => $query->orderByDesc('created_at'),
        };

        return $query;
    }
}
