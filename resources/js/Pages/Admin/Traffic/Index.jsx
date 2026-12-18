import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Activity, Users, UserPlus, Eye, TrendingUp, ShoppingCart,
    Smartphone, Monitor, Tablet, Globe, RefreshCw, Radio,
    ArrowUpRight, ArrowDownRight, Clock, Layers, Repeat, FileText, Mail, Phone
} from 'lucide-react';
import {
    ResponsiveContainer, ComposedChart, BarChart, Bar, Line,
    PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';
import AdminLayout from '@/Layouts/AdminLayout';
import StatCard from '@/Components/UI/StatCard';
import { useI18n } from '@/lib/i18n';

const DEVICE_COLORS = {
    mobile: '#0f766e',
    desktop: '#1d4ed8',
    tablet: '#d97706',
};

const SOURCE_COLORS = ['#0f766e', '#1d4ed8', '#7c3aed', '#d97706', '#059669', '#dc2626', '#475569'];

function ChartTooltip({ active, payload, label, dir }) {
    if (!active || !payload?.length) return null;
    return (
        <div
            dir={dir}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white shadow-lg"
        >
            {label && <p className="mb-1.5 font-bold text-slate-300">{label}</p>}
            <div className="space-y-1">
                {payload.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-slate-200">
                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: entry.color || entry.payload?.fill || '#0f766e' }}
                            />
                            {entry.name}
                        </span>
                        <span className="font-extrabold tabular-nums">
                            {Number(entry.value || 0).toLocaleString('en-US')}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function DeviceIcon({ type, className = 'h-4 w-4' }) {
    if (type === 'mobile') return <Smartphone className={className} />;
    if (type === 'tablet') return <Tablet className={className} />;
    return <Monitor className={className} />;
}

function GrowthBadge({ value }) {
    if (value === null || value === undefined) return null;
    const isPositive = value >= 0;
    return (
        <span
            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                isPositive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-700'
            }`}
        >
            {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(value)}%
        </span>
    );
}

export default function TrafficIndex({
    days = 30,
    lastUpdated,
    kpis,
    acquisitionSeries = [],
    funnel = [],
    onlineCustomers = [],
    onlineGuests = [],
    deviceBreakdown = [],
    trafficSources = [],
    topPages = [],
    recentAccounts = [],
}) {
    const { t, dir } = useI18n();
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [liveTab, setLiveTab] = useState('customers');

    const PERIODS = [
        { value: 7, label: t('آخر 7 أيام', 'Last 7 Days') },
        { value: 30, label: t('آخر 30 يوماً', 'Last 30 Days') },
        { value: 90, label: t('آخر 90 يوماً', 'Last 90 Days') },
        { value: 365, label: t('آخر سنة', 'Last Year') },
    ];

    const handlePeriodChange = (nextDays) => {
        router.get(
            route('admin.traffic.index'),
            { days: nextDays },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handleManualRefresh = () => {
        setRefreshing(true);
        router.reload({
            preserveScroll: true,
            preserveState: true,
            onFinish: () => setRefreshing(false),
        });
    };

    useEffect(() => {
        if (!autoRefresh) return undefined;
        const interval = setInterval(() => {
            router.reload({
                preserveScroll: true,
                preserveState: true,
                only: ['kpis', 'onlineCustomers', 'onlineGuests', 'recentAccounts', 'lastUpdated'],
            });
        }, 15000);
        return () => clearInterval(interval);
    }, [autoRefresh]);

    const totalDeviceVisits = deviceBreakdown.reduce((acc, d) => acc + d.visits, 0);

    return (
        <AdminLayout
            title={t('الزوار واكتساب العملاء', 'Visitors & Customer Acquisition')}
            subtitle={t('متابعة حية للمتواجدين الآن في المتجر، معدل تسجيل الحسابات، ومصادر الزيارات وقمع التحويل', 'Live view of active store visitors, sign-up conversion, traffic sources, and acquisition funnel')}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
                        {PERIODS.map((p) => {
                            const active = Number(days) === p.value;
                            return (
                                <button
                                    key={p.value}
                                    type="button"
                                    onClick={() => handlePeriodChange(p.value)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                        active
                                            ? 'bg-[var(--color-primary)] text-white'
                                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                                    }`}
                                >
                                    {p.label}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={() => setAutoRefresh((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            autoRefresh
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                        }`}
                        title={t('تحديث تلقائي كل 15 ثانية', 'Auto-refresh every 15 seconds')}
                    >
                        <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse' : ''}`} />
                        {autoRefresh ? t('مباشر (15ث)', 'Live (15s)') : t('تحديث يدوي', 'Manual Refresh')}
                    </button>

                    <button
                        type="button"
                        onClick={handleManualRefresh}
                        disabled={refreshing}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-60"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        {t('تحديث', 'Refresh')}
                    </button>
                </div>
            }
        >
            <Head title={t('الزوار واكتساب العملاء', 'Visitors & Acquisition')} />

            {/* Live Now Status Bar */}
            <div className="mb-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <Activity className="h-6 w-6" />
                            <span className="absolute -top-1 -end-1 flex h-3.5 w-3.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                                <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-600" />
                            </span>
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base font-extrabold text-[var(--color-text)]">
                                    {t('المتواجدون في المتجر الآن', 'Active in Store Right Now')}
                                </h2>
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                                    {t(`${kpis.online_total} متصل حالياً`, `${kpis.online_total} online now`)}
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                                {t('نشاط الزوار خلال آخر 5 دقائق • آخر تحديث:', 'Visitor activity in the last 5 minutes • Last updated:')}{' '}
                                <span className="font-bold tabular-nums">{lastUpdated}</span>
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-center">
                            <p className="text-[11px] font-medium text-[var(--color-text-muted)]">{t('عملاء مسجلون', 'Registered Customers')}</p>
                            <p className="mt-0.5 text-lg font-extrabold text-[var(--color-primary)] tabular-nums">
                                {kpis.online_customers_count}
                            </p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-center">
                            <p className="text-[11px] font-medium text-[var(--color-text-muted)]">{t('زوار ضيوف', 'Guest Visitors')}</p>
                            <p className="mt-0.5 text-lg font-extrabold text-[var(--color-text)] tabular-nums">
                                {kpis.online_guests_count}
                            </p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-center">
                            <p className="text-[11px] font-medium text-[var(--color-text-muted)]">{t('سلات نشطة (24س)', 'Active Carts (24h)')}</p>
                            <p className="mt-0.5 text-lg font-extrabold text-[var(--color-warning)] tabular-nums">
                                {kpis.active_carts_count}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 6 Simplified KPI StatCards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <StatCard
                    title={t('إجمالي الزيارات', 'Total Visits')}
                    value={Number(kpis.total_visits).toLocaleString('en-US')}
                    icon={Eye}
                    color="primary"
                    subtitle={
                        <span className="inline-flex items-center gap-1.5">
                            <span>{Number(kpis.unique_visitors).toLocaleString('en-US')} {t('زائر فريد', 'unique visitors')}</span>
                            <GrowthBadge value={kpis.visits_growth} />
                        </span>
                    }
                />
                <StatCard
                    title={t('الحسابات الجديدة', 'New Accounts')}
                    value={Number(kpis.new_accounts).toLocaleString('en-US')}
                    icon={UserPlus}
                    color="success"
                    subtitle={
                        <span className="inline-flex items-center gap-1.5">
                            <span>{t('إجمالي:', 'Total:')} {Number(kpis.total_customers).toLocaleString('en-US')}</span>
                            <GrowthBadge value={kpis.accounts_growth} />
                        </span>
                    }
                />
                <StatCard
                    title={t('معدل اكتساب العملاء', 'Acquisition Rate')}
                    value={`${kpis.acquisition_rate}%`}
                    icon={TrendingUp}
                    color="accent"
                    subtitle={t('نسبة الزوار المسجلين', 'Visitors who signed up')}
                />
                <StatCard
                    title={t('التحويل للشراء', 'Buyer Conversion')}
                    value={`${kpis.buyer_conversion_rate}%`}
                    icon={ShoppingCart}
                    color="warning"
                    subtitle={t('طلبات لكل زائر فريد', 'Orders per unique visitor')}
                />
                <StatCard
                    title={t('عمق التصفح', 'Browse Depth')}
                    value={kpis.avg_pages_per_visit}
                    icon={Layers}
                    color="slate"
                    subtitle={t('صفحة لكل زيارة', 'Pages per visit')}
                />
                <StatCard
                    title={t('العملاء العائدون', 'Returning Customers')}
                    value={`${kpis.returning_rate}%`}
                    icon={Repeat}
                    color="primary"
                    subtitle={t('لديهم طلبان أو أكثر', 'With 2+ orders')}
                />
            </div>

            {/* Main Chart + Conversion Funnel */}
            <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Visits & Registrations Time Series */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 xl:col-span-8">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-base font-extrabold text-[var(--color-text)]">
                                {t('حركة الزيارات واكتساب الحسابات الجديدة', 'Traffic & New Account Registrations')}
                            </h3>
                            <p className="text-xs text-[var(--color-text-muted)]">
                                {t('مقارنة يومية بين الزيارات، الزوار الفريدين، وتسجيلات الحسابات الجديدة', 'Daily comparison of total visits, unique visitors, and new sign-ups')}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[var(--color-text-muted)]">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-[#cbd5e1]" /> {t('الزيارات', 'Visits')}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-sm bg-[#0f766e]" /> {t('زوار فريدون', 'Unique Visitors')}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" /> {t('حسابات جديدة', 'New Accounts')}
                            </span>
                        </div>
                    </div>

                    <div className="h-80 w-full" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={acquisitionSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tick={{ fontSize: 11, fill: '#64748b' }}
                                    axisLine={{ stroke: '#e2e8f0' }}
                                    tickLine={false}
                                />
                                <YAxis
                                    yAxisId="left"
                                    tick={{ fontSize: 11, fill: '#64748b' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    yAxisId="right"
                                    orientation="right"
                                    allowDecimals={false}
                                    tick={{ fontSize: 11, fill: '#d97706' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <Tooltip content={<ChartTooltip dir={dir} />} />
                                <Bar
                                    yAxisId="left"
                                    dataKey="visits"
                                    name={t('إجمالي الزيارات', 'Total Visits')}
                                    fill="#cbd5e1"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={22}
                                />
                                <Bar
                                    yAxisId="left"
                                    dataKey="unique_visitors"
                                    name={t('زوار فريدون', 'Unique Visitors')}
                                    fill="#0f766e"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={22}
                                />
                                <Line
                                    yAxisId="right"
                                    type="monotone"
                                    dataKey="registrations"
                                    name={t('حسابات جديدة', 'New Accounts')}
                                    stroke="#d97706"
                                    strokeWidth={2.5}
                                    dot={{ r: 3, fill: '#d97706', strokeWidth: 0 }}
                                    activeDot={{ r: 5 }}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Conversion Funnel */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 xl:col-span-4">
                    <div className="mb-4">
                        <h3 className="text-base font-extrabold text-[var(--color-text)]">{t('قمع اكتساب وتحويل العملاء', 'Customer Acquisition Funnel')}</h3>
                        <p className="text-xs text-[var(--color-text-muted)]">
                            {t('رحلة الزائر من الدخول للمتجر حتى إتمام الطلب', 'Visitor journey from store arrival to order completion')}
                        </p>
                    </div>

                    <div className="space-y-4">
                        {funnel.map((step, idx) => {
                            const barColors = ['#0f766e', '#1d4ed8', '#d97706', '#059669'];
                            const color = barColors[idx] || '#0f766e';
                            return (
                                <div key={step.stage} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                                                style={{ backgroundColor: color }}
                                            >
                                                {idx + 1}
                                            </span>
                                            <span className="text-xs font-bold text-[var(--color-text)]">{step.stage}</span>
                                        </div>
                                        <span className="text-xs font-extrabold text-[var(--color-text)] tabular-nums">
                                            {Number(step.count).toLocaleString('en-US')}
                                            <span className="ms-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                                                ({step.percent}%)
                                            </span>
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                                        <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{
                                                width: `${Math.max(step.percent, step.count > 0 ? 4 : 0)}%`,
                                                backgroundColor: color,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Live Online Customers & Guests Panel */}
            <div className="mb-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="flex items-center gap-2 text-base font-extrabold text-[var(--color-text)]">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                            {t('العملاء والزوار الفاتحون للموقع الآن', 'Live Customers & Guests Online')}
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)]">
                            {t('عرض فوري لصفحة التصفح الحالية ونوع الجهاز والمتصفح لكل عميل أو زائر نشط', 'Real-time view of current page, device type, and browser for each active session')}
                        </p>
                    </div>

                    <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
                        <button
                            type="button"
                            onClick={() => setLiveTab('customers')}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                                liveTab === 'customers'
                                    ? 'bg-[var(--color-primary)] text-white'
                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                            }`}
                        >
                            {t('العملاء المسجلون', 'Registered Customers')} ({onlineCustomers.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setLiveTab('guests')}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                                liveTab === 'guests'
                                    ? 'bg-[var(--color-primary)] text-white'
                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                            }`}
                        >
                            {t('الزوار الضيوف', 'Guest Visitors')} ({kpis.online_guests_count})
                        </button>
                    </div>
                </div>

                {liveTab === 'customers' ? (
                    onlineCustomers.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-6 py-10 text-center">
                            <Users className="mx-auto mb-2 h-8 w-8 text-[var(--color-text-muted)] opacity-60" />
                            <p className="text-sm font-bold text-[var(--color-text)]">{t('لا يوجد عملاء مسجلون يتصفحون المتجر حالياً', 'No registered customers browsing right now')}</p>
                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                                {t('بمجرد تصفح أي عميل مسجل لصفحات المتجر سيظهر هنا فوراً مع الصفحة التي يشاهدها', 'As soon as a signed-in customer visits the store, they will appear here with their active page.')}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-start text-sm">
                                <thead>
                                    <tr className="border-b border-[var(--color-border)] text-xs font-bold text-[var(--color-text-muted)]">
                                        <th className="px-3 py-2.5 text-start">{t('العميل', 'Customer')}</th>
                                        <th className="px-3 py-2.5 text-start">{t('الصفحة الحالية', 'Current Page')}</th>
                                        <th className="px-3 py-2.5 text-start">{t('الجهاز والمتصفح', 'Device & Browser')}</th>
                                        <th className="px-3 py-2.5 text-start">{t('الطلبات', 'Orders')}</th>
                                        <th className="px-3 py-2.5 text-start">{t('آخر نشاط', 'Last Active')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-border)]">
                                    {onlineCustomers.map((c) => (
                                        <tr key={c.id} className="transition hover:bg-[var(--color-bg)]">
                                            <td className="px-3 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-xs font-extrabold text-white">
                                                        {(c.name || t('ع', 'C')).slice(0, 2)}
                                                        <span className="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-surface)] bg-emerald-500" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-bold text-[var(--color-text)]">{c.name}</p>
                                                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
                                                            <span className="inline-flex items-center gap-1">
                                                                <Mail className="h-3 w-3" /> {c.email}
                                                            </span>
                                                            {c.phone && (
                                                                <span className="inline-flex items-center gap-1" dir="ltr">
                                                                    <Phone className="h-3 w-3" /> {c.phone}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-bg)] px-2.5 py-1 text-xs font-bold text-[var(--color-text)]">
                                                    <FileText className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                    {c.page_title}
                                                </span>
                                                <p className="mt-0.5 font-mono text-[11px] text-[var(--color-text-muted)]" dir="ltr">
                                                    {c.path}
                                                </p>
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text)]">
                                                    <DeviceIcon type={c.device_type} className="h-4 w-4 text-[var(--color-text-muted)]" />
                                                    <span>{c.browser}</span>
                                                </div>
                                                <p className="mt-0.5 font-mono text-[11px] text-[var(--color-text-muted)]" dir="ltr">
                                                    {c.ip_address || '-'}
                                                </p>
                                            </td>
                                            <td className="px-3 py-3">
                                                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-700 tabular-nums">
                                                    {t(`${c.orders_count} طلب`, `${c.orders_count} orders`)}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3">
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                                    <Clock className="h-3 w-3" />
                                                    {c.last_seen_human}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                ) : onlineGuests.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-6 py-10 text-center">
                        <Globe className="mx-auto mb-2 h-8 w-8 text-[var(--color-text-muted)] opacity-60" />
                        <p className="text-sm font-bold text-[var(--color-text)]">{t('لا يوجد زوار ضيوف نشطون حالياً', 'No active guest visitors right now')}</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-start text-sm">
                            <thead>
                                <tr className="border-b border-[var(--color-border)] text-xs font-bold text-[var(--color-text-muted)]">
                                    <th className="px-3 py-2.5 text-start">{t('الزائر', 'Visitor')}</th>
                                    <th className="px-3 py-2.5 text-start">{t('الصفحة الحالية', 'Current Page')}</th>
                                    <th className="px-3 py-2.5 text-start">{t('مصدر الزيارة', 'Traffic Source')}</th>
                                    <th className="px-3 py-2.5 text-start">{t('الجهاز والمتصفح', 'Device & Browser')}</th>
                                    <th className="px-3 py-2.5 text-start">{t('آخر نشاط', 'Last Active')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {onlineGuests.map((g, idx) => (
                                    <tr key={`${g.session_short}-${idx}`} className="transition hover:bg-[var(--color-bg)]">
                                        <td className="px-3 py-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-600">
                                                    {t('ز', 'G')}
                                                </span>
                                                <div>
                                                    <p className="text-xs font-bold text-[var(--color-text)]">{t(`زائر #${g.session_short}`, `Guest #${g.session_short}`)}</p>
                                                    <p className="font-mono text-[11px] text-[var(--color-text-muted)]" dir="ltr">
                                                        {g.ip_address || '-'}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3">
                                            <p className="text-xs font-bold text-[var(--color-text)]">{g.page_title}</p>
                                            <p className="font-mono text-[11px] text-[var(--color-text-muted)]" dir="ltr">{g.path}</p>
                                        </td>
                                        <td className="px-3 py-3">
                                            <span className="rounded-lg bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)]">
                                                {g.referer_host}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3">
                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)]">
                                                <DeviceIcon type={g.device_type} className="h-4 w-4 text-[var(--color-text-muted)]" />
                                                <span>{g.browser}</span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3">
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                                <Clock className="h-3 w-3" />
                                                {g.last_seen_human}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Devices + Traffic Sources Charts */}
            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Devices Donut */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 lg:col-span-5">
                    <div className="mb-4">
                        <h3 className="text-base font-extrabold text-[var(--color-text)]">{t('توزيع الزيارات حسب الجهاز', 'Visits by Device')}</h3>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('نسبة التصفح من الجوال والكمبيوتر والتابلت', 'Breakdown across mobile, desktop, and tablet devices')}</p>
                    </div>

                    {deviceBreakdown.length === 0 ? (
                        <p className="py-12 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد بيانات أجهزة بعد', 'No device data available yet')}</p>
                    ) : (
                        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                            <div className="h-56 w-full" dir="ltr">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={deviceBreakdown}
                                            dataKey="visits"
                                            nameKey="name"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={52}
                                            outerRadius={82}
                                            paddingAngle={3}
                                        >
                                            {deviceBreakdown.map((entry) => (
                                                <Cell key={entry.key} fill={DEVICE_COLORS[entry.key] || '#475569'} />
                                            ))}
                                        </Pie>
                                        <Tooltip content={<ChartTooltip dir={dir} />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="space-y-3">
                                {deviceBreakdown.map((d) => {
                                    const pct = totalDeviceVisits > 0 ? Math.round((d.visits / totalDeviceVisits) * 100) : 0;
                                    return (
                                        <div key={d.key} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
                                            <div className="flex items-center justify-between">
                                                <span className="flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                                                    <span
                                                        className="h-3 w-3 rounded-full"
                                                        style={{ backgroundColor: DEVICE_COLORS[d.key] || '#475569' }}
                                                    />
                                                    {d.name}
                                                </span>
                                                <span className="text-xs font-extrabold text-[var(--color-text)] tabular-nums">
                                                    {pct}%
                                                </span>
                                            </div>
                                            <p className="mt-1 text-[11px] text-[var(--color-text-muted)] tabular-nums">
                                                {d.visits.toLocaleString('en-US')} {t('زيارة', 'visits')} • {d.unique_visitors.toLocaleString('en-US')} {t('زائر', 'visitors')}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Traffic Sources Horizontal Bar */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 lg:col-span-7">
                    <div className="mb-4">
                        <h3 className="text-base font-extrabold text-[var(--color-text)]">{t('مصادر الزيارات', 'Traffic Sources')}</h3>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('أكثر القنوات والمصادر جلباً للزوار إلى المتجر', 'Top channels and referrers driving visitors to your store')}</p>
                    </div>

                    {trafficSources.length === 0 ? (
                        <p className="py-12 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد بيانات مصادر زيارات بعد', 'No traffic source data yet')}</p>
                    ) : (
                        <div className="h-60 w-full" dir="ltr">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={trafficSources}
                                    layout="vertical"
                                    margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <YAxis
                                        type="category"
                                        dataKey="source"
                                        width={95}
                                        tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <Tooltip content={<ChartTooltip dir={dir} />} />
                                    <Bar dataKey="visits" name={t('الزيارات', 'Visits')} radius={[0, 6, 6, 0]} maxBarSize={24}>
                                        {trafficSources.map((entry, i) => (
                                            <Cell key={entry.source} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Insights: Top Pages & Recent Account Registrations */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Top Visited Pages */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 lg:col-span-6">
                    <div className="mb-4">
                        <h3 className="text-base font-extrabold text-[var(--color-text)]">{t('أكثر صفحات المتجر زيارة', 'Most Visited Pages')}</h3>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('الصفحات الأكثر جذباً لاهتمام الزوار خلال الفترة المحددة', 'Pages attracting the most visitor attention in the selected period')}</p>
                    </div>

                    {topPages.length === 0 ? (
                        <p className="py-10 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد زيارات مسجلة في هذه الفترة', 'No visits recorded during this period')}</p>
                    ) : (
                        <div className="space-y-3">
                            {topPages.map((p) => (
                                <div key={p.path} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
                                    <div className="mb-1.5 flex items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-bold text-[var(--color-text)]">{p.page_title}</p>
                                            <p className="truncate font-mono text-[11px] text-[var(--color-text-muted)]" dir="ltr">
                                                {p.path}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-end">
                                            <p className="text-xs font-extrabold text-[var(--color-text)] tabular-nums">
                                                {p.visits.toLocaleString('en-US')} {t('زيارة', 'visits')}
                                            </p>
                                            <p className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                                                {p.unique_visitors} {t('زائر', 'visitors')} ({p.share}%)
                                            </p>
                                        </div>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                        <div
                                            className="h-full rounded-full bg-[var(--color-primary)]"
                                            style={{ width: `${Math.min(100, Math.max(p.share, 3))}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent Account Registrations */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 lg:col-span-6">
                    <div className="mb-4">
                        <h3 className="text-base font-extrabold text-[var(--color-text)]">{t('أحدث الحسابات المسجلة', 'Recent Account Sign-Ups')}</h3>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('آخر العملاء المنضمين للمتجر مع حالة تواجدهم وعدد طلباتهم', 'Latest customers who joined your store, their live status, and order count')}</p>
                    </div>

                    {recentAccounts.length === 0 ? (
                        <p className="py-10 text-center text-xs text-[var(--color-text-muted)]">{t('لا توجد حسابات عملاء مسجلة بعد', 'No customer accounts registered yet')}</p>
                    ) : (
                        <div className="divide-y divide-[var(--color-border)]">
                            {recentAccounts.map((acc) => (
                                <div key={acc.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-bg)] text-xs font-extrabold text-[var(--color-primary)] border border-[var(--color-border)]">
                                            {(acc.name || t('ع', 'C')).slice(0, 2)}
                                            {acc.is_online && (
                                                <span className="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-surface)] bg-emerald-500" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate text-sm font-bold text-[var(--color-text)]">{acc.name}</p>
                                                {acc.is_online && (
                                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                        {t('متصل الآن', 'Online')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="truncate text-xs text-[var(--color-text-muted)]">{acc.email}</p>
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-end">
                                        <span className="inline-block rounded-lg bg-[var(--color-bg)] px-2 py-0.5 text-xs font-bold text-[var(--color-text)] tabular-nums">
                                            {t(`${acc.orders_count} طلب`, `${acc.orders_count} orders`)}
                                        </span>
                                        <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">{acc.created_human}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
