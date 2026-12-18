import { Languages } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export default function LanguageSwitcher({ variant = 'compact', className = '' }) {
    const { locale, switchLocale, t } = useI18n();
    const nextLocale = locale === 'ar' ? 'en' : 'ar';

    if (variant === 'segmented') {
        return (
            <div
                className={`inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-0.5 ${className}`}
                role="group"
                aria-label={t('تبديل اللغة', 'Switch Language')}
            >
                <button
                    type="button"
                    onClick={() => switchLocale('ar')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        locale === 'ar'
                            ? 'bg-[var(--color-primary)] text-white'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                >
                    عربي
                </button>
                <button
                    type="button"
                    onClick={() => switchLocale('en')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        locale === 'en'
                            ? 'bg-[var(--color-primary)] text-white'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                >
                    EN
                </button>
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={() => switchLocale(nextLocale)}
            title={t('التبديل إلى الإنجليزية', 'Switch to Arabic')}
            className={`inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] ${className}`}
        >
            <Languages className="h-4 w-4 text-[var(--color-primary)]" />
            <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
        </button>
    );
}
