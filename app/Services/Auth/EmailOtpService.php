<?php

namespace App\Services\Auth;

use App\Mail\SystemNotificationMail;
use App\Models\EmailOtp;
use App\Models\User;
use App\Services\Mail\DynamicMailConfigurator;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class EmailOtpService
{
    public const PURPOSE_REGISTER = 'register_verify';
    public const PURPOSE_PASSWORD_RESET = 'password_reset';

    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly DynamicMailConfigurator $mailConfigurator
    ) {
    }

    /**
     * Issue a fresh 6-digit OTP, store its hash, and dispatch via SMTP email.
     *
     * @return array{sent: bool, expires_in: int, dev_code: ?string}
     */
    public function issue(string $email, string $purpose, ?User $user = null): array
    {
        $normalizedEmail = strtolower(trim($email));
        $expiryMinutes = max(2, min(60, (int) $this->settings->get('auth_otp_expiry_minutes', 10)));
        $code = (string) random_int(100000, 999999);

        // Invalidate previous unverified OTPs for same email & purpose
        EmailOtp::where('email', $normalizedEmail)
            ->where('purpose', $purpose)
            ->whereNull('verified_at')
            ->delete();

        EmailOtp::create([
            'user_id' => $user?->id,
            'email' => $normalizedEmail,
            'purpose' => $purpose,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes($expiryMinutes),
        ]);

        $storeName = (string) $this->settings->get('store_name', 'أويل برو | OilPro');
        $isReset = $purpose === self::PURPOSE_PASSWORD_RESET;

        $subject = $isReset
            ? "رمز إعادة تعيين كلمة المرور — {$storeName}"
            : "رمز تأكيد حسابك — {$storeName}";
        $title = $isReset
            ? 'إعادة تعيين كلمة المرور'
            : 'تأكيد البريد الإلكتروني';
        $body = $isReset
            ? "رمز التحقق لإعادة تعيين كلمة المرور الخاصة بحسابك هو:\n\n{$code}\n\nصالح لمدة {$expiryMinutes} دقائق فقط. إذا لم تطلب ذلك، يرجى تجاهل هذه الرسالة."
            : "مرحباً بك في {$storeName}! رمز التحقق لتفعيل حسابك هو:\n\n{$code}\n\nصالح لمدة {$expiryMinutes} دقائق فقط. لا تشارك هذا الرمز مع أي شخص.";

        $sent = false;
        try {
            if ($this->mailConfigurator->apply()) {
                Mail::to($normalizedEmail)->send(new SystemNotificationMail(
                    subjectText: $subject,
                    titleText: $title,
                    bodyText: $body,
                    actionUrl: $isReset ? route('password.reset', ['email' => $normalizedEmail]) : route('otp.verify.show'),
                    storeName: $storeName,
                ));
                $sent = true;
            } else {
                Log::info("EmailOtpService [{$purpose}] for {$normalizedEmail} (SMTP not configured)", ['code' => $code]);
            }
        } catch (Throwable $e) {
            Log::error('EmailOtpService send failed', [
                'email' => $normalizedEmail,
                'purpose' => $purpose,
                'error' => $e->getMessage(),
            ]);
        }

        return [
            'sent' => $sent,
            'expires_in' => $expiryMinutes,
            'dev_code' => app()->environment('local', 'testing') && ! $sent ? $code : null,
        ];
    }

    /**
     * Verify a 6-digit OTP code with max 5 attempts protection.
     *
     * @return array{valid: bool, message: string, otp: ?EmailOtp}
     */
    public function verify(string $email, string $purpose, string $code): array
    {
        $normalizedEmail = strtolower(trim($email));
        $otp = EmailOtp::where('email', $normalizedEmail)
            ->where('purpose', $purpose)
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (! $otp) {
            return ['valid' => false, 'message' => 'لا يوجد رمز تحقق نشط لهذا البريد الإلكتروني. يرجى طلب رمز جديد.', 'otp' => null];
        }

        if ($otp->expires_at->isPast()) {
            return ['valid' => false, 'message' => 'انتهت صلاحية رمز التحقق. يرجى طلب رمز جديد.', 'otp' => null];
        }

        if ($otp->attempts >= 5) {
            return ['valid' => false, 'message' => 'تم تجاوز الحد الأقصى لمحاولات إدخال الرمز. يرجى طلب رمز جديد.', 'otp' => null];
        }

        if (! Hash::check(trim($code), $otp->code_hash)) {
            $otp->increment('attempts');
            return ['valid' => false, 'message' => 'رمز التحقق غير صحيح، يرجى التأكد والمحاولة مجدداً.', 'otp' => null];
        }

        $otp->update(['verified_at' => now()]);

        return ['valid' => true, 'message' => 'تم التحقق بنجاح.', 'otp' => $otp];
    }
}
