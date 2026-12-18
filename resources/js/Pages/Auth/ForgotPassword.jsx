import { Head, Link, useForm } from '@inertiajs/react';
import { KeyRound, Mail } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

export default function ForgotPassword() {
    const { t } = useI18n();
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <StorefrontLayout>
            <Head title={t('استعادة كلمة المرور', 'Forgot Password')} />
            <div className="mx-auto max-w-md px-4 py-14">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 space-y-5">
                    <div className="text-center space-y-2">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                            <KeyRound className="h-6 w-6" />
                        </div>
                        <h1 className="text-lg font-extrabold">{t('نسيت كلمة المرور؟', 'Forgot Your Password?')}</h1>
                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                            {t('أدخل بريدك الإلكتروني المسجّل وسنرسل لك رمز تحقق (OTP) لإعادة تعيين كلمة المرور.', 'Enter your registered email address and we will send a 6-digit OTP to reset your password.')}
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('البريد الإلكتروني', 'Email Address')}</label>
                            <input
                                type="email"
                                dir="ltr"
                                required
                                autoFocus
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="name@example.com"
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.email}</p>}
                        </div>

                        <Button type="submit" loading={processing} className="w-full py-3">
                            <Mail className="h-4 w-4" />
                            {t('إرسال رمز الاستعادة (OTP)', 'Send Reset OTP')}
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
