<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('admin_activity_logs')) {
            Schema::create('admin_activity_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('method', 10)->index();
                $table->string('module', 60)->index();
                $table->string('route_name', 120)->nullable()->index();
                $table->string('action_ar', 220);
                $table->string('action_en', 220)->nullable();
                $table->string('url', 500);
                $table->string('ip_address', 45)->nullable();
                $table->string('user_agent', 500)->nullable();
                $table->json('payload_json')->nullable();
                $table->unsignedSmallInteger('status_code')->default(200);
                $table->timestamps();

                $table->index(['created_at', 'module']);
            });
        }

        if (! Schema::hasTable('bank_transfers')) {
            Schema::create('bank_transfers', function (Blueprint $table) {
                $table->id();
                $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('sender_name', 150);
                $table->string('bank_name', 150)->nullable();
                $table->string('reference_number', 120)->index();
                $table->decimal('amount', 12, 2);
                $table->string('receipt_path', 500);
                $table->text('customer_notes')->nullable();
                $table->string('status', 30)->default('pending')->index(); // pending, approved, rejected
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->text('admin_notes')->nullable();
                $table->timestamps();
            });
        }

        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'paid_at')) {
                $table->timestamp('paid_at')->nullable()->after('payment_status');
            }
            if (! Schema::hasColumn('orders', 'cod_collected_amount')) {
                $table->decimal('cod_collected_amount', 12, 2)->nullable()->after('paid_at');
            }
            if (! Schema::hasColumn('orders', 'cod_receipt_path')) {
                $table->string('cod_receipt_path', 500)->nullable()->after('cod_collected_amount');
            }
            if (! Schema::hasColumn('orders', 'cod_collected_at')) {
                $table->timestamp('cod_collected_at')->nullable()->after('cod_receipt_path');
            }
            if (! Schema::hasColumn('orders', 'cod_collected_by')) {
                $table->foreignId('cod_collected_by')->nullable()->after('cod_collected_at')->constrained('users')->nullOnDelete();
            }
            if (! Schema::hasColumn('orders', 'cod_notes')) {
                $table->text('cod_notes')->nullable()->after('cod_collected_by');
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            foreach (['cod_collected_by'] as $fk) {
                if (Schema::hasColumn('orders', $fk)) {
                    $table->dropConstrainedForeignId($fk);
                }
            }
            foreach (['cod_collected_amount', 'cod_receipt_path', 'cod_collected_at', 'cod_notes'] as $col) {
                if (Schema::hasColumn('orders', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::dropIfExists('bank_transfers');
        Schema::dropIfExists('admin_activity_logs');
    }
};
