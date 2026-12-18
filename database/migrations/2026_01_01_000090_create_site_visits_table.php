<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('site_visits', function (Blueprint $table) {
            $table->id();
            $table->string('session_id', 100)->index();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('ip_address', 45)->nullable();
            $table->string('path', 255)->index();
            $table->string('page_title', 120)->nullable();
            $table->string('referer_host', 120)->nullable()->index();
            $table->string('device_type', 20)->default('desktop')->index();
            $table->string('browser', 40)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamp('visited_at')->useCurrent()->index();
            $table->timestamps();

            $table->index(['session_id', 'visited_at']);
            $table->index(['user_id', 'visited_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_visits');
    }
};
