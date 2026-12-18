import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Calendar, CheckCircle2, ExternalLink, Image, LayoutTemplate,
    Megaphone, Pencil, Plus, Power, Trash2, X
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

function formatDateInput(val) {
    if (!val) return '';
    return String(val).slice(0, 10);
}

export default function BannersIndex({ banners = [], stats = {}, positionCounts = {}, filters = {} }) {
    const [open, setOpen] = useState(false);
    const [editingBanner, setEditingBanner] = useState(null);
    const { confirm, confirmProps } = useConfirm();
    const { t } = useI18n();

    const POSITIONS = [
        { value: 'top_bar', label: t('الشريط الإعلاني العلوي', 'Top Announcement Bar') },
        { value: 'hero_slider', label: t('البنر الرئيسي (Hero)', 'Hero Slider') },
        { value: 'mid_promo', label: t('بنر ترويجي وسطي', 'Mid-Page Promo') },
        { value: 'sidebar', label: t('بنر جانبي', 'Sidebar Banner') },
        { value: 'popup', label: t('إعلان منبثق', 'Popup Banner') },
    ];

    const applyFilter = (overrides) => {
        const next = { ...filters, ...overrides };
        const cleaned = Object.fromEntries(
            Object.entries(next).filter(([, v]) => v !== undefined && v !== null && v !== '')
        );
        router.get(route('admin.banners.index'), cleaned, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const { data, setData, post, processing, reset, errors } = useForm({
        title: '',
        subtitle: '',
        link_url: '',
        button_text: t('تسوق الآن', 'Shop Now'),
        position: 'hero_slider',
        sort_order: 0,
        starts_at: '',
        ends_at: '',
        is_active: true,
        remove_image: false,
        image_desktop: null,
    });

    const openCreateModal = () => {
        setEditingBanner(null);
        reset();
        setData({
            title: '',
            subtitle: '',
            link_url: '',
            button_text: t('تسوق الآن', 'Shop Now'),
            position: filters.position && filters.position !== 'promo' ? filters.position : 'hero_slider',
            sort_order: 0,
            starts_at: '',
            ends_at: '',
            is_active: true,
            remove_image: false,
            image_desktop: null,
        });
        setOpen(true);
    };

    const openEditModal = (banner) => {
        setEditingBanner(banner);
        setData({
            title: banner.title || '',
            subtitle: banner.subtitle || '',
            link_url: banner.link_url || '',
            button_text: banner.button_text || '',
            position: banner.position || 'hero_slider',
            sort_order: banner.sort_order ?? 0,
            starts_at: formatDateInput(banner.starts_at),
            ends_at: formatDateInput(banner.ends_at),
            is_active: Boolean(banner.is_active),
            remove_image: false,
            image_desktop: null,
        });
        setOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const targetRoute = editingBanner
            ? route('admin.banners.update', editingBanner.id)
            : route('admin.banners.store');

        post(targetRoute, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setEditingBanner(null);
                setOpen(false);
            },
        });
    };

    return (
        <AdminLayout
            title={t('إدارة الإعلانات والبنرات الإعلانية', 'Banners & Promotions')}
            subtitle={t('تحكم كامل بالشريط العلوي، السلايدر الرئيسي، البنرات الوسطية والجانبية، والإعلانات المنبثقة مع تحويل الصور تلقائياً إلى WebP.', 'Manage top bars, hero sliders, mid/sidebar promos, and popup ads with automatic WebP image optimization.')}
            actions={
                <Button onClick={openCreateModal}>
                    <Plus className="h-4 w-4" />
                    {t('إضافة بنر إعلاني', 'Add Banner')}
                </Button>
            }
        >
            <Head title={t('البنرات والإعلانات', 'Banners & Ads')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Clean Stat Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        title={t('إجمالي البنرات', 'Total Banners')}
                        value={stats.total ?? 0}
                        icon={Image}
                        color="primary"
                        active={!filters.position && !filters.status}
                        onClick={() => applyFilter({ position: '', status: '' })}
                    />
                    <StatCard
                        title={t('بنرات نشطة حالياً', 'Active Banners')}
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        color="success"
                        active={filters.status === '1'}
                        onClick={() => applyFilter({ status: filters.status === '1' ? '' : '1' })}
                    />
                    <StatCard
                        title={t('بنرات الرئيسية (Hero)', 'Hero Banners')}
                        value={stats.hero ?? 0}
                        icon={LayoutTemplate}
                        color="slate"
                        active={filters.position === 'hero_slider'}
                        onClick={() => applyFilter({ position: filters.position === 'hero_slider' ? '' : 'hero_slider' })}
                    />
                    <StatCard
                        title={t('إعلانات ترويجية ومنبثقة', 'Promos & Popups')}
                        value={stats.promo ?? 0}
                        icon={Megaphone}
                        color="accent"
                        active={filters.position === 'promo'}
                        onClick={() => applyFilter({ position: filters.position === 'promo' ? '' : 'promo' })}
                    />
                </div>

                {/* Working Position Tabs + Status Filter */}
                <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => applyFilter({ position: '' })}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                !filters.position
                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                    : 'bg-[var(--color-bg)] text-[var(--color-text)] hover:text-[var(--color-primary)]'
                            }`}
                        >
                            <span>{t('جميع المواضع', 'All Placements')}</span>
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${!filters.position ? 'bg-white/20' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'}`}>
                                {stats.total ?? 0}
                            </span>
                        </button>
                        {POSITIONS.map((p) => {
                            const active = filters.position === p.value;
                            const count = positionCounts[p.value] ?? 0;
                            return (
                                <button
                                    key={p.value}
                                    type="button"
                                    onClick={() => applyFilter({ position: p.value })}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                            : 'bg-[var(--color-bg)] text-[var(--color-text)] hover:text-[var(--color-primary)]'
                                    }`}
                                >
                                    <span>{p.label}</span>
                                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${active ? 'bg-white/20' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'}`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-0.5 shrink-0 self-start sm:self-auto">
                        {[
                            { value: '', label: t('الكل', 'All') },
                            { value: '1', label: t('نشط', 'Active') },
                            { value: '0', label: t('متوقف', 'Paused') },
                        ].map((st) => (
                            <button
                                key={st.value}
                                type="button"
                                onClick={() => applyFilter({ status: st.value })}
                                className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                                    (filters.status || '') === st.value
                                        ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                                }`}
                            >
                                {st.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Visual Banner Cards Grid */}
                {banners.length === 0 ? (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-14 text-center space-y-3">
                        <Image className="mx-auto h-10 w-10 text-[var(--color-text-muted)] opacity-40" />
                        <p className="text-sm font-bold text-[var(--color-text)]">{t('لا توجد بنرات إعلانية في هذا القسم', 'No banners in this placement')}</p>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('أنشئ بنراً جديداً لجذب انتباه الزوار نحو عروضك المميزة.', 'Create a new banner to highlight your featured deals and offers.')}</p>
                        <Button size="sm" onClick={openCreateModal}>
                            <Plus className="h-4 w-4" />
                            {t('إضافة بنر هنا', 'Add Banner Here')}
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {banners.map((b) => {
                            const posLabel = POSITIONS.find((p) => p.value === b.position)?.label || b.position;
                            return (
                                <div key={b.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col transition-all hover:border-[var(--color-primary)] hover:shadow-sm">
                                    {/* Visual 16:9 Preview Header */}
                                    <div className="relative aspect-[16/9] bg-[var(--color-secondary)] overflow-hidden">
                                        {b.image_desktop ? (
                                            <img
                                                src={storageUrl(b.image_desktop)}
                                                alt={b.title}
                                                loading="lazy"
                                                decoding="async"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full flex-col items-start justify-center p-6 text-[var(--color-secondary-foreground)]">
                                                <span className="rounded bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-primary-foreground)] mb-2">
                                                    {posLabel}
                                                </span>
                                                <p className="text-base font-extrabold line-clamp-2">{b.title}</p>
                                                {b.subtitle && <p className="mt-1 text-xs opacity-75 line-clamp-2">{b.subtitle}</p>}
                                            </div>
                                        )}

                                        <div className="absolute top-3 start-3 flex items-center gap-1.5">
                                            <Badge variant={b.is_active ? 'success' : 'neutral'}>
                                                {b.is_active ? t('نشط', 'Active') : t('متوقف', 'Paused')}
                                            </Badge>
                                        </div>
                                        <div className="absolute top-3 end-3">
                                            <span className="rounded-md bg-black/70 px-2.5 py-1 text-[10px] font-bold text-white">
                                                {posLabel}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Metadata Body */}
                                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="text-sm font-bold text-[var(--color-text)] line-clamp-1">{b.title}</h3>
                                                <span className="shrink-0 rounded bg-[var(--color-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] tabular-nums">
                                                    #{b.sort_order ?? 0}
                                                </span>
                                            </div>
                                            {b.subtitle && (
                                                <p className="mt-1 text-xs text-[var(--color-text-muted)] line-clamp-2">{b.subtitle}</p>
                                            )}
                                            {(b.starts_at || b.ends_at) && (
                                                <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-[var(--color-text-muted)] tabular-nums">
                                                    <Calendar className="h-3 w-3 shrink-0" />
                                                    <span>
                                                        {formatDateInput(b.starts_at) || '—'} → {formatDateInput(b.ends_at) || '∞'}
                                                    </span>
                                                </p>
                                            )}
                                            {b.link_url && (
                                                <a
                                                    href={b.link_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:underline truncate max-w-full"
                                                >
                                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                                    <span className="truncate" dir="ltr">{b.link_url}</span>
                                                </a>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                                            <button
                                                type="button"
                                                onClick={() => router.patch(route('admin.banners.toggle', b.id), {}, { preserveScroll: true })}
                                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                                    b.is_active
                                                        ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-warning)]'
                                                        : 'border-[var(--color-success)] bg-[#DCFCE7] text-[var(--color-success)]'
                                                }`}
                                            >
                                                <Power className="h-3.5 w-3.5" />
                                                {b.is_active ? t('إيقاف مؤقت', 'Pause') : t('تفعيل البنر', 'Activate')}
                                            </button>

                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(b)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                    title={t('تعديل البنر', 'Edit Banner')}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    <span>{t('تعديل', 'Edit')}</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => confirm({
                                                        title: t('حذف البنر', 'Delete Banner'),
                                                        message: t(`هل تريد حذف البنر "${b.title}"؟`, `Do you want to delete banner "${b.title}"?`),
                                                        confirmText: t('حذف', 'Delete'),
                                                        variant: 'danger',
                                                        onConfirm: () => router.delete(route('admin.banners.destroy', b.id), { preserveScroll: true }),
                                                    })}
                                                    className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                    title={t('حذف', 'Delete')}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create / Edit Banner Modal */}
            <Modal
                open={open}
                onClose={() => {
                    setOpen(false);
                    setEditingBanner(null);
                }}
                title={editingBanner ? t('تعديل البنر الإعلاني', 'Edit Banner') : t('إضافة بنر إعلاني جديد', 'Add New Banner')}
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('العنوان الرئيسي *', 'Main Title *')}</label>
                        <input type="text" required value={data.title} onChange={(e) => setData('title', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        {errors.title && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.title}</p>}
                    </div>
                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('النص الفرعي', 'Subtitle')}</label>
                        <input type="text" value={data.subtitle} onChange={(e) => setData('subtitle', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('موضع الظهور', 'Placement')}</label>
                            <SelectInput
                                options={POSITIONS}
                                value={POSITIONS.find((p) => p.value === data.position)}
                                onChange={(opt) => setData('position', opt?.value || 'hero_slider')}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('نص الزر', 'Button Text')}</label>
                            <input type="text" value={data.button_text} onChange={(e) => setData('button_text', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold mb-1">{t('رابط التوجيه', 'Destination URL')}</label>
                            <input type="text" dir="ltr" placeholder="/products?on_sale=1" value={data.link_url} onChange={(e) => setData('link_url', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('ترتيب الظهور', 'Sort Order')}</label>
                            <input type="number" min="0" value={data.sort_order} onChange={(e) => setData('sort_order', Number(e.target.value || 0))} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('تاريخ البداية (اختياري)', 'Start Date (Optional)')}</label>
                            <input type="date" value={data.starts_at} onChange={(e) => setData('starts_at', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('تاريخ النهاية (اختياري)', 'End Date (Optional)')}</label>
                            <input type="date" value={data.ends_at} onChange={(e) => setData('ends_at', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs" />
                            {errors.ends_at && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.ends_at}</p>}
                        </div>
                    </div>

                    {editingBanner?.image_desktop && !data.remove_image && (
                        <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <img src={storageUrl(editingBanner.image_desktop)} alt={editingBanner.title} className="h-12 w-20 rounded object-cover border border-[var(--color-border)] shrink-0" />
                                <span className="text-xs font-medium text-[var(--color-text-muted)] truncate">
                                    {t('الصورة الحالية للبنر', 'Current banner image')}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setData('remove_image', true)}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-[var(--color-danger)] hover:bg-red-50 cursor-pointer shrink-0"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('إزالة', 'Remove')}
                            </button>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold mb-1">
                            {editingBanner
                                ? t('استبدال صورة البنر (تُحوّل تلقائياً إلى WebP)', 'Replace Banner Image (auto-converted to WebP)')
                                : t('صورة البنر (تُحوّل تلقائياً إلى WebP)', 'Banner Image (auto-converted to WebP)')}
                        </label>
                        <input type="file" accept="image/*" onChange={(e) => setData('image_desktop', e.target.files[0])} className="w-full text-xs" />
                        {errors.image_desktop && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.image_desktop}</p>}
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        {t('تفعيل البنر فوراً', 'Active immediately')}
                    </label>

                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={processing}>
                            {editingBanner ? t('حفظ التعديلات', 'Save Changes') : t('حفظ البنر', 'Save Banner')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
