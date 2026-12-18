<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedTinyInteger('rating'); // 1..5
            $table->string('title', 160)->nullable();
            $table->text('comment');
            $table->boolean('is_verified_purchase')->default(false);
            $table->boolean('is_approved')->default(false)->index();
            $table->boolean('is_featured_testimonial')->default(false)->index();
            $table->text('admin_reply')->nullable();
            $table->timestamps();

            $table->index(['product_id', 'is_approved']);
        });

        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->string('name', 160);
            $table->string('city', 100);
            $table->string('address', 350);
            $table->string('phone', 40);
            $table->string('whatsapp', 40)->nullable();
            $table->string('email', 160)->nullable();
            $table->string('working_hours', 200)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('google_maps_url', 500)->nullable();
            $table->boolean('is_main')->default(false);
            $table->boolean('is_active')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branches');
        Schema::dropIfExists('reviews');
    }
};
