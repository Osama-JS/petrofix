import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Eye,
    FileText,
    Filter,
    RotateCcw,
    Search,
    ShoppingBag,
} from 'lucide-react';
import CustomerLayout from '@/Layouts/CustomerLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import SelectInput from '@/Components/UI/SelectInput';
import { Price } from '@/Components/UI/CurrencySymbol';
import {
    ORDER_STATUS_META,
    PAYMENT_METHOD_LABELS,
    PAYMENT_METHOD_LABELS_EN,
    PAYMENT_STATUS_META,
    getOrderStatusLabel,
    getPaymentMethodLabel,
    getPaymentStatusLabel,
} from '@/lib/orderStatus';
import { useI18n } from '@/lib/i18n';

export default function CustomerOrdersIndex({ orders, filters = {}, statusCounts = {} }) {
    const { storeSettings } = usePage().props;
    const { t, locale, isRtl } = useI18n();

    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [paymentStatus, setPaymentStatus] = useState(filters.payment_status || '');
    const [paymentMethod, setPaymentMethod] = useState(filters.payment_method || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [perPage, setPerPage] = useState(Number(filters.per_page || 10));

    const applyFilters = (overrides = {}) => {
        const params = {
            search,
            status,
            payment_status: paymentStatus,
            payment_method: paymentMethod,
            date_from: dateFrom,
            date_to: dateTo,
            per_page: perPage,
            ...overrides,
        };

        const clean = {};
        Object.entries(params).forEach(([k, v]) => {
            if (v !== '' && v !== null && v !== undefined && !(k === 'per_page' && Number(v) === 10)) {
                clean[k] = v;
            }
        });

        router.get(route('customer.orders.index'), clean, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('');
        setPaymentStatus('');
        setPaymentMethod('');
        setDateFrom('');
        setDateTo('');
        setPerPage(10);
        router.get(route('customer.orders.index'), {}, { preserveState: true, replace: true });
    };

    const hasActiveFilters = Boolean(search || status || paymentStatus || paymentMethod || dateFrom || dateTo);

    const quickTabs = [
        { key: '', label: t('الكل', 'All'), count: statusCounts.all ?? orders.total ?? 0 },
        { key: 'pending', label: t('قيد الانتظار', 'Pending'), count: statusCounts.pending ?? 0 },
        { key: 'confirmed', label: t('مؤكد', 'Confirmed'), count: statusCounts.confirmed ?? 0 },
        { key: 'processing', label: t('قيد التجهيز', 'Processing'), count: statusCounts.processing ?? 0 },
        { key: 'out_for_delivery', label: t('للتوصيل', 'Out for Delivery'), count: statusCounts.out_for_delivery ?? 0 },
        { key: 'delivered', label: t('تم التسليم', 'Delivered'), count: statusCounts.delivered ?? 0 },
        { key: 'cancelled', label: t('ملغي', 'Cancelled'), count: statusCounts.cancelled ?? 0 },
    ];

    const paymentStatusOptions = [
        { value: '', label: t('جميع حالات الدفع', 'All Payment Statuses') },
        ...Object.keys(PAYMENT_STATUS_META).map((k) => ({
            value: k,
            label: getPaymentStatusLabel(k, locale),
        })),
    ];

    const paymentMethodMap = locale === 'en' ? PAYMENT_METHOD_LABELS_EN : PAYMENT_METHOD_LABELS;
    const paymentMethodOptions = [
        { value: '', label: t('جميع طرق الدفع', 'All Payment Methods') },
        ...Object.entries(paymentMethodMap).map(([value, label]) => ({ value, label })),
    ];

    const perPageOptions = [5, 10, 20, 50].map((n) => ({
        value: n,
        label: t(`${n} طلبات / صفحة`, `${n} / page`),
    }));

    const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
    const NextIcon = isRtl ? ChevronLeft : ChevronRight;

    return (
        <CustomerLayout title={t('طلباتي وتتبع الشحنات', 'My Orders & Tracking')}>
            <Head title={t('طلباتي', 'My Orders')} />

            <div className="space-y-5">
                {/* Quick Status Pills */}
                <div className="flex flex-wrap items-center gap-2">
                    {quickTabs.map((tab) => {
                        const active = status === tab.key;
                        return (
                            <button
                                key={tab.key || 'all'}
                                type="button"
                                onClick={() => {
                                    setStatus(tab.key);
                                    applyFilters({ status: tab.key });
                                }}
                                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                    active
                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                                        active
                                            ? 'bg-white/20 text-[var(--color-primary-foreground)]'
                                            : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                                    }`}
                                >
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Multi-Criteria Filter Bar */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters();
                    }}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--color-text)]">
                            <Filter className="h-4 w-4 text-[var(--color-primary)]" />
                            <span>{t('البحث والفلترة المتقدمة', 'Search & Advanced Filters')}</span>
                        </div>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-danger)] hover:underline cursor-pointer"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                {t('إعادة تعيين الفلاتر', 'Reset Filters')}
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="md:col-span-4 relative">
                            <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-4 w-4 text-[var(--color-text-muted)]" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('ابحث برقم الطلب أو اسم المنتج...', 'Search by order # or product name...')}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] ps-9 pe-3 py-2 text-xs focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>

                        <div className="md:col-span-3">
                            <SelectInput
                                options={paymentStatusOptions}
                                value={paymentStatusOptions.find((o) => o.value === paymentStatus) || paymentStatusOptions[0]}
                                onChange={(opt) => {
                                    const val = opt?.value || '';
                                    setPaymentStatus(val);
                                    applyFilters({ payment_status: val });
                                }}
                            />
                        </div>

                        <div className="md:col-span-3">
                            <SelectInput
                                options={paymentMethodOptions}
                                value={paymentMethodOptions.find((o) => o.value === paymentMethod) || paymentMethodOptions[0]}
                                onChange={(opt) => {
                                    const val = opt?.value || '';
                                    setPaymentMethod(val);
                                    applyFilters({ payment_method: val });
                                }}
                            />
                        </div>

                        <div className="md:col-span-2">
                            <Button type="submit" size="sm" className="w-full h-[38px]">
                                <Search className="h-3.5 w-3.5" />
                                {t('بحث', 'Search')}
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                                <Calendar className="inline h-3 w-3 me-1" />
                                {t('من تاريخ', 'From Date')}
                            </label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => {
                                    setDateFrom(e.target.value);
                                    applyFilters({ date_from: e.target.value });
                                }}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                                <Calendar className="inline h-3 w-3 me-1" />
                                {t('إلى تاريخ', 'To Date')}
                            </label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => {
                                    setDateTo(e.target.value);
                                    applyFilters({ date_to: e.target.value });
                                }}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                                {t('عدد النتائج في الصفحة', 'Results per Page')}
                            </label>
                            <SelectInput
                                options={perPageOptions}
                                value={perPageOptions.find((o) => o.value === perPage) || perPageOptions[1]}
                                onChange={(opt) => {
                                    const val = opt?.value || 10;
                                    setPerPage(val);
                                    applyFilters({ per_page: val });
                                }}
                            />
                        </div>
                    </div>
                </form>

                {/* Orders List */}
                {orders.data.length === 0 ? (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center">
                        <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-[var(--color-text-muted)] opacity-50" />
                        <p className="text-sm font-bold mb-1">
                            {hasActiveFilters
                                ? t('لا توجد طلبات مطابقة لخيارات الفلترة', 'No orders match your filter criteria')
                                : t('لا توجد طلبات حتى الآن', 'No orders yet')}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)] mb-5">
                            {hasActiveFilters
                                ? t('جرّب تعديل معايير البحث أو إعادة تعيين الفلاتر.', 'Try adjusting your filters or resetting them.')
                                : t('ابدأ التسوق الآن وتابع طلباتك من هنا.', 'Start shopping now and track all your orders here.')}
                        </p>
                        {hasActiveFilters ? (
                            <Button size="sm" variant="outline" onClick={resetFilters}>
                                <RotateCcw className="h-3.5 w-3.5" />
                                {t('عرض جميع الطلبات', 'Show All Orders')}
                            </Button>
                        ) : (
                            <Link href={route('products.index')}>
                                <Button size="sm">{t('تصفح المنتجات', 'Browse Products')}</Button>
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {orders.data.map((order) => {
                            const st = ORDER_STATUS_META[order.status] || { variant: 'neutral' };
                            const pst = PAYMENT_STATUS_META[order.payment_status] || { variant: 'neutral' };
                            const isCancelled = order.status === 'cancelled';

                            return (
                                <div
                                    key={order.id}
                                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-wrap items-center justify-between gap-4 hover:border-[var(--color-primary)]/40 transition-colors"
                                >
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-sm font-extrabold text-[var(--color-primary)]">
                                                {order.order_number}
                                            </span>
                                            <Badge variant={st.variant}>{getOrderStatusLabel(order.status, locale)}</Badge>
                                            <Badge variant={pst.variant}>{getPaymentStatusLabel(order.payment_status, locale)}</Badge>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
                                            <span>{order.created_at?.slice(0, 16).replace('T', ' ')}</span>
                                            <span>•</span>
                                            <span>{getPaymentMethodLabel(order.payment_method, locale)}</span>
                                            <span>•</span>
                                            <span>{t(`${order.items_count} منتجات`, `${order.items_count} items`)}</span>
                                            <span>•</span>
                                            <span>
                                                {t('الإجمالي:', 'Total:')}{' '}
                                                <strong className="text-[var(--color-text)]">
                                                    <Price amount={order.total} />
                                                </strong>
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {!isCancelled && (
                                            <a
                                                href={route('orders.invoice', { order: order.id, download: 1 })}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                                            >
                                                <FileText className="h-3.5 w-3.5" />
                                                {t('الفاتورة PDF', 'Invoice PDF')}
                                            </a>
                                        )}
                                        {!isCancelled && order.tracking_url && (
                                            <a
                                                href={order.tracking_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-accent)] px-3 py-2 text-xs font-bold text-white hover:opacity-90"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                                {t('تتبع الشحنة', 'Track Shipment')}
                                            </a>
                                        )}
                                        <Link href={route('customer.orders.show', order.id)}>
                                            <Button size="sm" variant="outline">
                                                <Eye className="h-3.5 w-3.5" />
                                                {t('التفاصيل والتتبع', 'Details & Tracking')}
                                            </Button>
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Professional Pagination Bar */}
                {orders.total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-xs">
                        <p className="text-[var(--color-text-muted)] font-medium">
                            {t(
                                `عرض ${orders.from ?? 0} إلى ${orders.to ?? 0} من أصل ${orders.total} طلب (صفحة ${orders.current_page} من ${orders.last_page})`,
                                `Showing ${orders.from ?? 0} to ${orders.to ?? 0} of ${orders.total} orders (Page ${orders.current_page} of ${orders.last_page})`
                            )}
                        </p>

                        {orders.last_page > 1 && (
                            <nav className="flex flex-wrap items-center gap-1.5" aria-label="Pagination">
                                <Link
                                    href={orders.prev_page_url || '#'}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-bold transition-colors ${
                                        orders.prev_page_url
                                            ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                                            : 'pointer-events-none opacity-40 border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                                    }`}
                                >
                                    <PrevIcon className="h-3.5 w-3.5" />
                                    <span>{t('السابق', 'Prev')}</span>
                                </Link>

                                {orders.links
                                    .filter((_, idx, arr) => idx !== 0 && idx !== arr.length - 1)
                                    .map((link, idx) =>
                                        link.url ? (
                                            <Link
                                                key={idx}
                                                href={link.url}
                                                preserveState
                                                preserveScroll
                                                className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg border px-2.5 font-bold tabular-nums transition-colors ${
                                                    link.active
                                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ) : (
                                            <span
                                                key={idx}
                                                className="inline-flex h-8 min-w-[32px] items-center justify-center px-2 text-[var(--color-text-muted)]"
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        )
                                    )}

                                <Link
                                    href={orders.next_page_url || '#'}
                                    preserveState
                                    preserveScroll
                                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-bold transition-colors ${
                                        orders.next_page_url
                                            ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                                            : 'pointer-events-none opacity-40 border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                                    }`}
                                >
                                    <span>{t('التالي', 'Next')}</span>
                                    <NextIcon className="h-3.5 w-3.5" />
                                </Link>
                            </nav>
                        )}
                    </div>
                )}
            </div>
        </CustomerLayout>
    );
}
