import { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, PauseCircle, Pencil, Plus, Power, Tag, Trash2, TrendingUp } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

export default function CouponsIndex({ coupons, stats = {}, filters }) {
    const [open, setOpen] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState(null);
    const { confirm, confirmProps } = useConfirm();
    const { storeSettings } = usePage().props;
    const { t, currency: getCurrency } = useI18n();
    const currency = getCurrency(storeSettings);

    const STATUS_OPTIONS = [
        { value: '1', label: t('مفعّل', 'Active') },
        { value: '0', label: t('متوقف', 'Paused') },
    ];

    const TYPE_OPTIONS = [
        { value: 'percent', label: t('نسبة مئوية (%)', 'Percentage (%)') },
        { value: 'fixed', label: t('مبلغ ثابت', 'Fixed Amount') },
    ];

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.coupons.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const { data, setData, post, put, processing, reset, errors, clearErrors } = useForm({
        code: '',
        type: 'percent',
        value: '',
        max_discount: '',
        min_order_amount: '',
        usage_limit: '',
        starts_at: '',
        ends_at: '',
        is_active: true,
    });

    const openCreateModal = () => {
        setEditingCoupon(null);
        clearErrors();
        reset();
        setOpen(true);
    };

    const openEditModal = (coupon) => {
        setEditingCoupon(coupon);
        clearErrors();
        setData({
            code: coupon.code || '',
            type: coupon.type || 'percent',
            value: coupon.value ?? '',
            max_discount: coupon.max_discount ?? '',
            min_order_amount: coupon.min_order_amount ?? '',
            usage_limit: coupon.usage_limit ?? '',
            starts_at: coupon.starts_at ? String(coupon.starts_at).slice(0, 10) : '',
            ends_at: coupon.ends_at ? String(coupon.ends_at).slice(0, 10) : '',
            is_active: Boolean(coupon.is_active),
        });
        setOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editingCoupon) {
            put(route('admin.coupons.update', editingCoupon.id), {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    setEditingCoupon(null);
                    setOpen(false);
                },
            });
            return;
        }

        post(route('admin.coupons.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    const columns = [
        { key: 'code', label: t('الكود', 'Code'), render: (row) => <span className="font-mono font-bold text-[var(--color-primary)]">{row.code}</span> },
        { key: 'value', label: t('الخصم', 'Discount'), render: (row) => <span className="font-bold tabular-nums">{row.type === 'percent' ? `${row.value}%` : `${row.value} ${currency}`}</span> },
        { key: 'min_order_amount', label: t('الحد الأدنى', 'Min. Order'), render: (row) => (row.min_order_amount ? `${row.min_order_amount} ${currency}` : '—') },
        { key: 'usage', label: t('الاستخدام', 'Usage'), render: (row) => <span className="tabular-nums">{row.used_count} / {row.usage_limit ?? '∞'}</span> },
        { key: 'is_active', label: t('الحالة', 'Status'), render: (row) => <Badge variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? t('مفعل', 'Active') : t('متوقف', 'Paused')}</Badge> },
        {
            key: 'actions',
            label: t('إجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => openEditModal(row)}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-primary)] hover:bg-[var(--color-bg)] cursor-pointer"
                        title={t('تعديل الكوبون', 'Edit Coupon')}
                    >
                        <Pencil className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => router.patch(route('admin.coupons.toggle', row.id), {}, { preserveScroll: true })}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)] cursor-pointer"
                        title={t('تفعيل / إيقاف', 'Enable / Pause')}
                    >
                        <Power className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => confirm({
                            title: t('حذف الكوبون', 'Delete Coupon'),
                            message: t(`هل أنت متأكد من حذف الكوبون "${row.code}"؟`, `Are you sure you want to delete coupon "${row.code}"?`),
                            confirmText: t('حذف', 'Delete'),
                            variant: 'danger',
                            onConfirm: () => router.delete(route('admin.coupons.destroy', row.id), { preserveScroll: true }),
                        })}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AdminLayout
            title={t('إدارة الكوبونات والعروض', 'Coupons & Promotions')}
            subtitle={t('إنشاء أكواد الخصم بنسبة مئوية أو مبلغ ثابت وتتبع استخدامها.', 'Create percentage or fixed-amount promo codes and track redemptions.')}
            actions={
                <Button onClick={openCreateModal}>
                    <Plus className="h-4 w-4" />
                    {t('إنشاء كوبون جديد', 'Create Coupon')}
                </Button>
            }
        >
            <Head title={t('الكوبونات', 'Coupons')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label={t('إجمالي الكوبونات', 'Total Coupons')}
                        value={stats.total ?? 0}
                        icon={Tag}
                        tone="primary"
                        active={filters.status === undefined}
                        onClick={() => updateFilter('status', undefined)}
                    />
                    <StatCard
                        label={t('كوبونات مفعلة', 'Active Coupons')}
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        tone="success"
                        active={String(filters.status) === '1'}
                        onClick={() => updateFilter('status', String(filters.status) === '1' ? undefined : '1')}
                    />
                    <StatCard
                        label={t('كوبونات متوقفة', 'Paused Coupons')}
                        value={stats.inactive ?? 0}
                        icon={PauseCircle}
                        tone="warning"
                        active={String(filters.status) === '0'}
                        onClick={() => updateFilter('status', String(filters.status) === '0' ? undefined : '0')}
                    />
                    <StatCard
                        label={t('مرات الاستخدام', 'Total Redemptions')}
                        value={stats.total_uses ?? 0}
                        icon={TrendingUp}
                        tone="secondary"
                    />
                </div>

                <DataTable
                    columns={columns}
                    data={coupons.data}
                    pagination={coupons}
                    routeUrl={route('admin.coupons.index')}
                    filters={filters}
                    searchPlaceholder={t('ابحث بكود الكوبون...', 'Search by coupon code...')}
                    filterSlot={
                        <>
                            <div className="w-40">
                                <SelectInput
                                    isClearable
                                    placeholder={t('الحالة', 'Status')}
                                    options={STATUS_OPTIONS}
                                    value={STATUS_OPTIONS.find((o) => o.value === String(filters.status)) || null}
                                    onChange={(opt) => updateFilter('status', opt?.value)}
                                />
                            </div>
                            <div className="w-44">
                                <SelectInput
                                    isClearable
                                    placeholder={t('نوع الخصم', 'Discount Type')}
                                    options={TYPE_OPTIONS}
                                    value={TYPE_OPTIONS.find((o) => o.value === filters.type) || null}
                                    onChange={(opt) => updateFilter('type', opt?.value)}
                                />
                            </div>
                        </>
                    }
                />
            </div>

            <Modal
                open={open}
                onClose={() => {
                    setOpen(false);
                    setEditingCoupon(null);
                }}
                title={editingCoupon ? t(`تعديل الكوبون: ${editingCoupon.code}`, `Edit Coupon: ${editingCoupon.code}`) : t('إنشاء كوبون خصم', 'Create Discount Coupon')}
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('كود الكوبون *', 'Coupon Code *')}</label>
                            <input
                                type="text"
                                required
                                placeholder="WELCOME15"
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value.toUpperCase())}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm font-mono uppercase"
                            />
                            {errors.code && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.code}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('نوع الخصم', 'Discount Type')}</label>
                            <SelectInput
                                options={TYPE_OPTIONS}
                                value={TYPE_OPTIONS.find((o) => o.value === data.type)}
                                onChange={(opt) => setData('type', opt?.value || 'percent')}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('قيمة الخصم *', 'Discount Value *')}</label>
                            <input type="number" step="0.01" required value={data.value} onChange={(e) => setData('value', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('الحد الأقصى للخصم', 'Max Discount')}</label>
                            <input type="number" step="0.01" value={data.max_discount} onChange={(e) => setData('max_discount', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('الحد الأدنى للطلب', 'Min. Order Amount')}</label>
                            <input type="number" step="0.01" value={data.min_order_amount} onChange={(e) => setData('min_order_amount', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('حد الاستخدام الكلي', 'Total Usage Limit')}</label>
                            <input type="number" value={data.usage_limit} onChange={(e) => setData('usage_limit', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('تاريخ البداية', 'Start Date')}</label>
                            <input type="date" value={data.starts_at} onChange={(e) => setData('starts_at', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('تاريخ الانتهاء', 'End Date')}</label>
                            <input type="date" value={data.ends_at} onChange={(e) => setData('ends_at', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={processing}>{t('حفظ الكوبون', 'Save Coupon')}</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
