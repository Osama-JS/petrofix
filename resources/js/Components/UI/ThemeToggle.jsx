import { Moon, Sun } from 'lucide-react';
import { useThemeMode } from '@/lib/themeMode';
import { useI18n } from '@/lib/i18n';

export default function ThemeToggle({ variant = 'icon', className = '' }) {
    const { isDark, toggleTheme } = useThemeMode();
    const { t } = useI18n();

    const label = isDark
        ? t('التبديل للوضع النهاري', 'Switch to Light Mode')
        : t('التبديل للوضع الليلي', 'Switch to Dark Mode');

    if (variant === 'pill') {
        return (
            <button
                type="button"
                onClick={toggleTheme}
                aria-label={label}
                title={label}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer ${className}`}
            >
                {isDark ? <Sun className="h-4 w-4 text-[var(--color-accent)]" /> : <Moon className="h-4 w-4" />}
                <span>{isDark ? t('الوضع النهاري', 'Light Mode') : t('الوضع الليلي', 'Dark Mode')}</span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={label}
            title={label}
            className={`inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2 text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer ${className}`}
        >
            {isDark ? <Sun className="h-4 w-4 text-[var(--color-accent)]" /> : <Moon className="h-4 w-4" />}
        </button>
    );
}
