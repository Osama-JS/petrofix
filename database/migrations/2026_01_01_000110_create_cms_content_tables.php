<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_services', function (Blueprint $table) {
            $table->id();
            $table->string('icon', 40)->default('droplets');
            $table->string('title_ar', 180);
            $table->string('title_en', 180)->nullable();
            $table->text('description_ar');
            $table->text('description_en')->nullable();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->string('question_ar', 255);
            $table->string('question_en', 255)->nullable();
            $table->text('answer_ar');
            $table->text('answer_en')->nullable();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('trust_pillars', function (Blueprint $table) {
            $table->id();
            $table->string('icon', 40)->default('shield');
            $table->string('title_ar', 180);
            $table->string('title_en', 180)->nullable();
            $table->text('description_ar');
            $table->text('description_en')->nullable();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('trust_pillars');
        Schema::dropIfExists('faqs');
        Schema::dropIfExists('store_services');
    }
};
