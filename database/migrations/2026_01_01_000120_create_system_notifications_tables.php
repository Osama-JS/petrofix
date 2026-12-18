<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('batch_key', 64)->nullable()->index();
            $table->string('category', 40)->default('system')->index();
            $table->string('event_key', 60)->nullable()->index();
            $table->string('title_ar', 200);
            $table->string('title_en', 200)->nullable();
            $table->text('body_ar');
            $table->text('body_en')->nullable();
            $table->string('action_url', 500)->nullable();
            $table->boolean('send_browser')->default(true);
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at', 'created_at']);
        });

        Schema::create('notification_routing_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('event_key', 60);
            $table->boolean('in_app_enabled')->default(true);
            $table->boolean('browser_enabled')->default(true);
            $table->timestamps();

            $table->unique(['user_id', 'event_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_routing_rules');
        Schema::dropIfExists('user_notifications');
    }
};
