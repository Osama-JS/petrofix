import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { CheckCircle2, Clock, Eye, Mail, MessageSquare, Send, Trash2 } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import DataTable from '@/Components/UI/DataTable';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import { useI18n } from '@/lib/i18n';

export default function AdminMessagesIndex({ messages, stats = {}, filters = {}, mailConfigured = false }) {
    const { t, locale } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [selected, setSelected] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [replyStatus, setReplyStatus] = useState('replied');
    const [submitting, setSubmitting] = useState(false);

    const updateFilter = (key, value) => {
        router.get(
            route('admin.messages.index'),
            { ...filters, [key]: value || undefined, page: 1 },
            { preserveState: true, replace: true }
        );
    };

    const statusBadge = (status) => {
        if (status === 'replied') return <Badge variant="success">{t('تم الرد', 'Replied')}</Badge>;
        if (status === 'closed') return <Badge variant="neutral">{t('مغلقة', 'Closed')}</Badge>;
        if (status === 'in_progress') return <Badge variant="primary">{t('قيد المتابعة', 'In Progress')}</Badge>;
        return <Badge variant="warning">{t('جديدة', 'New')}</Badge>;
    };

    const handleReply = (e) => {
        e.preventDefault();
        if (!selected || !replyText.trim() || submitting) return;
        setSubmitting(true);
        router.post(
            route('admin.messages.reply', selected.id),
            { admin_reply: replyText.trim(), status: replyStatus },
            {
                preserveScroll: true,
                onSuccess: () => setSelected(null),
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleDelete = (row) => {
        confirm({
            title: t('حذف الرسالة', 'Delete Message'),
            message: t(`هل أنت متأكد من حذف رسالة "${row.subject}"؟`, `Are you sure you want to delete "${row.subject}"?`),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.messages.destroy', row.id), { preserveScroll: true }),
        });
    };

    const columns = [
        {
            key: 'sender',
            label: t('المرسل', 'Sender'),
            render: (row) => (
                <div className="text-xs">
                    <p className="font-bold">{row.name}</p>
                    <p dir="ltr" className="text-[11px] text-[var(--color-text-muted)] text-start">{row.email}</p>
                    {row.phone && <p dir="ltr" className="text-[11px] text-[var(--color-text-muted)] text-start">{row.phone}</p>}
                </div>
            ),
        },
        {
            key: 'subject',
            label: t('الموضوع والرسالة', 'Subject & Message'),
            render: (row) => (
                <div className="max-w-sm">
                    <p className="text-xs font-extrabold truncate">{row.subject}</p>
                    <p className="text-[11px] text-[var(--color-text-muted)] line-clamp-1 mt-0.5">{row.message}</p>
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
            label: t('التاريخ', 'Date'),
            render: (row) => (
                <span className="text-xs text-[var(--color-text-muted)]">
                    {row.created_at ? new Date(row.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA') : '—'}
                </span>
            ),
        },
        {
            key: 'actions',
            label: t('الإجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-1.5">
                    <Button
                        size="sm"
                        variant={row.status === 'new' ? 'primary' : 'outline'}
                        onClick={() => {
                            setSelected(row);
                            setReplyText(row.admin_reply || '');
                            setReplyStatus('replied');
                        }}
                    >
                        <Eye className="h-3.5 w-3.5" />
                        {t('عرض والرد', 'View & Reply')}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(row)}>
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            ),
        },
    ];

    const statusOptions = [
        { value: 'new', label: t('جديدة', 'New') },
        { value: 'in_progress', label: t('قيد المتابعة', 'In Progress') },
        { value: 'replied', label: t('تم الرد', 'Replied') },
        { value: 'closed', label: t('مغلقة', 'Closed') },
    ];

    return (
        <AdminLayout
            title={t('رسائل اتصل بنا والشكاوى', 'Contact Messages & Inquiries')}
            subtitle={t('استعراض رسائل العملاء والرد عليها مباشرة عبر البريد الإلكتروني من لوحة التحكم.', 'Review customer inquiries and reply directly via email from the admin panel.')}
        >
            <Head title={t('رسائل اتصل بنا', 'Contact Messages')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard label={t('إجمالي الرسائل', 'Total Messages')} value={stats.total ?? 0} icon={MessageSquare} tone="primary" active={!filters.status} onClick={() => updateFilter('status', undefined)} />
                    <StatCard label={t('رسائل جديدة', 'New')} value={stats.new ?? 0} icon={Clock} tone="warning" active={filters.status === 'new'} onClick={() => updateFilter('status', filters.status === 'new' ? undefined : 'new')} />
                    <StatCard label={t('تم الرد عليها', 'Replied')} value={stats.replied ?? 0} icon={CheckCircle2} tone="success" active={filters.status === 'replied'} onClick={() => updateFilter('status', filters.status === 'replied' ? undefined : 'replied')} />
                    <StatCard label={t('مغلقة', 'Closed')} value={stats.closed ?? 0} icon={Mail} tone="secondary" active={filters.status === 'closed'} onClick={() => updateFilter('status', filters.status === 'closed' ? undefined : 'closed')} />
                </div>

                <DataTable
                    columns={columns}
                    data={messages.data}
                    pagination={messages}
                    routeUrl={route('admin.messages.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث باسم المرسل أو البريد أو الموضوع...', 'Search by name, email, or subject...')}
                    filterSlot={
                        <div className="w-44">
                            <SelectInput
                                isClearable
                                placeholder={t('حالة الرسالة', 'Status')}
                                options={statusOptions}
                                value={statusOptions.find((o) => o.value === filters.status) || null}
                                onChange={(opt) => updateFilter('status', opt?.value)}
                            />
                        </div>
                    }
                />
            </div>

            <Modal
                open={Boolean(selected)}
                onClose={() => setSelected(null)}
                title={selected ? selected.subject : ''}
                size="lg"
            >
                {selected && (
                    <form onSubmit={handleReply} className="space-y-4 text-xs">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="font-extrabold text-sm">{selected.name}</p>
                                    <p dir="ltr" className="text-[var(--color-text-muted)] text-start">{selected.email} {selected.phone ? `• ${selected.phone}` : ''}</p>
                                </div>
                                {statusBadge(selected.status)}
                            </div>
                            <p className="border-t border-[var(--color-border)] pt-3 text-sm leading-relaxed whitespace-pre-line">
                                {selected.message}
                            </p>
                        </div>

                        <div>
                            <label className="block font-bold mb-1.5">
                                {t('رد الإدارة', 'Admin Reply')}{' '}
                                {mailConfigured && (
                                    <span className="text-[var(--color-success)] font-semibold">
                                        ({t('سيُرسل تلقائياً لبريد المرسل عبر SMTP', 'Will be emailed via SMTP')})
                                    </span>
                                )}
                            </label>
                            <textarea
                                rows={4}
                                required
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder={t('اكتب ردك هنا...', 'Write your reply here...')}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="w-48">
                                <SelectInput
                                    options={statusOptions.filter((o) => o.value !== 'new')}
                                    value={statusOptions.find((o) => o.value === replyStatus)}
                                    onChange={(opt) => setReplyStatus(opt?.value || 'replied')}
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}>
                                    {t('إغلاق', 'Close')}
                                </Button>
                                <Button type="submit" size="sm" loading={submitting}>
                                    <Send className="h-3.5 w-3.5" />
                                    {t('حفظ وإرسال الرد', 'Save & Send Reply')}
                                </Button>
                            </div>
                        </div>
                    </form>
                )}
            </Modal>
        </AdminLayout>
    );
}
