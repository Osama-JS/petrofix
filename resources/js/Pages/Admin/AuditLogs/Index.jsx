import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Activity, Clock, Eye, ShieldAlert, Trash2, Users } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import StatCard from '@/Components/UI/StatCard';
import Badge from '@/Components/UI/Badge';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

const METHOD_VARIANT = {
    POST: 'primary',
    PUT: 'warning',
    PATCH: 'warning',
    DELETE: 'danger',
};

export default function AdminAuditLogsIndex({ logs, admins = [], modules = [], stats = {}, filters = {} }) {
    const { t, isRtl, locale } = useI18n();
    const [selectedLog, setSelectedLog] = useState(null);

    const adminOptions = admins.map((a) => ({ value: String(a.id), label: `${a.name} (${a.email})` }));
    const moduleOptions = modules.map((m) => ({ value: m, label: m }));
    const methodOptions = [
        { value: 'POST', label: 'POST' },
        { value: 'PUT', label: 'PUT' },
        { value: 'PATCH', label: 'PATCH' },
        { value: 'DELETE', label: 'DELETE' },
    ];

    const updateFilter = (patch) => {
        const next = { ...filters, ...patch, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.audit-logs.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const columns = [
        {
            key: 'user',
            label: t('المستخدم الإداري', 'Admin User'),
            render: (row) => (
                <div>
                    <p className="font-bold text-[var(--color-text)]">{row.user?.name || t('غير معروف', 'Unknown')}</p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{row.user?.email || '—'}</p>
                </div>
            ),
        },
        {
            key: 'action',
            label: t('العملية والحركة', 'Action'),
            render: (row) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                        <Badge variant={METHOD_VARIANT[row.method] || 'neutral'}>{row.method}</Badge>
                        <span className="font-bold text-xs">{isRtl ? row.action_ar : (row.action_en || row.action_ar)}</span>
                    </div>
                    {row.route_name && <p className="font-mono text-[10px] text-[var(--color-text-muted)]">{row.route_name}</p>}
                </div>
            ),
        },
        {
            key: 'module',
            label: t('القسم', 'Module'),
            render: (row) => <Badge variant="neutral">{row.module}</Badge>,
        },
        {
            key: 'ip_address',
            label: 'IP',
            render: (row) => <span className="font-mono text-xs text-[var(--color-text-muted)]">{row.ip_address || '—'}</span>,
        },
        {
            key: 'created_at',
            label: t('التاريخ والوقت', 'Timestamp'),
            render: (row) => (
                <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    {row.created_at ? new Date(row.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA') : '—'}
                </span>
            ),
        },
        {
            key: 'details',
            label: t('التفاصيل', 'Inspect'),
            render: (row) => (
                <button
                    type="button"
                    onClick={() => setSelectedLog(row)}
                    className="rounded-lg border border-[var(--color-border)] p-1.5 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                    title={t('عرض تفاصيل العملية', 'Inspect Details')}
                >
                    <Eye className="h-4 w-4" />
                </button>
            ),
        },
    ];

    return (
        <AdminLayout
            title={t('سجل حركات وعمليات الإداريين', 'Admin Activity & Audit Logs')}
            subtitle={t('تتبع دقيق وتلقائي لجميع عمليات الإضافة والتعديل والحذف التي يقوم بها فريق الإدارة مع بحث وفلترة متقدمة.', 'Automatic, granular audit trail of all admin create, update, and delete actions with advanced filtering.')}
        >
            <Head title={t('سجل عمليات الإداريين', 'Admin Audit Logs')} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard label={t('إجمالي العمليات المسجلة', 'Total Logged Actions')} value={stats.total ?? 0} icon={Activity} tone="primary" />
                    <StatCard label={t('عمليات اليوم', 'Actions Today')} value={stats.today ?? 0} icon={Clock} tone="success" />
                    <StatCard label={t('عمليات الحذف', 'Delete Operations')} value={stats.deletes ?? 0} icon={Trash2} tone="warning" />
                    <StatCard label={t('الإداريون النشطون', 'Active Admins')} value={stats.unique_admins ?? 0} icon={Users} tone="secondary" />
                </div>

                <DataTable
                    columns={columns}
                    data={logs.data}
                    pagination={logs}
                    routeUrl={route('admin.audit-logs.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث في العمليات، المسارات، أو عنوان IP...', 'Search actions, routes, URLs, or IP...')}
                    filterSlot={
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="w-48">
                                <SelectInput
                                    isClearable
                                    placeholder={t('المستخدم الإداري', 'Admin User')}
                                    options={adminOptions}
                                    value={adminOptions.find((o) => o.value === String(filters.user_id)) || null}
                                    onChange={(opt) => updateFilter({ user_id: opt?.value })}
                                />
                            </div>
                            <div className="w-36">
                                <SelectInput
                                    isClearable
                                    placeholder={t('القسم', 'Module')}
                                    options={moduleOptions}
                                    value={moduleOptions.find((o) => o.value === filters.module) || null}
                                    onChange={(opt) => updateFilter({ module: opt?.value })}
                                />
                            </div>
                            <div className="w-28">
                                <SelectInput
                                    isClearable
                                    placeholder={t('النوع', 'Method')}
                                    options={methodOptions}
                                    value={methodOptions.find((o) => o.value === filters.method) || null}
                                    onChange={(opt) => updateFilter({ method: opt?.value })}
                                />
                            </div>
                            <input
                                type="date"
                                value={filters.from || ''}
                                onChange={(e) => updateFilter({ from: e.target.value })}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-xs"
                                title={t('من تاريخ', 'From date')}
                            />
                            <input
                                type="date"
                                value={filters.to || ''}
                                onChange={(e) => updateFilter({ to: e.target.value })}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-xs"
                                title={t('إلى تاريخ', 'To date')}
                            />
                        </div>
                    }
                />
            </div>

            <Modal
                open={Boolean(selectedLog)}
                onClose={() => setSelectedLog(null)}
                title={t('تفاصيل الحركة الإدارية', 'Audit Log Details')}
                size="lg"
            >
                {selectedLog && (
                    <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('المنفّذ', 'Performed By')}</p>
                                <p className="font-bold mt-0.5">{selectedLog.user?.name || '—'}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('الحالة / النوع', 'Method & Status')}</p>
                                <p className="font-bold mt-0.5">{selectedLog.method} — HTTP {selectedLog.status_code}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-[var(--color-text-muted)]">{t('الرابط', 'URL')}</p>
                                <p className="font-mono text-[11px] break-all mt-0.5" dir="ltr">{selectedLog.url}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">IP</p>
                                <p className="font-mono mt-0.5">{selectedLog.ip_address || '—'}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('المسار', 'Route')}</p>
                                <p className="font-mono mt-0.5">{selectedLog.route_name || '—'}</p>
                            </div>
                        </div>

                        {selectedLog.payload_json && (
                            <div>
                                <p className="font-bold mb-1.5">{t('البيانات المرسلة (بعد إخفاء كلمات المرور والأسرار)', 'Sanitized Request Payload')}</p>
                                <pre
                                    dir="ltr"
                                    className="max-h-64 overflow-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-[11px] font-mono"
                                >
                                    {JSON.stringify(selectedLog.payload_json, null, 2)}
                                </pre>
                            </div>
                        )}

                        <div className="flex justify-end pt-2">
                            <Button variant="outline" size="sm" onClick={() => setSelectedLog(null)}>
                                {t('إغلاق', 'Close')}
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}
