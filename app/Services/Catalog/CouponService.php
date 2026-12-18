<?php

namespace App\Services\Catalog;

use App\Enums\OrderStatus;
use App\Models\Coupon;
use App\Models\Order;

class CouponService
{
    /**
     * @return array{valid: bool, message: string, discount: float, coupon: ?Coupon}
     */
    public function validateAndCalculate(string $code, float $subtotal, ?int $userId = null): array
    {
        $coupon = Coupon::where('code', strtoupper(trim($code)))->first();

        if (! $coupon || ! $coupon->is_active) {
            return ['valid' => false, 'message' => 'كود الكوبون غير صالح أو غير مفعل.', 'discount' => 0.0, 'coupon' => null];
        }

        $now = now();
        if ($coupon->starts_at && $coupon->starts_at->gt($now)) {
            return ['valid' => false, 'message' => 'لم يبدأ موعد تفعيل هذا الكوبون بعد.', 'discount' => 0.0, 'coupon' => null];
        }

        if ($coupon->ends_at && $coupon->ends_at->lt($now)) {
            return ['valid' => false, 'message' => 'انتهت صلاحية هذا الكوبون.', 'discount' => 0.0, 'coupon' => null];
        }

        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
            return ['valid' => false, 'message' => 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون.', 'discount' => 0.0, 'coupon' => null];
        }

        if ($userId !== null && $coupon->usage_per_user !== null) {
            $userUsageCount = Order::query()
                ->where('user_id', $userId)
                ->where('coupon_code', $coupon->code)
                ->where('status', '!=', OrderStatus::Cancelled->value)
                ->count();

            if ($userUsageCount >= (int) $coupon->usage_per_user) {
                return [
                    'valid' => false,
                    'message' => 'لقد استنفدت الحد الأقصى المسموح لك لاستخدام هذا الكوبون.',
                    'discount' => 0.0,
                    'coupon' => null,
                ];
            }
        }

        if ($coupon->min_order_amount !== null && $subtotal < (float) $coupon->min_order_amount) {
            return [
                'valid' => false,
                'message' => "الحد الأدنى للطلب لاستخدام هذا الكوبون هو {$coupon->min_order_amount}.",
                'discount' => 0.0,
                'coupon' => null,
            ];
        }

        $discount = $coupon->type === 'percent'
            ? round($subtotal * ((float) $coupon->value / 100), 2)
            : (float) $coupon->value;

        if ($coupon->max_discount !== null && $discount > (float) $coupon->max_discount) {
            $discount = (float) $coupon->max_discount;
        }

        $discount = min($discount, $subtotal);

        return [
            'valid' => true,
            'message' => 'تم تطبيق الكوبون بنجاح!',
            'discount' => round($discount, 2),
            'coupon' => $coupon,
        ];
    }
}
