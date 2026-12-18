<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicle_fitments', function (Blueprint $table) {
            $table->unsignedTinyInteger('oil_filter_qty')->default(1)->after('oil_filter_product_id');
            $table->unsignedTinyInteger('air_filter_qty')->default(1)->after('air_filter_product_id');
            $table->unsignedTinyInteger('cabin_filter_qty')->default(1)->after('cabin_filter_product_id');
            $table->json('extra_items')->nullable()->after('cabin_filter_qty');
        });
    }

    public function down(): void
    {
        Schema::table('vehicle_fitments', function (Blueprint $table) {
            $table->dropColumn([
                'oil_filter_qty',
                'air_filter_qty',
                'cabin_filter_qty',
                'extra_items',
            ]);
        });
    }
};
