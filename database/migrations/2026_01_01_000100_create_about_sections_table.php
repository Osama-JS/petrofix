<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('about_sections', function (Blueprint $table) {
            $table->id();
            $table->string('title_ar', 200);
            $table->string('title_en', 200)->nullable();
            $table->string('subtitle_ar', 255)->nullable();
            $table->string('subtitle_en', 255)->nullable();
            $table->text('content_ar');
            $table->text('content_en')->nullable();
            $table->string('image_path', 255)->nullable();
            $table->string('image_position', 20)->default('end'); // start, end, top
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('about_sections');
    }
};
