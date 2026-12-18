import { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Banknote,
    Building2,
    CheckCircle2,
    ExternalLink,
    FileText,
    MapPin,
    Package,
    Save,
    Truck,
    Upload,
    User,
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import SelectInput from '@/Components/UI/SelectInput';
import OrderChatWindow from '@/Components/Chat/OrderChatWindow';
import {
    ORDER_STATUS_META,
    PAYMENT_STATUS_META,
    getOrderStatusLabel,
    getPaymentMethodLabel,
    getPaymentStatusLabel,
} from '@/lib/orderStatus';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function AdminOrderShow({ order }) {
    const { storeSettings } = usePage().props;
    const { t, locale, isRtl, currency: getCurrency } = useI18n();
    const currency = getCurrency(storeSettings);

    const STATUS_OPTIONS = Object.keys(ORDER_STATUS_META).map((value) => ({
        value,
        label: getOrderStatusLabel(value, locale),
    }));
    const PAYMENT_STATUS_OPTIONS = Object.keys(PAYMENT_STATUS_META).map((value) => ({
        value,
        label: getPaymentStatusLabel(value, locale),
    }));

    const { data, setData, patch, processing, errors } = useForm({
        status: order.status,
        payment_status: order.payment_status,
        shipping_company: order.shipping_company || '',
        tracking_number: order.tracking_number || '',
        tracking_url: order.tracking_url || '',
        note: '',
        admin_notes: order.admin_notes || '',
    });

    const submit = (e) => {
        e.preventDefault();
        patch(route('admin.orders.update-status', order.id), { preserveScroll: true });
    };

    const [showCodEdit, setShowCodEdit] = useState(!order.cod_collected_at);
    const codForm = useForm({
        cod_collected_amount: order.cod_collected_amount ?? order.total ?? '',
        cod_receipt_file: null,
        cod_notes: order.cod_notes || '',
    });

    const submitCod = (e) => {
        e.preventDefault();
        codForm.post(route('admin.orders.cod-settle', order.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                codForm.reset('cod_receipt_file');
                setShowCodEdit(false);
            },
        });
    };

    const isCodReceiptPdf = order.cod_receipt_path?.toLowerCase().endsWith('.pdf');
    const isBankReceiptPdf = order.bank_transfer?.receipt_path?.toLowerCase().endsWith('.pdf');

    const st = ORDER_STATUS_META[order.status] || { variant: 'neutral' };
    const pst = PAYMENT_STATUS_META[order.payment_status] || { variant: 'neutral' };

    return (
        <AdminLayout title={t(`إدارة الطلب ${order.order_number}`, `Manage Order ${order.order_number}`)}>
            <Head title={t(`طلب ${order.order_number}`, `Order ${order.order_number}`)} />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <Link href={route('admin.orders.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-primary)]">
                    {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
                    {t('العودة لقائمة الطلبات', 'Back to Orders')}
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
                            {t('الفاتورة الضريبية (PDF)', 'Tax Invoice (PDF)')}
                        </a>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Main Left Column */}
                <div className="lg:col-span-7 space-y-6">
                    {/* Items */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3 mb-4">
                            {t('المنتجات المطلوبة', 'Order Items')} ({order.items.length})
                        </h2>
                        {(() => {
                            const vehicleLabels = Array.from(
                                new Set(order.items.map((it) => it.bundle_meta?.vehicle_label).filter(Boolean))
                            );
                            return vehicleLabels.length > 0 ? (
                                <div className="mb-4 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 p-3.5 text-xs space-y-1">
                                    <p className="font-extrabold text-[var(--color-primary)]">
                                        {t('السيارة المختارة لفريق التجهيز:', 'Selected Vehicle for Fulfillment Team:')}
                                    </p>
                                    {vehicleLabels.map((lbl) => (
                                        <p key={lbl} className="font-bold text-[var(--color-text)]">• {lbl}</p>
                                    ))}
                                </div>
                            ) : null;
                        })()}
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
                                            <p className="text-sm font-bold truncate">{item.product_name}</p>
                                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                {item.sku && (
                                                    <span className="font-mono text-[10px] font-bold rounded bg-[var(--color-bg)] px-1.5 py-0.5 text-[var(--color-text-muted)]" dir="ltr">
                                                        SKU: {item.sku}
                                                    </span>
                                                )}
                                                {item.bundle_meta?.bundle_role_label && (
                                                    <span className="text-[10px] font-extrabold rounded bg-[var(--color-accent)]/15 px-1.5 py-0.5 text-[var(--color-accent)]">
                                                        {item.bundle_meta.bundle_role_label}
                                                    </span>
                                                )}
                                                {item.bundle_meta?.vehicle_label && (
                                                    <span className="text-[10px] font-bold text-[var(--color-primary)]">
                                                        {item.bundle_meta.vehicle_label}
                                                    </span>
                                                )}
                                            </div>
                                            {item.variant_name && <p className="text-xs text-[var(--color-text-muted)]">{item.variant_name}</p>}
                                            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                                {item.unit_price} {currency} × {item.quantity}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="font-bold text-sm shrink-0">{item.total_price} {currency}</span>
                                </div>
                            ))}
                        </div>

                        <dl className="mt-4 border-t border-[var(--color-border)] pt-4 space-y-2 text-sm">
                            <div className="flex justify-between"><dt className="text-[var(--color-text-muted)]">{t('المجموع الفرعي', 'Subtotal')}</dt><dd>{order.subtotal} {currency}</dd></div>
                            {Number(order.discount_amount) > 0 && (
                                <div className="flex justify-between text-[var(--color-success)]"><dt>{t('خصم', 'Discount')} ({order.coupon_code})</dt><dd>- {order.discount_amount} {currency}</dd></div>
                            )}
                            <div className="flex justify-between"><dt className="text-[var(--color-text-muted)]">{t('الضريبة', 'Tax')}</dt><dd>{order.tax_amount} {currency}</dd></div>
                            <div className="flex justify-between"><dt className="text-[var(--color-text-muted)]">{t('الشحن', 'Shipping')}</dt><dd>{order.shipping_cost} {currency}</dd></div>
                            <div className="flex justify-between border-t border-[var(--color-border)] pt-2.5 text-base font-extrabold">
                                <dt>{t('الإجمالي', 'Total')}</dt>
                                <dd className="text-[var(--color-primary)]">{order.total} {currency}</dd>
                            </div>
                        </dl>
                    </div>

                    {/* Per-Order Real-Time Live Chat (Laravel Reverb) */}
                    <OrderChatWindow
                        orderId={order.id}
                        orderNumber={order.order_number}
                        currentActor="admin"
                    />

                    {/* Status History */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3 mb-4">{t('السجل الزمني للطلب', 'Order Timeline')}</h2>
                        <div className="space-y-3">
                            {order.status_histories?.map((h) => {
                                const hMeta = ORDER_STATUS_META[h.status] || { variant: 'neutral' };
                                return (
                                    <div key={h.id} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge variant={hMeta.variant}>{getOrderStatusLabel(h.status, locale)}</Badge>
                                            <span className="text-[var(--color-text-muted)]">{h.created_at?.slice(0, 16).replace('T', ' ')}</span>
                                        </div>
                                        {h.note && <p className="mt-1.5 text-[var(--color-text)]">{h.note}</p>}
                                        {h.changed_by && <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{t('بواسطة:', 'By:')} {h.changed_by.name}</p>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right Column: Status & Delivery Tracking Form + Customer Info */}
                <div className="lg:col-span-5 space-y-6">
                    <form onSubmit={submit} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                            <Truck className="h-5 w-5 text-[var(--color-primary)]" />
                            <h2 className="text-base font-bold">{t('تحديث الحالة ورابط التوصيل', 'Update Status & Tracking')}</h2>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5">{t('حالة الطلب', 'Order Status')}</label>
                            <SelectInput
                                options={STATUS_OPTIONS}
                                value={STATUS_OPTIONS.find((o) => o.value === data.status)}
                                onChange={(opt) => setData('status', opt?.value || 'pending')}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5">{t('حالة الدفع', 'Payment Status')} ({getPaymentMethodLabel(order.payment_method, locale)})</label>
                            <SelectInput
                                options={PAYMENT_STATUS_OPTIONS}
                                value={PAYMENT_STATUS_OPTIONS.find((o) => o.value === data.payment_status)}
                                onChange={(opt) => setData('payment_status', opt?.value || 'pending')}
                            />
                        </div>

                        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                            <p className="text-xs font-bold text-[var(--color-primary)]">{t('بيانات شركة التوصيل ورابط التتبع', 'Carrier & Shipment Tracking')}</p>
                            <div>
                                <label className="block text-xs font-medium mb-1">{t('اسم شركة التوصيل (مثلاً: أرامكس، سمسا، سبل)', 'Shipping Carrier (e.g. Aramex, SMSA, SPL)')}</label>
                                <input
                                    type="text"
                                    value={data.shipping_company}
                                    onChange={(e) => setData('shipping_company', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">{t('رقم الشحنة / البوليصة', 'Tracking / Waybill Number')}</label>
                                <input
                                    type="text"
                                    value={data.tracking_number}
                                    onChange={(e) => setData('tracking_number', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-mono"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">{t('رابط تتبع الشحنة (يظهر مباشرة للعميل)', 'Tracking URL (shown directly to the customer)')}</label>
                                <input
                                    type="url"
                                    dir="ltr"
                                    placeholder="https://tracking.carrier.com/..."
                                    value={data.tracking_url}
                                    onChange={(e) => setData('tracking_url', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                />
                                {errors.tracking_url && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.tracking_url}</p>}
                            </div>
                            {order.tracking_url && (
                                <a href={order.tracking_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline">
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    {t('اختبار رابط التتبع', 'Test Tracking Link')}
                                </a>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('ملاحظة تحديث الحالة (تظهر في السجل)', 'Status Update Note (shown in timeline)')}</label>
                            <input
                                type="text"
                                placeholder={t('مثال: تم تسليم الشحنة للمندوب...', 'e.g. Handed over to courier...')}
                                value={data.note}
                                onChange={(e) => setData('note', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                            />
                        </div>

                        <Button type="submit" loading={processing} className="w-full">
                            <Save className="h-4 w-4" />
                            {t('حفظ وتحديث الطلب', 'Save & Update Order')}
                        </Button>
                    </form>

                    {/* Cash on Delivery (COD) Settlement Card */}
                    {order.payment_method === 'cod' && (
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                                <div className="flex items-center gap-2">
                                    <Banknote className="h-5 w-5 text-[var(--color-success)]" />
                                    <h2 className="text-base font-bold">
                                        {t('تحصيل الدفع عند الاستلام (COD)', 'COD Payment Settlement')}
                                    </h2>
                                </div>
                                {order.cod_collected_at && (
                                    <Badge variant="success">{t('تم التحصيل', 'Collected')}</Badge>
                                )}
                            </div>

                            {order.cod_collected_at && !showCodEdit ? (
                                <div className="space-y-3 text-xs">
                                    <div className="rounded-lg border border-[var(--color-success)]/30 bg-[var(--color-bg)] p-3.5 space-y-2">
                                        <div className="flex items-center gap-1.5 font-bold text-[var(--color-success)]">
                                            <CheckCircle2 className="h-4 w-4" />
                                            <span>{t('تم تسجيل سداد الطلب نقداً عند الاستلام', 'Order settled via Cash on Delivery')}</span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 pt-1">
                                            <div>
                                                <span className="text-[var(--color-text-muted)]">{t('المبلغ المحصّل:', 'Collected Amount:')}</span>
                                                <p className="font-bold text-sm mt-0.5">{order.cod_collected_amount} {currency}</p>
                                            </div>
                                            <div>
                                                <span className="text-[var(--color-text-muted)]">{t('تاريخ التحصيل:', 'Collected At:')}</span>
                                                <p className="font-semibold mt-0.5" dir="ltr">{order.cod_collected_at?.slice(0, 16).replace('T', ' ')}</p>
                                            </div>
                                        </div>
                                        {order.cod_collector && (
                                            <p className="text-[var(--color-text-muted)]">
                                                {t('بواسطة المسؤول:', 'Recorded by:')} <strong className="text-[var(--color-text)]">{order.cod_collector.name}</strong>
                                            </p>
                                        )}
                                        {order.cod_notes && (
                                            <p className="text-[var(--color-text-muted)] border-t border-[var(--color-border)] pt-2">
                                                {t('ملاحظات:', 'Notes:')} {order.cod_notes}
                                            </p>
                                        )}
                                    </div>

                                    {order.cod_receipt_path && (
                                        <div className="space-y-2">
                                            <p className="font-bold">{t('إيصال / مستند التحصيل المرفق:', 'Attached Settlement Receipt:')}</p>
                                            {isCodReceiptPdf ? (
                                                <a
                                                    href={route('secure-files.cod-receipt', order.id)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 font-semibold text-[var(--color-primary)] hover:underline"
                                                >
                                                    <FileText className="h-4 w-4" />
                                                    {t('فتح ملف الإيصال (PDF)', 'Open Receipt PDF')}
                                                </a>
                                            ) : (
                                                <a href={route('secure-files.cod-receipt', order.id)} target="_blank" rel="noopener noreferrer" className="block">
                                                    <img
                                                        src={route('secure-files.cod-receipt', order.id)}
                                                        alt={t('إيصال تحصيل الدفع عند الاستلام', 'COD Settlement Receipt')}
                                                        className="max-h-52 w-full rounded-lg border border-[var(--color-border)] object-contain bg-[var(--color-bg)]"
                                                    />
                                                </a>
                                            )}
                                        </div>
                                    )}

                                    <Button type="button" variant="outline" size="sm" onClick={() => setShowCodEdit(true)}>
                                        {t('تحديث بيانات أو إيصال التحصيل', 'Update Settlement / Receipt')}
                                    </Button>
                                </div>
                            ) : (
                                <form onSubmit={submitCod} className="space-y-3 text-xs">
                                    <p className="text-[var(--color-text-muted)] leading-relaxed">
                                        {t(
                                            'عند تسليم الطلب للعميل واستلام المبلغ نقداً، أدخل المبلغ المحصّل وأرفق صورة أو ملف PDF لإيصال الاستلام ليتم تسجيل الطلب كمسدّد عبر الدفع عند الاستلام.',
                                            'Upon delivering the order, enter the collected cash amount and attach the receipt image or PDF to mark this order as settled via COD.'
                                        )}
                                    </p>

                                    <div>
                                        <label className="block font-semibold mb-1">
                                            {t('المبلغ المحصّل', 'Collected Amount')} ({currency}) *
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            required
                                            value={codForm.data.cod_collected_amount}
                                            onChange={(e) => codForm.setData('cod_collected_amount', e.target.value)}
                                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-mono"
                                        />
                                        {codForm.errors.cod_collected_amount && (
                                            <p className="mt-1 text-[var(--color-danger)]">{codForm.errors.cod_collected_amount}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block font-semibold mb-1">
                                            {t('صورة أو ملف إيصال التحصيل (صورة / PDF)', 'Settlement Receipt (Image / PDF)')} *
                                        </label>
                                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-3 text-xs font-medium hover:border-[var(--color-primary)] transition-colors">
                                            <Upload className="h-4 w-4 text-[var(--color-primary)]" />
                                            <span className="truncate">
                                                {codForm.data.cod_receipt_file
                                                    ? codForm.data.cod_receipt_file.name
                                                    : t('اختر صورة أو ملف PDF لإيصال السداد...', 'Choose receipt image or PDF...')}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*,.pdf"
                                                className="hidden"
                                                onChange={(e) => codForm.setData('cod_receipt_file', e.target.files?.[0] || null)}
                                            />
                                        </label>
                                        {codForm.errors.cod_receipt_file && (
                                            <p className="mt-1 text-[var(--color-danger)]">{codForm.errors.cod_receipt_file}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block font-semibold mb-1">
                                            {t('ملاحظات التحصيل والتسليم', 'Collection & Delivery Notes')}
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={codForm.data.cod_notes}
                                            onChange={(e) => codForm.setData('cod_notes', e.target.value)}
                                            placeholder={t('مثال: تم استلام المبلغ كاملاً نقداً عبر المندوب...', 'e.g. Full cash collected by courier...')}
                                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                                        />
                                        {codForm.errors.cod_notes && (
                                            <p className="mt-1 text-[var(--color-danger)]">{codForm.errors.cod_notes}</p>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button type="submit" loading={codForm.processing} className="flex-1">
                                            <CheckCircle2 className="h-4 w-4" />
                                            {t('تأكيد السداد عبر الدفع عند الاستلام', 'Confirm COD Settlement')}
                                        </Button>
                                        {order.cod_collected_at && (
                                            <Button type="button" variant="outline" size="sm" onClick={() => setShowCodEdit(false)}>
                                                {t('إلغاء', 'Cancel')}
                                            </Button>
                                        )}
                                    </div>
                                </form>
                            )}
                        </div>
                    )}

                    {/* Bank Transfer Summary Card */}
                    {order.bank_transfer && (
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-3 text-xs">
                            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                                <div className="flex items-center gap-2">
                                    <Building2 className="h-4 w-4 text-[var(--color-primary)]" />
                                    <h2 className="text-sm font-bold">{t('بيانات التحويل البنكي', 'Bank Transfer Details')}</h2>
                                </div>
                                <Badge
                                    variant={
                                        order.bank_transfer.status === 'approved'
                                            ? 'success'
                                            : order.bank_transfer.status === 'rejected'
                                              ? 'danger'
                                              : 'warning'
                                    }
                                >
                                    {order.bank_transfer.status === 'approved'
                                        ? t('معتمد', 'Approved')
                                        : order.bank_transfer.status === 'rejected'
                                          ? t('مرفوض', 'Rejected')
                                          : t('بانتظار المراجعة', 'Pending Review')}
                                </Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <span className="text-[var(--color-text-muted)]">{t('اسم المحوّل:', 'Sender:')}</span>
                                    <p className="font-bold mt-0.5">{order.bank_transfer.sender_name}</p>
                                </div>
                                <div>
                                    <span className="text-[var(--color-text-muted)]">{t('رقم الحوالة:', 'Reference #:')}</span>
                                    <p className="font-mono font-bold mt-0.5">{order.bank_transfer.reference_number}</p>
                                </div>
                                <div>
                                    <span className="text-[var(--color-text-muted)]">{t('البنك:', 'Bank:')}</span>
                                    <p className="font-semibold mt-0.5">{order.bank_transfer.bank_name || '—'}</p>
                                </div>
                                <div>
                                    <span className="text-[var(--color-text-muted)]">{t('المبلغ المحوّل:', 'Amount:')}</span>
                                    <p className="font-bold mt-0.5">{order.bank_transfer.amount} {currency}</p>
                                </div>
                            </div>
                            {order.bank_transfer.receipt_path && (
                                <a
                                    href={route('secure-files.bank-transfer', order.bank_transfer.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-primary)] hover:underline"
                                >
                                    <FileText className="h-3.5 w-3.5" />
                                    {isBankReceiptPdf ? t('عرض إيصال الحوالة (PDF)', 'View Receipt (PDF)') : t('عرض صورة إيصال الحوالة', 'View Receipt Image')}
                                </a>
                            )}
                            <div className="pt-1">
                                <Link
                                    href={route('admin.bank-transfers.index')}
                                    className="inline-flex items-center gap-1 font-bold text-[var(--color-primary)] hover:underline"
                                >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    {t('إدارة ومراجعة التحويلات البنكية', 'Manage Bank Transfers')}
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* Customer & Shipping Address */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4 text-xs">
                        <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-3 flex items-center gap-1.5">
                            <User className="h-4 w-4 text-[var(--color-primary)]" />
                            {t('بيانات العميل والشحن', 'Customer & Shipping Info')}
                        </h2>
                        <div className="space-y-1">
                            <p className="font-bold text-sm">{order.user?.name}</p>
                            <p className="text-[var(--color-text-muted)]">{order.user?.email}</p>
                            <p className="text-[var(--color-text-muted)]" dir="ltr">{order.user?.phone}</p>
                        </div>
                        <div className="border-t border-[var(--color-border)] pt-3 space-y-1">
                            <p className="font-bold flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[var(--color-primary)]" /> {t('عنوان التوصيل:', 'Delivery Address:')}</p>
                            <p>{order.shipping_address_json?.recipient_name} — {order.shipping_address_json?.phone}</p>
                            <p className="text-[var(--color-text-muted)]">
                                {order.shipping_address_json?.city} {order.shipping_address_json?.district ? `${t('، ', ', ')}${order.shipping_address_json.district}` : ''} — {order.shipping_address_json?.street}
                            </p>
                        </div>
                        {order.customer_notes && (
                            <div className="border-t border-[var(--color-border)] pt-3">
                                <p className="font-bold mb-1">{t('ملاحظات العميل:', 'Customer Notes:')}</p>
                                <p className="text-[var(--color-text-muted)]">{order.customer_notes}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
