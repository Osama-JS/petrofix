import { Head } from '@inertiajs/react';
import { Wrench } from 'lucide-react';
import LanguageSwitcher from '@/Components/UI/LanguageSwitcher';
import { useI18n } from '@/lib/i18n';

export default function Maintenance({ title, message, storeSettings }) {
    const { t } = useI18n();
    const pageTitle = title || t('المتجر تحت الصيانة', 'Under Maintenance');

    return (
        <>
            <Head title={pageTitle} />
            <div className="relative min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex items-center justify-center p-6">
                <div className="absolute top-4 end-4">
                    <LanguageSwitcher />
                </div>
                <div className="max-w-lg w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-sm">
                    <div className="mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                        <Wrench className="h-7 w-7" />
                    </div>
                    <h1 className="text-2xl font-bold mb-3">
                        {title || t('المتجر تحت الصيانة حالياً', 'Store Currently Under Maintenance')}
                    </h1>
                    <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                        {message || t('نقوم بإجراء تحديثات لتحسين تجربتكم. سنعود للعمل خلال وقت قصير.', 'We are performing scheduled updates to improve your experience. We will be back shortly.')}
                    </p>
                    {storeSettings?.contact?.email && (
                        <p className="mt-6 text-xs text-[var(--color-text-muted)]">
                            {t('للتواصل:', 'Contact us:')}{' '}
                            <span dir="ltr" className="font-semibold text-[var(--color-text)]">
                                {storeSettings.contact.email}
                            </span>
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}
