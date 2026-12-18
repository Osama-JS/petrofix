import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { CalendarCheck, Car, CheckCircle2, Clock, MapPin, MessageCircle, Phone, Search, Trash2, X } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

export default function AdminAppointmentsIndex({ appointments, branches = [], stats = {}, filters = {} }) {
    const { t, isRtl } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [search, setSearch] = useState(filters.search || '');
    const [activeItem, setActiveItem] = useState(null);
    const [editStatus, setEditStatus] = useState('confirmed');
    const [editNotes, setEditNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const statusOptions = [
        { value: '', label: t('جميع الحالات', 'All Statuses') },
        { value: 'pending', label: t('بانتظار التأكيد', 'Pending') },
        { value: 'confirmed', label: t('مؤكد', 'Confirmed') },
        { value: 'completed', label: t('مكتمل', 'Completed') },
        { value: 'cancelled', label: t('ملغي', 'Cancelled') },
    ];

    const branchOptions = [
        { value: '', label: t('جميع الفروع', 'All Branches') },
        ...branches.map((b) => ({ value: String(b.id), label: `${b.city} — ${b.name}` })),
    ];

    const statusBadge = (status) => {
        const map = {
            pending: { label: t('بانتظار التأكيد', 'Pending'), variant: 'warning' },
            confirmed: { label: t('مؤكد', 'Confirmed'), variant: 'primary' },
            completed: { label: t('مكتمل', 'Completed'), variant: 'success' },
            cancelled: { label: t('ملغي', 'Cancelled'), variant: 'danger' },
        };
        return map[status] || { label: status, variant: 'neutral' };
    };

    const applyFilter = (patch) => {
        router.get(route('admin.appointments.index'), {
            search,
            status: filters.status || '',
            branch_id: filters.branch_id || '',
            ...patch,
        }, { preserveState: true, replace: true });
    };

    const openManage = (item) => {
        setActiveItem(item);
        setEditStatus(item.status || 'confirmed');
        setEditNotes(item.admin_notes || '');
    };

    const saveStatus = (e) => {
        e.preventDefault();
        if (!activeItem) return;
        setSaving(true);
        router.patch(
            route('admin.appointments.update-status', activeItem.id),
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
            title: t('حذف موعد الصيانة', 'Delete Appointment'),
            message: t(`هل أنت متأكد من حذف الحجز رقم ${item.reference_code}؟`, `Delete appointment ${item.reference_code}?`),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.appointments.destroy', item.id), { preserveScroll: true }),
        });
    };

    return (
        <AdminLayout
            title={t('حجوزات الصيانة في الفروع', 'Branch Service Appointments')}
            subtitle={t('إدارة مواعيد تغيير الزيوت والصيانة السريعة المحجوزة من الموقع.', 'Manage online service bookings across all Petrofix branches.')}
        >
            <Head title={t('حجوزات الصيانة', 'Service Appointments')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard title={t('بانتظار التأكيد', 'Pending')} value={stats.pending || 0} icon={Clock} />
                    <StatCard title={t('مواعيد مؤكدة', 'Confirmed')} value={stats.confirmed || 0} icon={CalendarCheck} />
                    <StatCard title={t('مواعيد اليوم', 'Today')} value={stats.today || 0} icon={MapPin} />
                    <StatCard title={t('مكتملة', 'Completed')} value={stats.completed || 0} icon={CheckCircle2} />
                </div>

                {/* Filters */}
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 grid grid-cols-1 gap-3 md:grid-cols-12">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search });
                        }}
                        className="md:col-span-5 flex items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('ابحث برقم المرجع، الاسم، الجوال، أو السيارة...', 'Search reference, name, phone, or vehicle...')}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>
                        <Button type="submit" size="sm">{t('بحث', 'Search')}</Button>
                    </form>

                    <div className="md:col-span-3">
                        <SelectInput
                            options={statusOptions}
                            value={statusOptions.find((o) => o.value === (filters.status || '')) || statusOptions[0]}
                            onChange={(opt) => applyFilter({ status: opt?.value || '' })}
                        />
                    </div>

                    <div className="md:col-span-4">
                        <SelectInput
                            options={branchOptions}
                            value={branchOptions.find((o) => o.value === (filters.branch_id || '')) || branchOptions[0]}
                            onChange={(opt) => applyFilter({ branch_id: opt?.value || '' })}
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
                                    <th className="px-4 py-3 text-start font-bold">{t('العميل', 'Customer')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('الفرع والخدمة', 'Branch & Service')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('المركبة', 'Vehicle')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('الموعد', 'Schedule')}</th>
                                    <th className="px-4 py-3 text-start font-bold">{t('الحالة', 'Status')}</th>
                                    <th className="px-4 py-3 text-end font-bold">{t('إجراءات', 'Actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {(appointments?.data || []).length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-12 text-center text-xs text-[var(--color-text-muted)]">
                                            {t('لا توجد حجوزات صيانة مطابقة حالياً.', 'No matching service appointments found.')}
                                        </td>
                                    </tr>
                                ) : (
                                    appointments.data.map((item) => {
                                        const st = statusBadge(item.status);
                                        const waPhone = String(item.customer_phone || '').replace(/[^0-9]/g, '');
                                        const waNormalized = waPhone.startsWith('05') ? `966${waPhone.slice(1)}` : waPhone;

                                        return (
                                            <tr key={item.id} className="hover:bg-[var(--color-bg)]/60">
                                                <td className="px-4 py-3 font-mono text-xs font-extrabold text-[var(--color-primary)]">
                                                    {item.reference_code}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-bold text-xs">{item.customer_name}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)] font-mono" dir="ltr">
                                                        {item.customer_phone}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-bold text-xs">{item.branch?.name || '—'}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)]">
                                                        {isRtl ? (item.service?.title_ar || '—') : (item.service?.title_en || item.service?.title_ar || '—')}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    <span className="inline-flex items-center gap-1 font-semibold">
                                                        <Car className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                        {item.vehicle_make} {item.vehicle_model} {item.vehicle_year || ''}
                                                    </span>
                                                    {item.plate_number && (
                                                        <p className="text-[11px] text-[var(--color-text-muted)]">{item.plate_number}</p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs tabular-nums">
                                                    <p className="font-bold">{item.preferred_date}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)]">{item.preferred_time_slot}</p>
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
                                                                title={t('واتساب العميل', 'WhatsApp Customer')}
                                                            >
                                                                <MessageCircle className="h-3.5 w-3.5" />
                                                            </a>
                                                        )}
                                                        <Button size="sm" variant="outline" onClick={() => openManage(item)}>
                                                            {t('تحديث', 'Manage')}
                                                        </Button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            className="rounded-lg p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2]/50 cursor-pointer"
                                                            title={t('حذف', 'Delete')}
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

            <Modal open={Boolean(activeItem)} onClose={() => setActiveItem(null)} title={t('تحديث حالة موعد الصيانة', 'Update Appointment Status')}>
                {activeItem && (
                    <form onSubmit={saveStatus} className="space-y-4">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-xs space-y-1">
                            <p className="font-bold">{activeItem.customer_name} — <span dir="ltr">{activeItem.customer_phone}</span></p>
                            <p className="text-[var(--color-text-muted)]">{activeItem.branch?.name} • {activeItem.preferred_date} ({activeItem.preferred_time_slot})</p>
                            {activeItem.notes && <p className="pt-1 text-[var(--color-text)]">{t('ملاحظة العميل:', 'Customer note:')} {activeItem.notes}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('حالة الموعد', 'Status')}</label>
                            <SelectInput
                                options={statusOptions.filter((o) => o.value !== '')}
                                value={statusOptions.find((o) => o.value === editStatus) || null}
                                onChange={(opt) => setEditStatus(opt?.value || 'confirmed')}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('ملاحظات الإدارة / الفني', 'Internal Admin Notes')}</label>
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
