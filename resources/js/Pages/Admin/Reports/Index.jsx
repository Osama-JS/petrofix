import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle, BarChart3, Calendar, FileDown, Package, Printer, ShoppingBag, Tag, TrendingUp, Users, Wallet
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import { Price } from '@/Components/UI/CurrencySymbol';
import { useI18n } from '@/lib/i18n';

export default function AdminReportsIndex({
    activeType = 'sales',
    filters = {},
    salesSummary = {},
    paymentBreakdown = [],
    dailySales = [],
    topProducts = [],
    inventoryProducts = [],
    inventoryStats = {},
    topCustomers = [],
    customerStats = {},
    couponsReport = [],
}) {
    const { t } = useI18n();
    const [from, setFrom] = useState(filters.from || '');
    const [to, setTo] = useState(filters.to || '');

    const reportTabs = [
        { id: 'sales', label: t('المبيعات والضريبة', 'Sales & VAT'), icon: Wallet },
        { id: 'products', label: t('أفضل المنتجات', 'Top Products'), icon: TrendingUp },
        { id: 'inventory', label: t('المخزون والتزويد', 'Inventory & Stock'), icon: Package },
        { id: 'customers', label: t('العملاء والنمو', 'Customers & VIP'), icon: Users },
        { id: 'coupons', label: t('أداء الكوبونات', 'Coupons ROI'), icon: Tag },
    ];

    const navigateReport = (nextType, nextFrom = from, nextTo = to) => {
        router.get(
            route('admin.reports.index'),
            { type: nextType, from: nextFrom, to: nextTo },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const applyPresetDays = (days) => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - days);
        const f = start.toISOString().slice(0, 10);
        const tDate = end.toISOString().slice(0, 10);
        setFrom(f);
        setTo(tDate);
        navigateReport(activeType, f, tDate);
    };

    const printUrl = route('admin.reports.print', {
        type: activeType,
        from,
        to,
        download: 1,
    });

    return (
        <AdminLayout
            title={t('مركز التقارير الإدارية والطباعة (PDF)', 'Executive Business Reports & PDF Export')}
            subtitle={t('تقارير مالية وتسويقية وتشغيلية دقيقة تساعدك في اتخاذ قرارات نمو المتجر مع طباعة احترافية كملفات PDF.', 'Actionable sales, inventory, customer retention, and coupon ROI reports ready to export as A4 PDF.')}
            actions={
                <a
                    href={printUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                >
                    <Printer className="h-4 w-4" />
                    {t('طباعة / تحميل التقرير PDF', 'Print / Export PDF')}
                </a>
            }
        >
            <Head title={t('التقارير الإدارية', 'Business Reports')} />

            <div className="space-y-6">
                {/* Date Range & Presets Bar */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-wrap items-end justify-between gap-4">
                    <div className="flex flex-wrap items-end gap-3">
                        <div>
                            <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">
                                <Calendar className="inline h-3 w-3 me-1" />
                                {t('من تاريخ', 'From Date')}
                            </label>
                            <input
                                type="date"
                                value={from}
                                onChange={(e) => setFrom(e.target.value)}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">
                                {t('إلى تاريخ', 'To Date')}
                            </label>
                            <input
                                type="date"
                                value={to}
                                onChange={(e) => setTo(e.target.value)}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                            />
                        </div>
                        <Button size="sm" onClick={() => navigateReport(activeType, from, to)}>
                            {t('تحديث التقرير', 'Apply Filter')}
                        </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { label: t('7 أيام', '7 Days'), days: 7 },
                            { label: t('30 يوم', '30 Days'), days: 30 },
                            { label: t('90 يوم', '90 Days'), days: 90 },
                            { label: t('سنة', '1 Year'), days: 365 },
                        ].map((p) => (
                            <button
                                key={p.days}
                                type="button"
                                onClick={() => applyPresetDays(p.days)}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Report Type Tabs */}
                <div className="flex flex-wrap gap-2">
                    {reportTabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeType === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => navigateReport(tab.id)}
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* 1. SALES & VAT REPORT */}
                {activeType === 'sales' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('إجمالي المبيعات', 'Gross Sales')}</p>
                                <p className="mt-1 text-xl font-extrabold text-[var(--color-primary)]"><Price amount={Number(salesSummary.gross_sales || 0).toFixed(2)} /></p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('عدد الطلبات', 'Total Orders')}</p>
                                <p className="mt-1 text-xl font-extrabold tabular-nums">{salesSummary.orders_count || 0}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('ضريبة القيمة المضافة المحصّلة', 'VAT Collected')}</p>
                                <p className="mt-1 text-xl font-extrabold"><Price amount={Number(salesSummary.vat_collected || 0).toFixed(2)} /></p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('متوسط قيمة الطلب (AOV)', 'Average Order Value')}</p>
                                <p className="mt-1 text-xl font-extrabold"><Price amount={Number(salesSummary.avg_order_value || 0).toFixed(2)} /></p>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                            <h3 className="text-sm font-extrabold mb-4">{t('التفصيل اليومي للمبيعات والضريبة', 'Daily Sales & VAT Breakdown')}</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                            <th className="p-3 text-start">{t('التاريخ', 'Date')}</th>
                                            <th className="p-3 text-start">{t('الطلبات', 'Orders')}</th>
                                            <th className="p-3 text-start">{t('المجموع الفرعي', 'Subtotal')}</th>
                                            <th className="p-3 text-start">{t('الخصومات', 'Discounts')}</th>
                                            <th className="p-3 text-start">{t('الضريبة', 'VAT')}</th>
                                            <th className="p-3 text-start">{t('الإجمالي', 'Total')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--color-border)]">
                                        {dailySales.length === 0 ? (
                                            <tr><td colSpan={6} className="py-8 text-center text-[var(--color-text-muted)]">{t('لا توجد مبيعات في هذه الفترة.', 'No sales in this period.')}</td></tr>
                                        ) : dailySales.map((row) => (
                                            <tr key={row.day} className="hover:bg-[var(--color-bg)]/50">
                                                <td className="p-3 font-mono font-bold">{row.day}</td>
                                                <td className="p-3 font-bold tabular-nums">{row.orders_count}</td>
                                                <td className="p-3"><Price amount={Number(row.subtotal).toFixed(2)} /></td>
                                                <td className="p-3 text-[var(--color-success)]"><Price amount={Number(row.discount).toFixed(2)} /></td>
                                                <td className="p-3"><Price amount={Number(row.vat).toFixed(2)} /></td>
                                                <td className="p-3 font-extrabold text-[var(--color-primary)]"><Price amount={Number(row.total).toFixed(2)} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. TOP PRODUCTS REPORT */}
                {activeType === 'products' && (
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                        <h3 className="text-sm font-extrabold mb-4">{t('أفضل المنتجات مبيعاً وإيراداً', 'Top Selling Products by Revenue')}</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                        <th className="p-3 text-start">#</th>
                                        <th className="p-3 text-start">{t('المنتج', 'Product')}</th>
                                        <th className="p-3 text-start">SKU</th>
                                        <th className="p-3 text-start">{t('الكمية المباعة', 'Units Sold')}</th>
                                        <th className="p-3 text-start">{t('إجمالي الإيرادات', 'Total Revenue')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-border)]">
                                    {topProducts.length === 0 ? (
                                        <tr><td colSpan={5} className="py-8 text-center text-[var(--color-text-muted)]">{t('لا توجد مبيعات منتجات في هذه الفترة.', 'No product sales in this period.')}</td></tr>
                                    ) : topProducts.map((p, idx) => (
                                        <tr key={p.product_id || idx}>
                                            <td className="p-3 font-bold">{idx + 1}</td>
                                            <td className="p-3 font-bold">{p.product_name}</td>
                                            <td className="p-3 font-mono text-[var(--color-text-muted)]">{p.sku || '—'}</td>
                                            <td className="p-3 font-extrabold tabular-nums">{p.units_sold}</td>
                                            <td className="p-3 font-extrabold text-[var(--color-primary)]"><Price amount={Number(p.revenue).toFixed(2)} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 3. INVENTORY REPORT */}
                {activeType === 'inventory' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('إجمالي الأصناف', 'Total SKUs')}</p>
                                <p className="mt-1 text-xl font-extrabold tabular-nums">{inventoryStats.total_skus || 0}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('مخزون منخفض', 'Low Stock')}</p>
                                <p className="mt-1 text-xl font-extrabold text-[var(--color-warning)] tabular-nums">{inventoryStats.low_stock || 0}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('نفذ من المخزون', 'Out of Stock')}</p>
                                <p className="mt-1 text-xl font-extrabold text-[var(--color-danger)] tabular-nums">{inventoryStats.out_of_stock || 0}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('القيمة التقديرية للمخزون', 'Inventory Valuation')}</p>
                                <p className="mt-1 text-xl font-extrabold text-[var(--color-primary)]"><Price amount={Number(inventoryStats.stock_valuation || 0).toFixed(2)} /></p>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                        <th className="p-3 text-start">{t('المنتج', 'Product')}</th>
                                        <th className="p-3 text-start">{t('القسم', 'Category')}</th>
                                        <th className="p-3 text-start">{t('الكمية المتوفرة', 'Stock')}</th>
                                        <th className="p-3 text-start">{t('حد التنبيه', 'Threshold')}</th>
                                        <th className="p-3 text-start">{t('الحالة', 'Status')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-border)]">
                                    {inventoryProducts.map((p) => {
                                        const isOut = p.stock_quantity <= 0;
                                        const isLow = !isOut && p.stock_quantity <= p.low_stock_threshold;
                                        return (
                                            <tr key={p.id}>
                                                <td className="p-3 font-bold">{p.name}</td>
                                                <td className="p-3 text-[var(--color-text-muted)]">{p.category?.name || '—'}</td>
                                                <td className="p-3 font-extrabold tabular-nums">{p.stock_quantity}</td>
                                                <td className="p-3 tabular-nums">{p.low_stock_threshold}</td>
                                                <td className="p-3">
                                                    <Badge variant={isOut ? 'danger' : isLow ? 'warning' : 'success'}>
                                                        {isOut ? t('نفذ', 'Out') : isLow ? t('منخفض — يحتاج تزويد', 'Low — Reorder') : t('متوفر', 'Healthy')}
                                                    </Badge>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 4. CUSTOMERS & RETENTION REPORT */}
                {activeType === 'customers' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('إجمالي العملاء', 'Total Customers')}</p>
                                <p className="mt-1 text-xl font-extrabold tabular-nums">{customerStats.total_customers || 0}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('العملاء المتكررون (طلبان فأكثر)', 'Repeat Buyers (2+ Orders)')}</p>
                                <p className="mt-1 text-xl font-extrabold text-[var(--color-success)] tabular-nums">{customerStats.repeat_customers || 0}</p>
                            </div>
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                                <p className="text-xs text-[var(--color-text-muted)]">{t('معدل الاحتفاظ بالعملاء', 'Customer Retention Rate')}</p>
                                <p className="mt-1 text-xl font-extrabold text-[var(--color-primary)] tabular-nums">{customerStats.retention_rate || 0}%</p>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                        <th className="p-3 text-start">#</th>
                                        <th className="p-3 text-start">{t('العميل', 'Customer')}</th>
                                        <th className="p-3 text-start">{t('البريد الإلكتروني', 'Email')}</th>
                                        <th className="p-3 text-start">{t('الطلبات خلال الفترة', 'Orders')}</th>
                                        <th className="p-3 text-start">{t('إجمالي الإنفاق', 'Total Spend')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-border)]">
                                    {topCustomers.map((c, idx) => (
                                        <tr key={c.id}>
                                            <td className="p-3 font-bold">{idx + 1}</td>
                                            <td className="p-3 font-bold">{c.name}</td>
                                            <td className="p-3 text-[var(--color-text-muted)]">{c.email}</td>
                                            <td className="p-3 font-bold tabular-nums">{c.orders_count ?? 0}</td>
                                            <td className="p-3 font-extrabold text-[var(--color-primary)]"><Price amount={Number(c.total_spent || 0).toFixed(2)} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 5. COUPONS ROI REPORT */}
                {activeType === 'coupons' && (
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 overflow-x-auto">
                        <h3 className="text-sm font-extrabold mb-4">{t('تقرير أداء الكوبونات والعروض الترويجية', 'Coupons & Promotions ROI')}</h3>
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                    <th className="p-3 text-start">{t('الكود', 'Code')}</th>
                                    <th className="p-3 text-start">{t('القيمة', 'Value')}</th>
                                    <th className="p-3 text-start">{t('إجمالي الاستخدام', 'Total Uses')}</th>
                                    <th className="p-3 text-start">{t('طلبات الفترة', 'Period Orders')}</th>
                                    <th className="p-3 text-start">{t('خصومات الفترة', 'Period Discounts')}</th>
                                    <th className="p-3 text-start">{t('مبيعات الفترة', 'Period Revenue')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {couponsReport.map((cp) => (
                                    <tr key={cp.id}>
                                        <td className="p-3 font-mono font-extrabold text-[var(--color-primary)]">{cp.code}</td>
                                        <td className="p-3">{cp.type === 'percent' ? `${cp.value}%` : <Price amount={cp.value} />}</td>
                                        <td className="p-3 font-bold tabular-nums">{cp.used_count}</td>
                                        <td className="p-3 tabular-nums">{cp.period_orders}</td>
                                        <td className="p-3 text-[var(--color-warning)]"><Price amount={Number(cp.period_discount).toFixed(2)} /></td>
                                        <td className="p-3 font-extrabold text-[var(--color-success)]"><Price amount={Number(cp.period_revenue).toFixed(2)} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
