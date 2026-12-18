import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    PieChart, Pie, Cell, BarChart
} from 'recharts';
import {
    CheckCircle2, CreditCard, Package, ShoppingBag, TrendingUp, Users, Wallet
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import StatCard from '@/Components/UI/StatCard';
import Badge from '@/Components/UI/Badge';
import { useI18n } from '@/lib/i18n';

const SOLID_DONUT_COLORS = ['#0F766E', '#1D4ED8', '#D97706', '#15803D', '#B91C1C', '#64748B', '#1E293B'];

function ChartTooltip({ active, payload, label, currency, dir }) {
    if (!active || !payload || !payload.length) return null;
    return (
        <div dir={dir} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-secondary)] px-3.5 py-2.5 text-xs text-white shadow-lg">
            {label && <p className="font-bold mb-1.5 border-b border-white/15 pb-1">{label}</p>}
            <div className="space-y-1">
                {payload.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-4">
                        <span className="inline-flex items-center gap-1.5 opacity-85">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                            {entry.name}:
                        </span>
                        <span className="font-extrabold tabular-nums">
                            {entry.dataKey === 'revenue' ? `${Number(entry.value).toLocaleString('en-US')} ${currency}` : entry.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function AnalyticsIndex({
    days = 30,
    kpis = {},
    revenueSeries = [],
    statusCounts = [],
    paymentBreakdown = [],
    categorySales = [],
    topProducts = [],
    topCustomers = [],
}) {
    const { storeSettings } = usePage().props;
    const { t, dir, currency: getCurrency } = useI18n();
    const currency = getCurrency(storeSettings);
    const primaryColor = storeSettings?.theme?.primary || '#0F766E';
    const accentColor = storeSettings?.theme?.accent || '#D97706';
    const secondaryColor = storeSettings?.theme?.secondary || '#1E293B';

    const PERIODS = [
        { days: 7, label: t('آخر 7 أيام', 'Last 7 Days') },
        { days: 30, label: t('آخر 30 يوماً', 'Last 30 Days') },
        { days: 90, label: t('آخر 90 يوماً', 'Last 90 Days') },
        { days: 365, label: t('آخر سنة', 'Last Year') },
    ];

    const switchPeriod = (nextDays) => {
        router.get(route('admin.analytics.index'), { days: nextDays }, { preserveState: true, preserveScroll: true });
    };

    const totalStatusOrders = statusCounts.reduce((acc, s) => acc + Number(s.value || 0), 0) || 1;

    return (
        <AdminLayout
            title={t('التقارير والإحصائيات الشاملة', 'Reports & Analytics')}
            subtitle={t('رؤية تحليلية متكاملة لأداء المبيعات، الطلبات، بوابات الدفع، والمنتجات الأكثر مبيعاً.', 'Comprehensive overview of sales performance, orders, payment gateways, and top-selling products.')}
            actions={
                <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 gap-1">
                    {PERIODS.map((p) => (
                        <button
                            key={p.days}
                            type="button"
                            onClick={() => switchPeriod(p.days)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                Number(days) === p.days
                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            }
        >
            <Head title={t('التقارير والإحصائيات', 'Reports & Analytics')} />

            <div className="space-y-6">
                {/* 6 Simplified Executive KPI Cards */}
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                    <StatCard
                        label={t('إجمالي الإيرادات', 'Total Revenue')}
                        value={`${Number(kpis.total_revenue || 0).toLocaleString('en-US')} ${currency}`}
                        icon={Wallet}
                        tone="primary"
                    />
                    <StatCard
                        label={t('المدفوع فعلياً', 'Collected Revenue')}
                        value={`${Number(kpis.paid_revenue || 0).toLocaleString('en-US')} ${currency}`}
                        icon={CreditCard}
                        tone="success"
                    />
                    <StatCard
                        label={t('متوسط قيمة الطلب', 'Avg. Order Value')}
                        value={`${Number(kpis.avg_order_value || 0).toLocaleString('en-US')} ${currency}`}
                        icon={TrendingUp}
                        tone="accent"
                    />
                    <StatCard
                        label={t('نسبة التسليم', 'Delivery Rate')}
                        value={`${kpis.completion_rate ?? 0}%`}
                        icon={CheckCircle2}
                        tone="success"
                    />
                    <StatCard
                        label={t('القطع المباعة', 'Items Sold')}
                        value={kpis.items_sold ?? 0}
                        icon={ShoppingBag}
                        tone="secondary"
                    />
                    <StatCard
                        label={t('عملاء جدد', 'New Customers')}
                        value={kpis.new_customers ?? 0}
                        icon={Users}
                        tone="primary"
                    />
                </div>

                {/* Row 1: Revenue & Orders Composed Chart + Order Status Donut Chart */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                            <div>
                                <h2 className="text-base font-extrabold">{t('نمو المبيعات وعدد الطلبات', 'Revenue & Order Growth')}</h2>
                                <p className="text-xs text-[var(--color-text-muted)]">{t('مقارنة الإيرادات اليومية مع حجم الطلبات خلال الفترة المختارة', 'Daily revenue compared with order volume over the selected period')}</p>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-bold">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: primaryColor }} />
                                    {t(`الإيرادات (${currency})`, `Revenue (${currency})`)}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accentColor }} />
                                    {t('الطلبات', 'Orders')}
                                </span>
                            </div>
                        </div>

                        <div className="h-72 w-full" dir="ltr">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={revenueSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<ChartTooltip currency={currency} dir={dir} />} />
                                    <Bar yAxisId="left" dataKey="revenue" name={t('الإيرادات', 'Revenue')} fill={primaryColor} radius={[6, 6, 0, 0]} maxBarSize={32} />
                                    <Line yAxisId="right" type="monotone" dataKey="orders" name={t('الطلبات', 'Orders')} stroke={accentColor} strokeWidth={2.5} dot={{ r: 3.5, fill: accentColor }} />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="lg:col-span-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col">
                        <div className="mb-4">
                            <h2 className="text-base font-extrabold">{t('توزيع حالات الطلبات', 'Order Status Distribution')}</h2>
                            <p className="text-xs text-[var(--color-text-muted)]">{t('نسبة كل حالة من إجمالي طلبات الفترة', 'Share of each status across total period orders')}</p>
                        </div>

                        {statusCounts.length === 0 ? (
                            <div className="flex-1 flex items-center justify-center text-xs text-[var(--color-text-muted)] py-12">
                                {t('لا توجد طلبات خلال هذه الفترة لعرض الرسم البياني.', 'No orders during this period to display.')}
                            </div>
                        ) : (
                            <>
                                <div className="h-52 w-full" dir="ltr">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={statusCounts}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={52}
                                                outerRadius={80}
                                                paddingAngle={3}
                                            >
                                                {statusCounts.map((entry, idx) => (
                                                    <Cell key={entry.key} fill={SOLID_DONUT_COLORS[idx % SOLID_DONUT_COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip content={<ChartTooltip currency={currency} dir={dir} />} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="mt-3 space-y-2 border-t border-[var(--color-border)] pt-3">
                                    {statusCounts.map((s, idx) => (
                                        <div key={s.key} className="flex items-center justify-between text-xs">
                                            <span className="inline-flex items-center gap-2 font-semibold">
                                                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: SOLID_DONUT_COLORS[idx % SOLID_DONUT_COLORS.length] }} />
                                                {s.name}
                                            </span>
                                            <span className="font-bold tabular-nums text-[var(--color-text-muted)]">
                                                {s.value} ({Math.round((s.value / totalStatusOrders) * 100)}%)
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Row 2: Payment Methods Chart + Category Sales Chart */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <div className="mb-5">
                            <h2 className="text-base font-extrabold">{t('أداء بوابات الدفع الإلكتروني', 'Payment Gateway Performance')}</h2>
                            <p className="text-xs text-[var(--color-text-muted)]">{t('الإيرادات حسب وسيلة الدفع (هايبر باي، تمارا، تابي، عند الاستلام)', 'Revenue by payment method (HyperPay, Tamara, Tabby, Cash on Delivery)')}</p>
                        </div>

                        {paymentBreakdown.length === 0 ? (
                            <div className="py-14 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد بيانات دفع خلال هذه الفترة.', 'No payment data available for this period.')}</div>
                        ) : (
                            <div className="h-60 w-full" dir="ltr">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={paymentBreakdown} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                        <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#0F172A' }} width={110} axisLine={false} tickLine={false} />
                                        <Tooltip content={<ChartTooltip currency={currency} dir={dir} />} />
                                        <Bar dataKey="revenue" name={t('الإيرادات', 'Revenue')} fill={secondaryColor} radius={[0, 6, 6, 0]} barSize={22} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <div className="mb-5">
                            <h2 className="text-base font-extrabold">{t('المبيعات حسب الأقسام', 'Sales by Category')}</h2>
                            <p className="text-xs text-[var(--color-text-muted)]">{t('أعلى الأقسام تحقيقاً للإيرادات في متجرك', 'Top revenue-generating categories in your store')}</p>
                        </div>

                        {categorySales.length === 0 ? (
                            <div className="py-14 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد مبيعات أقسام خلال هذه الفترة.', 'No category sales during this period.')}</div>
                        ) : (
                            <div className="h-60 w-full" dir="ltr">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={categorySales} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                        <Tooltip content={<ChartTooltip currency={currency} dir={dir} />} />
                                        <Bar dataKey="revenue" name={t('الإيرادات', 'Revenue')} fill={primaryColor} radius={[6, 6, 0, 0]} maxBarSize={36} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>
                </div>

                {/* Row 3: Top Products & Top Customers Tables */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
                            <h2 className="text-sm font-extrabold">{t('أكثر المنتجات مبيعاً', 'Top Selling Products')}</h2>
                            <Link href={route('admin.products.index')} className="text-xs font-bold text-[var(--color-primary)] hover:underline">
                                {t('إدارة المنتجات', 'Manage Products')}
                            </Link>
                        </div>
                        <div className="divide-y divide-[var(--color-border)]">
                            {topProducts.length === 0 ? (
                                <p className="p-8 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد منتجات بعد.', 'No products yet.')}</p>
                            ) : (
                                topProducts.map((p) => (
                                    <Link
                                        key={p.id}
                                        href={route('admin.products.edit', p.id)}
                                        className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-[var(--color-bg)] transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-bg)] text-[var(--color-primary)] border border-[var(--color-border)]">
                                                <Package className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold truncate">{p.name}</p>
                                                <p className="text-xs text-[var(--color-text-muted)]">{p.category?.name || t('بدون قسم', 'Uncategorized')} • {t('السعر:', 'Price:')} {p.sale_price ?? p.price} {currency}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <Badge variant="primary">{t(`${p.sales_count} مبيعة`, `${p.sales_count} sold`)}</Badge>
                                            <Badge variant={p.stock_quantity <= 5 ? 'warning' : 'success'}>{t(`${p.stock_quantity} متبقي`, `${p.stock_quantity} left`)}</Badge>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="lg:col-span-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                        <div className="border-b border-[var(--color-border)] px-6 py-4">
                            <h2 className="text-sm font-extrabold">{t('أفضل العملاء إنفاقاً', 'Top Spending Customers')}</h2>
                        </div>
                        <div className="divide-y divide-[var(--color-border)]">
                            {topCustomers.length === 0 ? (
                                <p className="p-8 text-center text-xs text-[var(--color-text-muted)]">{t('لا يوجد عملاء بعد.', 'No customers yet.')}</p>
                            ) : (
                                topCustomers.map((c) => (
                                    <div key={c.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold truncate">{c.name}</p>
                                            <p className="text-xs text-[var(--color-text-muted)] truncate">{c.phone || c.email}</p>
                                        </div>
                                        <div className="text-end shrink-0 tabular-nums">
                                            <p className="text-sm font-extrabold text-[var(--color-primary)]">
                                                {Number(c.total_spent || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} {currency}
                                            </p>
                                            <p className="text-[11px] text-[var(--color-text-muted)]">{t(`${c.orders_count || 0} طلبات`, `${c.orders_count || 0} orders`)}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
