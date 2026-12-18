import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle, ArrowUpLeft, ArrowUpRight, CreditCard, MapPin, MessageSquare,
    Package, Palette, Plus, ShoppingCart, Tag, Users, Wallet
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import { ORDER_STATUS_META, getOrderStatusLabel } from '@/lib/orderStatus';
import { useI18n } from '@/lib/i18n';

export default function AdminDashboard({
    stats = {},
    salesChart = [],
    statusBreakdown = {},
    lowStockProducts = [],
    recentOrders = [],
}) {
    const { storeSettings } = usePage().props;
    const { t, locale, isRtl, currency: getCurrency } = useI18n();
    const currency = getCurrency(storeSettings);

    const maxRevenue = Math.max(...salesChart.map((d) => Number(d.revenue || 0)), 1);
    const totalOrdersForBars = Math.max(Number(stats.orders_count || 0), 1);

    const kpis = [
        {
            label: t('إجمالي المبيعات', 'Total Sales'),
            value: `${Number(stats.total_sales || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${currency}`,
            sub: t(
                `المدفوع منها: ${Number(stats.paid_sales || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${currency}`,
                `Paid: ${Number(stats.paid_sales || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ${currency}`
            ),
            icon: Wallet,
            accent: 'border-t-[var(--color-primary)]',
        },
        {
            label: t('إجمالي الطلبات', 'Total Orders'),
            value: stats.orders_count ?? 0,
            sub: t(`${stats.pending_orders ?? 0} طلبات بانتظار التأكيد`, `${stats.pending_orders ?? 0} pending confirmation`),
            icon: ShoppingCart,
            accent: 'border-t-[var(--color-accent)]',
        },
        {
            label: t('المنتجات', 'Products'),
            value: stats.products_count ?? 0,
            sub: t(`${stats.active_products ?? 0} منتج نشط معروض`, `${stats.active_products ?? 0} active products`),
            icon: Package,
            accent: 'border-t-[var(--color-secondary)]',
        },
        {
            label: t('العملاء والرسائل', 'Customers & Messages'),
            value: stats.customers_count ?? 0,
            sub: t(`${stats.unread_chats ?? 0} رسائل شات غير مقروءة`, `${stats.unread_chats ?? 0} unread chat messages`),
            icon: Users,
            accent: 'border-t-[var(--color-success)]',
        },
    ];

    const quickLinks = [
        { label: t('إضافة منتج', 'Add Product'), href: route('admin.products.create'), icon: Plus },
        { label: t('تخصيص الألوان', 'Customize Theme'), href: route('admin.settings.index'), icon: Palette },
        { label: t('بوابات الدفع', 'Payment Gateways'), href: route('admin.settings.payments'), icon: CreditCard },
        { label: t('إنشاء كوبون', 'Create Coupon'), href: route('admin.coupons.index'), icon: Tag },
        { label: t('إدارة الفروع', 'Manage Branches'), href: route('admin.branches.index'), icon: MapPin },
        { label: t('الطلبات والشات', 'Orders & Chat'), href: route('admin.orders.index'), icon: MessageSquare },
    ];

    return (
        <AdminLayout title={t('لوحة الإحصائيات والتحليلات', 'Dashboard & Overview')}>
            <Head title={t('لوحة التحكم', 'Dashboard')} />

            <div className="space-y-6">
                {/* Executive KPI Strip */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {kpis.map((kpi) => {
                        const Icon = kpi.icon;
                        return (
                            <div
                                key={kpi.label}
                                className={`rounded-xl border border-[var(--color-border)] border-t-4 ${kpi.accent} bg-[var(--color-surface)] p-5 shadow-xs transition-all hover:shadow-sm`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-semibold text-[var(--color-text-muted)]">{kpi.label}</p>
                                        <p className="mt-2 text-2xl font-extrabold text-[var(--color-text)] tabular-nums">
                                            {kpi.value}
                                        </p>
                                    </div>
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-primary)]">
                                        <Icon className="h-5 w-5" />
                                    </div>
                                </div>
                                <p className="mt-3 pt-3 border-t border-[var(--color-border)] text-[11px] font-medium text-[var(--color-text-muted)]">
                                    {kpi.sub}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* Analytics Row: 7-Day Solid Bar Chart + Order Status Breakdown */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4 mb-6">
                            <div>
                                <h2 className="text-sm font-bold">{t('مبيعات آخر 7 أيام', 'Last 7 Days Sales')}</h2>
                                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                    {t('إجمالي الإيرادات اليومية للطلبات المؤكدة والجارية', 'Daily revenue for confirmed and active orders')}
                                </p>
                            </div>
                            <Badge variant="primary">{currency}</Badge>
                        </div>

                        <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4">
                            {salesChart.map((day) => {
                                const pct = Math.max(8, Math.round((Number(day.revenue || 0) / maxRevenue) * 100));
                                return (
                                    <div key={day.date} className="group flex flex-col items-center h-full justify-end gap-2">
                                        <div className="relative w-full flex-1 flex items-end justify-center">
                                            <div className="pointer-events-none absolute -top-9 z-10 hidden group-hover:block whitespace-nowrap rounded-md bg-[var(--color-secondary)] px-2 py-1 text-[10px] font-bold text-white shadow">
                                                {day.revenue} {currency} ({day.orders})
                                            </div>
                                            <div
                                                style={{ height: `${day.revenue > 0 ? pct : 6}%` }}
                                                className={`w-full max-w-[38px] rounded-t-md transition-all ${
                                                    day.revenue > 0
                                                        ? 'bg-[var(--color-primary)] group-hover:bg-[var(--color-primary-hover)]'
                                                        : 'bg-[var(--color-border)]'
                                                }`}
                                            />
                                        </div>
                                        <span className="text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                                            {day.date}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="lg:col-span-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col justify-between">
                        <div>
                            <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-4 mb-4">
                                {t('توزيع حالات الطلبات', 'Order Status Breakdown')}
                            </h2>
                            <div className="space-y-3.5">
                                {['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'cancelled'].map((key) => {
                                    const count = Number(statusBreakdown[key] || 0);
                                    const pct = Math.round((count / totalOrdersForBars) * 100);
                                    return (
                                        <div key={key} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-semibold text-[var(--color-text)]">{getOrderStatusLabel(key, locale)}</span>
                                                <span className="font-bold text-[var(--color-text-muted)] tabular-nums">{count}</span>
                                            </div>
                                            <div className="h-2 w-full rounded-full bg-[var(--color-bg)] overflow-hidden">
                                                <div
                                                    style={{ width: `${pct}%` }}
                                                    className={`h-full rounded-full ${
                                                        key === 'delivered'
                                                            ? 'bg-[var(--color-success)]'
                                                            : key === 'cancelled'
                                                                ? 'bg-[var(--color-danger)]'
                                                                : key === 'pending'
                                                                    ? 'bg-[var(--color-warning)]'
                                                                    : 'bg-[var(--color-primary)]'
                                                    }`}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Quick Shortcuts */}
                        <div className="mt-6 border-t border-[var(--color-border)] pt-4">
                            <p className="text-xs font-bold text-[var(--color-text-muted)] mb-2.5">{t('اختصارات سريعة', 'Quick Shortcuts')}</p>
                            <div className="grid grid-cols-2 gap-2">
                                {quickLinks.map((ql) => {
                                    const Icon = ql.icon;
                                    return (
                                        <Link
                                            key={ql.label}
                                            href={ql.href}
                                            className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-2 text-xs font-semibold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                                        >
                                            <Icon className="h-3.5 w-3.5 shrink-0" />
                                            <span className="truncate">{ql.label}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Row: Recent Orders + Low Stock Alerts */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
                            <h2 className="text-sm font-bold">{t('أحدث الطلبات الواردة', 'Recent Orders')}</h2>
                            <Link href={route('admin.orders.index')} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)] hover:underline">
                                {t('جميع الطلبات', 'All Orders')}
                                {isRtl ? <ArrowUpLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                            </Link>
                        </div>
                        {recentOrders.length === 0 ? (
                            <div className="p-10 text-center text-sm text-[var(--color-text-muted)]">
                                {t('لا توجد طلبات مسجلة حتى الآن.', 'No orders recorded yet.')}
                            </div>
                        ) : (
                            <div className="divide-y divide-[var(--color-border)]">
                                {recentOrders.map((order) => {
                                    const st = ORDER_STATUS_META[order.status] || { variant: 'neutral' };
                                    return (
                                        <Link
                                            key={order.id}
                                            href={route('admin.orders.show', order.id)}
                                            className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 hover:bg-[var(--color-bg)] transition-colors"
                                        >
                                            <div>
                                                <p className="font-mono text-sm font-bold text-[var(--color-primary)]">{order.order_number}</p>
                                                <p className="text-xs text-[var(--color-text-muted)]">
                                                    {order.user?.name} • {t(`${order.items_count} منتجات`, `${order.items_count} items`)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <Badge variant={st.variant}>{getOrderStatusLabel(order.status, locale)}</Badge>
                                                <span className="text-sm font-extrabold tabular-nums">{order.total} {currency}</span>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" />
                                <h2 className="text-sm font-bold">{t('تنبيهات انخفاض المخزون', 'Low Stock Alerts')}</h2>
                            </div>
                            <Badge variant="warning">{lowStockProducts.length}</Badge>
                        </div>
                        {lowStockProducts.length === 0 ? (
                            <div className="p-8 text-center text-xs text-[var(--color-text-muted)]">
                                {t('جميع المنتجات بمخزون آمن حالياً.', 'All products currently have healthy stock levels.')}
                            </div>
                        ) : (
                            <div className="divide-y divide-[var(--color-border)]">
                                {lowStockProducts.map((p) => (
                                    <Link
                                        key={p.id}
                                        href={route('admin.products.edit', p.id)}
                                        className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--color-bg)] transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold truncate">{p.name}</p>
                                            <p className="text-[11px] font-mono text-[var(--color-text-muted)]">{p.sku || t('بدون SKU', 'No SKU')}</p>
                                        </div>
                                        <Badge variant={p.stock_quantity <= 0 ? 'danger' : 'warning'}>
                                            {t(`${p.stock_quantity} متبقي`, `${p.stock_quantity} left`)}
                                        </Badge>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
