<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('gateway', 30)->index(); // hyperpay, tamara, tabby, cod
            $table->string('mode', 20)->default('sandbox'); // sandbox, live
            $table->string('external_id', 180)->nullable()->index();
            $table->string('checkout_id', 180)->nullable()->index();
            $table->decimal('amount', 12, 2);
            $table->string('currency', 10)->default('SAR');
            $table->string('status', 30)->default('pending')->index();
            $table->json('request_payload')->nullable();
            $table->json('response_payload')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->index(['order_id', 'gateway', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_transactions');
    }
};
