<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json([
                'orders' => [],
                'products' => [],
                'categories' => [],
                'customers' => [],
                'coupons' => [],
            ]);
        }

        $orders = Order::query()
            ->with('user:id,name')
            ->where('order_number', 'like', "%{$q}%")
            ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$q}%")->orWhere('phone', 'like', "%{$q}%"))
            ->latest()
            ->take(5)
            ->get(['id', 'order_number', 'user_id', 'total', 'status'])
            ->map(fn ($o) => [
                'id' => $o->id,
                'title' => $o->order_number,
                'subtitle' => ($o->user?->name ?? 'عميل') . " • {$o->total}",
                'url' => route('admin.orders.show', $o->id),
            ]);

        $products = Product::query()
            ->where('name', 'like', "%{$q}%")
            ->orWhere('sku', 'like', "%{$q}%")
            ->latest()
            ->take(5)
            ->get(['id', 'name', 'sku', 'price', 'stock_quantity'])
            ->map(fn ($p) => [
                'id' => $p->id,
                'title' => $p->name,
                'subtitle' => ($p->sku ? "SKU: {$p->sku} • " : '') . "السعر: {$p->price} • المخزون: {$p->stock_quantity}",
                'url' => route('admin.products.edit', $p->id),
            ]);

        $categories = Category::query()
            ->where('name', 'like', "%{$q}%")
            ->take(4)
            ->get(['id', 'name'])
            ->map(fn ($c) => [
                'id' => $c->id,
                'title' => $c->name,
                'subtitle' => 'قسم منتجات',
                'url' => route('admin.categories.index', ['search' => $c->name]),
            ]);

        $customers = User::query()
            ->where('role', 'customer')
            ->where(fn ($sub) => $sub->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%")->orWhere('phone', 'like', "%{$q}%"))
            ->take(4)
            ->get(['id', 'name', 'email', 'phone'])
            ->map(fn ($u) => [
                'id' => $u->id,
                'title' => $u->name,
                'subtitle' => $u->phone ?: $u->email,
                'url' => route('admin.orders.index', ['search' => $u->name]),
            ]);

        $coupons = Coupon::query()
            ->where('code', 'like', "%{$q}%")
            ->take(4)
            ->get(['id', 'code', 'type', 'value'])
            ->map(fn ($c) => [
                'id' => $c->id,
                'title' => $c->code,
                'subtitle' => $c->type === 'percent' ? "خصم {$c->value}%" : "خصم ثابت {$c->value}",
                'url' => route('admin.coupons.index', ['search' => $c->code]),
            ]);

        return response()->json([
            'orders' => $orders,
            'products' => $products,
            'categories' => $categories,
            'customers' => $customers,
            'coupons' => $coupons,
        ]);
    }
}
