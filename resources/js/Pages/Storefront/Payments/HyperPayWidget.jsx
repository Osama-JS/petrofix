import { useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { useI18n } from '@/lib/i18n';

export default function HyperPayWidget({ order, widgetScriptUrl, shopperResultUrl, brand }) {
    const { t, locale } = useI18n();

    useEffect(() => {
        window.wpwlOptions = {
            locale,
            style: 'plain',
        };
        const script = document.createElement('script');
        script.src = widgetScriptUrl;
        script.async = true;
        document.body.appendChild(script);
        return () => {
            if (script.parentNode) {
                script.parentNode.removeChild(script);
            }
        };
    }, [widgetScriptUrl, locale]);

    const brands =
        brand === 'apple_pay'
            ? 'APPLEPAY'
            : brand === 'visa_master'
                ? 'VISA MASTER'
                : 'MADA';

    const brandTitle =
        brand === 'apple_pay'
            ? 'Apple Pay'
            : brand === 'visa_master'
                ? t('بطاقة ائتمانية (Visa / Mastercard)', 'Credit Card (Visa / Mastercard)')
                : t('بطاقة مدى (Mada)', 'Mada Card');

    return (
        <StorefrontLayout>
            <Head title={t(`إتمام الدفع — ${brandTitle}`, `Complete Payment — ${brandTitle}`)} />
            <div className="mx-auto max-w-lg px-4 py-12">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-sm space-y-5">
                    <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4">
                        <div>
                            <h1 className="text-lg font-bold">{brandTitle}</h1>
                            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                {t('الطلب:', 'Order:')}{' '}
                                <span className="font-mono font-bold">{order.order_number}</span> •{' '}
                                {t('المبلغ:', 'Amount:')}{' '}
                                <strong>{order.total} {order.currency}</strong>
                            </p>
                        </div>
                        <Lock className="h-5 w-5 text-[var(--color-primary)]" />
                    </div>

                    <div dir="ltr">
                        <form action={shopperResultUrl} className="paymentWidgets" data-brands={brands} />
                    </div>

                    <div className="pt-3 border-t border-[var(--color-border)] text-center">
                        <Link href={route('customer.orders.show', order.id)} className="text-xs font-semibold text-[var(--color-text-muted)] hover:underline">
                            {t('العودة لتفاصيل الطلب', 'Back to Order Details')}
                        </Link>
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
