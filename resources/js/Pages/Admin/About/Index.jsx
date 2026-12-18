import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2, ExternalLink, FileText, Image as ImageIcon, Layers,
    Pencil, Plus, Power, Save, Trash2, X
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

export default function AdminAboutIndex({ header = {}, sections = [], stats = {} }) {
    const { t } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);

    const IMAGE_POSITIONS = [
        { value: 'end', label: t('الصورة بجانب النص (نهاية الصف)', 'Image Beside Text (End)') },
        { value: 'start', label: t('الصورة بجانب النص (بداية الصف)', 'Image Beside Text (Start)') },
        { value: 'top', label: t('صورة عريضة أعلى القسم', 'Wide Image Above Text') },
    ];

    const headerForm = useForm({
        about_hero_title_ar: header.about_hero_title_ar || 'من نحن',
        about_hero_title_en: header.about_hero_title_en || 'About Us',
        about_hero_subtitle_ar: header.about_hero_subtitle_ar || '',
        about_hero_subtitle_en: header.about_hero_subtitle_en || '',
        about_show_categories: Boolean(header.about_show_categories ?? true),
        about_categories_title_ar: header.about_categories_title_ar || 'أقسام المتجر',
        about_categories_title_en: header.about_categories_title_en || 'Our Store Categories',
    });

    const sectionForm = useForm({
        title_ar: '',
        title_en: '',
        subtitle_ar: '',
        subtitle_en: '',
        content_ar: '',
        content_en: '',
        image_position: 'end',
        sort_order: 0,
        is_active: true,
        remove_image: false,
        image: null,
    });

    const saveHeader = (e) => {
        e.preventDefault();
        headerForm.post(route('admin.about.header.update'), { preserveScroll: true });
    };

    const openCreate = () => {
        setEditing(null);
        sectionForm.reset();
        sectionForm.setData({
            title_ar: '',
            title_en: '',
            subtitle_ar: '',
            subtitle_en: '',
            content_ar: '',
            content_en: '',
            image_position: sections.length % 2 === 0 ? 'end' : 'start',
            sort_order: sections.length + 1,
            is_active: true,
            remove_image: false,
            image: null,
        });
        setOpen(true);
    };

    const openEdit = (sec) => {
        setEditing(sec);
        sectionForm.setData({
            title_ar: sec.title_ar || '',
            title_en: sec.title_en || '',
            subtitle_ar: sec.subtitle_ar || '',
            subtitle_en: sec.subtitle_en || '',
            content_ar: sec.content_ar || '',
            content_en: sec.content_en || '',
            image_position: sec.image_position || 'end',
            sort_order: sec.sort_order ?? 0,
            is_active: Boolean(sec.is_active),
            remove_image: false,
            image: null,
        });
        setOpen(true);
    };

    const submitSection = (e) => {
        e.preventDefault();
        const url = editing
            ? route('admin.about.sections.update', editing.id)
            : route('admin.about.sections.store');

        sectionForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                sectionForm.reset();
                setEditing(null);
                setOpen(false);
            },
        });
    };

    return (
        <AdminLayout
            title={t('إدارة صفحة من نحن', 'About Us Page Management')}
            subtitle={t(
                'تحكم كامل بمحتوى صفحة من نحن بالعربية والإنجليزية، أضف أقساماً مفصّلة مع صور اختيارية، وتحكم بعرض أقسام المتجر.',
                'Manage your bilingual About Us page content in Arabic and English, add rich sections with optional WebP images, and toggle the store categories showcase.'
            )}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href={route('about.index')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {t('معاينة الصفحة', 'Preview Page')}
                    </a>
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" />
                        {t('إضافة قسم جديد', 'Add Section')}
                    </Button>
                </div>
            }
        >
            <Head title={t('إدارة صفحة من نحن', 'About Us Page')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Stat Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                        title={t('إجمالي الأقسام', 'Total Sections')}
                        value={stats.total ?? 0}
                        icon={Layers}
                        color="primary"
                    />
                    <StatCard
                        title={t('أقسام ظاهرة للزوار', 'Active Sections')}
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        color="success"
                    />
                    <StatCard
                        title={t('أقسام تحتوي على صور', 'Sections with Images')}
                        value={stats.with_images ?? 0}
                        icon={ImageIcon}
                        color="accent"
                    />
                </div>

                {/* Page Header & Categories Showcase Settings (AR + EN) */}
                <form
                    onSubmit={saveHeader}
                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-5"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                        <div>
                            <h2 className="text-base font-extrabold text-[var(--color-text)]">
                                {t('رأس الصفحة وعرض أقسام المتجر (عربي / إنجليزي)', 'Page Hero Header & Categories Showcase (AR / EN)')}
                            </h2>
                            <p className="text-xs text-[var(--color-text-muted)]">
                                {t('العنوان والوصف التمهيدي في أعلى صفحة من نحن مع خيار إظهار أقسام المتجر', 'Top hero title, intro subtitle, and store categories showcase toggle')}
                            </p>
                        </div>
                        <Button type="submit" size="sm" loading={headerForm.processing}>
                            <Save className="h-4 w-4" />
                            {t('حفظ إعدادات الرأس', 'Save Header Settings')}
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('عنوان الصفحة (عربي) *', 'Hero Title (Arabic) *')}</label>
                            <input
                                type="text"
                                required
                                dir="rtl"
                                value={headerForm.data.about_hero_title_ar}
                                onChange={(e) => headerForm.setData('about_hero_title_ar', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('عنوان الصفحة (إنجليزي)', 'Hero Title (English)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={headerForm.data.about_hero_title_en}
                                onChange={(e) => headerForm.setData('about_hero_title_en', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('الوصف التمهيدي (عربي)', 'Hero Subtitle (Arabic)')}</label>
                            <textarea
                                rows={2}
                                dir="rtl"
                                value={headerForm.data.about_hero_subtitle_ar}
                                onChange={(e) => headerForm.setData('about_hero_subtitle_ar', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('الوصف التمهيدي (إنجليزي)', 'Hero Subtitle (English)')}</label>
                            <textarea
                                rows={2}
                                dir="ltr"
                                value={headerForm.data.about_hero_subtitle_en}
                                onChange={(e) => headerForm.setData('about_hero_subtitle_en', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                        <label className="flex items-center gap-2.5 text-xs font-bold text-[var(--color-text)] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={headerForm.data.about_show_categories}
                                onChange={(e) => headerForm.setData('about_show_categories', e.target.checked)}
                                className="h-4 w-4 accent-[var(--color-primary)]"
                            />
                            {t('عرض أقسام المتجر تلقائياً في صفحة من نحن', 'Display store categories showcase on the About Us page')}
                        </label>

                        {headerForm.data.about_show_categories && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
                                <div>
                                    <label className="block text-[11px] font-semibold mb-1 text-[var(--color-text-muted)]">
                                        {t('عنوان بلوك الأقسام (عربي)', 'Categories Section Title (AR)')}
                                    </label>
                                    <input
                                        type="text"
                                        dir="rtl"
                                        value={headerForm.data.about_categories_title_ar}
                                        onChange={(e) => headerForm.setData('about_categories_title_ar', e.target.value)}
                                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold mb-1 text-[var(--color-text-muted)]">
                                        {t('عنوان بلوك الأقسام (إنجليزي)', 'Categories Section Title (EN)')}
                                    </label>
                                    <input
                                        type="text"
                                        dir="ltr"
                                        value={headerForm.data.about_categories_title_en}
                                        onChange={(e) => headerForm.setData('about_categories_title_en', e.target.value)}
                                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </form>

                {/* Dynamic Sections List */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-extrabold text-[var(--color-text)]">
                            {t('أقسام المحتوى التفصيلية', 'Content Sections')}
                        </h2>
                        <span className="text-xs text-[var(--color-text-muted)]">
                            {t('تُعرض للزوار حسب رقم الترتيب', 'Displayed to visitors ordered by Sort Order')}
                        </span>
                    </div>

                    {sections.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center space-y-3">
                            <FileText className="mx-auto h-10 w-10 text-[var(--color-text-muted)] opacity-40" />
                            <p className="text-sm font-bold">{t('لا توجد أقسام مضافة بعد', 'No sections added yet')}</p>
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="h-4 w-4" />
                                {t('إضافة أول قسم', 'Add First Section')}
                            </Button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {sections.map((sec) => (
                                <div
                                    key={sec.id}
                                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--color-primary)] transition-colors"
                                >
                                    <div className="flex items-start gap-4">
                                        {sec.image_path ? (
                                            <img
                                                src={storageUrl(sec.image_path)}
                                                alt={sec.title_ar}
                                                loading="lazy"
                                                decoding="async"
                                                className="h-24 w-28 shrink-0 rounded-xl border border-[var(--color-border)] object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]">
                                                <FileText className="h-7 w-7 opacity-40" />
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant={sec.is_active ? 'success' : 'neutral'}>
                                                    {sec.is_active ? t('نشط', 'Active') : t('مخفي', 'Hidden')}
                                                </Badge>
                                                <span className="rounded bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] tabular-nums">
                                                    {t(`الترتيب #${sec.sort_order}`, `Order #${sec.sort_order}`)}
                                                </span>
                                            </div>
                                            <h3 className="text-sm font-extrabold text-[var(--color-text)] truncate">{sec.title_ar}</h3>
                                            {sec.title_en && (
                                                <p className="text-xs font-semibold text-[var(--color-primary)] truncate" dir="ltr">
                                                    {sec.title_en}
                                                </p>
                                            )}
                                            <p className="text-xs text-[var(--color-text-muted)] line-clamp-2 leading-relaxed">
                                                {sec.content_ar}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                                        <button
                                            type="button"
                                            onClick={() => router.patch(route('admin.about.sections.toggle', sec.id), {}, { preserveScroll: true })}
                                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                                sec.is_active
                                                    ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-warning)]'
                                                    : 'border-[var(--color-success)] bg-[#DCFCE7] text-[var(--color-success)]'
                                            }`}
                                        >
                                            <Power className="h-3.5 w-3.5" />
                                            {sec.is_active ? t('إخفاء', 'Hide') : t('إظهار', 'Show')}
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(sec)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                {t('تعديل', 'Edit')}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => confirm({
                                                    title: t('حذف القسم', 'Delete Section'),
                                                    message: t(`هل تريد حذف القسم "${sec.title_ar}" نهائياً؟`, `Delete section "${sec.title_en || sec.title_ar}" permanently?`),
                                                    confirmText: t('حذف', 'Delete'),
                                                    variant: 'danger',
                                                    onConfirm: () => router.delete(route('admin.about.sections.destroy', sec.id), { preserveScroll: true }),
                                                })}
                                                className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                title={t('حذف', 'Delete')}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Create / Edit Section Modal */}
            <Modal
                open={open}
                onClose={() => {
                    setOpen(false);
                    setEditing(null);
                }}
                title={editing ? t('تعديل القسم', 'Edit Section') : t('إضافة قسم جديد في صفحة من نحن', 'Add New About Section')}
            >
                <form onSubmit={submitSection} className="space-y-4 max-h-[75vh] overflow-y-auto px-0.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('عنوان القسم (عربي) *', 'Section Title (Arabic) *')}</label>
                            <input
                                type="text"
                                required
                                dir="rtl"
                                value={sectionForm.data.title_ar}
                                onChange={(e) => sectionForm.setData('title_ar', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                            {sectionForm.errors.title_ar && <p className="mt-1 text-xs text-[var(--color-danger)]">{sectionForm.errors.title_ar}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('عنوان القسم (إنجليزي)', 'Section Title (English)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={sectionForm.data.title_en}
                                onChange={(e) => sectionForm.setData('title_en', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('شارة / عنوان فرعي (عربي)', 'Kicker / Subtitle (Arabic)')}</label>
                            <input
                                type="text"
                                dir="rtl"
                                placeholder={t('مثال: رؤيتنا', 'e.g. Our Vision')}
                                value={sectionForm.data.subtitle_ar}
                                onChange={(e) => sectionForm.setData('subtitle_ar', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('شارة / عنوان فرعي (إنجليزي)', 'Kicker / Subtitle (English)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                placeholder="e.g. Our Vision"
                                value={sectionForm.data.subtitle_en}
                                onChange={(e) => sectionForm.setData('subtitle_en', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('تفصيل ومحتوى القسم (عربي) *', 'Detailed Content (Arabic) *')}</label>
                        <textarea
                            rows={4}
                            required
                            dir="rtl"
                            value={sectionForm.data.content_ar}
                            onChange={(e) => sectionForm.setData('content_ar', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm leading-relaxed"
                        />
                        {sectionForm.errors.content_ar && <p className="mt-1 text-xs text-[var(--color-danger)]">{sectionForm.errors.content_ar}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold mb-1">{t('تفصيل ومحتوى القسم (إنجليزي)', 'Detailed Content (English)')}</label>
                        <textarea
                            rows={4}
                            dir="ltr"
                            value={sectionForm.data.content_en}
                            onChange={(e) => sectionForm.setData('content_en', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm leading-relaxed"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold mb-1">{t('موضع الصورة في القسم', 'Image Placement')}</label>
                            <SelectInput
                                options={IMAGE_POSITIONS}
                                value={IMAGE_POSITIONS.find((p) => p.value === sectionForm.data.image_position)}
                                onChange={(opt) => sectionForm.setData('image_position', opt?.value || 'end')}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('ترتيب الظهور', 'Sort Order')}</label>
                            <input
                                type="number"
                                min="0"
                                value={sectionForm.data.sort_order}
                                onChange={(e) => sectionForm.setData('sort_order', Number(e.target.value || 0))}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    {editing?.image_path && !sectionForm.data.remove_image && (
                        <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <img src={storageUrl(editing.image_path)} alt={editing.title_ar} className="h-12 w-20 rounded object-cover border border-[var(--color-border)] shrink-0" />
                                <span className="text-xs text-[var(--color-text-muted)] truncate">{t('الصورة الحالية للقسم', 'Current section image')}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => sectionForm.setData('remove_image', true)}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-[var(--color-danger)] hover:bg-red-50 cursor-pointer shrink-0"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('إزالة', 'Remove')}
                            </button>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-semibold mb-1">
                            {t('صورة القسم (اختياري — تُحوّل تلقائياً إلى WebP)', 'Section Image (Optional — auto-converted to WebP)')}
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => sectionForm.setData('image', e.target.files?.[0] || null)}
                            className="w-full text-xs"
                        />
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={sectionForm.data.is_active}
                            onChange={(e) => sectionForm.setData('is_active', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        {t('إظهار القسم في صفحة من نحن', 'Visible on About Us page')}
                    </label>

                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={sectionForm.processing}>
                            {editing ? t('حفظ التعديلات', 'Save Changes') : t('إضافة القسم', 'Add Section')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
