import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, FileText, MapPin, Package, Truck, XCircle } from 'lucide-react';
import CustomerLayout from '@/Layouts/CustomerLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { Price } from '@/Components/UI/CurrencySymbol';
import OrderChatWindow from '@/Components/Chat/OrderChatWindow';
import {
    ORDER_STATUS_META,
    ORDER_TIMELINE_STEPS,
    PAYMENT_STATUS_META,
    getOrderStatusLabel,
    getPaymentMethodLabel,
    getPaymentStatusLabel,
} from '@/lib/orderStatus';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function CustomerOrderShow({ order }) {
    const { storeSettings } = usePage().props;
    const { t, locale, isRtl, currency } = useI18n();
    const cur = currency(storeSettings);
    const BackArrow = isRtl ? ArrowRight : ArrowLeft;
    const { confirm, confirmProps } = useConfirm();

    const st = ORDER_STATUS_META[order.status] || { variant: 'neutral' };
    const pst = PAYMENT_STATUS_META[order.payment_status] || { variant: 'neutral' };
    const currentStepIdx = ORDER_TIMELINE_STEPS.findIndex((s) => s.key === order.status);
    const canCancel = ['pending', 'confirmed'].includes(order.status);

    const handleCancel = () => {
        confirm({
            title: t('إلغاء الطلب', 'Cancel Order'),
            message: t(
                `هل أنت متأكد من رغبتك في إلغاء الطلب رقم ${order.order_number}؟`,
                `Are you sure you want to cancel order #${order.order_number}?`
            ),
            confirmText: t('تأكيد الإلغاء', 'Confirm Cancellation'),
            variant: 'danger',
            onConfirm: () => router.post(route('customer.orders.cancel', order.id), {}, { preserveScroll: true }),
        });
    };

    return (
        <CustomerLayout title={t(`تفاصيل الطلب ${order.order_number}`, `Order Details ${order.order_number}`)}>
            <Head title={t(`الطلب ${order.order_number}`, `Order ${order.order_number}`)} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={route('customer.orders.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-primary)]">
                        <BackArrow className="h-4 w-4" />
                        {t('العودة لطلباتي', 'Back to My Orders')}
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={st.variant}>{getOrderStatusLabel(order.status, locale)}</Badge>
                        <Badge variant={pst.variant}>{getPaymentStatusLabel(order.payment_status, locale)}</Badge>
                        {order.status !== 'cancelled' && (
                            <a
                                href={route('orders.invoice', { order: order.id, download: 1 })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                            >
                                <FileText className="h-3.5 w-3.5" />
                                {t('تحميل الفاتورة الضريبية (PDF)', 'Download Tax Invoice (PDF)')}
                            </a>
                        )}
                        {canCancel && (
                            <Button size="sm" variant="danger" onClick={handleCancel}>
                                <XCircle className="h-4 w-4" />
                                {t('إلغاء الطلب', 'Cancel Order')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Delivery Tracking Link Banner (when available) */}
                {(order.tracking_url || order.tracking_number || order.shipping_company) && (
                    <div className="rounded-xl border-2 border-[var(--color-primary)] bg-[var(--color-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                <Truck className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-sm font-bold">{t('معلومات الشحن والتوصيل', 'Shipping & Delivery Details')}</p>
                                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                    {order.shipping_company && (
                                        <>
                                            {t('شركة التوصيل:', 'Carrier:')}{' '}
                                            <strong className="text-[var(--color-text)]">{order.shipping_company}</strong>
                                        </>
                                    )}
                                    {order.tracking_number && (
                                        <>
                                            {' '}• {t('رقم الشحنة:', 'Tracking #:')}{' '}
                                            <strong className="font-mono text-[var(--color-text)]">{order.tracking_number}</strong>
                                        </>
                                    )}
                                </p>
                            </div>
                        </div>

                        {order.tracking_url && (
                            <a
                                href={order.tracking_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]"
                            >
                                <ExternalLink className="h-4 w-4" />
                                {t('تتبع الشحنة عبر شركة التوصيل', 'Track Shipment with Carrier')}
                            </a>
                        )}
                    </div>
                )}

                {/* Order Status Stepper Timeline */}
                {order.status !== 'cancelled' && order.status !== 'returned' && (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <h2 className="text-sm font-bold mb-5">{t('مراحل تتبع الطلب', 'Order Progress')}</h2>
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                            {ORDER_TIMELINE_STEPS.map((step, idx) => {
                                const completed = idx <= currentStepIdx;
                                return (
                                    <div key={step.key} className="flex flex-col items-center text-center">
                                        <div
                                            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold ${
                                                completed
                                                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                                    : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                                            }`}
                                        >
                                            {completed ? <Check className="h-4 w-4" /> : idx + 1}
                                        </div>
                                        <span className={`mt-2 text-xs font-semibold ${completed ? 'text-[var(--color-text)]' : 'text-[var(--color-text-muted)]'}`}>
                                            {locale === 'en' ? step.labelEn : step.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Items & Invoice */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                        <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-3 mb-3">
                            {t(`المنتجات (${order.items.length})`, `Items (${order.items.length})`)}
                        </h2>
                        <div className="divide-y divide-[var(--color-border)]">
                            {order.items.map((item) => (
                                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {item.product_image ? (
                                            <img src={storageUrl(item.product_image)} alt="" className="h-12 w-12 rounded-lg object-cover border border-[var(--color-border)]" />
                                        ) : (
                                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)]">
                                                <Package className="h-5 w-5 text-[var(--color-text-muted)]" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold truncate">{item.product_name}</p>
                                            {item.variant_name && <p className="text-xs text-[var(--color-text-muted)]">{item.variant_name}</p>}
                                            <p className="text-xs text-[var(--color-text-muted)]"><Price amount={item.unit_price} /> × {item.quantity}</p>
                                        </div>
                                    </div>
                                    <span className="text-sm font-bold shrink-0"><Price amount={item.total_price} /></span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-5 space-y-5">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                            <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-3 mb-3">{t('ملخص الفاتورة', 'Invoice Summary')}</h2>
                            <dl className="space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <dt className="text-[var(--color-text-muted)]">{t('طريقة الدفع', 'Payment Method')}</dt>
                                    <dd className="font-semibold">{getPaymentMethodLabel(order.payment_method, locale)}</dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className="text-[var(--color-text-muted)]">{t('المجموع الفرعي', 'Subtotal')}</dt>
                                    <dd className="font-semibold"><Price amount={order.subtotal} /></dd>
                                </div>
                                {Number(order.discount_amount) > 0 && (
                                    <div className="flex justify-between text-[var(--color-success)]">
                                        <dt>{t('الخصم', 'Discount')}</dt>
                                        <dd className="font-semibold">- <Price amount={order.discount_amount} /></dd>
                                    </div>
                                )}
                                {(Number(order.tax_amount) > 0 || storeSettings?.tax?.enabled) && (
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--color-text-muted)]">{t('الضريبة', 'VAT')}</dt>
                                        <dd className="font-semibold"><Price amount={order.tax_amount} /></dd>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <dt className="text-[var(--color-text-muted)]">{t('الشحن', 'Shipping')}</dt>
                                    <dd className="font-semibold">
                                        {Number(order.shipping_cost) === 0 ? t('مجاني', 'Free') : <Price amount={order.shipping_cost} />}
                                    </dd>
                                </div>
                                <div className="flex justify-between border-t border-[var(--color-border)] pt-2.5 text-sm font-extrabold">
                                    <dt>{t('الإجمالي', 'Total')}</dt>
                                    <dd className="text-[var(--color-primary)]"><Price amount={order.total} /></dd>
                                </div>
                            </dl>
                        </div>

                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                            <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-3 mb-3 flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                                {t('عنوان التوصيل', 'Shipping Address')}
                            </h2>
                            <div className="text-xs space-y-1 text-[var(--color-text-muted)]">
                                <p className="font-bold text-[var(--color-text)]">{order.shipping_address_json?.recipient_name}</p>
                                <p dir="ltr" className="text-start">{order.shipping_address_json?.phone}</p>
                                <p>{order.shipping_address_json?.city} {order.shipping_address_json?.district ? `— ${order.shipping_address_json.district}` : ''}</p>
                                <p>{order.shipping_address_json?.street}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Per-Order Real-Time Live Chat (Laravel Reverb) */}
                <OrderChatWindow
                    orderId={order.id}
                    orderNumber={order.order_number}
                    currentActor="customer"
                />
            </div>
        </CustomerLayout>
    );
}
