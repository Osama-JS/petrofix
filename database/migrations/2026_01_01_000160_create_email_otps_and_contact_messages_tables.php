<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('email_otps')) {
            Schema::create('email_otps', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
                $table->string('email', 190)->index();
                $table->string('purpose', 40)->index(); // register_verify, password_reset
                $table->string('code_hash', 255);
                $table->unsignedTinyInteger('attempts')->default(0);
                $table->timestamp('expires_at')->index();
                $table->timestamp('verified_at')->nullable();
                $table->timestamps();

                $table->index(['email', 'purpose', 'created_at'], 'idx_email_otps_lookup');
            });
        }

        if (! Schema::hasTable('contact_messages')) {
            Schema::create('contact_messages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('name', 150);
                $table->string('email', 190)->index();
                $table->string('phone', 40)->nullable();
                $table->string('subject', 200);
                $table->text('message');
                $table->string('status', 30)->default('new')->index(); // new, in_progress, replied, closed
                $table->text('admin_reply')->nullable();
                $table->foreignId('replied_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('replied_at')->nullable();
                $table->timestamps();

                $table->index(['status', 'created_at'], 'idx_contact_messages_status_created');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_messages');
        Schema::dropIfExists('email_otps');
    }
};
