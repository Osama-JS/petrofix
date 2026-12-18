<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('branches') && ! Schema::hasColumn('branches', 'image')) {
            Schema::table('branches', function (Blueprint $table) {
                $table->string('image', 255)->nullable()->after('google_maps_url');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('branches') && Schema::hasColumn('branches', 'image')) {
            Schema::table('branches', function (Blueprint $table) {
                $table->dropColumn('image');
            });
        }
    }
};
