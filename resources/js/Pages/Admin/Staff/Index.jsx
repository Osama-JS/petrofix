import { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    KeyRound, Pencil, Plus, Power, Search, Shield, ShieldCheck, Trash2, UserCog, Users
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import StatCard from '@/Components/UI/StatCard';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

export default function AdminStaffIndex({ staff = [], stats = {}, availablePermissions = {}, filters = {} }) {
    const { auth } = usePage().props;
    const { t, isRtl, locale } = useI18n();
    const { confirm, confirmProps } = useConfirm();

    const [modalOpen, setModalOpen] = useState(false);
    const [editingMember, setEditingMember] = useState(null);
    const [searchText, setSearchText] = useState(filters.search || '');

    const permissionEntries = Object.entries(availablePermissions);
    const allPermKeys = useMemo(() => permissionEntries.map(([k]) => k), [availablePermissions]);

    const roleOptions = [
        { value: 'super_admin', label: t('مدير عام (كامل الصلاحيات)', 'Super Admin (Full Access)') },
        { value: 'admin', label: t('مدير متجر', 'Store Admin') },
        { value: 'staff', label: t('موظف', 'Staff Member') },
    ];

    const roleLabelMap = {
        super_admin: t('مدير عام', 'Super Admin'),
        admin: t('مدير متجر', 'Store Admin'),
        staff: t('موظف', 'Staff'),
    };

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'staff',
        permissions: ['manage_orders', 'manage_products'],
        is_active: true,
    });

    const openCreate = () => {
        setEditingMember(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            phone: '',
            password: '',
            role: 'staff',
            permissions: ['manage_orders', 'manage_products'],
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (member) => {
        setEditingMember(member);
        form.clearErrors();
        form.setData({
            name: member.name || '',
            email: member.email || '',
            phone: member.phone || '',
            password: '',
            role: member.role || 'staff',
            permissions: member.role === 'super_admin'
                ? allPermKeys
                : (Array.isArray(member.permissions) ? member.permissions : allPermKeys),
            is_active: Boolean(member.is_active),
        });
        setModalOpen(true);
    };

    const togglePerm = (key) => {
        if (form.data.role === 'super_admin') return;
        const curr = form.data.permissions || [];
        const next = curr.includes(key) ? curr.filter((p) => p !== key) : [...curr, key];
        form.setData('permissions', next);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editingMember) {
            form.put(route('admin.staff.update', editingMember.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setModalOpen(false);
                    setEditingMember(null);
                },
            });
            return;
        }

        form.post(route('admin.staff.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                form.reset();
            },
        });
    };

    const applyFilter = (patch) => {
        const next = { ...filters, ...patch };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.staff.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <AdminLayout
            title={t('الإداريون والصلاحيات', 'Admins & Permissions')}
            subtitle={t('إدارة حسابات فريق الإدارة والموظفين وتحديد صلاحيات كل مستخدم بدقة.', 'Manage admin & staff accounts and assign granular module permissions.')}
            actions={
                <Button onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    {t('إضافة مستخدم إداري', 'Add Admin / Staff')}
                </Button>
            }
        >
            <Head title={t('الإداريون والصلاحيات', 'Admins & Permissions')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label={t('إجمالي الإداريين', 'Total Admin Team')}
                        value={stats.total ?? 0}
                        icon={Users}
                        tone="primary"
                        active={!filters.role}
                        onClick={() => applyFilter({ role: undefined })}
                    />
                    <StatCard
                        label={t('مدير عام', 'Super Admins')}
                        value={stats.super_admins ?? 0}
                        icon={ShieldCheck}
                        tone="success"
                        active={filters.role === 'super_admin'}
                        onClick={() => applyFilter({ role: filters.role === 'super_admin' ? undefined : 'super_admin' })}
                    />
                    <StatCard
                        label={t('مديرو المتجر', 'Store Admins')}
                        value={stats.admins ?? 0}
                        icon={Shield}
                        tone="secondary"
                        active={filters.role === 'admin'}
                        onClick={() => applyFilter({ role: filters.role === 'admin' ? undefined : 'admin' })}
                    />
                    <StatCard
                        label={t('الموظفون', 'Staff Members')}
                        value={stats.staff ?? 0}
                        icon={UserCog}
                        tone="warning"
                        active={filters.role === 'staff'}
                        onClick={() => applyFilter({ role: filters.role === 'staff' ? undefined : 'staff' })}
                    />
                </div>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search: searchText });
                        }}
                        className="flex flex-1 min-w-56 max-w-md items-center gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
                            <input
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder={t('ابحث بالاسم أو البريد...', 'Search by name or email...')}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-xs"
                            />
                        </div>
                        <Button type="submit" size="sm" variant="outline">{t('بحث', 'Search')}</Button>
                    </form>

                    <div className="w-52">
                        <SelectInput
                            isClearable
                            placeholder={t('تصفية حسب الدور', 'Filter by Role')}
                            options={roleOptions}
                            value={roleOptions.find((o) => o.value === filters.role) || null}
                            onChange={(opt) => applyFilter({ role: opt?.value })}
                        />
                    </div>
                </div>

                {/* Staff Table */}
                <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)] text-start">
                                    <th className="px-4 py-3 text-start font-extrabold">{t('المستخدم الإداري', 'Admin / Staff')}</th>
                                    <th className="px-4 py-3 text-start font-extrabold">{t('الدور', 'Role')}</th>
                                    <th className="px-4 py-3 text-start font-extrabold">{t('الصلاحيات الممنوحة', 'Permissions')}</th>
                                    <th className="px-4 py-3 text-start font-extrabold">{t('الحالة', 'Status')}</th>
                                    <th className="px-4 py-3 text-end font-extrabold">{t('إجراءات', 'Actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--color-border)]">
                                {staff.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-10 text-center text-[var(--color-text-muted)]">
                                            {t('لا توجد نتائج مطابقة.', 'No matching admin users found.')}
                                        </td>
                                    </tr>
                                ) : (
                                    staff.map((member) => {
                                        const isMe = Number(member.id) === Number(auth?.user?.id);
                                        const perms = member.role === 'super_admin'
                                            ? allPermKeys
                                            : (Array.isArray(member.permissions) ? member.permissions : allPermKeys);
                                        return (
                                            <tr key={member.id} className="hover:bg-[var(--color-bg)]/50">
                                                <td className="px-4 py-3.5">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-bold text-[var(--color-text)]">{member.name}</p>
                                                        {isMe && <Badge variant="primary">{t('أنت', 'You')}</Badge>}
                                                    </div>
                                                    <p className="text-[11px] text-[var(--color-text-muted)]">{member.email}</p>
                                                    {member.phone && <p className="text-[11px] text-[var(--color-text-muted)]" dir="ltr">{member.phone}</p>}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <Badge variant={member.role === 'super_admin' ? 'primary' : member.role === 'admin' ? 'success' : 'neutral'}>
                                                        {roleLabelMap[member.role] || member.role}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    {member.role === 'super_admin' ? (
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-primary)]/10 px-2.5 py-1 text-[11px] font-bold text-[var(--color-primary)]">
                                                            <KeyRound className="h-3 w-3" />
                                                            {t('جميع الصلاحيات (كامل)', 'All Permissions (Full)')}
                                                        </span>
                                                    ) : (
                                                        <div className="flex flex-wrap gap-1 max-w-md">
                                                            {perms.slice(0, 3).map((pk) => (
                                                                <span key={pk} className="rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-semibold">
                                                                    {availablePermissions[pk]?.[locale === 'en' ? 'en' : 'ar'] || pk}
                                                                </span>
                                                            ))}
                                                            {perms.length > 3 && (
                                                                <span className="rounded bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--color-primary)]">
                                                                    +{perms.length - 3}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <Badge variant={member.is_active ? 'success' : 'danger'}>
                                                        {member.is_active ? t('نشط', 'Active') : t('موقوف', 'Suspended')}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(member)}
                                                            className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-primary)] hover:bg-[var(--color-bg)] cursor-pointer"
                                                            title={t('تعديل والصلاحيات', 'Edit & Permissions')}
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        {!isMe && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => router.patch(route('admin.staff.toggle', member.id), {}, { preserveScroll: true })}
                                                                    className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)] cursor-pointer"
                                                                    title={t('تفعيل / إيقاف', 'Enable / Suspend')}
                                                                >
                                                                    <Power className="h-4 w-4" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        confirm({
                                                                            title: t('حذف مستخدم إداري', 'Delete Admin User'),
                                                                            message: t(
                                                                                `هل أنت متأكد من حذف الحساب الإداري "${member.name}"؟`,
                                                                                `Are you sure you want to delete admin account "${member.name}"?`
                                                                            ),
                                                                            confirmText: t('حذف', 'Delete'),
                                                                            variant: 'danger',
                                                                            onConfirm: () => router.delete(route('admin.staff.destroy', member.id), { preserveScroll: true }),
                                                                        })
                                                                    }
                                                                    className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                                    title={t('حذف', 'Delete')}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </button>
                                                            </>
                                                        )}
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

            {/* Create / Edit Admin User & Permissions Modal */}
            <Modal
                open={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditingMember(null);
                }}
                title={editingMember
                    ? t(`تعديل الإداري والصلاحيات: ${editingMember.name}`, `Edit Admin & Permissions: ${editingMember.name}`)
                    : t('إضافة مستخدم إداري جديد', 'Add New Admin / Staff User')}
                size="lg"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('الاسم الكامل *', 'Full Name *')}</label>
                            <input
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                            {form.errors.name && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.name}</p>}
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('البريد الإلكتروني *', 'Email *')}</label>
                            <input
                                type="email"
                                required
                                dir="ltr"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                            />
                            {form.errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.email}</p>}
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('رقم الجوال', 'Phone')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold">
                                {editingMember
                                    ? t('كلمة مرور جديدة (اختياري)', 'New Password (Optional)')
                                    : t('كلمة المرور *', 'Password *')}
                            </label>
                            <input
                                type="password"
                                dir="ltr"
                                required={!editingMember}
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                            />
                            {form.errors.password && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.password}</p>}
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-bold">{t('الدور الوظيفي *', 'Role *')}</label>
                        <SelectInput
                            options={roleOptions}
                            value={roleOptions.find((o) => o.value === form.data.role)}
                            onChange={(opt) => {
                                const nextRole = opt?.value || 'staff';
                                form.setData({
                                    ...form.data,
                                    role: nextRole,
                                    permissions: nextRole === 'super_admin' ? allPermKeys : form.data.permissions,
                                });
                            }}
                        />
                    </div>

                    {/* Granular Permissions Matrix */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[var(--color-text)]">
                                {t('صلاحيات الوصول في لوحة التحكم', 'Admin Panel Module Permissions')}
                            </span>
                            {form.data.role !== 'super_admin' && (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => form.setData('permissions', allPermKeys)}
                                        className="text-[11px] font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                                    >
                                        {t('تحديد الكل', 'Select All')}
                                    </button>
                                    <span className="text-[var(--color-border)]">|</span>
                                    <button
                                        type="button"
                                        onClick={() => form.setData('permissions', [])}
                                        className="text-[11px] font-bold text-[var(--color-danger)] hover:underline cursor-pointer"
                                    >
                                        {t('إلغاء الكل', 'Clear All')}
                                    </button>
                                </div>
                            )}
                        </div>

                        {form.data.role === 'super_admin' ? (
                            <p className="text-xs text-[var(--color-primary)] font-semibold">
                                {t('المدير العام يمتلك جميع الصلاحيات تلقائياً في النظام.', 'Super Admin automatically has full access to all modules.')}
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {permissionEntries.map(([key, labels]) => {
                                    const checked = (form.data.permissions || []).includes(key);
                                    return (
                                        <label
                                            key={key}
                                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                                                checked
                                                    ? 'border-[var(--color-primary)] bg-[var(--color-surface)] text-[var(--color-text)]'
                                                    : 'border-[var(--color-border)] bg-[var(--color-surface)]/50 text-[var(--color-text-muted)]'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => togglePerm(key)}
                                                className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                                            />
                                            <span>{isRtl ? labels.ar : labels.en}</span>
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={Boolean(form.data.is_active)}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        <span>{t('الحساب مفعّل', 'Account Active')}</span>
                    </label>

                    <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-3">
                        <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                            {t('إلغاء', 'Cancel')}
                        </Button>
                        <Button type="submit" loading={form.processing}>
                            {editingMember ? t('حفظ التعديلات والصلاحيات', 'Save Changes & Permissions') : t('إنشاء الحساب', 'Create Account')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
