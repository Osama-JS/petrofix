import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Building2, CheckCircle2, FileSpreadsheet, MessageCircle, PackageCheck, Phone, Search, Trash2 } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

export default function AdminWholesaleIndex({ requests, stats = {}, filters = {} }) {
    const { t } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [search, setSearch] = useState(filters.search || '');
    const [activeItem, setActiveItem] = useState(null);
    const [editStatus, setEditStatus] = useState('contacted');
    const [editNotes, setEditNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const statusOptions = [
        { value: '', label: t('جميع الحالات', 'All Statuses') },
        { value: 'new', label: t('طلب جديد', 'New') },
        { value: 'contacted', label: t('تم التواصل', 'Contacted') },
        { value: 'quoted', label: t('تم إرسال عرض سعر', 'Quoted') },
        { value: 'approved', label: t('معتمد / متعاقد', 'Approved') },
        { value: 'closed', label: t('مغلق', 'Closed') },
    ];

    const businessLabels = {
        workshop: t('ورشة صيانة', 'Workshop'),
        quick_service: t('مركز خدمة سريعة', 'Quick Service'),
        fleet: t('أسطول / شركة', 'Corporate Fleet'),
        distributor: t('موزع / قطع غيار', 'Distributor'),
        individual_bulk: t('كميات للأفراد', 'Individual Bulk'),
    };

    const statusBadge = (status) => {
        const map = {
            new: { label: t('طلب جديد', 'New'), variant: 'warning' },
            contacted: { label: t('تم التواصل', 'Contacted'), variant: 'primary' },
            quoted: { label: t('عرض سعر مرسل', 'Quoted'), variant: 'info' },
            approved: { label: t('معتمد', 'Approved'), variant: 'success' },
            closed: { label: t('مغلق', 'Closed'), variant: 'neutral' },
        };
        return map[status] || { label: status, variant: 'neutral' };
    };

    const applyFilter = (patch) => {
        router.get(route('admin.wholesale.index'), {
            search,
            status: filters.status || '',
            ...patch,
        }, { preserveState: true, replace: true });
    };

    const openManage = (item) => {
        setActiveItem(item);
        setEditStatus(item.status || 'contacted');
        setEditNotes(item.admin_notes || '');
    };

    const saveStatus = (e) => {
        e.preventDefault();
        if (!activeItem) return;
        setSaving(true);
        router.patch(
            route('admin.wholesale.update-status', activeItem.id),
            { status: editStatus, admin_notes: editNotes },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
                onSuccess: () => setActiveItem(null),
            }
        );
    };

    const handleDelete = (item) => {
        confirm({
            title: t('حذف طلب الجملة', 'Delete Wholesale Request'),
            message: t(`هل أنت متأكد من حذف الطلب رقم ${item.reference_code}؟`, `Delete request ${item.reference_code}?`),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.wholesale.destroy', item.id), { preserveScroll: true }),
        });
    };

    return (
        <AdminLayout
            title={t('طلبات الجملة والورش (B2B)', 'Wholesale & B2B Requests')}
            subtitle={t('إدارة طلبات عروض الأسعار للورش ومراكز الخدمة السريعة والشركات.', 'Manage wholesale quotations and fleet supply inquiries.')}
        >
            <Head title={t('طلبات الجملة (B2B)', 'Wholesale Requests')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard title={t('طلبات جديدة', 'New Requests')} value={stats.new || 0} icon={Building2} />
                    <StatCard title={t('تم التواصل', 'Contacted')} value={stats.contacted || 0} icon={Phone} />
                    <StatCard title={t('عروض أسعار', 'Quoted')} value={stats.quoted || 0} icon={FileSpreadsheet} />
                    <StatCard title={t('عملاء جملة معتمدون', 'Approved B2B')} value={stats.approved || 0} icon={CheckCircle2} />
                </div>

                {/* Filters */}
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 grid grid-cols-1 gap-3 md:grid-cols-12">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search });
                        }}
                        className="md:col-span-8 flex items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('ابحث باسم المنشأة، المسؤول، الجوال، أو المدينة...', 'Search company, contact, phone, or city...')}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>
                        <Button type="submit" size="sm">{t('بحث', 'Search')}</Button>
                    </form>

                    <div className="md:col-span-4">
                        <SelectInput
                            options={statusOptions}
                            value={statusOptions.find((o) => o.value === (filters.status || '')) || statusOptions[0]}
                            onChange={(opt) => applyFilter({ status: opt?.value || '' })}
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs text-[var(--color-text-muted)]">
                                <tr>
                                    <th className="px-4 py-3 text-start font-bold">{t('المرجع', 'Ref')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('المنشأة والنشاط', 'Company & Type')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('المسؤول والتواصل', 'Contact')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('المدينة والحجم', 'City & Volume')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('الحالة', 'Status')}</th>
                                    <th className="px-4 py-3 text-end font-bold">{t('إجراءات', 'Actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {(requests?.data || []).length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-12 text-center text-xs text-[var(--color-text-muted)]">
                                            {t('لا توجد طلبات جملة حالياً.', 'No wholesale requests found.')}
                                        </td>
                                    </tr>
                                ) : (
                                    requests.data.map((item) => {
                                        const st = statusBadge(item.status);
                                        const waPhone = String(item.phone || '').replace(/[^0-9]/g, '');
                                        const waNormalized = waPhone.startsWith('05') ? `966${waPhone.slice(1)}` : waPhone;

                                        return (
                                            <tr key={item.id} className="hover:bg-[var(--color-bg)]/60">
                                                <td className="px-4 py-3 font-mono text-xs font-extrabold text-[var(--color-primary)]">
                                                    {item.reference_code}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-bold text-xs">{item.company_name}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)]">
                                                        {businessLabels[item.business_type] || item.business_type}
                                                        {item.cr_number ? ` • CR: ${item.cr_number}` : ''}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-bold text-xs">{item.contact_name}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)] font-mono" dir="ltr">{item.phone}</p>
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    <p className="font-semibold">{item.city}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)]">{item.estimated_monthly_volume || '—'}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge variant={st.variant}>{st.label}</Badge>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {waNormalized && (
                                                            <a
                                                                href={`https://wa.me/${waNormalized}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="rounded-lg bg-[var(--color-success)] p-1.5 text-white hover:opacity-90"
                                                                title={t('واتساب', 'WhatsApp')}
                                                            >
                                                                <MessageCircle className="h-3.5 w-3.5" />
                                                            </a>
                                                        )}
                                                        <Button size="sm" variant="outline" onClick={() => openManage(item)}>
                                                            {t('تفاصيل وحالة', 'Manage')}
                                                        </Button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            className="rounded-lg p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2]/50 cursor-pointer"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <Modal open={Boolean(activeItem)} onClose={() => setActiveItem(null)} title={t('تفاصيل طلب الجملة (B2B)', 'Wholesale Request Details')}>
                {activeItem && (
                    <form onSubmit={saveStatus} className="space-y-4">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs space-y-1.5">
                            <p className="font-extrabold text-sm">{activeItem.company_name}</p>
                            <p className="text-[var(--color-text-muted)]">{activeItem.contact_name} • <span dir="ltr">{activeItem.phone}</span> • {activeItem.city}</p>
                            <div className="border-t border-[var(--color-border)] pt-2 mt-2">
                                <p className="font-bold mb-1">{t('الأصناف والكميات المطلوبة:', 'Requested Products:')}</p>
                                <p className="whitespace-pre-line text-[var(--color-text)] leading-relaxed">{activeItem.products_needed}</p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('حالة الطلب', 'Status')}</label>
                            <SelectInput
                                options={statusOptions.filter((o) => o.value !== '')}
                                value={statusOptions.find((o) => o.value === editStatus) || null}
                                onChange={(opt) => setEditStatus(opt?.value || 'contacted')}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('ملاحظات مبيعات الجملة / السعر المرسل', 'B2B Sales Notes / Quote')}</label>
                            <textarea
                                rows={3}
                                value={editNotes}
                                onChange={(e) => setEditNotes(e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setActiveItem(null)}>{t('إلغاء', 'Cancel')}</Button>
                            <Button type="submit" loading={saving}>{t('حفظ التحديث', 'Save Status')}</Button>
                        </div>
                    </form>
                )}
            </Modal>
        </AdminLayout>
    );
}
