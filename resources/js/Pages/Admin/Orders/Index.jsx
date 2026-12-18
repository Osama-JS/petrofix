import { Head, Link, router, usePage } from '@inertiajs/react';
import { CheckCircle2, Clock, ExternalLink, Eye, ShoppingCart, Truck } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import Badge from '@/Components/UI/Badge';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import {
    ORDER_STATUS_META,
    PAYMENT_METHOD_LABELS,
    PAYMENT_STATUS_META,
    getOrderStatusLabel,
    getPaymentMethodLabel,
    getPaymentStatusLabel,
} from '@/lib/orderStatus';
import { useI18n } from '@/lib/i18n';

export default function AdminOrdersIndex({ orders, stats = {}, filters }) {
    const { storeSettings } = usePage().props;
    const { t, locale, currency: getCurrency } = useI18n();
    const currency = getCurrency(storeSettings);

    const STATUS_OPTIONS = Object.keys(ORDER_STATUS_META).map((value) => ({
        value,
        label: getOrderStatusLabel(value, locale),
    }));
    const PAYMENT_STATUS_OPTIONS = Object.keys(PAYMENT_STATUS_META).map((value) => ({
        value,
        label: getPaymentStatusLabel(value, locale),
    }));
    const PAYMENT_METHOD_OPTIONS = Object.keys(PAYMENT_METHOD_LABELS).map((value) => ({
        value,
        label: getPaymentMethodLabel(value, locale),
    }));

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.orders.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const columns = [
        {
            key: 'order_number',
            label: t('رقم الطلب', 'Order #'),
            sortable: true,
            render: (row) => (
                <Link href={route('admin.orders.show', row.id)} className="font-mono font-bold text-[var(--color-primary)] hover:underline">
                    {row.order_number}
                </Link>
            ),
        },
        {
            key: 'customer',
            label: t('العميل', 'Customer'),
            render: (row) => (
                <div>
                    <p className="font-bold text-sm">{row.user?.name}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{row.user?.phone || row.user?.email}</p>
                </div>
            ),
        },
        {
            key: 'total',
            label: t('الإجمالي', 'Total'),
            sortable: true,
            render: (row) => <span className="font-extrabold tabular-nums">{row.total} {currency}</span>,
        },
        {
            key: 'status',
            label: t('حالة الطلب', 'Order Status'),
            render: (row) => {
                const st = ORDER_STATUS_META[row.status] || { variant: 'neutral' };
                return <Badge variant={st.variant}>{getOrderStatusLabel(row.status, locale)}</Badge>;
            },
        },
        {
            key: 'payment',
            label: t('الدفع', 'Payment'),
            render: (row) => {
                const pst = PAYMENT_STATUS_META[row.payment_status] || { variant: 'neutral' };
                return (
                    <div className="space-y-1">
                        <Badge variant={pst.variant}>{getPaymentStatusLabel(row.payment_status, locale)}</Badge>
                        <p className="text-[11px] text-[var(--color-text-muted)]">{getPaymentMethodLabel(row.payment_method, locale)}</p>
                    </div>
                );
            },
        },
        {
            key: 'actions',
            label: t('إجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-2">
                    <Link
                        href={route('admin.orders.show', row.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        {t('إدارة', 'Manage')}
                    </Link>
                    {row.tracking_url && (
                        <a
                            href={row.tracking_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-primary)] hover:bg-[var(--color-bg)]"
                            title={t('رابط تتبع الشحنة', 'Shipment Tracking Link')}
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                    )}
                </div>
            ),
        },
    ];

    return (
        <AdminLayout title={t('إدارة الطلبات والشحن', 'Orders & Shipping')}>
            <Head title={t('الطلبات', 'Orders')} />

            <div className="space-y-6">
                {/* Stat Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label={t('إجمالي الطلبات', 'Total Orders')}
                        value={stats.total ?? 0}
                        sub={t(
                            `إجمالي المبيعات: ${Number(stats.revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${currency}`,
                            `Total Sales: ${Number(stats.revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${currency}`
                        )}
                        icon={ShoppingCart}
                        tone="primary"
                        active={!filters.status}
                        onClick={() => updateFilter('status', undefined)}
                    />
                    <StatCard
                        label={t('بانتظار التأكيد', 'Pending Confirmation')}
                        value={stats.pending ?? 0}
                        sub={t('تتطلب مراجعة وتأكيد الإدارة', 'Awaiting admin review & approval')}
                        icon={Clock}
                        tone="warning"
                        active={filters.status === 'pending'}
                        onClick={() => updateFilter('status', filters.status === 'pending' ? undefined : 'pending')}
                    />
                    <StatCard
                        label={t('قيد التجهيز والتوصيل', 'In Progress & Delivery')}
                        value={stats.in_progress ?? 0}
                        sub={t('مؤكدة، قيد التجهيز، أو بالطريق', 'Confirmed, processing, or out for delivery')}
                        icon={Truck}
                        tone="secondary"
                        active={filters.status === 'out_for_delivery'}
                        onClick={() => updateFilter('status', filters.status === 'out_for_delivery' ? undefined : 'out_for_delivery')}
                    />
                    <StatCard
                        label={t('طلبات مكتملة (تم التسليم)', 'Completed (Delivered)')}
                        value={stats.delivered ?? 0}
                        sub={t('تم تسليمها بنجاح للعملاء', 'Successfully delivered to customers')}
                        icon={CheckCircle2}
                        tone="success"
                        active={filters.status === 'delivered'}
                        onClick={() => updateFilter('status', filters.status === 'delivered' ? undefined : 'delivered')}
                    />
                </div>

                <DataTable
                    columns={columns}
                    data={orders.data}
                    pagination={orders}
                    routeUrl={route('admin.orders.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث برقم الطلب، اسم العميل، أو رقم الجوال...', 'Search by order #, customer name, or phone...')}
                    filterSlot={
                        <>
                            <div className="w-40">
                                <SelectInput
                                    isClearable
                                    placeholder={t('حالة الطلب', 'Order Status')}
                                    options={STATUS_OPTIONS}
                                    value={STATUS_OPTIONS.find((o) => o.value === filters.status) || null}
                                    onChange={(opt) => updateFilter('status', opt?.value)}
                                />
                            </div>
                            <div className="w-40">
                                <SelectInput
                                    isClearable
                                    placeholder={t('حالة الدفع', 'Payment Status')}
                                    options={PAYMENT_STATUS_OPTIONS}
                                    value={PAYMENT_STATUS_OPTIONS.find((o) => o.value === filters.payment_status) || null}
                                    onChange={(opt) => updateFilter('payment_status', opt?.value)}
                                />
                            </div>
                            <div className="w-44">
                                <SelectInput
                                    isClearable
                                    placeholder={t('طريقة الدفع', 'Payment Method')}
                                    options={PAYMENT_METHOD_OPTIONS}
                                    value={PAYMENT_METHOD_OPTIONS.find((o) => o.value === filters.payment_method) || null}
                                    onChange={(opt) => updateFilter('payment_method', opt?.value)}
                                />
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-[var(--color-text-muted)]">{t('من:', 'From:')}</span>
                                <input
                                    type="date"
                                    value={filters.date_from || ''}
                                    onChange={(e) => updateFilter('date_from', e.target.value)}
                                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-xs"
                                />
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-[var(--color-text-muted)]">{t('إلى:', 'To:')}</span>
                                <input
                                    type="date"
                                    value={filters.date_to || ''}
                                    onChange={(e) => updateFilter('date_to', e.target.value)}
                                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-xs"
                                />
                            </div>
                        </>
                    }
                />
            </div>
        </AdminLayout>
    );
}
