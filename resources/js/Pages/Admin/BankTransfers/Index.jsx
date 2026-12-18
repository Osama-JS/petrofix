import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Building2, CheckCircle2, Clock, Eye, FileText, XCircle
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import StatCard from '@/Components/UI/StatCard';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import { Price } from '@/Components/UI/CurrencySymbol';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function AdminBankTransfersIndex({ transfers, stats = {}, filters = {} }) {
    const { t, locale } = useI18n();
    const [reviewing, setReviewing] = useState(null);
    const [adminNotes, setAdminNotes] = useState('');
    const [processing, setProcessing] = useState(false);

    const statusOptions = [
        { value: 'pending', label: t('بانتظار المراجعة', 'Pending Review') },
        { value: 'approved', label: t('معتمد', 'Approved') },
        { value: 'rejected', label: t('مرفوض', 'Rejected') },
    ];

    const statusBadge = (st) => {
        if (st === 'approved') return <Badge variant="success">{t('معتمد ✓', 'Approved ✓')}</Badge>;
        if (st === 'rejected') return <Badge variant="danger">{t('مرفوض', 'Rejected')}</Badge>;
        return <Badge variant="warning">{t('بانتظار المراجعة', 'Pending Review')}</Badge>;
    };

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.bank-transfers.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleApprove = () => {
        if (!reviewing || processing) return;
        setProcessing(true);
        router.post(
            route('admin.bank-transfers.approve', reviewing.id),
            { admin_notes: adminNotes },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReviewing(null);
                    setAdminNotes('');
                },
                onFinish: () => setProcessing(false),
            }
        );
    };

    const handleReject = () => {
        if (!reviewing || processing) return;
        setProcessing(true);
        router.post(
            route('admin.bank-transfers.reject', reviewing.id),
            { admin_notes: adminNotes },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReviewing(null);
                    setAdminNotes('');
                },
                onFinish: () => setProcessing(false),
            }
        );
    };

    const columns = [
        {
            key: 'order',
            label: t('الطلب والعميل', 'Order & Customer'),
            render: (row) => (
                <div>
                    {row.order && (
                        <Link href={route('admin.orders.show', row.order.id)} className="font-mono text-xs font-extrabold text-[var(--color-primary)] hover:underline">
                            {row.order.order_number}
                        </Link>
                    )}
                    <p className="text-xs font-bold">{row.user?.name}</p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{row.sender_name}</p>
                </div>
            ),
        },
        {
            key: 'reference_number',
            label: t('رقم الحوالة / البنك', 'Reference & Bank'),
            render: (row) => (
                <div>
                    <p className="font-mono text-xs font-bold">{row.reference_number}</p>
                    {row.bank_name && <p className="text-[11px] text-[var(--color-text-muted)]">{row.bank_name}</p>}
                </div>
            ),
        },
        {
            key: 'amount',
            label: t('المبلغ المحوّل', 'Transferred Amount'),
            render: (row) => (
                <div>
                    <p className="text-sm font-extrabold text-[var(--color-primary)]"><Price amount={row.amount} /></p>
                    {row.order && (
                        <p className="text-[10px] text-[var(--color-text-muted)]">
                            {t('قيمة الطلب:', 'Order Total:')} <Price amount={row.order.total} />
                        </p>
                    )}
                </div>
            ),
        },
        {
            key: 'status',
            label: t('الحالة', 'Status'),
            render: (row) => statusBadge(row.status),
        },
        {
            key: 'created_at',
            label: t('التاريخ', 'Submitted'),
            render: (row) => (
                <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    {row.created_at ? new Date(row.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA') : '—'}
                </span>
            ),
        },
        {
            key: 'actions',
            label: t('مراجعة الإيصال', 'Review Receipt'),
            render: (row) => (
                <Button
                    size="sm"
                    variant={row.status === 'pending' ? 'primary' : 'outline'}
                    onClick={() => {
                        setReviewing(row);
                        setAdminNotes(row.admin_notes || '');
                    }}
                >
                    <Eye className="h-3.5 w-3.5" />
                    {row.status === 'pending' ? t('مراجعة واعتماد', 'Review & Approve') : t('عرض التفاصيل', 'View Details')}
                </Button>
            ),
        },
    ];

    const receiptUrl = reviewing?.receipt_path ? route('secure-files.bank-transfer', reviewing.id) : null;
    const isPdfReceipt = reviewing?.receipt_path?.toLowerCase().endsWith('.pdf');

    return (
        <AdminLayout
            title={t('إدارة التحويلات البنكية', 'Bank Transfers Management')}
            subtitle={t('مراجعة إيصالات الحوالات البنكية المرفوعة من العملاء والموافقة عليها لاعتماد عملية البيع تلقائياً.', 'Review customer-uploaded bank transfer receipts and approve or reject to finalize order payment.')}
        >
            <Head title={t('التحويلات البنكية', 'Bank Transfers')} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard label={t('إجمالي الحوالات', 'Total Transfers')} value={stats.total ?? 0} icon={Building2} tone="primary" active={!filters.status} onClick={() => updateFilter('status', undefined)} />
                    <StatCard label={t('بانتظار المراجعة', 'Pending Review')} value={stats.pending ?? 0} icon={Clock} tone="warning" active={filters.status === 'pending'} onClick={() => updateFilter('status', filters.status === 'pending' ? undefined : 'pending')} />
                    <StatCard label={t('معتمدة', 'Approved')} value={stats.approved ?? 0} icon={CheckCircle2} tone="success" active={filters.status === 'approved'} onClick={() => updateFilter('status', filters.status === 'approved' ? undefined : 'approved')} />
                    <StatCard label={t('مرفوضة', 'Rejected')} value={stats.rejected ?? 0} icon={XCircle} tone="secondary" active={filters.status === 'rejected'} onClick={() => updateFilter('status', filters.status === 'rejected' ? undefined : 'rejected')} />
                </div>

                <DataTable
                    columns={columns}
                    data={transfers.data}
                    pagination={transfers}
                    routeUrl={route('admin.bank-transfers.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث برقم الحوالة أو اسم المحوّل أو رقم الطلب...', 'Search by reference, sender, or order #...')}
                    filterSlot={
                        <div className="w-48">
                            <SelectInput
                                isClearable
                                placeholder={t('حالة الحوالة', 'Transfer Status')}
                                options={statusOptions}
                                value={statusOptions.find((o) => o.value === filters.status) || null}
                                onChange={(opt) => updateFilter('status', opt?.value)}
                            />
                        </div>
                    }
                />
            </div>

            {/* Review & Approve / Reject Modal */}
            <Modal
                open={Boolean(reviewing)}
                onClose={() => setReviewing(null)}
                title={reviewing ? t(`مراجعة الحوالة البنكية — ${reviewing.order?.order_number || ''}`, `Review Bank Transfer — ${reviewing.order?.order_number || ''}`) : ''}
                size="lg"
            >
                {reviewing && (
                    <div className="space-y-4 text-xs">
                        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('اسم المحوّل', 'Sender Name')}</p>
                                <p className="font-bold mt-0.5">{reviewing.sender_name}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('رقم الحوالة / المرجع', 'Reference #')}</p>
                                <p className="font-mono font-bold mt-0.5">{reviewing.reference_number}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('المبلغ المحوّل', 'Transferred Amount')}</p>
                                <p className="text-sm font-extrabold text-[var(--color-primary)] mt-0.5"><Price amount={reviewing.amount} /></p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('الحالة الحالية', 'Current Status')}</p>
                                <div className="mt-0.5">{statusBadge(reviewing.status)}</div>
                            </div>
                            {reviewing.customer_notes && (
                                <div className="col-span-2">
                                    <p className="text-[var(--color-text-muted)]">{t('ملاحظات العميل', 'Customer Notes')}</p>
                                    <p className="mt-0.5">{reviewing.customer_notes}</p>
                                </div>
                            )}
                        </div>

                        {/* Receipt Preview */}
                        {receiptUrl && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <p className="font-extrabold">{t('إيصال الحوالة المرفق', 'Uploaded Transfer Receipt')}</p>
                                    <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] font-bold hover:underline">
                                        {t('فتح في نافذة مستقلة ↗', 'Open Full File ↗')}
                                    </a>
                                </div>
                                {isPdfReceipt ? (
                                    <a
                                        href={receiptUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-6 text-sm font-bold text-[var(--color-primary)] hover:border-[var(--color-primary)]"
                                    >
                                        <FileText className="h-6 w-6" />
                                        {t('ملف إيصال PDF — اضغط للعرض والتحميل', 'PDF Receipt — Click to View')}
                                    </a>
                                ) : (
                                    <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                                        <img src={receiptUrl} alt="Transfer Receipt" className="max-h-80 w-full object-contain" />
                                    </div>
                                )}
                            </div>
                        )}

                        {reviewing.status === 'pending' && (
                            <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
                                <div>
                                    <label className="mb-1 block font-bold">
                                        {t('ملاحظات الإدارة (مطلوبة عند الرفض)', 'Admin Notes (Required if Rejecting)')}
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={adminNotes}
                                        onChange={(e) => setAdminNotes(e.target.value)}
                                        placeholder={t('أضف ملاحظة أو سبب الرفض...', 'Add approval note or rejection reason...')}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <Button variant="danger" size="sm" loading={processing} onClick={handleReject}>
                                        <XCircle className="h-4 w-4" />
                                        {t('رفض الحوالة', 'Reject Transfer')}
                                    </Button>
                                    <Button size="sm" loading={processing} onClick={handleApprove}>
                                        <CheckCircle2 className="h-4 w-4" />
                                        {t('اعتماد الحوالة وتأكيد البيع', 'Approve & Confirm Sale')}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}
