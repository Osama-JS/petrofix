<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ContactMessage;
use App\Models\EmailOtp;
use App\Models\User;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProductionCompletionTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_email_otp_verification_and_password_reset_work(): void
    {
        $settings = app(StoreSettingsService::class);
        $settings->set('auth_require_email_otp', true, 'mail', 'boolean');

        // 1. Register -> redirected to OTP verification page (not logged in yet)
        $response = $this->post(route('register.store'), [
            'name' => 'أحمد العتيبي',
            'email' => 'ahmed.otp@example.com',
            'phone' => '0551122334',
            'password' => 'SecretPass123!',
            'password_confirmation' => 'SecretPass123!',
        ]);

        $response->assertRedirect(route('otp.verify.show'));
        $this->assertGuest();

        $user = User::where('email', 'ahmed.otp@example.com')->firstOrFail();
        $this->assertNull($user->email_verified_at);

        // Extract dev OTP hint from session and verify
        $otpCode = session('dev_otp_hint');
        $this->assertNotEmpty($otpCode);

        $this->post(route('otp.verify.submit'), [
            'email' => 'ahmed.otp@example.com',
            'code' => $otpCode,
        ])->assertRedirect(route('customer.dashboard'));

        $this->assertAuthenticatedAs($user->fresh());
        $this->assertNotNull($user->fresh()->email_verified_at);

        // 2. Logout and test Forgot + Reset Password via Email OTP
        $this->post(route('logout'));
        $this->assertGuest();

        $this->post(route('password.email'), [
            'email' => 'ahmed.otp@example.com',
        ])->assertRedirect(route('password.reset', ['email' => 'ahmed.otp@example.com']));

        $resetCode = session('dev_otp_hint');
        $this->assertNotEmpty($resetCode);

        $this->post(route('password.update'), [
            'email' => 'ahmed.otp@example.com',
            'code' => $resetCode,
            'password' => 'NewSecretPass999!',
            'password_confirmation' => 'NewSecretPass999!',
        ])->assertRedirect(route('login'));

        $this->assertTrue(Hash::check('NewSecretPass999!', $user->fresh()->password));
    }

    public function test_saudi_legal_pages_contact_form_and_admin_messages_inbox_work(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::SuperAdmin,
            'is_active' => true,
        ]);

        // Public legal & contact pages render cleanly
        $this->get(route('policy.return'))->assertOk();
        $this->get(route('policy.privacy'))->assertOk();
        $this->get(route('policy.terms'))->assertOk();
        $this->get(route('contact.index'))->assertOk();

        // Submit contact inquiry
        $this->post(route('contact.store'), [
            'name' => 'سارة القحطاني',
            'email' => 'sara@example.com',
            'phone' => '0559988776',
            'subject' => 'استفسار عن زيت 5W-30',
            'message' => 'السلام عليكم، هل يتوفر زيت موبيل 1 بعبوة 4 لتر؟',
        ])->assertRedirect();

        $msg = ContactMessage::where('email', 'sara@example.com')->firstOrFail();
        $this->assertSame('new', $msg->status);

        // Admin views inbox and replies
        $this->actingAs($admin)
            ->get(route('admin.messages.index'))
            ->assertOk();

        $this->actingAs($admin)
            ->post(route('admin.messages.reply', $msg->id), [
                'admin_reply' => 'وعليكم السلام، نعم متوفر لدينا مع توصيل سريع.',
                'status' => 'replied',
            ])
            ->assertRedirect();

        $msg->refresh();
        $this->assertSame('replied', $msg->status);
        $this->assertSame($admin->id, $msg->replied_by);
    }
}
