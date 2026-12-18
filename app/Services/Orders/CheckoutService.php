<?php

namespace App\Services\Orders;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Cart;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Catalog\CartService;
use App\Services\Notifications\NotificationService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class CheckoutService
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly StoreSettingsService $settings,
        private readonly NotificationService $notifications
    ) {
    }

    public function placeOrder(User $user, Cart $cart, array $shippingAddress, string $paymentMethod, ?string $customerNotes = null): Order
    {
        $summary = $this->cartService->summary($cart);

        if ($summary['items']->isEmpty()) {
            throw new RuntimeException('سلة المشتريات فارغة.');
        }

        $order = DB::transaction(function () use ($user, $cart, $summary, $shippingAddress, $paymentMethod, $customerNotes) {
            // Lock and verify stock for every item
            foreach ($summary['items'] as $item) {
                $product = Product::lockForUpdate()->find($item->product_id);
                if (! $product || ! $product->is_active) {
                    throw new RuntimeException("المنتج {$item->product?->name} لم يعد متاحاً.");
                }

                if ($item->product_variant_id) {
                    $variant = ProductVariant::lockForUpdate()->find($item->product_variant_id);
                    if (! $variant || ! $variant->is_active) {
                        throw new RuntimeException("المتغير المختار للمنتج {$product->name} غير متاح.");
                    }
                    if ($product->track_stock && $variant->stock_quantity < $item->quantity) {
                        throw new RuntimeException("الكمية المطلوبة من {$product->name} غير متوفرة حالياً.");
                    }
                    if ($product->track_stock) {
                        $variant->decrement('stock_quantity', $item->quantity);
                        $product->decrement('stock_quantity', min($product->stock_quantity, $item->quantity));
                    }
                } elseif ($product->track_stock) {
                    if ($product->stock_quantity < $item->quantity) {
                        throw new RuntimeException("الكمية المطلوبة من {$product->name} غير متوفرة حالياً.");
                    }
                    $product->decrement('stock_quantity', $item->quantity);
                }

                $product->increment('sales_count', $item->quantity);
            }

            if ($summary['coupon_code']) {
                $lockedCoupon = Coupon::where('code', $summary['coupon_code'])->lockForUpdate()->first();
                if (! $lockedCoupon || ! $lockedCoupon->is_active) {
                    throw new RuntimeException('كوبون الخصم لم يعد صالحاً.');
                }
                if ($lockedCoupon->usage_limit !== null && $lockedCoupon->used_count >= $lockedCoupon->usage_limit) {
                    throw new RuntimeException('تم استنفاد الحد الأقصى لاستخدام كوبون الخصم.');
                }
                if ($lockedCoupon->usage_per_user !== null) {
                    $userUses = Order::where('user_id', $user->id)
                        ->where('coupon_code', $lockedCoupon->code)
                        ->where('status', '!=', OrderStatus::Cancelled->value)
                        ->count();
                    if ($userUses >= (int) $lockedCoupon->usage_per_user) {
                        throw new RuntimeException('لقد استنفدت الحد المسموح لك لاستخدام هذا الكوبون.');
                    }
                }
                $lockedCoupon->increment('used_count');
            }

            $orderNumber = 'ORD-' . now()->format('Ymd') . '-' . strtoupper(Str::random(5));

            $order = Order::create([
                'order_number' => $orderNumber,
                'user_id' => $user->id,
                'status' => OrderStatus::Pending,
                'payment_status' => PaymentStatus::Pending,
                'payment_method' => $paymentMethod,
                'currency' => $this->settings->get('currency_code', 'SAR'),
                'subtotal' => $summary['subtotal'],
                'discount_amount' => $summary['discount'],
                'coupon_code' => $summary['coupon_code'],
                'tax_amount' => $summary['tax_amount'],
                'shipping_cost' => $summary['shipping_cost'],
                'total' => $summary['total'],
                'shipping_address_json' => $shippingAddress,
                'customer_notes' => $customerNotes,
            ]);

            foreach ($summary['items'] as $item) {
                $variantLabel = $item->variant?->attributeValues
                    ?->map(fn ($av) => $av->value)
                    ->implode(' / ');

                $order->items()->create([
                    'product_id' => $item->product_id,
                    'product_variant_id' => $item->product_variant_id,
                    'product_name' => $item->product->name,
                    'variant_name' => $variantLabel ?: null,
                    'sku' => $item->variant?->sku ?? $item->product->sku,
                    'unit_price' => $item->unit_price,
                    'quantity' => $item->quantity,
                    'total_price' => round((float) $item->unit_price * $item->quantity, 2),
                    'product_image' => $item->product->images->first()?->path,
                    'bundle_meta' => $item->bundle_meta,
                ]);
            }

            $order->statusHistories()->create([
                'status' => OrderStatus::Pending->value,
                'note' => 'تم إنشاء الطلب بنجاح وبانتظار التأكيد.',
                'changed_by_user_id' => $user->id,
            ]);

            $cart->items()->delete();
            $cart->update(['coupon_code' => null]);

            return $order;
        });

        // Notify routed Admin/Staff users about the new order
        $this->notifications->dispatchSystemEvent('new_order', [
            'category' => 'order',
            'title_ar' => "طلب جديد رقم {$order->order_number}",
            'title_en' => "New Order #{$order->order_number}",
            'body_ar' => "قام العميل {$user->name} بإنشاء طلب جديد بقيمة {$order->total} {$order->currency}.",
            'body_en' => "{$user->name} placed a new order totaling {$order->total} {$order->currency}.",
            'action_url' => route('admin.orders.show', $order->id, false),
        ]);

        // Send automatic Order Confirmation Email if enabled & SMTP configured
        app(\App\Services\Mail\OrderEmailService::class)->sendOrderCreated($order);

        return $order;
    }

    public function restoreStockForCancelledOrder(Order $order): void
    {
        if ($order->stock_restored) {
            return;
        }

        DB::transaction(function () use ($order) {
            $lockedOrder = Order::lockForUpdate()->with('items')->findOrFail($order->id);
            if ($lockedOrder->stock_restored) {
                return;
            }

            foreach ($lockedOrder->items as $item) {
                if ($item->product_variant_id) {
                    ProductVariant::where('id', $item->product_variant_id)->increment('stock_quantity', $item->quantity);
                }
                if ($item->product_id) {
                    Product::where('id', $item->product_id)->increment('stock_quantity', $item->quantity);
                }
            }

            $lockedOrder->update(['stock_restored' => true]);
        });
    }
}
