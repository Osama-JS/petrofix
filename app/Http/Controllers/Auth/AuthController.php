<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Auth\EmailOtpService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly EmailOtpService $otpService
    ) {
    }

    public function showLogin(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'البريد الإلكتروني مطلوب.',
            'email.email' => 'يرجى إدخال بريد إلكتروني صحيح.',
            'password.required' => 'كلمة المرور مطلوبة.',
        ]);

        $throttleKey = Str::transliterate(Str::lower($credentials['email']) . '|' . $request->ip());
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return back()->withErrors([
                'email' => "تم تجاوز الحد المسموح لمحاولات الدخول. يرجى المحاولة بعد {$seconds} ثانية.",
            ])->onlyInput('email');
        }

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            RateLimiter::hit($throttleKey, 60);

            return back()->withErrors([
                'email' => 'بيانات الدخول غير صحيحة.',
            ])->onlyInput('email');
        }

        RateLimiter::clear($throttleKey);

        $user = $request->user();
        if (! $user->is_active) {
            Auth::logout();
            return back()->withErrors([
                'email' => 'هذا الحساب معطّل حالياً، يرجى التواصل مع الإدارة.',
            ]);
        }

        // If Email OTP verification is enabled and customer hasn't verified email yet
        if (! $user->isAdmin() && ! $user->email_verified_at && (bool) $this->settings->get('auth_require_email_otp', false)) {
            Auth::logout();
            $issued = $this->otpService->issue($user->email, EmailOtpService::PURPOSE_REGISTER, $user);
            $request->session()->put('pending_otp_email', $user->email);

            return redirect()
                ->route('otp.verify.show')
                ->with('info', 'يرجى تأكيد بريدك الإلكتروني عبر رمز OTP المرسل إليك لإكمال تسجيل الدخول.')
                ->with('dev_otp_hint', $issued['dev_code']);
        }

        $request->session()->regenerate();
        $user->forceFill(['last_login_at' => now()])->save();

        if ($user->isAdmin()) {
            return redirect()->intended(route('admin.dashboard'))->with('success', 'مرحباً بك في لوحة التحكم.');
        }

        return redirect()->intended(route('customer.dashboard'))->with('success', 'تم تسجيل الدخول بنجاح.');
    }

    public function showRegister(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ], [
            'name.required' => 'الاسم الكامل مطلوب.',
            'email.required' => 'البريد الإلكتروني مطلوب.',
            'email.unique' => 'هذا البريد الإلكتروني مسجل مسبقاً.',
            'password.required' => 'كلمة المرور مطلوبة.',
            'password.confirmed' => 'تأكيد كلمة المرور غير متطابق.',
            'password.min' => 'يجب أن تكون كلمة المرور 8 أحرف على الأقل.',
        ]);

        $requireOtp = (bool) $this->settings->get('auth_require_email_otp', false);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => UserRole::Customer,
            'is_active' => true,
            'email_verified_at' => $requireOtp ? null : now(),
            'last_login_at' => now(),
        ]);

        if ($requireOtp) {
            $issued = $this->otpService->issue($user->email, EmailOtpService::PURPOSE_REGISTER, $user);
            $request->session()->put('pending_otp_email', $user->email);

            return redirect()
                ->route('otp.verify.show')
                ->with('success', 'تم إنشاء حسابك! أرسلنا رمز تحقق (OTP) من 6 أرقام إلى بريدك الإلكتروني لتفعيل الحساب.')
                ->with('dev_otp_hint', $issued['dev_code']);
        }

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('customer.dashboard')->with('success', 'تم إنشاء حسابك بنجاح، أهلاً بك!');
    }

    public function showVerifyOtp(Request $request): Response|RedirectResponse
    {
        $email = (string) ($request->session()->get('pending_otp_email') ?: $request->query('email', ''));
        if ($email === '') {
            return redirect()->route('login');
        }

        return Inertia::render('Auth/VerifyOtp', [
            'email' => $email,
            'devOtpHint' => $request->session()->get('dev_otp_hint'),
        ]);
    }

    public function verifyOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'digits:6'],
        ], [
            'code.required' => 'يرجى إدخال رمز التحقق المكوّن من 6 أرقام.',
            'code.digits' => 'رمز التحقق يجب أن يتكون من 6 أرقام بالضبط.',
        ]);

        $res = $this->otpService->verify($validated['email'], EmailOtpService::PURPOSE_REGISTER, $validated['code']);
        if (! $res['valid']) {
            return back()->withErrors(['code' => $res['message']]);
        }

        $user = User::where('email', strtolower(trim($validated['email'])))->first();
        if (! $user) {
            return redirect()->route('register')->with('error', 'لم يتم العثور على الحساب.');
        }

        $user->forceFill([
            'email_verified_at' => now(),
            'last_login_at' => now(),
        ])->save();

        $request->session()->forget(['pending_otp_email', 'dev_otp_hint']);
        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('customer.dashboard')->with('success', 'تم تأكيد بريدك الإلكتروني وتفعيل حسابك بنجاح!');
    }

    public function resendOtp(Request $request): RedirectResponse
    {
        $email = (string) ($request->input('email') ?: $request->session()->get('pending_otp_email', ''));
        if ($email === '') {
            return redirect()->route('login');
        }

        $user = User::where('email', strtolower(trim($email)))->first();
        if ($user && ! $user->email_verified_at) {
            $issued = $this->otpService->issue($user->email, EmailOtpService::PURPOSE_REGISTER, $user);
            return back()
                ->with('success', 'تم إعادة إرسال رمز التحقق (OTP) إلى بريدك الإلكتروني.')
                ->with('dev_otp_hint', $issued['dev_code']);
        }

        return back()->with('info', 'تم إرسال الرمز إن كان الحساب غير مفعّل.');
    }

    public function showForgotPassword(): Response
    {
        return Inertia::render('Auth/ForgotPassword');
    }

    public function sendPasswordResetOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:190'],
        ], [
            'email.required' => 'يرجى إدخال البريد الإلكتروني.',
            'email.email' => 'صيغة البريد الإلكتروني غير صحيحة.',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();
        $devHint = null;

        if ($user) {
            $issued = $this->otpService->issue($user->email, EmailOtpService::PURPOSE_PASSWORD_RESET, $user);
            $devHint = $issued['dev_code'];
        }

        return redirect()
            ->route('password.reset', ['email' => $email])
            ->with('success', 'إذا كان البريد الإلكتروني مسجلاً لدينا، فقد أرسلنا رمز تحقق (OTP) لإعادة تعيين كلمة المرور.')
            ->with('dev_otp_hint', $devHint);
    }

    public function showResetPassword(Request $request): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'email' => (string) $request->query('email', ''),
            'devOtpHint' => $request->session()->get('dev_otp_hint'),
        ]);
    }

    public function resetPasswordWithOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:190'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ], [
            'code.required' => 'رمز التحقق مطلوب.',
            'code.digits' => 'رمز التحقق يجب أن يكون 6 أرقام.',
            'password.confirmed' => 'تأكيد كلمة المرور غير متطابق.',
            'password.min' => 'كلمة المرور يجب أن لا تقل عن 8 أحرف.',
        ]);

        $res = $this->otpService->verify($validated['email'], EmailOtpService::PURPOSE_PASSWORD_RESET, $validated['code']);
        if (! $res['valid']) {
            return back()->withErrors(['code' => $res['message']]);
        }

        $user = User::where('email', strtolower(trim($validated['email'])))->first();
        if (! $user) {
            return back()->withErrors(['email' => 'لم يتم العثور على الحساب.']);
        }

        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        return redirect()->route('login')->with('success', 'تم إعادة تعيين كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمتك الجديدة.');
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home')->with('info', 'تم تسجيل الخروج بنجاح.');
    }

    public function quickLogin(Request $request, string $role): RedirectResponse
    {
        abort_unless(app()->environment('local', 'testing') && (bool) env('ALLOW_DEV_QUICK_LOGIN', false), 404);
        abort_unless(in_array($role, ['admin', 'customer'], true), 404);

        if ($role === 'admin') {
            $user = User::firstOrCreate(
                ['email' => 'admin@store-s.test'],
                [
                    'name' => 'مدير المتجر',
                    'phone' => '0500000000',
                    'password' => Hash::make('Admin@12345'),
                    'role' => UserRole::SuperAdmin,
                    'is_active' => true,
                    'email_verified_at' => now(),
                ]
            );
        } else {
            $user = User::firstOrCreate(
                ['email' => 'customer@store-s.test'],
                [
                    'name' => 'عميل تجريبي',
                    'phone' => '0555555555',
                    'password' => Hash::make('Customer@12345'),
                    'role' => UserRole::Customer,
                    'is_active' => true,
                    'email_verified_at' => now(),
                ]
            );
        }

        Auth::login($user, true);
        $request->session()->regenerate();
        $user->forceFill(['last_login_at' => now()])->save();

        return $role === 'admin'
            ? redirect()->route('admin.dashboard')->with('success', 'تم الدخول السريع بحساب المدير (وضع التطوير).')
            : redirect()->route('customer.dashboard')->with('success', 'تم الدخول السريع بحساب العميل (وضع التطوير).');
    }
}
