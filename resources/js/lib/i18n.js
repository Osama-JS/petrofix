import { router, usePage } from '@inertiajs/react';

export function useI18n() {
    const props = usePage().props || {};
    const locale = props.locale === 'en' ? 'en' : 'ar';
    const isEn = locale === 'en';
    const isRtl = !isEn;
    const dir = isEn ? 'ltr' : 'rtl';

    const t = (ar, en) => (isEn ? (en ?? ar) : ar);

    const switchLocale = (nextLocale) => {
        const target = nextLocale === 'en' ? 'en' : 'ar';
        if (target === locale) return;
        router.post(
            route('locale.switch'),
            { locale: target },
            {
                preserveScroll: true,
                onSuccess: () => {
                    document.documentElement.lang = target;
                    document.documentElement.dir = target === 'en' ? 'ltr' : 'rtl';
                },
            }
        );
    };

    const currency = (storeSettings) => {
        if (isEn) {
            return storeSettings?.commerce?.currency_code || 'SAR';
        }
        return storeSettings?.commerce?.currency_symbol || 'ر.س';
    };

    return { locale, dir, isRtl, isEn, t, switchLocale, currency };
}
