<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Review;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();
        $status = $request->input('status');
        $rating = $request->input('rating');

        $perPage = in_array((int) $request->input('per_page'), [10, 15, 25, 50], true) ? (int) $request->input('per_page') : 15;

        $reviews = Review::query()
            ->with(['product:id,name,slug', 'user:id,name,email'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('comment', 'like', "%{$search}%")
                    ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%"));
            }))
            ->when($status === 'approved', fn ($q) => $q->where('is_approved', true))
            ->when($status === 'pending', fn ($q) => $q->where('is_approved', false))
            ->when($rating, fn ($q) => $q->where('rating', (int) $rating))
            ->latest()
            ->paginate($perPage)
            ->withQueryString();

        $stats = [
            'total' => Review::count(),
            'pending' => Review::where('is_approved', false)->count(),
            'approved' => Review::where('is_approved', true)->count(),
            'featured' => Review::where('is_featured_testimonial', true)->count(),
            'avg_rating' => round((float) (Review::where('is_approved', true)->avg('rating') ?? 0), 1),
        ];

        return Inertia::render('Admin/Reviews/Index', [
            'reviews' => $reviews,
            'stats' => $stats,
            'filters' => $request->only(['search', 'status', 'rating', 'per_page']),
        ]);
    }

    public function toggleApprove(Review $review): RedirectResponse
    {
        $review->update(['is_approved' => ! $review->is_approved]);
        $review->product?->recalculateRating();

        return back()->with('success', $review->is_approved ? 'تم اعتماد التقييم ونشره.' : 'تم إخفاء التقييم.');
    }

    public function toggleFeatured(Review $review): RedirectResponse
    {
        $review->update(['is_featured_testimonial' => ! $review->is_featured_testimonial]);

        return back()->with('success', $review->is_featured_testimonial ? 'تم إبراز الرأي في الصفحة الرئيسية.' : 'تمت إزالة الرأي من المميزة.');
    }

    public function reply(Request $request, Review $review): RedirectResponse
    {
        $validated = $request->validate([
            'admin_reply' => ['nullable', 'string', 'max:1000'],
        ]);

        $review->update(['admin_reply' => $validated['admin_reply'] ?? null]);

        return back()->with('success', 'تم حفظ رد الإدارة على التقييم.');
    }

    public function destroy(Review $review): RedirectResponse
    {
        $product = $review->product;
        $review->delete();
        $product?->recalculateRating();

        return back()->with('success', 'تم حذف التقييم بنجاح.');
    }
}
