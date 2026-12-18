import { Head, Link, useForm } from '@inertiajs/react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import LanguageSwitcher from '@/Components/UI/LanguageSwitcher';
import { useI18n } from '@/lib/i18n';

export default function Register() {
    const { t } = useI18n();
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register.store'));
    };

    return (
        <StorefrontLayout>
            <Head title={t('إنشاء حساب جديد', 'Create Account')} />
            <div className="mx-auto max-w-md px-4 py-14">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-sm">
                    <div className="flex items-start justify-between gap-3 mb-1">
                        <h1 className="text-xl font-bold text-[var(--color-text)]">{t('إنشاء حساب جديد', 'Create Account')}</h1>
                        <LanguageSwitcher />
                    </div>
                    <p className="text-sm text-[var(--color-text-muted)] mb-6">
                        {t(
                            'سجّل الآن لتتبع طلباتك وحفظ المفضلة والتواصل المباشر مع المتجر.',
                            'Sign up now to track your orders, save favorites, and chat directly with our store.'
                        )}
                    </p>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1.5">{t('الاسم الكامل', 'Full Name')}</label>
                            <input
                                type="text"
                                required
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.name}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1.5">{t('البريد الإلكتروني', 'Email Address')}</label>
                            <input
                                type="email"
                                required
                                dir="ltr"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.email}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1.5">{t('رقم الجوال', 'Mobile Number')}</label>
                            <input
                                type="tel"
                                dir="ltr"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                placeholder="05XXXXXXXX"
                            />
                            {errors.phone && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.phone}</p>}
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

                        <div>
                            <label className="block text-sm font-medium mb-1.5">{t('تأكيد كلمة المرور', 'Confirm Password')}</label>
                            <input
                                type="password"
                                required
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>

                        <Button type="submit" loading={processing} className="w-full">
                            {t('إنشاء الحساب', 'Create Account')}
                        </Button>
                    </form>

                    <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
                        {t('لديك حساب بالفعل؟', 'Already have an account?')}{' '}
                        <Link href={route('login')} className="font-semibold text-[var(--color-primary)] hover:underline">
                            {t('تسجيل الدخول', 'Sign In')}
                        </Link>
                    </p>
                </div>
            </div>
        </StorefrontLayout>
    );
}
