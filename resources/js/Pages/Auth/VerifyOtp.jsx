import { Head, Link, router, useForm } from '@inertiajs/react';
import { MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

export default function VerifyOtp({ email, devOtpHint = null }) {
    const { t } = useI18n();
    const { data, setData, post, processing, errors } = useForm({
        email: email || '',
        code: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('otp.verify.submit'));
    };

    const resend = () => {
        router.post(route('otp.verify.resend'), { email: data.email }, { preserveScroll: true });
    };

    return (
        <StorefrontLayout>
            <Head title={t('تأكيد البريد الإلكتروني (OTP)', 'Verify Email (OTP)')} />
            <div className="mx-auto max-w-md px-4 py-14">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 space-y-5">
                    <div className="text-center space-y-2">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                            <MailCheck className="h-6 w-6" />
                        </div>
                        <h1 className="text-lg font-extrabold">{t('تأكيد حسابك عبر رمز التحقق (OTP)', 'Verify Your Account via OTP')}</h1>
                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                            {t('أدخل الرمز المكوّن من 6 أرقام الذي أرسلناه إلى البريد الإلكتروني:', 'Enter the 6-digit verification code sent to:')}
                            <br />
                            <strong dir="ltr" className="text-[var(--color-text)] font-mono">{data.email}</strong>
                        </p>
                    </div>

                    {devOtpHint && (
                        <div className="rounded-xl border border-[var(--color-warning)] bg-[var(--color-bg)] p-3 text-center text-xs">
                            <p className="font-bold text-[var(--color-warning)]">{t('وضع التطوير (SMTP غير مفعّل): رمز التحقق هو', 'Dev Mode (SMTP off): Your OTP is')}</p>
                            <p className="mt-1 font-mono text-lg font-extrabold tracking-widest text-[var(--color-text)]">{devOtpHint}</p>
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('رمز التحقق (6 أرقام)', '6-Digit Verification Code')}</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                dir="ltr"
                                required
                                autoFocus
                                placeholder="000000"
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.4em] focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.code && <p className="mt-1.5 text-xs text-[var(--color-danger)]">{errors.code}</p>}
                        </div>

                        <Button type="submit" loading={processing} className="w-full py-3">
                            <ShieldCheck className="h-4 w-4" />
                            {t('تأكيد وتفعيل الحساب', 'Verify & Activate Account')}
                        </Button>
                    </form>

                    <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-4 text-xs">
                        <button
                            type="button"
                            onClick={resend}
                            className="inline-flex items-center gap-1.5 font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {t('إعادة إرسال الرمز', 'Resend Code')}
                        </button>
                        <Link href={route('login')} className="text-[var(--color-text-muted)] hover:text-[var(--color-primary)]">
                            {t('العودة لتسجيل الدخول', 'Back to Login')}
                        </Link>
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
