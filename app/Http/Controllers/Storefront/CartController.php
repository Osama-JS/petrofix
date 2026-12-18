<?php

namespace App\Http\Controllers\Storefront;

use App\Enums\ProductType;
use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Catalog\CartService;
use App\Services\Catalog\CouponService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly CouponService $couponService
    ) {
    }

    public function index(Request $request): Response
    {
        $cart = $this->cartService->getOrCreateCart($request);

        return Inertia::render('Storefront/Cart', [
            'cart' => $this->cartService->summary($cart),
        ]);
    }

    public function mini(Request $request): JsonResponse
    {
        $cart = $this->cartService->getOrCreateCart($request);
        $summary = $this->cartService->summary($cart);

        $items = $summary['items']->map(fn (CartItem $item) => [
            'id' => $item->id,
            'product_id' => $item->product_id,
            'name' => $item->product?->name ?? '',
            'slug' => $item->product?->slug ?? '',
            'image' => $item->product?->images?->first()?->path,
            'variant_label' => $item->variant?->attributeValues?->map(fn ($av) => $av->value)->implode(' / ') ?: null,
            'unit_price' => (float) $item->unit_price,
            'quantity' => (int) $item->quantity,
            'line_total' => round((float) $item->unit_price * (int) $item->quantity, 2),
            'bundle_meta' => $item->bundle_meta,
            'max_stock' => $item->product?->track_stock
                ? (int) ($item->variant?->stock_quantity ?? $item->product?->stock_quantity ?? 99)
                : 99,
        ])->values();

        return response()->json([
            'items' => $items,
            'items_count' => (int) $summary['items_count'],
            'subtotal' => (float) $summary['subtotal'],
            'total' => (float) $summary['total'],
            'shipping_cost' => (float) $summary['shipping_cost'],
        ]);
    }

    public function add(Request $request): RedirectResponse|JsonResponse
    {
        $isEn = app()->getLocale() === 'en';
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'variant_id' => ['nullable', 'exists:product_variants,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:99'],
        ]);

        $product = Product::where('is_active', true)->findOrFail($validated['product_id']);
        $quantity = (int) ($validated['quantity'] ?? 1);
        $variant = null;

        if ($product->type === ProductType::Variable) {
            $variant = ! empty($validated['variant_id'])
                ? ProductVariant::where('product_id', $product->id)->where('is_active', true)->find($validated['variant_id'])
                : $product->variants()->where('is_active', true)->orderByDesc('is_default')->first();

            if (! $variant) {
                $msg = $isEn ? 'Please select a valid product variant.' : 'يرجى اختيار متغير صالح للمنتج.';
                return $this->errorReply($request, $msg);
            }
            if ($product->track_stock && $variant->stock_quantity < $quantity) {
                $msg = $isEn ? 'Requested quantity is currently out of stock.' : 'الكمية المطلوبة غير متوفرة حالياً في المخزون.';
                return $this->errorReply($request, $msg);
            }
        } elseif ($product->track_stock && $product->stock_quantity < $quantity) {
            $msg = $isEn ? 'Requested quantity is currently out of stock.' : 'الكمية المطلوبة غير متوفرة حالياً في المخزون.';
            return $this->errorReply($request, $msg);
        }

        $this->cartService->addItem($request, $product, $variant, $quantity);
        $msg = $isEn ? 'Product added to your cart.' : 'تمت إضافة المنتج إلى سلة المشتريات.';

        if ($this->wantsPlainJson($request)) {
            return response()->json([
                'success' => true,
                'message' => $msg,
                ...$this->cartSnapshot($request),
            ]);
        }

        return back()->with('success', $msg);
    }

    public function updateItem(Request $request, CartItem $cartItem): RedirectResponse|JsonResponse
    {
        $isEn = app()->getLocale() === 'en';
        $cart = $this->cartService->getOrCreateCart($request);
        abort_unless($cartItem->cart_id === $cart->id, 403);

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $cartItem->loadMissing(['product', 'variant']);
        $product = $cartItem->product;
        $maxStock = $cartItem->variant
            ? $cartItem->variant->stock_quantity
            : ($product?->stock_quantity ?? 99);

        if ($product && $product->track_stock && $validated['quantity'] > $maxStock) {
            $msg = $isEn
                ? "Only {$maxStock} item(s) available in stock."
                : "المتوفر في المخزون حالياً {$maxStock} فقط.";
            return $this->errorReply($request, $msg);
        }

        $cartItem->update(['quantity' => $validated['quantity']]);
        $msg = $isEn ? 'Quantity updated.' : 'تم تحديث الكمية.';

        if ($this->wantsPlainJson($request)) {
            return response()->json([
                'success' => true,
                'message' => $msg,
                ...$this->cartSnapshot($request),
            ]);
        }

        return back()->with('success', $msg);
    }

    public function removeItem(Request $request, CartItem $cartItem): RedirectResponse|JsonResponse
    {
        $isEn = app()->getLocale() === 'en';
        $cart = $this->cartService->getOrCreateCart($request);
        abort_unless($cartItem->cart_id === $cart->id, 403);

        $cartItem->delete();
        $msg = $isEn ? 'Product removed from cart.' : 'تم إزالة المنتج من السلة.';

        if ($this->wantsPlainJson($request)) {
            return response()->json([
                'success' => true,
                'message' => $msg,
                ...$this->cartSnapshot($request),
            ]);
        }

        return back()->with('info', $msg);
    }

    public function removeBundle(Request $request, int $fitmentId): RedirectResponse|JsonResponse
    {
        $isEn = app()->getLocale() === 'en';
        $cart = $this->cartService->getOrCreateCart($request);

        $deleted = 0;
        foreach ($cart->items()->get() as $item) {
            $meta = is_array($item->bundle_meta) ? $item->bundle_meta : [];
            if ((int) ($meta['vehicle_fitment_id'] ?? 0) === $fitmentId) {
                $item->delete();
                $deleted++;
            }
        }

        if ($cart->items()->count() === 0 && $cart->coupon_code) {
            $cart->update(['coupon_code' => null]);
        }

        $msg = $isEn
            ? 'Vehicle service bundle removed from cart.'
            : 'تم إزالة باقة السيارة بالكامل من السلة.';

        if ($this->wantsPlainJson($request)) {
            return response()->json([
                'success' => true,
                'deleted' => $deleted,
                'message' => $msg,
                ...$this->cartSnapshot($request),
            ]);
        }

        return back()->with('info', $msg);
    }

    public function clear(Request $request): RedirectResponse|JsonResponse
    {
        $isEn = app()->getLocale() === 'en';
        $cart = $this->cartService->getOrCreateCart($request);

        $cart->items()->delete();
        if ($cart->coupon_code) {
            $cart->update(['coupon_code' => null]);
        }

        $msg = $isEn ? 'Your shopping cart has been cleared.' : 'تم تفريغ سلة المشتريات بالكامل.';

        if ($this->wantsPlainJson($request)) {
            return response()->json([
                'success' => true,
                'message' => $msg,
                ...$this->cartSnapshot($request),
            ]);
        }

        return back()->with('info', $msg);
    }

    public function applyCoupon(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:60'],
        ], [
            'code.required' => 'يرجى إدخال كود الكوبون.',
        ]);

        $cart = $this->cartService->getOrCreateCart($request);
        $summary = $this->cartService->summary($cart);
        $result = $this->couponService->validateAndCalculate(
            $validated['code'],
            $summary['subtotal'],
            $request->user()?->id ? (int) $request->user()->id : null
        );

        if (! $result['valid']) {
            return back()->with('error', $result['message']);
        }

        $cart->update(['coupon_code' => $result['coupon']->code]);

        return back()->with('success', $result['message']);
    }

    public function removeCoupon(Request $request): RedirectResponse
    {
        $cart = $this->cartService->getOrCreateCart($request);
        $cart->update(['coupon_code' => null]);

        return back()->with('info', 'تم إلغاء الكوبون.');
    }

    protected function wantsPlainJson(Request $request): bool
    {
        return $request->expectsJson() && ! $request->header('X-Inertia');
    }

    protected function errorReply(Request $request, string $message): RedirectResponse|JsonResponse
    {
        if ($this->wantsPlainJson($request)) {
            return response()->json(['success' => false, 'message' => $message], 422);
        }

        return back()->with('error', $message);
    }

    protected function cartSnapshot(Request $request): array
    {
        $cart = $this->cartService->getOrCreateCart($request);
        $items = $cart->items()->get(['id', 'product_id', 'product_variant_id', 'quantity']);

        $map = [];
        foreach ($items as $item) {
            $pid = (string) $item->product_id;
            if (! isset($map[$pid])) {
                $map[$pid] = [
                    'item_id' => $item->id,
                    'quantity' => (int) $item->quantity,
                ];
            } else {
                $map[$pid]['quantity'] += (int) $item->quantity;
            }
        }

        return [
            'cartCount' => (int) $items->sum('quantity'),
            'cartItemsMap' => $map,
        ];
    }
}
