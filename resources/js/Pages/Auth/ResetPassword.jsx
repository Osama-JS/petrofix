import { Head, Link, useForm } from '@inertiajs/react';
import { Lock, ShieldCheck } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

export default function ResetPassword({ email = '', devOtpHint = null }) {
    const { t } = useI18n();
    const { data, setData, post, processing, errors } = useForm({
        email,
        code: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.update'));
    };

    return (
        <StorefrontLayout>
            <Head title={t('إعادة تعيين كلمة المرور', 'Reset Password')} />
            <div className="mx-auto max-w-md px-4 py-14">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 space-y-5">
                    <div className="text-center space-y-2">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                            <Lock className="h-6 w-6" />
                        </div>
                        <h1 className="text-lg font-extrabold">{t('إعادة تعيين كلمة المرور', 'Set New Password')}</h1>
                        <p className="text-xs text-[var(--color-text-muted)]">
                            {t('أدخل رمز التحقق (OTP) المرسل إلى بريدك ثم اختر كلمة مرور جديدة.', 'Enter the 6-digit OTP sent to your email and choose a new password.')}
                        </p>
                    </div>

                    {devOtpHint && (
                        <div className="rounded-xl border border-[var(--color-warning)] bg-[var(--color-bg)] p-3 text-center text-xs">
                            <p className="font-bold text-[var(--color-warning)]">{t('وضع التطوير (SMTP غير مفعّل): رمز التحقق هو', 'Dev Mode (SMTP off): Reset OTP is')}</p>
                            <p className="mt-1 font-mono text-lg font-extrabold tracking-widest text-[var(--color-text)]">{devOtpHint}</p>
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('البريد الإلكتروني', 'Email Address')}</label>
                            <input
                                type="email"
                                dir="ltr"
                                required
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm text-start"
                            />
                            {errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.email}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('رمز التحقق (6 أرقام)', '6-Digit OTP Code')}</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                dir="ltr"
                                required
                                placeholder="000000"
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-center font-mono text-xl font-extrabold tracking-[0.35em]"
                            />
                            {errors.code && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.code}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('كلمة المرور الجديدة', 'New Password')}</label>
                            <input
                                type="password"
                                dir="ltr"
                                required
                                minLength={8}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm text-start"
                            />
                            {errors.password && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.password}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('تأكيد كلمة المرور الجديدة', 'Confirm New Password')}</label>
                            <input
                                type="password"
                                dir="ltr"
                                required
                                minLength={8}
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm text-start"
                            />
                        </div>

                        <Button type="submit" loading={processing} className="w-full py-3">
                            <ShieldCheck className="h-4 w-4" />
                            {t('حفظ كلمة المرور الجديدة', 'Save New Password')}
                        </Button>
                    </form>

                    <div className="text-center border-t border-[var(--color-border)] pt-4 text-xs">
                        <Link href={route('login')} className="font-bold text-[var(--color-primary)] hover:underline">
                            {t('العودة لتسجيل الدخول', 'Back to Login')}
                        </Link>
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
