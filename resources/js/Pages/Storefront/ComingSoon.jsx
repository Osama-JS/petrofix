import { Head, useForm } from '@inertiajs/react';
import { Clock, Mail } from 'lucide-react';
import FlashToaster from '@/Components/UI/FlashToaster';
import Button from '@/Components/UI/Button';
import LanguageSwitcher from '@/Components/UI/LanguageSwitcher';
import { useI18n } from '@/lib/i18n';

export default function ComingSoon({ title, message, launch_date, storeSettings }) {
    const { t } = useI18n();
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/coming-soon/subscribe', {
            onSuccess: () => reset(),
        });
    };

    const pageTitle = title || t('قريباً', 'Coming Soon');

    return (
        <>
            <Head title={pageTitle} />
            <FlashToaster />
            <div className="relative min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex items-center justify-center p-6">
                <div className="absolute top-4 end-4">
                    <LanguageSwitcher />
                </div>
                <div className="max-w-lg w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-sm">
                    {storeSettings?.store_logo ? (
                        <img
                            src={`/storage/${storeSettings.store_logo}`}
                            alt={storeSettings.store_name}
                            style={{
                                width: `${storeSettings.logo_width || 140}px`,
                                height: `${storeSettings.logo_height || 44}px`,
                            }}
                            className="mx-auto mb-6 object-contain"
                        />
                    ) : (
                        <div className="mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                            <Clock className="h-7 w-7" />
                        </div>
                    )}

                    <h1 className="text-2xl font-bold mb-3">{pageTitle}</h1>
                    <p className="text-sm text-[var(--color-text-muted)] leading-relaxed mb-6">
                        {message || t('نعمل حالياً على تجهيز المتجر. ترقبوا الإطلاق قريباً!', 'We are getting our store ready. Stay tuned for our upcoming launch!')}
                    </p>

                    {launch_date && (
                        <div className="mb-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-3 px-4 text-sm font-semibold">
                            {t('موعد الإطلاق المتوقع:', 'Expected Launch Date:')}{' '}
                            <span className="text-[var(--color-primary)]">{launch_date}</span>
                        </div>
                    )}

                    <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <Mail className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                            <input
                                type="email"
                                required
                                dir="ltr"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder={t('أدخل بريدك الإلكتروني لإشعارك عند الافتتاح', 'Enter your email to get notified at launch')}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-2.5 ps-9 pe-3 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>
                        <Button type="submit" loading={processing}>
                            {t('أبلغني عند الإطلاق', 'Notify Me')}
                        </Button>
                    </form>
                    {errors.email && (
                        <p className="mt-2 text-xs text-[var(--color-danger)] text-start">{errors.email}</p>
                    )}
                </div>
            </div>
        </>
    );
}
