import { usePage } from '@inertiajs/react';

/**
 * Official New Saudi Riyal Symbol (SAMA 2025) vector glyph.
 * Scales seamlessly to current font size & inherits text color via currentColor.
 */
export function SaudiRiyalIcon({ className = 'inline-block h-[1em] w-auto align-[-0.12em]' }) {
    return (
        <svg
            viewBox="0 0 1124.14 1256.39"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="SAR"
            className={className}
        >
            <path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z" />
            <path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z" />
        </svg>
    );
}

export default function CurrencySymbol({ className = '', settingsOverride = null }) {
    const pageSettings = usePage().props?.storeSettings;
    const settings = settingsOverride || pageSettings || {};
    const code = (settings.currency_code || 'SAR').toUpperCase();
    const displayMode = settings.currency_display_mode || (code === 'SAR' ? 'sar_new_symbol' : 'symbol');

    if (displayMode === 'sar_new_symbol' && code === 'SAR') {
        return <SaudiRiyalIcon className={`inline-block h-[1em] w-auto align-[-0.12em] ${className}`} />;
    }

    if (displayMode === 'code') {
        return <span className={className}>{code}</span>;
    }

    return <span className={className}>{settings.currency_symbol || code}</span>;
}

export function Price({ amount, className = '', symbolClassName = '', settingsOverride = null }) {
    const pageSettings = usePage().props?.storeSettings;
    const settings = settingsOverride || pageSettings || {};
    const position = settings.currency_position || 'after';
    const formatted = amount !== null && amount !== undefined ? amount : 0;

    return (
        <span className={`inline-flex items-baseline gap-1 tabular-nums ${className}`}>
            {position === 'before' && <CurrencySymbol className={symbolClassName} settingsOverride={settingsOverride} />}
            <span>{formatted}</span>
            {position !== 'before' && <CurrencySymbol className={symbolClassName} settingsOverride={settingsOverride} />}
        </span>
    );
}
