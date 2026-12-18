<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('store_services')) {
            Schema::table('store_services', function (Blueprint $table) {
                if (! Schema::hasColumn('store_services', 'price_label_ar')) {
                    $table->string('price_label_ar', 100)->nullable()->after('description_en');
                }
                if (! Schema::hasColumn('store_services', 'price_label_en')) {
                    $table->string('price_label_en', 100)->nullable()->after('price_label_ar');
                }
                if (! Schema::hasColumn('store_services', 'duration_minutes')) {
                    $table->unsignedSmallInteger('duration_minutes')->nullable()->after('price_label_en');
                }
                if (! Schema::hasColumn('store_services', 'image')) {
                    $table->string('image', 255)->nullable()->after('duration_minutes');
                }
                if (! Schema::hasColumn('store_services', 'is_bookable')) {
                    $table->boolean('is_bookable')->default(true)->after('image');
                }
            });
        }

        if (! Schema::hasTable('equipment')) {
            Schema::create('equipment', function (Blueprint $table) {
                $table->id();
                $table->string('icon', 40)->default('wrench');
                $table->string('name_ar', 180);
                $table->string('name_en', 180)->nullable();
                $table->string('category_ar', 120)->nullable();
                $table->string('category_en', 120)->nullable();
                $table->text('description_ar');
                $table->text('description_en')->nullable();
                $table->json('benefits_json')->nullable();
                $table->string('image', 255)->nullable();
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true)->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('service_appointments')) {
            Schema::create('service_appointments', function (Blueprint $table) {
                $table->id();
                $table->string('reference_code', 30)->unique();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->foreignId('store_service_id')->nullable()->constrained('store_services')->nullOnDelete();
                $table->string('customer_name', 150);
                $table->string('customer_phone', 30);
                $table->string('customer_email', 190)->nullable();
                $table->string('vehicle_make', 80);
                $table->string('vehicle_model', 80);
                $table->string('vehicle_year', 10)->nullable();
                $table->string('plate_number', 30)->nullable();
                $table->date('preferred_date')->index();
                $table->string('preferred_time_slot', 40);
                $table->text('notes')->nullable();
                $table->string('status', 30)->default('pending')->index();
                $table->text('admin_notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('wholesale_requests')) {
            Schema::create('wholesale_requests', function (Blueprint $table) {
                $table->id();
                $table->string('reference_code', 30)->unique();
                $table->string('company_name', 180);
                $table->string('business_type', 50)->default('workshop');
                $table->string('contact_name', 150);
                $table->string('phone', 30);
                $table->string('email', 190)->nullable();
                $table->string('city', 100);
                $table->string('cr_number', 40)->nullable();
                $table->string('estimated_monthly_volume', 100)->nullable();
                $table->text('products_needed');
                $table->string('status', 30)->default('new')->index();
                $table->text('admin_notes')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('wholesale_requests');
        Schema::dropIfExists('service_appointments');
        Schema::dropIfExists('equipment');

        if (Schema::hasTable('store_services')) {
            Schema::table('store_services', function (Blueprint $table) {
                $cols = array_filter(
                    ['price_label_ar', 'price_label_en', 'duration_minutes', 'image', 'is_bookable'],
                    fn ($col) => Schema::hasColumn('store_services', $col)
                );
                if (count($cols) > 0) {
                    $table->dropColumn($cols);
                }
            });
        }
    }
};
