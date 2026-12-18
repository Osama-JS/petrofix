import { Head, Link, useForm } from '@inertiajs/react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import LanguageSwitcher from '@/Components/UI/LanguageSwitcher';
import { useI18n } from '@/lib/i18n';

export default function Login() {
    const { t } = useI18n();
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login.store'));
    };

    return (
        <StorefrontLayout>
            <Head title={t('تسجيل الدخول', 'Sign In')} />
            <div className="mx-auto max-w-md px-4 py-14">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-sm">
                    <div className="flex items-start justify-between gap-3 mb-1">
                        <h1 className="text-xl font-bold text-[var(--color-text)]">{t('تسجيل الدخول', 'Sign In')}</h1>
                        <LanguageSwitcher />
                    </div>
                    <p className="text-sm text-[var(--color-text-muted)] mb-6">
                        {t('أهلاً بعودتك! سجل دخولك لمتابعة طلباتك.', 'Welcome back! Sign in to track and manage your orders.')}
                    </p>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1.5">{t('البريد الإلكتروني', 'Email Address')}</label>
                            <input
                                type="email"
                                required
                                dir="ltr"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                placeholder="name@example.com"
                            />
                            {errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.email}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1.5">{t('كلمة المرور', 'Password')}</label>
                            <input
                                type="password"
                                required
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.password && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.password}</p>}
                        </div>

                        <div className="flex items-center justify-between gap-2 text-sm">
                            <label className="flex items-center gap-2 text-[var(--color-text-muted)] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-[var(--color-border)] accent-[var(--color-primary)]"
                                />
                                {t('تذكرني', 'Remember me')}
                            </label>
                            <Link href={route('password.request')} className="text-xs font-bold text-[var(--color-primary)] hover:underline">
                                {t('نسيت كلمة المرور؟', 'Forgot password?')}
                            </Link>
                        </div>

                        <Button type="submit" loading={processing} className="w-full">
                            {t('دخول', 'Sign In')}
                        </Button>
                    </form>

                    <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
                        {t('ليس لديك حساب؟', "Don't have an account?")}{' '}
                        <Link href={route('register')} className="font-semibold text-[var(--color-primary)] hover:underline">
                            {t('إنشاء حساب جديد', 'Create an account')}
                        </Link>
                    </p>
                </div>
            </div>
        </StorefrontLayout>
    );
}
