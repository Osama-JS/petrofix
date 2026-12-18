<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Wishlist;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WishlistController extends Controller
{
    public function index(Request $request): Response
    {
        $items = Wishlist::query()
            ->where('user_id', $request->user()->id)
            ->with([
                'product' => fn ($q) => $q->with([
                    'category:id,name,slug',
                    'images' => fn ($img) => $img->orderByDesc('is_primary')->orderBy('sort_order'),
                ]),
            ])
            ->latest()
            ->get()
            ->pluck('product')
            ->filter()
            ->values();

        return Inertia::render('Customer/Wishlist', [
            'products' => $items,
        ]);
    }

    public function toggle(Request $request, Product $product): RedirectResponse
    {
        $existing = Wishlist::where('user_id', $request->user()->id)
            ->where('product_id', $product->id)
            ->first();

        if ($existing) {
            $existing->delete();
            return back()->with('info', 'تمت إزالة المنتج من المفضلة.');
        }

        Wishlist::create([
            'user_id' => $request->user()->id,
            'product_id' => $product->id,
        ]);

        return back()->with('success', 'تمت إضافة المنتج إلى المفضلة.');
    }
}
