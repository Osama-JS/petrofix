<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Branch;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewsAndBranchesTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_submit_review_and_admin_approval_updates_product_rating(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);
        $customer = User::factory()->create(['role' => UserRole::Customer, 'is_active' => true]);

        $product = Product::create([
            'type' => 'simple',
            'name' => 'منتج ممتاز',
            'slug' => 'great-product',
            'price' => 120,
            'stock_quantity' => 5,
            'is_active' => true,
        ]);

        $this->actingAs($customer)->post(route('products.reviews.store', $product), [
            'rating' => 5,
            'title' => 'جودة عالية',
            'comment' => 'أنصح بالشراء بشدة، توصيل سريع وتغليف ممتاز.',
        ])->assertRedirect();

        $review = Review::firstOrFail();
        $this->assertFalse($review->is_approved);

        // Admin approves and features as testimonial
        $this->actingAs($admin)->patch(route('admin.reviews.approve', $review))->assertRedirect();
        $this->actingAs($admin)->patch(route('admin.reviews.featured', $review))->assertRedirect();

        $product->refresh();
        $this->assertSame(1, $product->reviews_count);
        $this->assertEquals(5.0, (float) $product->average_rating);

        $this->get(route('home'))->assertStatus(200);
        $this->get(route('products.show', $product->slug))->assertStatus(200);
    }

    public function test_admin_can_manage_branches_and_sitemap_returns_xml(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SuperAdmin, 'is_active' => true]);

        $this->actingAs($admin)->post(route('admin.branches.store'), [
            'name' => 'فرع الرياض الرئيسي',
            'city' => 'الرياض',
            'address' => 'طريق الملك فهد - حي العليا',
            'phone' => '0112223344',
            'whatsapp' => '966500000000',
            'latitude' => 24.7136,
            'longitude' => 46.6753,
            'is_main' => true,
            'is_active' => true,
        ])->assertRedirect();

        $this->assertDatabaseHas('branches', ['name' => 'فرع الرياض الرئيسي']);
        $this->get(route('branches.index'))->assertStatus(200);
        $this->get(route('sitemap'))->assertStatus(200)->assertHeader('Content-Type', 'application/xml');
    }
}
