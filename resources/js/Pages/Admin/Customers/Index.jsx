import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2, Eye, PauseCircle, Pencil, Power, ShoppingBag, Trash2, Users
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import StatCard from '@/Components/UI/StatCard';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { Price } from '@/Components/UI/CurrencySymbol';
import { ORDER_STATUS_META, getOrderStatusLabel } from '@/lib/orderStatus';
import { useI18n } from '@/lib/i18n';

export default function AdminCustomersIndex({ customers, stats = {}, filters = {} }) {
    const { t, locale } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [viewingCustomer, setViewingCustomer] = useState(null);
    const [editingCustomer, setEditingCustomer] = useState(null);

    const statusOptions = [
        { value: '1', label: t('نشط', 'Active') },
        { value: '0', label: t('موقوف', 'Suspended') },
    ];

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        is_active: true,
    });

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.customers.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const openEdit = (cust) => {
        setEditingCustomer(cust);
        form.clearErrors();
        form.setData({
            name: cust.name || '',
            email: cust.email || '',
            phone: cust.phone || '',
            password: '',
            is_active: Boolean(cust.is_active),
        });
    };

    const submitEdit = (e) => {
        e.preventDefault();
        if (!editingCustomer) return;
        form.put(route('admin.customers.update', editingCustomer.id), {
            preserveScroll: true,
            onSuccess: () => setEditingCustomer(null),
        });
    };

    const columns = [
        {
            key: 'name',
            label: t('العميل', 'Customer'),
            render: (row) => (
                <div>
                    <p className="font-bold text-[var(--color-text)]">{row.name}</p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{row.email}</p>
                    {row.phone && <p className="text-[11px] text-[var(--color-text-muted)]" dir="ltr">{row.phone}</p>}
                </div>
            ),
        },
        {
            key: 'orders_count',
            label: t('الطلبات', 'Orders'),
            render: (row) => <span className="font-extrabold tabular-nums">{row.orders_count ?? 0}</span>,
        },
        {
            key: 'total_spent',
            label: t('إجمالي المشتريات', 'Total Spent'),
            render: (row) => (
                <span className="font-extrabold text-[var(--color-primary)]">
                    <Price amount={Number(row.total_spent || 0).toFixed(2)} />
                </span>
            ),
        },
        {
            key: 'is_active',
            label: t('الحالة', 'Status'),
            render: (row) => (
                <Badge variant={row.is_active ? 'success' : 'danger'}>
                    {row.is_active ? t('نشط', 'Active') : t('موقوف', 'Suspended')}
                </Badge>
            ),
        },
        {
            key: 'created_at',
            label: t('تاريخ التسجيل', 'Joined'),
            render: (row) => (
                <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    {row.created_at ? new Date(row.created_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ar-SA') : '—'}
                </span>
            ),
        },
        {
            key: 'actions',
            label: t('إجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-1.5">
                    <Link
                        href={route('admin.customers.show', row.id)}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                        title={t('عرض ملف العميل الكامل', 'View Full Customer Profile')}
                    >
                        <Eye className="h-4 w-4" />
                    </Link>
                    <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-primary)] hover:bg-[var(--color-bg)] cursor-pointer"
                        title={t('تعديل بيانات العميل', 'Edit Customer')}
                    >
                        <Pencil className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => router.patch(route('admin.customers.toggle', row.id), {}, { preserveScroll: true })}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)] cursor-pointer"
                        title={row.is_active ? t('إيقاف الحساب', 'Suspend Account') : t('تفعيل الحساب', 'Activate Account')}
                    >
                        <Power className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            confirm({
                                title: t('حذف حساب العميل', 'Delete Customer'),
                                message: t(
                                    `هل أنت متأكد من حذف العميل "${row.name}"؟ (لن يُسمح بالحذف إذا كانت لديه طلبات مسجلة).`,
                                    `Are you sure you want to delete "${row.name}"? Customers with orders cannot be deleted.`
                                ),
                                confirmText: t('حذف', 'Delete'),
                                variant: 'danger',
                                onConfirm: () => router.delete(route('admin.customers.destroy', row.id), { preserveScroll: true }),
                            })
                        }
                        className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                        title={t('حذف', 'Delete')}
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AdminLayout
            title={t('إدارة العملاء', 'Customers Management')}
            subtitle={t('استعراض حسابات العملاء، تتبع إجمالي المشتريات والطلبات، وتعديل أو إيقاف الحسابات.', 'Manage customer accounts, review purchase history, edit details, or suspend accounts.')}
        >
            <Head title={t('إدارة العملاء', 'Customers')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label={t('إجمالي العملاء', 'Total Customers')}
                        value={stats.total ?? 0}
                        icon={Users}
                        tone="primary"
                        active={filters.status === undefined}
                        onClick={() => updateFilter('status', undefined)}
                    />
                    <StatCard
                        label={t('عملاء نشطون', 'Active Customers')}
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        tone="success"
                        active={String(filters.status) === '1'}
                        onClick={() => updateFilter('status', String(filters.status) === '1' ? undefined : '1')}
                    />
                    <StatCard
                        label={t('حسابات موقوفة', 'Suspended Accounts')}
                        value={stats.inactive ?? 0}
                        icon={PauseCircle}
                        tone="warning"
                        active={String(filters.status) === '0'}
                        onClick={() => updateFilter('status', String(filters.status) === '0' ? undefined : '0')}
                    />
                    <StatCard
                        label={t('عملاء لديهم طلبات', 'Customers with Orders')}
                        value={stats.with_orders ?? 0}
                        icon={ShoppingBag}
                        tone="secondary"
                    />
                </div>

                <DataTable
                    columns={columns}
                    data={customers.data}
                    pagination={customers}
                    routeUrl={route('admin.customers.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث بالاسم أو البريد أو الجوال...', 'Search by name, email, or phone...')}
                    filterSlot={
                        <div className="w-44">
                            <SelectInput
                                isClearable
                                placeholder={t('حالة الحساب', 'Account Status')}
                                options={statusOptions}
                                value={statusOptions.find((o) => o.value === String(filters.status)) || null}
                                onChange={(opt) => updateFilter('status', opt?.value)}
                            />
                        </div>
                    }
                />
            </div>

            {/* View Customer Details Modal */}
            <Modal
                open={Boolean(viewingCustomer)}
                onClose={() => setViewingCustomer(null)}
                title={viewingCustomer ? t(`ملف العميل: ${viewingCustomer.name}`, `Customer Profile: ${viewingCustomer.name}`) : ''}
            >
                {viewingCustomer && (
                    <div className="space-y-4 text-xs">
                        <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('البريد الإلكتروني', 'Email')}</p>
                                <p className="font-bold mt-0.5">{viewingCustomer.email}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('رقم الجوال', 'Phone')}</p>
                                <p className="font-bold mt-0.5" dir="ltr">{viewingCustomer.phone || '—'}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('عدد الطلبات', 'Orders Count')}</p>
                                <p className="font-extrabold mt-0.5 tabular-nums">{viewingCustomer.orders_count ?? 0}</p>
                            </div>
                            <div>
                                <p className="text-[var(--color-text-muted)]">{t('إجمالي المشتريات', 'Total Spent')}</p>
                                <p className="font-extrabold text-[var(--color-primary)] mt-0.5">
                                    <Price amount={Number(viewingCustomer.total_spent || 0).toFixed(2)} />
                                </p>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-extrabold text-sm mb-2">{t('أحدث الطلبات', 'Recent Orders')}</h4>
                            {!viewingCustomer.orders?.length ? (
                                <p className="text-[var(--color-text-muted)] py-4 text-center rounded-xl border border-[var(--color-border)]">
                                    {t('لا توجد طلبات لهذا العميل بعد.', 'No orders placed by this customer yet.')}
                                </p>
                            ) : (
                                <div className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] overflow-hidden">
                                    {viewingCustomer.orders.map((ord) => {
                                        const st = ORDER_STATUS_META[ord.status] || { variant: 'neutral' };
                                        return (
                                            <Link
                                                key={ord.id}
                                                href={route('admin.orders.show', ord.id)}
                                                className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-[var(--color-bg)]"
                                            >
                                                <span className="font-mono font-bold text-[var(--color-primary)]">{ord.order_number}</span>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant={st.variant}>{getOrderStatusLabel(ord.status, locale)}</Badge>
                                                    <strong className="tabular-nums"><Price amount={ord.total} /></strong>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal>

            {/* Edit Customer Modal */}
            <Modal
                open={Boolean(editingCustomer)}
                onClose={() => setEditingCustomer(null)}
                title={editingCustomer ? t(`تعديل بيانات: ${editingCustomer.name}`, `Edit Customer: ${editingCustomer.name}`) : ''}
            >
                <form onSubmit={submitEdit} className="space-y-4">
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
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-bold">{t('كلمة مرور جديدة (اتركها فارغة للإبقاء على الحالية)', 'New Password (leave blank to keep current)')}</label>
                        <input
                            type="password"
                            dir="ltr"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                        />
                        {form.errors.password && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.password}</p>}
                    </div>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={Boolean(form.data.is_active)}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        <span>{t('الحساب نشط ويمكنه تسجيل الدخول', 'Account is active and allowed to sign in')}</span>
                    </label>
                    <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-3">
                        <Button type="button" variant="outline" onClick={() => setEditingCustomer(null)}>
                            {t('إلغاء', 'Cancel')}
                        </Button>
                        <Button type="submit" loading={form.processing}>
                            {t('حفظ التعديلات', 'Save Changes')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
