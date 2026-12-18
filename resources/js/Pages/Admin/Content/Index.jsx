import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Award, Building2, Droplets, Gauge, Headphones, HelpCircle,
    MapPin, Pencil, Plus, Power, ShieldCheck, Sparkles, Trash2, Truck, Upload, Wrench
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

const ICON_MAP = {
    droplets: Droplets,
    building: Building2,
    gauge: Gauge,
    'map-pin': MapPin,
    shield: ShieldCheck,
    truck: Truck,
    headphones: Headphones,
    wrench: Wrench,
    award: Award,
    sparkles: Sparkles,
};

export default function AdminContentIndex({ services = [], faqs = [], pillars = [], stats = {} }) {
    const { t } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [tab, setTab] = useState('services');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    const ICON_OPTIONS = [
        { value: 'droplets', label: t('قطرة زيت (Droplets)', 'Oil Droplets') },
        { value: 'building', label: t('شركات وجملة (Building)', 'Corporate / B2B') },
        { value: 'gauge', label: t('عداد / أداء (Gauge)', 'Performance Gauge') },
        { value: 'map-pin', label: t('فروع ومواقع (Map Pin)', 'Branches / Map') },
        { value: 'shield', label: t('ضمان وأصالة (Shield)', 'Authenticity Shield') },
        { value: 'truck', label: t('شحن وتوصيل (Truck)', 'Express Shipping') },
        { value: 'headphones', label: t('دعم فني (Headphones)', 'Customer Support') },
        { value: 'wrench', label: t('صيانة (Wrench)', 'Maintenance') },
        { value: 'award', label: t('جودة معتمدة (Award)', 'Certified Quality') },
        { value: 'sparkles', label: t('مميز (Sparkles)', 'Featured') },
    ];

    const itemForm = useForm({
        icon: 'droplets',
        title_ar: '',
        title_en: '',
        name_ar: '',
        name_en: '',
        category_ar: '',
        category_en: '',
        description_ar: '',
        description_en: '',
        price_label_ar: '',
        price_label_en: '',
        duration_minutes: 20,
        is_bookable: true,
        image: null,
        benefits_text: '',
        question_ar: '',
        question_en: '',
        answer_ar: '',
        answer_en: '',
        sort_order: 0,
        is_active: true,
    });

    const openCreate = () => {
        setEditingItem(null);
        itemForm.reset();
        const count = tab === 'services' ? services.length : tab === 'faqs' ? faqs.length : pillars.length;
        itemForm.setData({
            icon: tab === 'pillars' ? 'shield' : 'droplets',
            title_ar: '',
            title_en: '',
            description_ar: '',
            description_en: '',
            price_label_ar: '',
            price_label_en: '',
            duration_minutes: 20,
            is_bookable: true,
            image: null,
            question_ar: '',
            question_en: '',
            answer_ar: '',
            answer_en: '',
            sort_order: count + 1,
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEdit = (item) => {
        setEditingItem(item);
        itemForm.setData({
            icon: item.icon || 'droplets',
            title_ar: item.title_ar || '',
            title_en: item.title_en || '',
            name_ar: item.name_ar || '',
            name_en: item.name_en || '',
            category_ar: item.category_ar || '',
            category_en: item.category_en || '',
            description_ar: item.description_ar || '',
            description_en: item.description_en || '',
            price_label_ar: item.price_label_ar || '',
            price_label_en: item.price_label_en || '',
            duration_minutes: item.duration_minutes ?? '',
            is_bookable: item.is_bookable ?? true,
            image: null,
            benefits_text: Array.isArray(item.benefits_json) ? item.benefits_json.join('\n') : '',
            question_ar: item.question_ar || '',
            question_en: item.question_en || '',
            answer_ar: item.answer_ar || '',
            answer_en: item.answer_en || '',
            sort_order: item.sort_order ?? 0,
            is_active: Boolean(item.is_active),
        });
        setModalOpen(true);
    };

    const submitModal = (e) => {
        e.preventDefault();
        const routeBase =
            tab === 'services'
                ? 'admin.content.services'
                : tab === 'faqs'
                    ? 'admin.content.faqs'
                    : 'admin.content.pillars';
        const target = editingItem ? route(`${routeBase}.update`, editingItem.id) : route(`${routeBase}.store`);

        itemForm.post(target, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                setEditingItem(null);
                itemForm.reset();
            },
        });
    };

    const handleToggle = (type, id) => {
        router.patch(route(`admin.content.${type}.toggle`, id), {}, { preserveScroll: true });
    };

    const handleDelete = (type, item, label) => {
        confirm({
            title: t('تأكيد الحذف', 'Confirm Deletion'),
            message: t(`هل تريد حذف "${label}" نهائياً؟`, `Delete "${label}" permanently?`),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route(`admin.content.${type}.destroy`, item.id), { preserveScroll: true }),
        });
    };

    const activeList = tab === 'services' ? services : tab === 'faqs' ? faqs : pillars;

    return (
        <AdminLayout
            title={t('إدارة محتوى الموقع (CMS)', 'Site Content Management (CMS)')}
            subtitle={t(
                'تحكم كامل بخدمات الشركة، الأسئلة الشائعة، وركائز الثقة المعروضة في صفحات الزوار باللغتين العربية والإنجليزية.',
                'Manage your storefront Services, FAQs, and Trust Pillars in Arabic and English directly from the database.'
            )}
            actions={
                <Button onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    {tab === 'services'
                        ? t('إضافة خدمة', 'Add Service')
                        : tab === 'faqs'
                            ? t('إضافة سؤال شائع', 'Add FAQ')
                            : t('إضافة ركيزة ثقة', 'Add Trust Pillar')}
                </Button>
            }
        >
            <Head title={t('إدارة محتوى الموقع', 'Site Content (CMS)')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Summary Stat Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                        title={t('خدمات الشركة', 'Company Services')}
                        value={stats.services ?? 0}
                        icon={Building2}
                        color="primary"
                        active={tab === 'services'}
                        onClick={() => setTab('services')}
                    />
                    <StatCard
                        title={t('الأسئلة الشائعة (FAQ)', 'Frequently Asked Questions')}
                        value={stats.faqs ?? 0}
                        icon={HelpCircle}
                        color="accent"
                        active={tab === 'faqs'}
                        onClick={() => setTab('faqs')}
                    />
                    <StatCard
                        title={t('ركائز الثقة (لماذا نحن)', 'Trust Pillars (Why Us)')}
                        value={stats.pillars ?? 0}
                        icon={ShieldCheck}
                        color="success"
                        active={tab === 'pillars'}
                        onClick={() => setTab('pillars')}
                    />
                </div>

                {/* Section Tabs */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5">
                    {[
                        { key: 'services', label: t('خدمات الشركة', 'Services'), count: services.length },
                        { key: 'faqs', label: t('الأسئلة الشائعة (FAQ)', 'FAQs'), count: faqs.length },
                        { key: 'pillars', label: t('ركائز الثقة (لماذا نحن)', 'Trust Pillars'), count: pillars.length },
                    ].map((tb) => {
                        const active = tab === tb.key;
                        return (
                            <button
                                key={tb.key}
                                type="button"
                                onClick={() => setTab(tb.key)}
                                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                        : 'bg-[var(--color-bg)] text-[var(--color-text)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                <span>{tb.label}</span>
                                <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${active ? 'bg-white/20' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'}`}>
                                    {tb.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Items Grid */}
                {activeList.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center space-y-3">
                        <p className="text-sm font-bold text-[var(--color-text)]">{t('لا توجد عناصر مضافة في هذا القسم بعد', 'No items added in this section yet')}</p>
                        <Button size="sm" onClick={openCreate}>
                            <Plus className="h-4 w-4" />
                            {t('إضافة أول عنصر', 'Add First Item')}
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {activeList.map((item) => {
                            const IconComp = ICON_MAP[item.icon] || ShieldCheck;
                            const isFaq = tab === 'faqs';
                            const isEq = tab === 'equipment';
                            const primaryTitle = isFaq ? item.question_ar : isEq ? item.name_ar : item.title_ar;
                            const secondaryTitle = isFaq ? item.question_en : isEq ? item.name_en : item.title_en;
                            const bodyText = isFaq ? item.answer_ar : item.description_ar;

                            return (
                                <div
                                    key={item.id}
                                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--color-primary)] transition-colors"
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-primary)]">
                                            {isFaq ? (
                                                <HelpCircle className="h-5 w-5" />
                                            ) : item.image ? (
                                                <img src={storageUrl(item.image)} alt={primaryTitle} className="h-9 w-9 object-contain" />
                                            ) : (
                                                <IconComp className="h-5 w-5" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant={item.is_active ? 'success' : 'neutral'}>
                                                    {item.is_active ? t('ظاهر', 'Active') : t('مخفي', 'Hidden')}
                                                </Badge>
                                                <span className="rounded bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] tabular-nums">
                                                    #{item.sort_order ?? 0}
                                                </span>
                                            </div>
                                            <h3 className="text-sm font-extrabold text-[var(--color-text)]">{primaryTitle}</h3>
                                            {secondaryTitle && (
                                                <p className="text-xs font-semibold text-[var(--color-primary)]" dir="ltr">{secondaryTitle}</p>
                                            )}
                                            <p className="text-xs text-[var(--color-text-muted)] line-clamp-2 leading-relaxed">{bodyText}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(tab, item.id)}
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
                                                onClick={() => handleDelete(tab, item, primaryTitle)}
                                                className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                title={t('حذف', 'Delete')}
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

            {/* Create / Edit Modal */}
            <Modal
                open={modalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setEditingItem(null);
                }}
                title={
                    editingItem
                        ? t('تعديل العنصر', 'Edit Item')
                        : tab === 'services'
                            ? t('إضافة خدمة جديدة', 'Add New Service')
                            : tab === 'faqs'
                                ? t('إضافة سؤال شائع جديد', 'Add New FAQ')
                                : t('إضافة ركيزة ثقة جديدة', 'Add New Trust Pillar')
                }
            >
                <form onSubmit={submitModal} className="space-y-4">
                    {tab === 'equipment' ? (
                        <>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('اسم الجهاز (عربي) *', 'Equipment Name (Arabic) *')}</label>
                                    <input type="text" required dir="rtl" value={itemForm.data.name_ar} onChange={(e) => itemForm.setData('name_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('اسم الجهاز (إنجليزي)', 'Equipment Name (English)')}</label>
                                    <input type="text" dir="ltr" value={itemForm.data.name_en} onChange={(e) => itemForm.setData('name_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('التصنيف (عربي)', 'Category (Arabic)')}</label>
                                    <input type="text" dir="rtl" value={itemForm.data.category_ar} onChange={(e) => itemForm.setData('category_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('التصنيف (إنجليزي)', 'Category (English)')}</label>
                                    <input type="text" dir="ltr" value={itemForm.data.category_en} onChange={(e) => itemForm.setData('category_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('وصف الجهاز (عربي) *', 'Description (Arabic) *')}</label>
                                <textarea rows={3} required dir="rtl" value={itemForm.data.description_ar} onChange={(e) => itemForm.setData('description_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('وصف الجهاز (إنجليزي)', 'Description (English)')}</label>
                                <textarea rows={2} dir="ltr" value={itemForm.data.description_en} onChange={(e) => itemForm.setData('description_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('أبرز المزايا (ميزة واحدة في كل سطر)', 'Key Benefits (one per line)')}</label>
                                <textarea rows={3} value={itemForm.data.benefits_text} onChange={(e) => itemForm.setData('benefits_text', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('الأيقونة', 'Icon')}</label>
                                    <SelectInput
                                        options={ICON_OPTIONS}
                                        value={ICON_OPTIONS.find((o) => o.value === itemForm.data.icon)}
                                        onChange={(opt) => itemForm.setData('icon', opt?.value || 'gauge')}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('ترتيب الظهور', 'Sort Order')}</label>
                                    <input type="number" min="0" value={itemForm.data.sort_order} onChange={(e) => itemForm.setData('sort_order', Number(e.target.value || 0))} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                            </div>
                        </>
                    ) : tab !== 'faqs' ? (
                        <>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('العنوان (عربي) *', 'Title (Arabic) *')}</label>
                                    <input type="text" required dir="rtl" value={itemForm.data.title_ar} onChange={(e) => itemForm.setData('title_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('العنوان (إنجليزي)', 'Title (English)')}</label>
                                    <input type="text" dir="ltr" value={itemForm.data.title_en} onChange={(e) => itemForm.setData('title_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('الوصف (عربي) *', 'Description (Arabic) *')}</label>
                                <textarea rows={3} required dir="rtl" value={itemForm.data.description_ar} onChange={(e) => itemForm.setData('description_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('الوصف (إنجليزي)', 'Description (English)')}</label>
                                <textarea rows={3} dir="ltr" value={itemForm.data.description_en} onChange={(e) => itemForm.setData('description_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('الأيقونة', 'Icon')}</label>
                                    <SelectInput
                                        options={ICON_OPTIONS}
                                        value={ICON_OPTIONS.find((o) => o.value === itemForm.data.icon)}
                                        onChange={(opt) => itemForm.setData('icon', opt?.value || 'droplets')}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">{t('ترتيب الظهور', 'Sort Order')}</label>
                                    <input type="number" min="0" value={itemForm.data.sort_order} onChange={(e) => itemForm.setData('sort_order', Number(e.target.value || 0))} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                </div>
                            </div>
                            {tab === 'services' && (
                                <div className="space-y-3 border-t border-[var(--color-border)] pt-3">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div>
                                            <label className="block text-xs font-semibold mb-1">{t('شارة السعر (عربي)', 'Price Badge (AR)')}</label>
                                            <input type="text" placeholder="بأسعار الجملة" value={itemForm.data.price_label_ar} onChange={(e) => itemForm.setData('price_label_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold mb-1">{t('شارة السعر (إنجليزي)', 'Price Badge (EN)')}</label>
                                            <input type="text" dir="ltr" placeholder="Wholesale" value={itemForm.data.price_label_en} onChange={(e) => itemForm.setData('price_label_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold mb-1">{t('المدة (دقيقة)', 'Duration (min)')}</label>
                                            <input type="number" min="5" value={itemForm.data.duration_minutes} onChange={(e) => itemForm.setData('duration_minutes', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-1">{t('أيقونة / صورة الخدمة (تُعرض كأيقونة وتُحوّل لـ WebP)', 'Service Icon Image (Auto WebP)')}</label>
                                        <div className="flex items-center gap-3">
                                            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-bold hover:border-[var(--color-primary)] cursor-pointer">
                                                <Upload className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                <span>{itemForm.data.image ? itemForm.data.image.name : t('رفع أيقونة/صورة الخدمة', 'Upload Service Icon')}</span>
                                                <input
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp"
                                                    className="hidden"
                                                    onChange={(e) => itemForm.setData('image', e.target.files?.[0] || null)}
                                                />
                                            </label>
                                            {editingItem?.image && !itemForm.data.image && (
                                                <img src={storageUrl(editingItem.image)} alt="Current" className="h-11 w-11 rounded-xl border border-[var(--color-border)] bg-white p-1 object-contain" />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('السؤال (عربي) *', 'Question (Arabic) *')}</label>
                                <input type="text" required dir="rtl" value={itemForm.data.question_ar} onChange={(e) => itemForm.setData('question_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('السؤال (إنجليزي)', 'Question (English)')}</label>
                                <input type="text" dir="ltr" value={itemForm.data.question_en} onChange={(e) => itemForm.setData('question_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('الإجابة (عربي) *', 'Answer (Arabic) *')}</label>
                                <textarea rows={3} required dir="rtl" value={itemForm.data.answer_ar} onChange={(e) => itemForm.setData('answer_ar', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('الإجابة (إنجليزي)', 'Answer (English)')}</label>
                                <textarea rows={3} dir="ltr" value={itemForm.data.answer_en} onChange={(e) => itemForm.setData('answer_en', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('ترتيب الظهور', 'Sort Order')}</label>
                                <input type="number" min="0" value={itemForm.data.sort_order} onChange={(e) => itemForm.setData('sort_order', Number(e.target.value || 0))} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            </div>
                        </>
                    )}

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={itemForm.data.is_active}
                            onChange={(e) => itemForm.setData('is_active', e.target.checked)}
                            className="h-4 w-4 accent-[var(--color-primary)]"
                        />
                        {t('ظاهر للزوار في الموقع', 'Visible to storefront visitors')}
                    </label>

                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={itemForm.processing}>
                            {editingItem ? t('حفظ التعديلات', 'Save Changes') : t('حفظ', 'Save')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
