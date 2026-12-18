import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { Toaster, toast } from 'sonner';
import { useI18n } from '@/lib/i18n';
import { useThemeMode } from '@/lib/themeMode';

export default function FlashToaster() {
    const { flash } = usePage().props;
    const { dir, isRtl, isEn } = useI18n();
    const { isDark } = useThemeMode();

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
        if (flash?.warning) toast.warning(flash.warning);
        if (flash?.info) toast.info(flash.info);
    }, [flash]);

    return (
        <Toaster
            position={isRtl ? 'top-left' : 'top-right'}
            dir={dir}
            theme={isDark ? 'dark' : 'light'}
            richColors
            closeButton
            toastOptions={{
                style: {
                    fontFamily: isEn
                        ? "'Plus Jakarta Sans', 'Tajawal', sans-serif"
                        : "'Tajawal', sans-serif",
                },
            }}
        />
    );
}
