<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('vehicle_makes')) {
            Schema::create('vehicle_makes', function (Blueprint $table) {
                $table->id();
                $table->string('name_ar', 100);
                $table->string('name_en', 100)->nullable();
                $table->string('slug', 120)->unique();
                $table->string('logo', 255)->nullable();
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true)->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('vehicle_models')) {
            Schema::create('vehicle_models', function (Blueprint $table) {
                $table->id();
                $table->foreignId('vehicle_make_id')->constrained('vehicle_makes')->cascadeOnDelete();
                $table->string('name_ar', 120);
                $table->string('name_en', 120)->nullable();
                $table->string('slug', 140);
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true)->index();
                $table->timestamps();

                $table->unique(['vehicle_make_id', 'slug']);
            });
        }

        if (! Schema::hasTable('vehicle_fitments')) {
            Schema::create('vehicle_fitments', function (Blueprint $table) {
                $table->id();
                $table->foreignId('vehicle_model_id')->constrained('vehicle_models')->cascadeOnDelete();
                $table->unsignedSmallInteger('year_from')->index();
                $table->unsignedSmallInteger('year_to')->index();
                $table->string('engine_label_ar', 140)->nullable();
                $table->string('engine_label_en', 140)->nullable();
                $table->string('trim_label_ar', 120)->nullable();
                $table->string('trim_label_en', 120)->nullable();

                // Engine Oil Specification & Capacity
                $table->foreignId('oil_product_id')->nullable()->constrained('products')->nullOnDelete();
                $table->string('oil_viscosity', 40)->nullable();
                $table->string('oil_spec', 160)->nullable();
                $table->decimal('oil_capacity_liters', 5, 2)->default(4.00);
                $table->decimal('oil_pack_size_liters', 5, 2)->default(1.00);

                // Linked Filter Products (shared SKU & shared inventory)
                $table->foreignId('oil_filter_product_id')->nullable()->constrained('products')->nullOnDelete();
                $table->foreignId('air_filter_product_id')->nullable()->constrained('products')->nullOnDelete();
                $table->foreignId('cabin_filter_product_id')->nullable()->constrained('products')->nullOnDelete();

                // Verification & Metadata
                $table->string('verification_source', 200)->nullable();
                $table->boolean('is_verified')->default(false)->index();
                $table->boolean('is_active')->default(true)->index();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('cart_items') && ! Schema::hasColumn('cart_items', 'bundle_meta')) {
            Schema::table('cart_items', function (Blueprint $table) {
                $table->json('bundle_meta')->nullable()->after('unit_price');
            });
        }

        if (Schema::hasTable('order_items') && ! Schema::hasColumn('order_items', 'bundle_meta')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->json('bundle_meta')->nullable()->after('product_image');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('order_items') && Schema::hasColumn('order_items', 'bundle_meta')) {
            Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('bundle_meta'));
        }
        if (Schema::hasTable('cart_items') && Schema::hasColumn('cart_items', 'bundle_meta')) {
            Schema::table('cart_items', fn (Blueprint $table) => $table->dropColumn('bundle_meta'));
        }

        Schema::dropIfExists('vehicle_fitments');
        Schema::dropIfExists('vehicle_models');
        Schema::dropIfExists('vehicle_makes');
    }
};
