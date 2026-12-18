import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Car, CheckCircle2, Droplets, Layers, PackagePlus, Pencil, Plus,
    Search, ShieldCheck, Trash2, Upload, Wrench
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { Price } from '@/Components/UI/CurrencySymbol';
import { resolveMakeLogo } from '@/lib/vehicleBrandLogos';
import { useI18n } from '@/lib/i18n';

const PER_PAGE_OPTIONS = [
    { value: '10', label: '10 صفوف' },
    { value: '15', label: '15 صف' },
    { value: '25', label: '25 صف' },
    { value: '50', label: '50 صف' },
    { value: '100', label: '100 صف' },
];

const EXTRA_ITEM_PRESETS = [
    { label_ar: 'بواجي المحرك', label_en: 'Spark Plugs', quantity: 4 },
    { label_ar: 'زيت القير (الجيربوكس)', label_en: 'Transmission Oil (ATF)', quantity: 4 },
    { label_ar: 'فلتر القير', label_en: 'Transmission Filter', quantity: 1 },
    { label_ar: 'ماء رديتر أصلي', label_en: 'Radiator Coolant', quantity: 2 },
    { label_ar: 'فلتر بنزين / ديزل', label_en: 'Fuel Filter', quantity: 1 },
    { label_ar: 'منظف بخاخات', label_en: 'Fuel Injector Cleaner', quantity: 1 },
    { label_ar: 'فحمات أمامية', label_en: 'Front Brake Pads', quantity: 1 },
];

function findOption(options, val) {
    if (val === undefined || val === null || val === '') return null;
    return options.find((o) => String(o.value) === String(val)) || null;
}

function PaginationBar({ paginator, t }) {
    if (!paginator || !paginator.total) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3">
            <p className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                {t(
                    `عرض ${paginator.from || 0}–${paginator.to || 0} من إجمالي ${paginator.total}`,
                    `Showing ${paginator.from || 0}–${paginator.to || 0} of ${paginator.total}`
                )}
            </p>
            {paginator.links && paginator.links.length > 3 && (
                <div className="flex flex-wrap items-center gap-1">
                    {paginator.links.map((link, idx) => {
                        const label = String(link.label || '')
                            .replace(/&laquo;\s*Previous/i, t('السابق', 'Prev'))
                            .replace(/Next\s*&raquo;/i, t('التالي', 'Next'));
                        if (!link.url) {
                            return (
                                <span
                                    key={idx}
                                    className="rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs text-[var(--color-text-muted)] opacity-50"
                                    dangerouslySetInnerHTML={{ __html: label }}
                                />
                            );
                        }
                        return (
                            <Link
                                key={idx}
                                href={link.url}
                                preserveScroll
                                preserveState
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                                    link.active
                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                                }`}
                                dangerouslySetInnerHTML={{ __html: label }}
                            />
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default function AdminVehiclesIndex({
    makes = [],
    makesPaginated,
    fitments,
    modelsPaginated,
    products = [],
    stats = {},
    filters = {},
}) {
    const { t } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const portalTarget = typeof document !== 'undefined' ? document.body : null;

    const activeTab = filters.tab || 'bundles';
    const [search, setSearch] = useState(filters.search || '');
    const [makesSearch, setMakesSearch] = useState(filters.makes_search || '');
    const [modelsSearch, setModelsSearch] = useState(filters.models_search || '');

    // Modals & Editing states
    const [fitmentModalOpen, setFitmentModalOpen] = useState(false);
    const [editingFitment, setEditingFitment] = useState(null);
    const [formMakeId, setFormMakeId] = useState('');

    const [makeModalOpen, setMakeModalOpen] = useState(false);
    const [editingMake, setEditingMake] = useState(null);
    const [makeLogoPreview, setMakeLogoPreview] = useState(null);

    const [modelModalOpen, setModelModalOpen] = useState(false);
    const [editingModel, setEditingModel] = useState(null);

    const makeOptions = useMemo(
        () => makes.map((m) => ({ value: String(m.id), label: `${m.name_ar}${m.name_en ? ` (${m.name_en})` : ''}` })),
        [makes]
    );

    const filterMakeOptions = useMemo(
        () => [{ value: '', label: t('جميع الماركات', 'All Makes') }, ...makeOptions],
        [makeOptions, t]
    );

    const productOptions = useMemo(
        () =>
            products.map((p) => ({
                value: String(p.id),
                label: `[${p.sku}] ${p.name} — ${t('المخزون:', 'Stock:')} ${p.track_stock ? p.stock_quantity : '∞'}`,
            })),
        [products, t]
    );

    const modelsForFormMake = useMemo(() => {
        const mk = makes.find((m) => String(m.id) === String(formMakeId));
        return (mk?.models || []).map((md) => ({
            value: String(md.id),
            label: `${md.name_ar}${md.name_en ? ` (${md.name_en})` : ''}`,
        }));
    }, [makes, formMakeId]);

    const verifiedOptions = useMemo(
        () => [
            { value: '', label: t('جميع حالات الاعتماد', 'All Verification States') },
            { value: '1', label: t('معتمدة فقط', 'Verified Only') },
            { value: '0', label: t('غير معتمدة / مسودة', 'Unverified / Draft') },
        ],
        [t]
    );

    // Forms
    const makeForm = useForm({
        name_ar: '',
        name_en: '',
        logo: null,
        sort_order: 0,
        is_active: true,
    });

    useEffect(() => {
        if (makeForm.data.logo instanceof File) {
            const url = URL.createObjectURL(makeForm.data.logo);
            setMakeLogoPreview(url);
            return () => URL.revokeObjectURL(url);
        }
        setMakeLogoPreview(null);
        return undefined;
    }, [makeForm.data.logo]);

    const modelForm = useForm({
        vehicle_make_id: '',
        name_ar: '',
        name_en: '',
        sort_order: 0,
        is_active: true,
    });

    const fitmentForm = useForm({
        vehicle_model_id: '',
        year_from: 2024,
        year_to: 2025,
        engine_label_ar: '',
        engine_label_en: '',
        trim_label_ar: '',
        trim_label_en: '',
        oil_product_id: '',
        oil_viscosity: '5W-30',
        oil_spec: 'API SP / ILSAC GF-6A',
        oil_capacity_liters: 4.3,
        oil_pack_size_liters: 1,
        oil_filter_product_id: '',
        oil_filter_qty: 1,
        air_filter_product_id: '',
        air_filter_qty: 1,
        cabin_filter_product_id: '',
        cabin_filter_qty: 1,
        extra_items: [],
        verification_source: 'دليل المالك ومطابقة فريق بتروفكس',
        is_verified: true,
        is_active: true,
        notes: '',
    });

    const computedBottles = useMemo(() => {
        const cap = Math.max(0.1, Number(fitmentForm.data.oil_capacity_liters || 0));
        const pack = Math.max(0.1, Number(fitmentForm.data.oil_pack_size_liters || 1));
        return Math.ceil(Number((cap / pack).toFixed(4)));
    }, [fitmentForm.data.oil_capacity_liters, fitmentForm.data.oil_pack_size_liters]);

    // URL Navigation helper preserving tab & per_page
    const applyQuery = (patch) => {
        router.get(
            route('admin.vehicles.index'),
            {
                tab: activeTab,
                per_page: filters.per_page || 15,
                search,
                make_id: filters.make_id || '',
                verified: filters.verified || '',
                makes_search: makesSearch,
                models_search: modelsSearch,
                models_make_id: filters.models_make_id || '',
                ...patch,
            },
            { preserveState: true, replace: true }
        );
    };

    // ==================== MAKE ACTIONS ====================
    const openCreateMake = () => {
        setEditingMake(null);
        makeForm.setData({ name_ar: '', name_en: '', logo: null, sort_order: makes.length + 1, is_active: true });
        setMakeModalOpen(true);
    };

    const openEditMake = (mk) => {
        setEditingMake(mk);
        makeForm.setData({
            name_ar: mk.name_ar || '',
            name_en: mk.name_en || '',
            logo: null,
            sort_order: mk.sort_order ?? 0,
            is_active: Boolean(mk.is_active),
        });
        setMakeModalOpen(true);
    };

    const submitMake = (e) => {
        e.preventDefault();
        const url = editingMake
            ? route('admin.vehicles.makes.update', editingMake.id)
            : route('admin.vehicles.makes.store');
        makeForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setMakeModalOpen(false);
                setEditingMake(null);
                makeForm.reset();
            },
        });
    };

    const handleDeleteMake = (mk) => {
        confirm({
            title: t('حذف ماركة السيارة', 'Delete Vehicle Make'),
            message: t(
                `سيتم حذف ماركة "${mk.name_ar}" وجميع موديلاتها (${mk.models_count || 0}) وباقاتها (${mk.fitments_count || 0}). هل أنت متأكد؟`,
                `Delete "${mk.name_en || mk.name_ar}" along with all its models and bundles?`
            ),
            confirmText: t('حذف نهائي', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.vehicles.makes.destroy', mk.id), { preserveScroll: true }),
        });
    };

    // ==================== MODEL ACTIONS ====================
    const openCreateModel = (presetMakeId = '') => {
        setEditingModel(null);
        modelForm.setData({
            vehicle_make_id: presetMakeId ? String(presetMakeId) : (makes[0] ? String(makes[0].id) : ''),
            name_ar: '',
            name_en: '',
            sort_order: 0,
            is_active: true,
        });
        setModelModalOpen(true);
    };

    const openEditModel = (md) => {
        setEditingModel(md);
        modelForm.setData({
            vehicle_make_id: String(md.vehicle_make_id || ''),
            name_ar: md.name_ar || '',
            name_en: md.name_en || '',
            sort_order: md.sort_order ?? 0,
            is_active: Boolean(md.is_active),
        });
        setModelModalOpen(true);
    };

    const submitModel = (e) => {
        e.preventDefault();
        const url = editingModel
            ? route('admin.vehicles.models.update', editingModel.id)
            : route('admin.vehicles.models.store');
        modelForm.post(url, {
            preserveScroll: true,
            onSuccess: () => {
                setModelModalOpen(false);
                setEditingModel(null);
                modelForm.reset();
            },
        });
    };

    const handleDeleteModel = (md) => {
        confirm({
            title: t('حذف السيارة (الموديل)', 'Delete Vehicle Model'),
            message: t(
                `سيتم حذف "${md.name_ar}" وجميع الباقات المرتبطة بها (${md.fitments_count || 0}). هل أنت متأكد؟`,
                `Delete "${md.name_en || md.name_ar}" and all its bundles?`
            ),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.vehicles.models.destroy', md.id), { preserveScroll: true }),
        });
    };

    // ==================== FITMENT (BUNDLE) ACTIONS ====================
    const openCreateFitment = (presetMakeId = '', presetModelId = '') => {
        setEditingFitment(null);
        const initialMake = presetMakeId ? String(presetMakeId) : (makes[0] ? String(makes[0].id) : '');
        setFormMakeId(initialMake);
        fitmentForm.setData({
            vehicle_model_id: presetModelId ? String(presetModelId) : '',
            year_from: 2024,
            year_to: 2025,
            engine_label_ar: '',
            engine_label_en: '',
            trim_label_ar: '',
            trim_label_en: '',
            oil_product_id: '',
            oil_viscosity: '5W-30',
            oil_spec: 'API SP / ILSAC GF-6A',
            oil_capacity_liters: 4.3,
            oil_pack_size_liters: 1,
            oil_filter_product_id: '',
            oil_filter_qty: 1,
            air_filter_product_id: '',
            air_filter_qty: 1,
            cabin_filter_product_id: '',
            cabin_filter_qty: 1,
            extra_items: [],
            verification_source: 'دليل المالك ومطابقة فريق بتروفكس',
            is_verified: true,
            is_active: true,
            notes: '',
        });
        setFitmentModalOpen(true);
    };

    const openEditFitment = (f) => {
        setEditingFitment(f);
        const resolvedMakeId = f.model?.vehicle_make_id
            ? String(f.model.vehicle_make_id)
            : (f.model?.make?.id ? String(f.model.make.id) : '');
        setFormMakeId(resolvedMakeId);

        const normalizedExtras = Array.isArray(f.extra_items)
            ? f.extra_items.map((ex) => ({
                  label_ar: ex.label_ar || '',
                  label_en: ex.label_en || '',
                  product_id: ex.product_id ? String(ex.product_id) : '',
                  quantity: Number(ex.quantity || 1),
              }))
            : [];

        fitmentForm.setData({
            vehicle_model_id: f.vehicle_model_id ? String(f.vehicle_model_id) : '',
            year_from: f.year_from,
            year_to: f.year_to,
            engine_label_ar: f.engine_label_ar || '',
            engine_label_en: f.engine_label_en || '',
            trim_label_ar: f.trim_label_ar || '',
            trim_label_en: f.trim_label_en || '',
            oil_product_id: f.oil_product_id ? String(f.oil_product_id) : '',
            oil_viscosity: f.oil_viscosity || '',
            oil_spec: f.oil_spec || '',
            oil_capacity_liters: f.oil_capacity_liters ?? 4,
            oil_pack_size_liters: f.oil_pack_size_liters ?? 1,
            oil_filter_product_id: f.oil_filter_product_id ? String(f.oil_filter_product_id) : '',
            oil_filter_qty: Number(f.oil_filter_qty || 1),
            air_filter_product_id: f.air_filter_product_id ? String(f.air_filter_product_id) : '',
            air_filter_qty: Number(f.air_filter_qty || 1),
            cabin_filter_product_id: f.cabin_filter_product_id ? String(f.cabin_filter_product_id) : '',
            cabin_filter_qty: Number(f.cabin_filter_qty || 1),
            extra_items: normalizedExtras,
            verification_source: f.verification_source || '',
            is_verified: Boolean(f.is_verified),
            is_active: Boolean(f.is_active),
            notes: f.notes || '',
        });
        setFitmentModalOpen(true);
    };

    const addExtraItemRow = (preset = null) => {
        fitmentForm.setData('extra_items', [
            ...(fitmentForm.data.extra_items || []),
            {
                label_ar: preset?.label_ar || '',
                label_en: preset?.label_en || '',
                product_id: '',
                quantity: preset?.quantity || 1,
            },
        ]);
    };

    const updateExtraItemRow = (idx, patch) => {
        const next = [...(fitmentForm.data.extra_items || [])];
        next[idx] = { ...next[idx], ...patch };
        fitmentForm.setData('extra_items', next);
    };

    const removeExtraItemRow = (idx) => {
        const next = (fitmentForm.data.extra_items || []).filter((_, i) => i !== idx);
        fitmentForm.setData('extra_items', next);
    };

    const submitFitment = (e) => {
        e.preventDefault();
        const target = editingFitment
            ? route('admin.vehicles.fitments.update', editingFitment.id)
            : route('admin.vehicles.fitments.store');
        fitmentForm.post(target, {
            preserveScroll: true,
            onSuccess: () => {
                setFitmentModalOpen(false);
                setEditingFitment(null);
            },
        });
    };

    const handleDeleteFitment = (f) => {
        confirm({
            title: t('حذف نسخة السيارة', 'Delete Vehicle Fitment'),
            message: t('هل أنت متأكد من حذف هذه النسخة وباقتها؟', 'Are you sure you want to delete this vehicle fitment?'),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.vehicles.fitments.destroy', f.id), { preserveScroll: true }),
        });
    };

    return (
        <AdminLayout
            title={t('السيارات وباقات الصيانة (اختر سيارتك)', 'Vehicles & Service Bundles')}
            subtitle={t(
                'إدارة كاملة للماركات والموديلات والباقات مع تحكم ديناميكي في المنتجات والكميات وربطها برمز المخزون (SKU).',
                'Complete management of makes, models, dynamic bundle items, quantities, and SKU-linked inventory.'
            )}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={openCreateMake}>
                        <Plus className="h-4 w-4" />
                        {t('إضافة ماركة', 'Add Make')}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openCreateModel()}>
                        <Plus className="h-4 w-4" />
                        {t('إضافة سيارة', 'Add Model')}
                    </Button>
                    <Button size="sm" onClick={() => openCreateFitment()}>
                        <Plus className="h-4 w-4" />
                        {t('إضافة باقة سيارة', 'Add Vehicle Bundle')}
                    </Button>
                </div>
            }
        >
            <Head title={t('السيارات والباقات', 'Vehicles & Bundles')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Summary Stat Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard title={t('الماركات', 'Makes')} value={stats.makes || 0} icon={Car} />
                    <StatCard title={t('أسماء السيارات', 'Models')} value={stats.models || 0} icon={Wrench} />
                    <StatCard title={t('إجمالي الباقات', 'Total Bundles')} value={stats.fitments || 0} icon={Droplets} />
                    <StatCard title={t('باقات معتمدة', 'Verified Bundles')} value={stats.verified || 0} icon={ShieldCheck} />
                </div>

                {/* Management Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] pb-3">
                    {[
                        { id: 'bundles', label: t('باقات السيارات والمطابقات', 'Vehicle Bundles'), count: stats.fitments || 0, icon: Droplets },
                        { id: 'makes', label: t('الماركات العالمية', 'Makes / Brands'), count: stats.makes || 0, icon: Car },
                        { id: 'models', label: t('أنواع وموديلات السيارات', 'Vehicle Models'), count: stats.models || 0, icon: Layers },
                    ].map((tabItem) => {
                        const Icon = tabItem.icon;
                        const active = activeTab === tabItem.id;
                        return (
                            <button
                                key={tabItem.id}
                                type="button"
                                onClick={() => applyQuery({ tab: tabItem.id, page: 1, makes_page: 1, models_page: 1 })}
                                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                                    active
                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{tabItem.label}</span>
                                <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                                        active ? 'bg-white/20 text-white' : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                                    }`}
                                >
                                    {tabItem.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* ==================== TAB 1: VEHICLE BUNDLES ==================== */}
                {activeTab === 'bundles' && (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyQuery({ search, page: 1 });
                                }}
                                className="md:col-span-4 flex items-center gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder={t('ابحث بالسيارة، المحرك، اللزوجة، أو SKU...', 'Search vehicle, engine, viscosity, or SKU...')}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                </div>
                                <Button type="submit" size="sm">{t('بحث', 'Search')}</Button>
                            </form>

                            <div className="md:col-span-3">
                                <SelectInput
                                    value={findOption(filterMakeOptions, filters.make_id || '')}
                                    onChange={(opt) => applyQuery({ make_id: opt?.value || '', page: 1 })}
                                    options={filterMakeOptions}
                                    isClearable
                                    placeholder={t('تصفية بالماركة...', 'Filter by make...')}
                                />
                            </div>

                            <div className="md:col-span-3">
                                <SelectInput
                                    value={findOption(verifiedOptions, filters.verified || '')}
                                    onChange={(opt) => applyQuery({ verified: opt?.value || '', page: 1 })}
                                    options={verifiedOptions}
                                    placeholder={t('حالة الاعتماد', 'Verification')}
                                />
                            </div>

                            <div className="md:col-span-2">
                                <SelectInput
                                    value={findOption(PER_PAGE_OPTIONS, String(filters.per_page || 15))}
                                    onChange={(opt) => applyQuery({ per_page: Number(opt?.value || 15), page: 1 })}
                                    options={PER_PAGE_OPTIONS}
                                    isSearchable={false}
                                    placeholder={t('عدد الصفوف', 'Per page')}
                                />
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs text-[var(--color-text-muted)]">
                                        <tr>
                                            <th className="px-4 py-3 text-start">{t('السيارة والنسخة', 'Vehicle & Version')}</th>
                                            <th className="px-4 py-3 text-start">{t('الزيت والسعة', 'Oil & Capacity')}</th>
                                            <th className="px-4 py-3 text-start">{t('مكونات الباقة (SKU × الكمية)', 'Bundle Components (SKU × Qty)')}</th>
                                            <th className="px-4 py-3 text-start">{t('سعر الباقة', 'Bundle Price')}</th>
                                            <th className="px-4 py-3 text-start">{t('الاعتماد', 'Status')}</th>
                                            <th className="px-4 py-3 text-end">{t('إجراءات', 'Actions')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--color-border)]">
                                        {fitments.data.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--color-text-muted)]">
                                                    {t('لا توجد باقات سيارات مطابقة للبحث.', 'No matching vehicle bundles found.')}
                                                </td>
                                            </tr>
                                        ) : (
                                            fitments.data.map((f) => {
                                                const b = f.computed_bundle;
                                                const extraCount = Array.isArray(f.extra_items) ? f.extra_items.length : 0;
                                                return (
                                                    <tr key={f.id} className="hover:bg-[var(--color-bg)]/50">
                                                        <td className="px-4 py-3">
                                                            <p className="font-bold text-[var(--color-text)]">
                                                                {f.model?.make?.name_ar} {f.model?.name_ar} ({f.year_from === f.year_to ? f.year_from : `${f.year_from}–${f.year_to}`})
                                                            </p>
                                                            <p className="text-xs text-[var(--color-text-muted)]">
                                                                {f.engine_label_ar || t('قياسي', 'Standard')}
                                                                {f.trim_label_ar ? ` • ${f.trim_label_ar}` : ''}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3 text-xs">
                                                            <p className="font-bold" dir="ltr">
                                                                {f.oil_viscosity || '—'} • {f.oil_capacity_liters}L → {b?.oil_bottles_count}×{f.oil_pack_size_liters}L
                                                            </p>
                                                            <p className="text-[11px] font-mono text-[var(--color-text-muted)]" dir="ltr">
                                                                {f.oil_product?.sku || t('غير مربوط', 'Unlinked')}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3 text-[11px] space-y-0.5">
                                                            <p className="font-mono" dir="ltr">
                                                                Oil Filter: {f.oil_filter_product?.sku || '—'} (×{f.oil_filter_qty || 1})
                                                            </p>
                                                            <p className="font-mono" dir="ltr">
                                                                Air Filter: {f.air_filter_product?.sku || '—'} (×{f.air_filter_qty || 1})
                                                            </p>
                                                            <p className="font-mono" dir="ltr">
                                                                Cabin Filter: {f.cabin_filter_product?.sku || '—'} (×{f.cabin_filter_qty || 1})
                                                            </p>
                                                            {extraCount > 0 && (
                                                                <span className="inline-flex items-center rounded bg-[var(--color-primary)]/10 px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--color-primary)]">
                                                                    +{extraCount} {t('مكون إضافي', 'extra item(s)')}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 font-extrabold text-[var(--color-primary)] tabular-nums">
                                                            <Price amount={b?.bundle_total || 0} />
                                                            {!b?.is_purchasable && b?.is_ready && (
                                                                <p className="text-[10px] font-bold text-[var(--color-danger)]">
                                                                    {t('نقص مخزون', 'Low Stock')}
                                                                </p>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => router.patch(route('admin.vehicles.fitments.toggle-verify', f.id), {}, { preserveScroll: true })}
                                                                className="cursor-pointer"
                                                            >
                                                                <Badge variant={f.is_verified ? 'success' : 'warning'}>
                                                                    {f.is_verified ? t('معتمدة', 'Verified') : t('مسودة', 'Draft')}
                                                                </Badge>
                                                            </button>
                                                        </td>
                                                        <td className="px-4 py-3 text-end">
                                                            <div className="inline-flex items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditFitment(f)}
                                                                    className="rounded-lg border border-[var(--color-border)] p-1.5 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                                    title={t('تعديل', 'Edit')}
                                                                >
                                                                    <Pencil className="h-4 w-4" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteFitment(f)}
                                                                    className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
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
                            <PaginationBar paginator={fitments} t={t} />
                        </div>
                    </div>
                )}

                {/* ==================== TAB 2: MAKES MANAGEMENT (WITH PAGINATION) ==================== */}
                {activeTab === 'makes' && (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyQuery({ tab: 'makes', makes_search: makesSearch, makes_page: 1 });
                                }}
                                className="md:col-span-6 flex items-center gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
                                    <input
                                        type="text"
                                        value={makesSearch}
                                        onChange={(e) => setMakesSearch(e.target.value)}
                                        placeholder={t('ابحث في الماركات...', 'Search brands...')}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                </div>
                                <Button type="submit" size="sm">{t('بحث', 'Search')}</Button>
                            </form>

                            <div className="md:col-span-3">
                                <SelectInput
                                    value={findOption(PER_PAGE_OPTIONS, String(filters.per_page || 15))}
                                    onChange={(opt) => applyQuery({ tab: 'makes', per_page: Number(opt?.value || 15), makes_page: 1 })}
                                    options={PER_PAGE_OPTIONS}
                                    isSearchable={false}
                                    placeholder={t('عدد الصفوف', 'Per page')}
                                />
                            </div>

                            <div className="md:col-span-3 flex md:justify-end">
                                <Button size="sm" onClick={openCreateMake}>
                                    <Plus className="h-4 w-4" />
                                    {t('إضافة ماركة جديدة', 'Add New Make')}
                                </Button>
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs text-[var(--color-text-muted)]">
                                        <tr>
                                            <th className="px-4 py-3 text-start">{t('الماركة والشعار', 'Brand & Logo')}</th>
                                            <th className="px-4 py-3 text-start">{t('الموديلات', 'Models')}</th>
                                            <th className="px-4 py-3 text-start">{t('الباقات', 'Bundles')}</th>
                                            <th className="px-4 py-3 text-start">{t('الترتيب', 'Order')}</th>
                                            <th className="px-4 py-3 text-start">{t('الحالة', 'Status')}</th>
                                            <th className="px-4 py-3 text-end">{t('إجراءات', 'Actions')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--color-border)]">
                                        {makesPaginated.data.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--color-text-muted)]">
                                                    {t('لا توجد ماركات مطابقة.', 'No matching brands found.')}
                                                </td>
                                            </tr>
                                        ) : (
                                            makesPaginated.data.map((mk) => (
                                                <tr key={mk.id} className="hover:bg-[var(--color-bg)]/50">
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white p-1.5">
                                                                {resolveMakeLogo(mk) ? (
                                                                    <img
                                                                        src={resolveMakeLogo(mk)}
                                                                        alt={mk.name_ar}
                                                                        referrerPolicy="no-referrer"
                                                                        className="max-h-full max-w-full object-contain"
                                                                    />
                                                                ) : (
                                                                    <Car className="h-5 w-5 text-[var(--color-primary)]" />
                                                                )}
                                                            </span>
                                                            <div>
                                                                <div className="flex items-center gap-1.5">
                                                                    <p className="font-bold text-[var(--color-text)]">{mk.name_ar}</p>
                                                                    {mk.logo && (
                                                                        <span className="rounded bg-[var(--color-primary)]/10 px-1.5 py-0.5 text-[9px] font-extrabold text-[var(--color-primary)]">
                                                                            {t('شعار مرفوع', 'Uploaded')}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-xs text-[var(--color-text-muted)]" dir="ltr">{mk.name_en || mk.slug}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => applyQuery({ tab: 'models', models_make_id: String(mk.id), models_page: 1 })}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer tabular-nums"
                                                        >
                                                            {mk.models_count || 0} {t('سيارة', 'models')}
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => applyQuery({ tab: 'bundles', make_id: String(mk.id), page: 1 })}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer tabular-nums"
                                                        >
                                                            {mk.fitments_count || 0} {t('باقة', 'bundles')}
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs font-bold tabular-nums">{mk.sort_order}</td>
                                                    <td className="px-4 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => router.patch(route('admin.vehicles.makes.toggle', mk.id), {}, { preserveScroll: true })}
                                                            className="cursor-pointer"
                                                        >
                                                            <Badge variant={mk.is_active ? 'success' : 'secondary'}>
                                                                {mk.is_active ? t('مفعلة', 'Active') : t('معطلة', 'Disabled')}
                                                            </Badge>
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-3 text-end">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openCreateModel(mk.id)}
                                                                className="rounded-lg border border-[var(--color-border)] px-2 py-1 text-[11px] font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                            >
                                                                + {t('موديل', 'Model')}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditMake(mk)}
                                                                className="rounded-lg border border-[var(--color-border)] p-1.5 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                                title={t('تعديل الماركة', 'Edit Make')}
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteMake(mk)}
                                                                className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                                title={t('حذف الماركة', 'Delete Make')}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <PaginationBar paginator={makesPaginated} t={t} />
                        </div>
                    </div>
                )}

                {/* ==================== TAB 3: MODELS MANAGEMENT (WITH PAGINATION) ==================== */}
                {activeTab === 'models' && (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyQuery({ tab: 'models', models_search: modelsSearch, models_page: 1 });
                                }}
                                className="md:col-span-5 flex items-center gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
                                    <input
                                        type="text"
                                        value={modelsSearch}
                                        onChange={(e) => setModelsSearch(e.target.value)}
                                        placeholder={t('ابحث باسم السيارة أو الماركة...', 'Search model or brand...')}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                </div>
                                <Button type="submit" size="sm">{t('بحث', 'Search')}</Button>
                            </form>

                            <div className="md:col-span-4">
                                <SelectInput
                                    value={findOption(filterMakeOptions, filters.models_make_id || '')}
                                    onChange={(opt) => applyQuery({ tab: 'models', models_make_id: opt?.value || '', models_page: 1 })}
                                    options={filterMakeOptions}
                                    isClearable
                                    placeholder={t('تصفية بالماركة...', 'Filter by make...')}
                                />
                            </div>

                            <div className="md:col-span-3">
                                <SelectInput
                                    value={findOption(PER_PAGE_OPTIONS, String(filters.per_page || 15))}
                                    onChange={(opt) => applyQuery({ tab: 'models', per_page: Number(opt?.value || 15), models_page: 1 })}
                                    options={PER_PAGE_OPTIONS}
                                    isSearchable={false}
                                    placeholder={t('عدد الصفوف', 'Per page')}
                                />
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs text-[var(--color-text-muted)]">
                                        <tr>
                                            <th className="px-4 py-3 text-start">{t('الماركة', 'Make')}</th>
                                            <th className="px-4 py-3 text-start">{t('اسم السيارة (الموديل)', 'Model Name')}</th>
                                            <th className="px-4 py-3 text-start">{t('عدد الباقات', 'Bundles')}</th>
                                            <th className="px-4 py-3 text-start">{t('الحالة', 'Status')}</th>
                                            <th className="px-4 py-3 text-end">{t('إجراءات', 'Actions')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--color-border)]">
                                        {modelsPaginated.data.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-10 text-center text-sm text-[var(--color-text-muted)]">
                                                    {t('لا توجد سيارات مطابقة.', 'No matching models found.')}
                                                </td>
                                            </tr>
                                        ) : (
                                            modelsPaginated.data.map((md) => (
                                                <tr key={md.id} className="hover:bg-[var(--color-bg)]/50">
                                                    <td className="px-4 py-3 font-bold text-[var(--color-primary)]">
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-white p-1">
                                                                {resolveMakeLogo(md.make) ? (
                                                                    <img
                                                                        src={resolveMakeLogo(md.make)}
                                                                        alt={md.make?.name_ar || ''}
                                                                        referrerPolicy="no-referrer"
                                                                        className="max-h-full max-w-full object-contain"
                                                                    />
                                                                ) : (
                                                                    <Car className="h-4 w-4 text-[var(--color-primary)]" />
                                                                )}
                                                            </span>
                                                            <div>
                                                                <span>{md.make?.name_ar}</span>
                                                                {md.make?.name_en && (
                                                                    <span className="ms-1 text-[11px] font-normal text-[var(--color-text-muted)]" dir="ltr">
                                                                        ({md.make.name_en})
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <p className="font-bold text-[var(--color-text)]">{md.name_ar}</p>
                                                        {md.name_en && (
                                                            <p className="text-xs text-[var(--color-text-muted)]" dir="ltr">{md.name_en}</p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-xs font-extrabold tabular-nums">
                                                        {md.fitments_count || 0} {t('باقة', 'bundles')}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={() => router.patch(route('admin.vehicles.models.toggle', md.id), {}, { preserveScroll: true })}
                                                            className="cursor-pointer"
                                                        >
                                                            <Badge variant={md.is_active ? 'success' : 'secondary'}>
                                                                {md.is_active ? t('مفعلة', 'Active') : t('معطلة', 'Disabled')}
                                                            </Badge>
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-3 text-end">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openCreateFitment(md.vehicle_make_id, md.id)}
                                                                className="rounded-lg border border-[var(--color-border)] px-2 py-1 text-[11px] font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                            >
                                                                + {t('باقة', 'Bundle')}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModel(md)}
                                                                className="rounded-lg border border-[var(--color-border)] p-1.5 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                                title={t('تعديل السيارة', 'Edit Model')}
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteModel(md)}
                                                                className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                                title={t('حذف السيارة', 'Delete Model')}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <PaginationBar paginator={modelsPaginated} t={t} />
                        </div>
                    </div>
                )}
            </div>

            {/* ==================== CREATE / EDIT MAKE MODAL ==================== */}
            <Modal
                open={makeModalOpen}
                onClose={() => setMakeModalOpen(false)}
                title={editingMake ? t('تعديل ماركة السيارة', 'Edit Vehicle Make') : t('إضافة ماركة سيارة', 'Add Vehicle Make')}
                maxWidth="max-w-xl"
            >
                <form onSubmit={submitMake} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('اسم الماركة (عربي) *', 'Make Name (AR) *')}</label>
                            <input
                                type="text"
                                required
                                value={makeForm.data.name_ar}
                                onChange={(e) => makeForm.setData('name_ar', e.target.value)}
                                placeholder="تويوتا"
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('اسم الماركة (إنجليزي)', 'Make Name (EN)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={makeForm.data.name_en}
                                onChange={(e) => makeForm.setData('name_en', e.target.value)}
                                placeholder="Toyota"
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('الترتيب', 'Sort Order')}</label>
                            <input
                                type="number"
                                min="0"
                                value={makeForm.data.sort_order}
                                onChange={(e) => makeForm.setData('sort_order', Number(e.target.value))}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                        <label className="mt-4 inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                            <input
                                type="checkbox"
                                checked={makeForm.data.is_active}
                                onChange={(e) => makeForm.setData('is_active', e.target.checked)}
                            />
                            {t('ماركة مفعلة وتظهر للعملاء', 'Active & visible to customers')}
                        </label>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-bold">
                            {t('شعار الماركة (يُحوّل تلقائياً إلى WebP)', 'Brand Logo (auto-converted to WebP)')}
                        </label>
                        <div className="flex items-center gap-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
                            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-white p-2">
                                {makeLogoPreview || resolveMakeLogo(editingMake) ? (
                                    <img
                                        src={makeLogoPreview || resolveMakeLogo(editingMake)}
                                        alt={makeForm.data.name_ar || 'Logo'}
                                        referrerPolicy="no-referrer"
                                        className="max-h-full max-w-full object-contain"
                                    />
                                ) : (
                                    <Car className="h-7 w-7 text-[var(--color-text-muted)]" />
                                )}
                            </span>
                            <div className="flex-1 min-w-0 space-y-1.5">
                                <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                                    {makeLogoPreview
                                        ? t('معاينة الشعار الجديد قبل الحفظ', 'Preview of new logo before saving')
                                        : editingMake?.logo
                                            ? t('الشعار الحالي المرفوع في قاعدة البيانات', 'Current uploaded logo stored in database')
                                            : resolveMakeLogo(editingMake)
                                                ? t('الشعار الافتراضي للماركة (يمكنك رفع شعار مخصّص لاستبداله)', 'Default brand icon (upload a custom logo to override)')
                                                : t('لا يوجد شعار حالياً — ارفع شعار الماركة بصيغة PNG أو WebP', 'No logo yet — upload PNG or WebP')}
                                </p>
                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--color-primary)]/50 bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors">
                                    <Upload className="h-3.5 w-3.5" />
                                    <span>{makeForm.data.logo ? makeForm.data.logo.name : t('رفع / تغيير الشعار', 'Upload / Change Logo')}</span>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        className="hidden"
                                        onChange={(e) => makeForm.setData('logo', e.target.files?.[0] || null)}
                                    />
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => setMakeModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={makeForm.processing}>{t('حفظ الماركة', 'Save Make')}</Button>
                    </div>
                </form>
            </Modal>

            {/* ==================== CREATE / EDIT MODEL MODAL ==================== */}
            <Modal
                open={modelModalOpen}
                onClose={() => setModelModalOpen(false)}
                title={editingModel ? t('تعديل اسم السيارة', 'Edit Vehicle Model') : t('إضافة اسم سيارة (موديل)', 'Add Vehicle Model')}
                maxWidth="max-w-xl"
            >
                <form onSubmit={submitModel} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-bold">{t('الماركة *', 'Make *')}</label>
                        <SelectInput
                            value={findOption(makeOptions, modelForm.data.vehicle_make_id)}
                            onChange={(opt) => modelForm.setData('vehicle_make_id', opt?.value || '')}
                            options={makeOptions}
                            menuPortalTarget={portalTarget}
                            menuPosition="fixed"
                            placeholder={t('اختر الماركة...', 'Select Make...')}
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('اسم السيارة (عربي) *', 'Model Name (AR) *')}</label>
                            <input
                                type="text"
                                required
                                value={modelForm.data.name_ar}
                                onChange={(e) => modelForm.setData('name_ar', e.target.value)}
                                placeholder="كامري"
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('اسم السيارة (إنجليزي)', 'Model Name (EN)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={modelForm.data.name_en}
                                onChange={(e) => modelForm.setData('name_en', e.target.value)}
                                placeholder="Camry"
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={modelForm.data.is_active}
                            onChange={(e) => modelForm.setData('is_active', e.target.checked)}
                        />
                        {t('سيارة مفعلة وتظهر للعملاء', 'Active & visible to customers')}
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => setModelModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={modelForm.processing}>{t('حفظ السيارة', 'Save Model')}</Button>
                    </div>
                </form>
            </Modal>

            {/* ==================== WIDE SPACIOUS CREATE / EDIT BUNDLE MODAL ==================== */}
            <Modal
                open={fitmentModalOpen}
                onClose={() => setFitmentModalOpen(false)}
                title={editingFitment ? t('تعديل باقة السيارة ومكوناتها', 'Edit Vehicle Bundle & Components') : t('إضافة باقة سيارة جديدة', 'Add New Vehicle Bundle')}
                maxWidth="max-w-5xl"
            >
                <form onSubmit={submitFitment} className="space-y-6">
                    {/* Section 1: Vehicle Identity & Version */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-4">
                        <h4 className="text-xs font-extrabold text-[var(--color-primary)]">
                            {t('1. بيانات السيارة والنسخة', '1. Vehicle Identity & Version')}
                        </h4>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                            <div className="md:col-span-4">
                                <label className="mb-1.5 block text-xs font-bold">{t('الماركة *', 'Make *')}</label>
                                <SelectInput
                                    value={findOption(makeOptions, formMakeId)}
                                    onChange={(opt) => {
                                        setFormMakeId(opt?.value || '');
                                        fitmentForm.setData('vehicle_model_id', '');
                                    }}
                                    options={makeOptions}
                                    menuPortalTarget={portalTarget}
                                    menuPosition="fixed"
                                    placeholder={t('اختر الماركة...', 'Select Make...')}
                                />
                            </div>
                            <div className="md:col-span-4">
                                <label className="mb-1.5 block text-xs font-bold">{t('اسم السيارة (الموديل) *', 'Model *')}</label>
                                <SelectInput
                                    value={findOption(modelsForFormMake, fitmentForm.data.vehicle_model_id)}
                                    onChange={(opt) => fitmentForm.setData('vehicle_model_id', opt?.value || '')}
                                    options={modelsForFormMake}
                                    menuPortalTarget={portalTarget}
                                    menuPosition="fixed"
                                    placeholder={t('اختر السيارة...', 'Select Model...')}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="mb-1.5 block text-xs font-bold">{t('من سنة *', 'Year From *')}</label>
                                <input
                                    type="number"
                                    required
                                    min="1990"
                                    max="2035"
                                    value={fitmentForm.data.year_from}
                                    onChange={(e) => fitmentForm.setData('year_from', Number(e.target.value))}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm tabular-nums"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="mb-1.5 block text-xs font-bold">{t('إلى سنة *', 'Year To *')}</label>
                                <input
                                    type="number"
                                    required
                                    min="1990"
                                    max="2035"
                                    value={fitmentForm.data.year_to}
                                    onChange={(e) => fitmentForm.setData('year_to', Number(e.target.value))}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm tabular-nums"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold">{t('المحرك (عربي)', 'Engine (AR)')}</label>
                                <input
                                    type="text"
                                    value={fitmentForm.data.engine_label_ar}
                                    onChange={(e) => fitmentForm.setData('engine_label_ar', e.target.value)}
                                    placeholder="2.5L — 4 سلندر"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold">{t('المحرك (إنجليزي)', 'Engine (EN)')}</label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={fitmentForm.data.engine_label_en}
                                    onChange={(e) => fitmentForm.setData('engine_label_en', e.target.value)}
                                    placeholder="2.5L 4-Cylinder"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold">{t('الفئة (عربي)', 'Trim (AR)')}</label>
                                <input
                                    type="text"
                                    value={fitmentForm.data.trim_label_ar}
                                    onChange={(e) => fitmentForm.setData('trim_label_ar', e.target.value)}
                                    placeholder="LE / GLE"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold">{t('الفئة (إنجليزي)', 'Trim (EN)')}</label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={fitmentForm.data.trim_label_en}
                                    onChange={(e) => fitmentForm.setData('trim_label_en', e.target.value)}
                                    placeholder="LE / GLE"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Engine Oil & Bottle Calculation */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-extrabold text-[var(--color-primary)]">
                                {t('2. زيت المحرك وحساب عدد العلب التلقائي', '2. Engine Oil & Automatic Bottle Calculation')}
                            </h4>
                            <span className="rounded-lg bg-[var(--color-primary)] px-3 py-1 text-xs font-extrabold text-[var(--color-primary-foreground)] tabular-nums">
                                {t(
                                    `النتيجة: ${computedBottles} علب × ${fitmentForm.data.oil_pack_size_liters} لتر`,
                                    `Result: ${computedBottles} bottles × ${fitmentForm.data.oil_pack_size_liters}L`
                                )}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                            <div className="lg:col-span-6">
                                <label className="mb-1.5 block text-xs font-bold">{t('منتج زيت المحرك (SKU) *', 'Engine Oil Product (SKU) *')}</label>
                                <SelectInput
                                    value={findOption(productOptions, fitmentForm.data.oil_product_id)}
                                    onChange={(opt) => fitmentForm.setData('oil_product_id', opt?.value || '')}
                                    options={productOptions}
                                    isClearable
                                    menuPortalTarget={portalTarget}
                                    menuPosition="fixed"
                                    placeholder={t('ابحث باسم الزيت أو رمز SKU...', 'Search oil by name or SKU...')}
                                />
                            </div>
                            <div className="lg:col-span-3">
                                <label className="mb-1.5 block text-xs font-bold">{t('اللزوجة', 'Viscosity')}</label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={fitmentForm.data.oil_viscosity}
                                    onChange={(e) => fitmentForm.setData('oil_viscosity', e.target.value)}
                                    placeholder="0W-20"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm"
                                />
                            </div>
                            <div className="lg:col-span-3">
                                <label className="mb-1.5 block text-xs font-bold">{t('المواصفة', 'Spec')}</label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={fitmentForm.data.oil_spec}
                                    onChange={(e) => fitmentForm.setData('oil_spec', e.target.value)}
                                    placeholder="API SP / GF-6A"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold">{t('سعة التعبئة مع السيفون (لتر) *', 'Oil Capacity w/ Filter (L) *')}</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    min="0.5"
                                    required
                                    value={fitmentForm.data.oil_capacity_liters}
                                    onChange={(e) => fitmentForm.setData('oil_capacity_liters', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm tabular-nums"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold">{t('حجم العبوة الواحدة (لتر) *', 'Single Bottle Size (L) *')}</label>
                                <input
                                    type="number"
                                    step="0.25"
                                    min="0.25"
                                    required
                                    value={fitmentForm.data.oil_pack_size_liters}
                                    onChange={(e) => fitmentForm.setData('oil_pack_size_liters', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm tabular-nums"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Section 3: Core Filters with Quantity */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-4">
                        <h4 className="text-xs font-extrabold text-[var(--color-primary)]">
                            {t('3. الفلاتر الأساسية (مع تحديد الكمية لكل فلتر)', '3. Core Filters (with Quantity per Filter)')}
                        </h4>

                        <div className="space-y-3">
                            {[
                                { key: 'oil_filter', label: t('سيفون الزيت (فلتر الزيت)', 'Oil Filter'), pidField: 'oil_filter_product_id', qtyField: 'oil_filter_qty' },
                                { key: 'air_filter', label: t('فلتر هواء المحرك', 'Engine Air Filter'), pidField: 'air_filter_product_id', qtyField: 'air_filter_qty' },
                                { key: 'cabin_filter', label: t('فلتر المكيف', 'Cabin Air Filter'), pidField: 'cabin_filter_product_id', qtyField: 'cabin_filter_qty' },
                            ].map((flt) => (
                                <div key={flt.key} className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                                    <div className="sm:col-span-10">
                                        <label className="mb-1.5 block text-xs font-bold">{flt.label} (SKU)</label>
                                        <SelectInput
                                            value={findOption(productOptions, fitmentForm.data[flt.pidField])}
                                            onChange={(opt) => fitmentForm.setData(flt.pidField, opt?.value || '')}
                                            options={productOptions}
                                            isClearable
                                            menuPortalTarget={portalTarget}
                                            menuPosition="fixed"
                                            placeholder={t('اختر المنتج برمز SKU...', 'Select product by SKU...')}
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="mb-1.5 block text-xs font-bold">{t('الكمية', 'Qty')}</label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="20"
                                            value={fitmentForm.data[flt.qtyField]}
                                            onChange={(e) => fitmentForm.setData(flt.qtyField, Math.max(1, Number(e.target.value)))}
                                            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm font-bold text-center tabular-nums"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Section 4: Dynamic Extra Bundle Items */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h4 className="text-xs font-extrabold text-[var(--color-primary)]">
                                    {t('4. بنود إضافية ديناميكية في الباقة (اختياري)', '4. Dynamic Extra Bundle Items (Optional)')}
                                </h4>
                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                    {t('أضف أي قطع صيانة إضافية (بواجي، زيت قير، ماء رديتر، فحمات...) مع تحديد الكمية الدقيقة.', 'Add any extra maintenance items (spark plugs, ATF, coolant, brake pads...) with exact quantities.')}
                                </p>
                            </div>
                            <Button type="button" size="sm" variant="outline" onClick={() => addExtraItemRow()}>
                                <PackagePlus className="h-3.5 w-3.5" />
                                {t('إضافة بند مخصّص', 'Add Custom Item')}
                            </Button>
                        </div>

                        {/* Quick Presets */}
                        <div className="flex flex-wrap gap-1.5">
                            {EXTRA_ITEM_PRESETS.map((preset) => (
                                <button
                                    key={preset.label_ar}
                                    type="button"
                                    onClick={() => addExtraItemRow(preset)}
                                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-[11px] font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                                >
                                    + {preset.label_ar} (×{preset.quantity})
                                </button>
                            ))}
                        </div>

                        {(fitmentForm.data.extra_items || []).length > 0 && (
                            <div className="space-y-3 pt-1">
                                {fitmentForm.data.extra_items.map((row, idx) => (
                                    <div
                                        key={idx}
                                        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 grid grid-cols-1 gap-3 md:grid-cols-12 items-end"
                                    >
                                        <div className="md:col-span-3">
                                            <label className="mb-1.5 block text-xs font-bold">{t('نوع البند *', 'Item Label *')}</label>
                                            <input
                                                type="text"
                                                required
                                                value={row.label_ar}
                                                onChange={(e) => updateExtraItemRow(idx, { label_ar: e.target.value })}
                                                placeholder={t('مثل: بواجي أصلية', 'e.g. Spark Plugs')}
                                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-xs"
                                            />
                                        </div>
                                        <div className="md:col-span-6">
                                            <label className="mb-1.5 block text-xs font-bold">{t('المنتج (SKU) *', 'Product (SKU) *')}</label>
                                            <SelectInput
                                                value={findOption(productOptions, row.product_id)}
                                                onChange={(opt) => updateExtraItemRow(idx, { product_id: opt?.value || '' })}
                                                options={productOptions}
                                                isClearable
                                                menuPortalTarget={portalTarget}
                                                menuPosition="fixed"
                                                placeholder={t('اختر المنتج...', 'Select product...')}
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="mb-1.5 block text-xs font-bold">{t('الكمية *', 'Qty *')}</label>
                                            <input
                                                type="number"
                                                min="1"
                                                max="50"
                                                required
                                                value={row.quantity}
                                                onChange={(e) => updateExtraItemRow(idx, { quantity: Math.max(1, Number(e.target.value)) })}
                                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm font-bold text-center tabular-nums"
                                            />
                                        </div>
                                        <div className="md:col-span-1 flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() => removeExtraItemRow(idx)}
                                                className="rounded-lg p-2.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                                title={t('حذف البند', 'Remove item')}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Section 5: Verification & Source */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-12 items-center">
                        <div className="md:col-span-6">
                            <label className="mb-1.5 block text-xs font-bold">{t('مصدر المطابقة', 'Verification Source')}</label>
                            <input
                                type="text"
                                value={fitmentForm.data.verification_source}
                                onChange={(e) => fitmentForm.setData('verification_source', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                        <div className="md:col-span-6 flex flex-wrap items-center gap-5 pt-4">
                            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={fitmentForm.data.is_verified}
                                    onChange={(e) => fitmentForm.setData('is_verified', e.target.checked)}
                                />
                                {t('اعتماد المطابقة وعرضها للعملاء', 'Verified & Visible')}
                            </label>
                            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={fitmentForm.data.is_active}
                                    onChange={(e) => fitmentForm.setData('is_active', e.target.checked)}
                                />
                                {t('نشط', 'Active')}
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2.5 border-t border-[var(--color-border)] pt-4">
                        <Button type="button" variant="outline" onClick={() => setFitmentModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={fitmentForm.processing}>
                            <CheckCircle2 className="h-4 w-4" />
                            {editingFitment ? t('حفظ التعديلات', 'Save Changes') : t('إضافة الباقة', 'Save Bundle')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
