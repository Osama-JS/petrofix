<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function store(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:160'],
            'comment' => ['required', 'string', 'min:5', 'max:1500'],
        ], [
            'rating.required' => 'يرجى اختيار التقييم من 1 إلى 5 نجوم.',
            'comment.required' => 'يرجى كتابة تعليقك حول المنتج.',
            'comment.min' => 'يجب أن يكون التعليق 5 أحرف على الأقل.',
        ]);

        $user = $request->user();

        $verifiedOrder = Order::query()
            ->where('user_id', $user->id)
            ->whereHas('items', fn ($q) => $q->where('product_id', $product->id))
            ->latest()
            ->first();

        Review::create([
            'product_id' => $product->id,
            'user_id' => $user->id,
            'order_id' => $verifiedOrder?->id,
            'rating' => $validated['rating'],
            'title' => $validated['title'] ?? null,
            'comment' => $validated['comment'],
            'is_verified_purchase' => (bool) $verifiedOrder,
            'is_approved' => false, // Pending admin moderation
        ]);

        return back()->with('success', 'شكراً لتقييمك! سيتم نشره فور مراجعته من قبل إدارة المتجر.');
    }
}
