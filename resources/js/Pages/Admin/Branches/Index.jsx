import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Building2, CheckCircle2, Edit2, Map, MapPin, Phone, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import BranchMap from '@/Components/UI/BranchMap';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function AdminBranchesIndex({ branches = [], cities = [], stats = {}, filters = {} }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const { confirm, confirmProps } = useConfirm();
    const { t } = useI18n();

    const STATUS_OPTIONS = [
        { value: '1', label: t('نشط', 'Active') },
        { value: '0', label: t('مخفي', 'Hidden') },
    ];

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.branches.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const { data, setData, post, processing, reset } = useForm({
        name: '',
        city: '',
        address: '',
        phone: '',
        whatsapp: '',
        email: '',
        working_hours: '',
        latitude: '',
        longitude: '',
        google_maps_url: '',
        image: null,
        is_main: false,
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        reset();
        setOpen(true);
    };

    const openEdit = (branch) => {
        setEditing(branch);
        setData({
            name: branch.name,
            city: branch.city,
            address: branch.address,
            phone: branch.phone,
            whatsapp: branch.whatsapp || '',
            email: branch.email || '',
            working_hours: branch.working_hours || '',
            latitude: branch.latitude ?? '',
            longitude: branch.longitude ?? '',
            google_maps_url: branch.google_maps_url || '',
            image: null,
            is_main: Boolean(branch.is_main),
            is_active: Boolean(branch.is_active),
        });
        setOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            router.post(
                route('admin.branches.update', editing.id),
                { ...data, _method: 'put' },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    onSuccess: () => setOpen(false),
                }
            );
        } else {
            post(route('admin.branches.store'), {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    setOpen(false);
                },
            });
        }
    };

    return (
        <AdminLayout
            title={t('إدارة الفروع والخرائط', 'Branches & Locations')}
            subtitle={t('أضف فروع متجرك ووسائل الاتصال الرئيسية وحدد موقع كل فرع على الخريطة.', 'Manage your store branches, contact details, and pin each location on the map.')}
            actions={
                <Button onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    {t('إضافة فرع جديد', 'Add Branch')}
                </Button>
            }
        >
            <Head title={t('الفروع والخرائط', 'Branches & Maps')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Clean Stat Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label={t('إجمالي الفروع', 'Total Branches')}
                        value={stats.total ?? 0}
                        icon={Building2}
                        tone="primary"
                        active={!filters.city && filters.status === undefined}
                        onClick={() => router.get(route('admin.branches.index'))}
                    />
                    <StatCard
                        label={t('فروع نشطة', 'Active Branches')}
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        tone="success"
                        active={String(filters.status) === '1'}
                        onClick={() => updateFilter('status', String(filters.status) === '1' ? undefined : '1')}
                    />
                    <StatCard
                        label={t('المدن المغطاة', 'Cities Covered')}
                        value={stats.cities_count ?? 0}
                        icon={MapPin}
                        tone="secondary"
                    />
                    <StatCard
                        label={t('مربوطة بالخريطة', 'Pinned on Map')}
                        value={stats.mapped ?? 0}
                        icon={Map}
                        tone="accent"
                    />
                </div>

                {/* Professional Filter Bar */}
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            updateFilter('search', search);
                        }}
                        className="relative flex-1 min-w-56 max-w-sm"
                    >
                        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('ابحث باسم الفرع، المدينة، أو الهاتف...', 'Search by branch name, city, or phone...')}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                        />
                    </form>

                    <div className="w-44">
                        <SelectInput
                            isClearable
                            placeholder={t('كل المدن', 'All Cities')}
                            options={cities}
                            value={cities.find((c) => c.value === filters.city) || null}
                            onChange={(opt) => updateFilter('city', opt?.value)}
                        />
                    </div>

                    <div className="w-36">
                        <SelectInput
                            isClearable
                            placeholder={t('الحالة', 'Status')}
                            options={STATUS_OPTIONS}
                            value={STATUS_OPTIONS.find((s) => s.value === String(filters.status)) || null}
                            onChange={(opt) => updateFilter('status', opt?.value)}
                        />
                    </div>

                    {(filters.search || filters.city || filters.status !== undefined) && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                router.get(route('admin.branches.index'));
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs font-bold text-[var(--color-danger)] cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('إعادة ضبط', 'Reset')}
                        </button>
                    )}
                </div>

                {branches.length === 0 ? (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center text-sm text-[var(--color-text-muted)]">
                        {t('لا توجد فروع مطابقة حالياً.', 'No matching branches found.')}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {branches.map((branch) => (
                            <div key={branch.id} className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] transition-colors flex flex-col">
                                {branch.image && (
                                    <div className="h-36 w-full overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                        <img src={storageUrl(branch.image)} alt={branch.name} loading="lazy" className="h-full w-full object-cover" />
                                    </div>
                                )}
                                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                                <div className="space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold text-sm">{branch.name}</h3>
                                        <p className="text-xs text-[var(--color-primary)] font-semibold">{branch.city}</p>
                                    </div>
                                    <div className="flex gap-1">
                                        {branch.is_main && <Badge variant="primary">{t('رئيسي', 'Main')}</Badge>}
                                        <Badge variant={branch.is_active ? 'success' : 'neutral'}>{branch.is_active ? t('نشط', 'Active') : t('مخفي', 'Hidden')}</Badge>
                                    </div>
                                </div>
                                <p className="text-xs text-[var(--color-text-muted)] flex items-start gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--color-primary)]" />
                                    {branch.address}
                                </p>
                                <p className="text-xs font-semibold flex items-center gap-1.5">
                                    <Phone className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                    <span dir="ltr">{branch.phone}</span>
                                </p>
                                </div>
                                <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                                    <span className="text-[11px] text-[var(--color-text-muted)]">
                                        {branch.latitude && branch.longitude ? t('محدد على الخريطة ✓', 'Pinned on map ✓') : t('بدون إحداثيات', 'No coordinates')}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button type="button" onClick={() => openEdit(branch)} className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)] cursor-pointer">
                                            <Edit2 className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => confirm({
                                                title: t('حذف الفرع', 'Delete Branch'),
                                                message: t(`هل أنت متأكد من حذف الفرع "${branch.name}"؟`, `Are you sure you want to delete branch "${branch.name}"?`),
                                                confirmText: t('حذف', 'Delete'),
                                                variant: 'danger',
                                                onConfirm: () => router.delete(route('admin.branches.destroy', branch.id), { preserveScroll: true }),
                                            })}
                                            className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <Modal open={open} onClose={() => setOpen(false)} title={editing ? t('تعديل بيانات الفرع', 'Edit Branch Details') : t('إضافة فرع جديد', 'Add New Branch')} maxWidth="max-w-2xl">
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input type="text" required placeholder={t('اسم الفرع *', 'Branch Name *')} value={data.name} onChange={(e) => setData('name', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="text" required placeholder={t('المدينة *', 'City *')} value={data.city} onChange={(e) => setData('city', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="text" required placeholder={t('العنوان التفصيلي *', 'Full Address *')} value={data.address} onChange={(e) => setData('address', e.target.value)} className="sm:col-span-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="tel" required placeholder={t('وسيلة الاتصال الرئيسية (رقم الهاتف) *', 'Primary Phone Number *')} value={data.phone} onChange={(e) => setData('phone', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="tel" placeholder={t('رقم الواتساب (اختياري)', 'WhatsApp Number (Optional)')} value={data.whatsapp} onChange={(e) => setData('whatsapp', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="email" placeholder={t('البريد الإلكتروني (اختياري)', 'Email Address (Optional)')} value={data.email} onChange={(e) => setData('email', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="text" placeholder={t('ساعات العمل (مثلاً: 9 ص - 11 م)', 'Working Hours (e.g. 9 AM - 11 PM)')} value={data.working_hours} onChange={(e) => setData('working_hours', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="url" dir="ltr" placeholder={t('رابط خرائط Google (اختياري)', 'Google Maps URL (Optional)')} value={data.google_maps_url} onChange={(e) => setData('google_maps_url', e.target.value)} className="sm:col-span-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1.5">{t('صورة الفرع (تُحوّل تلقائياً إلى WebP خفيف)', 'Branch Photo (Auto-converted to WebP)')}</label>
                        <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-bold hover:border-[var(--color-primary)] cursor-pointer">
                                <Upload className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                <span>{data.image ? data.image.name : t('رفع صورة الفرع', 'Upload Branch Photo')}</span>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="hidden"
                                    onChange={(e) => setData('image', e.target.files?.[0] || null)}
                                />
                            </label>
                            {editing?.image && !data.image && (
                                <img src={storageUrl(editing.image)} alt="Branch" className="h-11 w-16 rounded-lg border border-[var(--color-border)] object-cover" />
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs font-bold text-[var(--color-primary)]">
                            {t('حدد موقع الفرع بالنقر على الخريطة (أو أدخل الإحداثيات يدوياً):', 'Click on the map to pin the branch location (or enter coordinates manually):')}
                        </p>
                        <BranchMap
                            pickMode
                            heightClass="h-56"
                            pickedPosition={data.latitude && data.longitude ? { lat: Number(data.latitude), lng: Number(data.longitude) } : null}
                            onPick={(lat, lng) => {
                                setData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
                            }}
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <input type="number" step="0.000001" placeholder={t('خط العرض (Latitude)', 'Latitude')} value={data.latitude} onChange={(e) => setData('latitude', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-mono" />
                            <input type="number" step="0.000001" placeholder={t('خط الطول (Longitude)', 'Longitude')} value={data.longitude} onChange={(e) => setData('longitude', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-mono" />
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input type="checkbox" checked={data.is_main} onChange={(e) => setData('is_main', e.target.checked)} className="accent-[var(--color-primary)]" />
                            {t('تعيين كفرع رئيسي', 'Set as main branch')}
                        </label>
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} className="accent-[var(--color-primary)]" />
                            {t('نشط ومعروض للزوار', 'Active & visible to visitors')}
                        </label>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-3">
                        <Button variant="outline" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={processing}>{t('حفظ الفرع', 'Save Branch')}</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
