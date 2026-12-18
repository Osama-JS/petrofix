import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { CheckCircle2, Cpu, Droplets, Flame, Gauge, Pencil, Plus, Power, ShieldCheck, Sparkles, Trash2, Upload, Wrench } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

const ICON_MAP = {
    gauge: Gauge,
    flame: Flame,
    sparkles: Sparkles,
    shield: ShieldCheck,
    droplets: Droplets,
    wrench: Wrench,
    cpu: Cpu,
};

export default function AdminEquipmentIndex({ equipment = [], stats = {} }) {
    const { t } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    const iconOptions = [
        { value: 'gauge', label: t('جهاز الجير / عداد (Gauge)', 'Gauge / Transmission') },
        { value: 'flame', label: t('دورة التبريد / الرديتر (Flame)', 'Cooling / Radiator') },
        { value: 'sparkles', label: t('تنظيف البخاخات (Sparkles)', 'Injector Cleaning') },
        { value: 'shield', label: t('الفرامل والأمان (Shield)', 'Brakes / Safety') },
        { value: 'droplets', label: t('الزيوت والسوائل (Droplets)', 'Oils & Fluids') },
        { value: 'wrench', label: t('صيانة عامة (Wrench)', 'General Maintenance') },
        { value: 'cpu', label: t('فحص إلكتروني (CPU)', 'Electronic Diagnostics') },
    ];

    const form = useForm({
        icon: 'gauge',
        name_ar: '',
        name_en: '',
        category_ar: '',
        category_en: '',
        description_ar: '',
        description_en: '',
        benefits_text: '',
        image: null,
        sort_order: 0,
        is_active: true,
    });

    const openCreate = () => {
        setEditingItem(null);
        form.reset();
        form.setData({
            icon: 'gauge',
            name_ar: '',
            name_en: '',
            category_ar: '',
            category_en: '',
            description_ar: '',
            description_en: '',
            benefits_text: '',
            image: null,
            sort_order: equipment.length + 1,
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (item) => {
        setEditingItem(item);
        form.setData({
            icon: item.icon || 'gauge',
            name_ar: item.name_ar || '',
            name_en: item.name_en || '',
            category_ar: item.category_ar || '',
            category_en: item.category_en || '',
            description_ar: item.description_ar || '',
            description_en: item.description_en || '',
            benefits_text: Array.isArray(item.benefits_json) ? item.benefits_json.join('\n') : '',
            image: null,
            sort_order: item.sort_order ?? 0,
            is_active: Boolean(item.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const target = editingItem
            ? route('admin.equipment.update', editingItem.id)
            : route('admin.equipment.store');
        form.post(target, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingItem(null);
                form.reset();
            },
        });
    };

    const handleToggle = (id) => {
        router.patch(route('admin.equipment.toggle', id), {}, { preserveScroll: true });
    };

    const handleDelete = (item) => {
        confirm({
            title: t('حذف الجهاز', 'Delete Equipment'),
            message: t(`هل أنت متأكد من حذف "${item.name_ar}" نهائياً؟`, `Delete "${item.name_ar}" permanently?`),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.equipment.destroy', item.id), { preserveScroll: true }),
        });
    };

    return (
        <AdminLayout
            title={t('إدارة الأجهزة والتقنيات', 'Equipment & Machines')}
            subtitle={t('إدارة الأجهزة الحديثة المعروضة في صفحة الأجهزة بمتجر بتروفكس (جهاز الجير، الرديتر، البخاخات، الفرامل).', 'Manage the modern workshop equipment showcased on the Petrofix Equipment page.')}
            actions={
                <Button onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    {t('إضافة جهاز جديد', 'Add Equipment')}
                </Button>
            }
        >
            <Head title={t('الأجهزة والتقنيات', 'Equipment & Machines')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard title={t('إجمالي الأجهزة', 'Total Equipment')} value={stats.total || 0} icon={Cpu} />
                    <StatCard title={t('أجهزة ظاهرة للزوار', 'Active & Visible')} value={stats.active || 0} icon={CheckCircle2} />
                    <StatCard title={t('أجهزة مخفية', 'Hidden')} value={stats.hidden || 0} icon={Power} />
                </div>

                {equipment.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center space-y-3">
                        <p className="text-sm font-bold text-[var(--color-text)]">{t('لا توجد أجهزة مضافة بعد', 'No equipment added yet')}</p>
                        <Button size="sm" onClick={openCreate}>
                            <Plus className="h-4 w-4" />
                            {t('إضافة أول جهاز', 'Add First Equipment')}
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {equipment.map((item) => {
                            const IconComp = ICON_MAP[item.icon] || Wrench;
                            const benefits = Array.isArray(item.benefits_json) ? item.benefits_json : [];

                            return (
                                <div key={item.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col justify-between gap-4">
                                    <div className="space-y-3">
                                        {item.image && (
                                            <div className="flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-3 dark:bg-[var(--color-bg)]">
                                                <img src={storageUrl(item.image)} alt={item.name_ar} loading="lazy" className="max-h-full max-w-full object-contain" />
                                            </div>
                                        )}
                                        <div className="flex items-start gap-3.5">
                                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                                                <IconComp className="h-6 w-6" />
                                            </span>
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Badge variant={item.is_active ? 'success' : 'neutral'}>
                                                        {item.is_active ? t('ظاهر', 'Active') : t('مخفي', 'Hidden')}
                                                    </Badge>
                                                    {item.category_ar && (
                                                        <span className="rounded-md bg-[var(--color-accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--color-accent)]">
                                                            {item.category_ar}
                                                        </span>
                                                    )}
                                                    <span className="rounded bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] tabular-nums">
                                                        #{item.sort_order ?? 0}
                                                    </span>
                                                </div>
                                                <h3 className="text-sm font-extrabold text-[var(--color-text)]">{item.name_ar}</h3>
                                                {item.name_en && <p className="text-xs font-semibold text-[var(--color-primary)]" dir="ltr">{item.name_en}</p>}
                                            </div>
                                        </div>

                                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">{item.description_ar}</p>

                                        {benefits.length > 0 && (
                                            <ul className="space-y-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
                                                {benefits.slice(0, 3).map((b, i) => (
                                                    <li key={i} className="flex items-start gap-1.5 text-[11px] text-[var(--color-text-muted)]">
                                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)] mt-0.5" />
                                                        <span>{b}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(item.id)}
                                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                                                item.is_active
                                                    ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]'
                                                    : 'border-[var(--color-success)] bg-[#DCFCE7] text-[var(--color-success)]'
                                            }`}
                                        >
                                            <Power className="h-3.5 w-3.5" />
                                            {item.is_active ? t('إخفاء', 'Hide') : t('إظهار', 'Show')}
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(item)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                {t('تعديل', 'Edit')}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(item)}
                                                className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <Modal
                open={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditingItem(null);
                }}
                title={editingItem ? t('تعديل بيانات الجهاز', 'Edit Equipment') : t('إضافة جهاز جديد', 'Add New Equipment')}
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('اسم الجهاز (عربي) *', 'Name (Arabic) *')}</label>
                            <input type="text" required dir="rtl" value={form.data.name_ar} onChange={(e) => form.setData('name_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('اسم الجهاز (إنجليزي)', 'Name (English)')}</label>
                            <input type="text" dir="ltr" value={form.data.name_en} onChange={(e) => form.setData('name_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('التصنيف (عربي)', 'Category (Arabic)')}</label>
                            <input type="text" dir="rtl" value={form.data.category_ar} onChange={(e) => form.setData('category_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('التصنيف (إنجليزي)', 'Category (English)')}</label>
                            <input type="text" dir="ltr" value={form.data.category_en} onChange={(e) => form.setData('category_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('وصف الجهاز (عربي) *', 'Description (Arabic) *')}</label>
                        <textarea rows={3} required dir="rtl" value={form.data.description_ar} onChange={(e) => form.setData('description_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('وصف الجهاز (إنجليزي)', 'Description (English)')}</label>
                        <textarea rows={2} dir="ltr" value={form.data.description_en} onChange={(e) => form.setData('description_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('أبرز المزايا (ميزة واحدة في كل سطر)', 'Key Benefits (one per line)')}</label>
                        <textarea rows={3} value={form.data.benefits_text} onChange={(e) => form.setData('benefits_text', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('صورة الجهاز (تُحوّل تلقائياً إلى WebP خفيف)', 'Equipment Image (Auto-converted to WebP)')}</label>
                        <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-bold hover:border-[var(--color-primary)] cursor-pointer">
                                <Upload className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                <span>{form.data.image ? form.data.image.name : t('رفع صورة الجهاز', 'Upload Equipment Image')}</span>
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="hidden"
                                    onChange={(e) => form.setData('image', e.target.files?.[0] || null)}
                                />
                            </label>
                            {editingItem?.image && !form.data.image && (
                                <img src={storageUrl(editingItem.image)} alt="Current" className="h-11 w-16 rounded-lg border border-[var(--color-border)] object-cover" />
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('الأيقونة', 'Icon')}</label>
                            <SelectInput
                                options={iconOptions}
                                value={iconOptions.find((o) => o.value === form.data.icon)}
                                onChange={(opt) => form.setData('icon', opt?.value || 'gauge')}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('ترتيب الظهور', 'Sort Order')}</label>
                            <input type="number" min="0" value={form.data.sort_order} onChange={(e) => form.setData('sort_order', Number(e.target.value || 0))} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
                        {t('ظاهر للزوار في صفحة الأجهزة', 'Visible on Equipment page')}
                    </label>

                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={form.processing}>{editingItem ? t('حفظ التعديلات', 'Save Changes') : t('إضافة الجهاز', 'Add Equipment')}</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
