<?php

namespace App\Services\Catalog;

use App\Models\Cart;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;

class CartService
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly CouponService $coupons
    ) {
    }

    public function getOrCreateCart(Request $request): Cart
    {
        $user = $request->user();
        $cartToken = $request->session()->get('cart_token');
        if (! $cartToken) {
            $cartToken = (string) \Illuminate\Support\Str::uuid();
            $request->session()->put('cart_token', $cartToken);
        }

        if ($user) {
            $userCart = Cart::firstOrCreate(['user_id' => $user->id]);

            // Merge guest cart if exists
            $guestCart = Cart::whereNull('user_id')->where('session_id', $cartToken)->with('items')->first();
            if ($guestCart && $guestCart->id !== $userCart->id) {
                foreach ($guestCart->items as $item) {
                    $existing = $userCart->items()
                        ->where('product_id', $item->product_id)
                        ->where('product_variant_id', $item->product_variant_id)
                        ->first();
                    if ($existing) {
                        $existing->increment('quantity', $item->quantity);
                    } else {
                        $userCart->items()->create($item->only(['product_id', 'product_variant_id', 'quantity', 'unit_price', 'bundle_meta']));
                    }
                }
                $guestCart->delete();
            }

            return $userCart;
        }

        return Cart::firstOrCreate(['session_id' => $cartToken, 'user_id' => null]);
    }

    public function addItem(Request $request, Product $product, ?ProductVariant $variant, int $quantity = 1): void
    {
        $cart = $this->getOrCreateCart($request);
        $unitPrice = $variant
            ? (float) ($variant->sale_price ?? $variant->price)
            : $product->effective_price;

        $existing = $cart->items()
            ->where('product_id', $product->id)
            ->where('product_variant_id', $variant?->id)
            ->first();

        if ($existing) {
            $existing->update([
                'quantity' => $existing->quantity + $quantity,
                'unit_price' => $unitPrice,
            ]);
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'product_variant_id' => $variant?->id,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
            ]);
        }
    }

    public function summary(Cart $cart): array
    {
        $cart->load([
            'items.product.images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            'items.variant.attributeValues.attribute',
        ]);

        $subtotal = 0.0;
        $itemsCount = 0;

        foreach ($cart->items as $item) {
            $subtotal += (float) $item->unit_price * $item->quantity;
            $itemsCount += $item->quantity;
        }
        $subtotal = round($subtotal, 2);

        $discount = 0.0;
        $couponCode = $cart->coupon_code;
        if ($couponCode && $subtotal > 0) {
            $res = $this->coupons->validateAndCalculate($couponCode, $subtotal, $cart->user_id ? (int) $cart->user_id : null);
            if ($res['valid']) {
                $discount = $res['discount'];
            } else {
                $cart->update(['coupon_code' => null]);
                $couponCode = null;
            }
        }

        $afterDiscount = max(0.0, $subtotal - $discount);

        $freeThreshold = (float) $this->settings->get('free_shipping_threshold', 300);
        $shippingBase = (float) $this->settings->get('shipping_cost', 25);
        $shippingCost = ($subtotal <= 0 || ($freeThreshold > 0 && $afterDiscount >= $freeThreshold)) ? 0.0 : $shippingBase;

        $taxEnabled = (bool) $this->settings->get('tax_enabled', true);
        $configuredVatRate = max(0.0, (float) $this->settings->get('vat_rate', 15));
        $taxIncludedInPrice = (bool) $this->settings->get('tax_included_in_price', false);
        $taxApplyToShipping = (bool) $this->settings->get('tax_apply_to_shipping', false);

        if (! $taxEnabled || $configuredVatRate <= 0) {
            $vatRate = 0.0;
            $taxAmount = 0.0;
            $total = round($afterDiscount + $shippingCost, 2);
        } else {
            $vatRate = $configuredVatRate;
            $taxableBase = $afterDiscount + ($taxApplyToShipping ? $shippingCost : 0.0);

            if ($taxIncludedInPrice) {
                $taxAmount = round($taxableBase - ($taxableBase / (1 + ($vatRate / 100))), 2);
                $total = round($afterDiscount + $shippingCost, 2);
            } else {
                $taxAmount = round($taxableBase * ($vatRate / 100), 2);
                $total = round($afterDiscount + $shippingCost + $taxAmount, 2);
            }
        }

        return [
            'items' => $cart->items,
            'items_count' => $itemsCount,
            'subtotal' => $subtotal,
            'coupon_code' => $couponCode,
            'discount' => $discount,
            'tax_enabled' => $taxEnabled && $vatRate > 0,
            'tax_included_in_price' => $taxIncludedInPrice,
            'tax_apply_to_shipping' => $taxApplyToShipping,
            'vat_rate' => $vatRate,
            'tax_amount' => $taxAmount,
            'shipping_cost' => $shippingCost,
            'free_shipping_threshold' => $freeThreshold,
            'total' => $total,
        ];
    }
}
