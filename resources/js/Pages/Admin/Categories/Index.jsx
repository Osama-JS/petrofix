import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { FolderTree, Layers, Plus, Sparkles, Star, Trash2, Edit2, X } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import Modal from '@/Components/UI/Modal';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import SelectInput from '@/Components/UI/SelectInput';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function CategoriesIndex({ categories, stats = {}, parentOptions, brands, attributes, filters }) {
    const [activeTab, setActiveTab] = useState('categories');
    const [catModalOpen, setCatModalOpen] = useState(false);
    const [editingCat, setEditingCat] = useState(null);
    const [brandModalOpen, setBrandModalOpen] = useState(false);
    const [attrModalOpen, setAttrModalOpen] = useState(false);
    const [valueForms, setValueForms] = useState({});
    const { confirm, confirmProps } = useConfirm();
    const { t } = useI18n();

    const CAT_STATUS_OPTIONS = [
        { value: '1', label: t('نشط', 'Active') },
        { value: '0', label: t('مخفي', 'Hidden') },
    ];

    const CAT_LEVEL_OPTIONS = [
        { value: 'root', label: t('أقسام رئيسية فقط', 'Main Categories Only') },
        { value: 'sub', label: t('أقسام فرعية فقط', 'Subcategories Only') },
    ];

    const CAT_FEATURED_OPTIONS = [
        { value: '1', label: t('مميزة في الرئيسية', 'Featured on Homepage') },
        { value: '0', label: t('غير مميزة', 'Not Featured') },
    ];

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.categories.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const catForm = useForm({
        name: '',
        parent_id: null,
        description: '',
        sort_order: 0,
        is_active: true,
        is_featured: false,
        image: null,
    });

    const brandForm = useForm({
        name: '',
        description: '',
        is_active: true,
        logo: null,
    });

    const attrForm = useForm({
        name: '',
        type: 'text',
    });

    const openCreateCategory = () => {
        setEditingCat(null);
        catForm.reset();
        catForm.setData({ name: '', parent_id: null, description: '', sort_order: 0, is_active: true, is_featured: false, image: null });
        setCatModalOpen(true);
    };

    const openEditCategory = (cat) => {
        setEditingCat(cat);
        catForm.setData({
            name: cat.name,
            parent_id: cat.parent_id,
            description: cat.description || '',
            sort_order: cat.sort_order || 0,
            is_active: Boolean(cat.is_active),
            is_featured: Boolean(cat.is_featured),
            image: null,
        });
        setCatModalOpen(true);
    };

    const submitCategory = (e) => {
        e.preventDefault();
        const url = editingCat ? route('admin.categories.update', editingCat.id) : route('admin.categories.store');
        catForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => setCatModalOpen(false),
        });
    };

    const deleteCategory = (cat) => {
        confirm({
            title: t('حذف القسم', 'Delete Category'),
            message: t(`هل أنت متأكد من حذف القسم "${cat.name}"؟ لن يتم حذف المنتجات المرتبطة به.`, `Are you sure you want to delete "${cat.name}"? Associated products will not be deleted.`),
            confirmText: t('حذف القسم', 'Delete Category'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.categories.destroy', cat.id), { preserveScroll: true }),
        });
    };

    const submitBrand = (e) => {
        e.preventDefault();
        brandForm.post(route('admin.brands.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                brandForm.reset();
                setBrandModalOpen(false);
            },
        });
    };

    const deleteBrand = (brand) => {
        confirm({
            title: t('حذف العلامة التجارية', 'Delete Brand'),
            message: t(`هل أنت متأكد من حذف العلامة "${brand.name}"؟`, `Are you sure you want to delete "${brand.name}"?`),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.brands.destroy', brand.id), { preserveScroll: true }),
        });
    };

    const submitAttribute = (e) => {
        e.preventDefault();
        attrForm.post(route('admin.attributes.store'), {
            preserveScroll: true,
            onSuccess: () => {
                attrForm.reset();
                setAttrModalOpen(false);
            },
        });
    };

    const addAttributeValue = (attrId) => {
        const entry = valueForms[attrId] || {};
        if (!entry.value) return;
        router.post(route('admin.attributes.values.store', attrId), {
            value: entry.value,
            color_hex: entry.color_hex || null,
        }, {
            preserveScroll: true,
            onSuccess: () => setValueForms((prev) => ({ ...prev, [attrId]: { value: '', color_hex: '#0F766E' } })),
        });
    };

    const categoryColumns = [
        {
            key: 'name',
            label: t('القسم', 'Category'),
            render: (row) => (
                <div className="flex items-center gap-3">
                    {row.image ? (
                        <img src={storageUrl(row.image)} alt={row.name} className="h-9 w-9 rounded-lg object-cover border border-[var(--color-border)]" />
                    ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                            <FolderTree className="h-4 w-4" />
                        </div>
                    )}
                    <div>
                        <p className="font-bold text-[var(--color-text)]">{row.name}</p>
                        {row.parent && <p className="text-xs text-[var(--color-text-muted)]">{t('تابع لـ:', 'Parent:')} {row.parent.name}</p>}
                    </div>
                </div>
            ),
        },
        { key: 'products_count', label: t('المنتجات', 'Products'), render: (row) => <Badge>{t(`${row.products_count} منتج`, `${row.products_count} products`)}</Badge> },
        {
            key: 'status',
            label: t('الحالة', 'Status'),
            render: (row) => (
                <div className="flex items-center gap-1.5">
                    <Badge variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? t('نشط', 'Active') : t('مخفي', 'Hidden')}</Badge>
                    {row.is_featured && <Badge variant="primary">{t('مميز', 'Featured')}</Badge>}
                </div>
            ),
        },
        {
            key: 'actions',
            label: t('إجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => openEditCategory(row)}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)] cursor-pointer"
                        title={t('تعديل', 'Edit')}
                    >
                        <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => deleteCategory(row)}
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
        <AdminLayout title={t('الأقسام والعلامات التجارية والخصائص', 'Categories, Brands & Attributes')}>
            <Head title={t('الأقسام والعلامات والخصائص', 'Categories, Brands & Attributes')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Stat Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label={t('إجمالي الأقسام', 'Total Categories')}
                        value={stats.categories_total ?? 0}
                        sub={t('الأقسام الرئيسية والفرعية', 'Main & subcategories')}
                        icon={FolderTree}
                        tone="primary"
                        active={activeTab === 'categories'}
                        onClick={() => setActiveTab('categories')}
                    />
                    <StatCard
                        label={t('أقسام مميزة', 'Featured Categories')}
                        value={stats.categories_featured ?? 0}
                        sub={t('معروضة في الصفحة الرئيسية', 'Displayed on homepage')}
                        icon={Star}
                        tone="accent"
                        onClick={() => {
                            setActiveTab('categories');
                            updateFilter('featured', String(filters.featured) === '1' ? undefined : '1');
                        }}
                    />
                    <StatCard
                        label={t('العلامات التجارية', 'Brands')}
                        value={stats.brands_total ?? 0}
                        sub={t('الماركات المسجلة بالمتجر', 'Registered store brands')}
                        icon={Sparkles}
                        tone="secondary"
                        active={activeTab === 'brands'}
                        onClick={() => setActiveTab('brands')}
                    />
                    <StatCard
                        label={t('الخصائص والمتغيرات', 'Attributes & Variants')}
                        value={stats.attributes_total ?? 0}
                        sub={t('الألوان، المقاسات، والمواصفات', 'Colors, sizes & options')}
                        icon={Layers}
                        tone="success"
                        active={activeTab === 'attributes'}
                        onClick={() => setActiveTab('attributes')}
                    />
                </div>

                {/* Top Tab Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 gap-1">
                        {[
                            { id: 'categories', label: t('الأقسام', 'Categories'), icon: FolderTree },
                            { id: 'brands', label: t('العلامات التجارية', 'Brands'), icon: Sparkles },
                            { id: 'attributes', label: t('الخصائص والمتغيرات', 'Attributes'), icon: Layers },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                                        activeTab === tab.id
                                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                            : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                                    }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {activeTab === 'categories' && (
                        <Button onClick={openCreateCategory}>
                            <Plus className="h-4 w-4" />
                            {t('إضافة قسم جديد', 'Add Category')}
                        </Button>
                    )}
                    {activeTab === 'brands' && (
                        <Button onClick={() => setBrandModalOpen(true)}>
                            <Plus className="h-4 w-4" />
                            {t('إضافة علامة تجارية', 'Add Brand')}
                        </Button>
                    )}
                    {activeTab === 'attributes' && (
                        <Button onClick={() => setAttrModalOpen(true)}>
                            <Plus className="h-4 w-4" />
                            {t('إضافة خاصية (لون / مقاس...)', 'Add Attribute (Color / Size...)')}
                        </Button>
                    )}
                </div>

                {activeTab === 'categories' && (
                    <DataTable
                        columns={categoryColumns}
                        data={categories.data}
                        pagination={categories}
                        routeUrl={route('admin.categories.index')}
                        filters={filters}
                        searchPlaceholder={t('ابحث باسم القسم...', 'Search by category name...')}
                        filterSlot={
                            <>
                                <div className="w-40">
                                    <SelectInput
                                        isClearable
                                        placeholder={t('حالة القسم', 'Category Status')}
                                        options={CAT_STATUS_OPTIONS}
                                        value={CAT_STATUS_OPTIONS.find((o) => o.value === String(filters.status)) || null}
                                        onChange={(opt) => updateFilter('status', opt?.value)}
                                    />
                                </div>
                                <div className="w-44">
                                    <SelectInput
                                        isClearable
                                        placeholder={t('مستوى القسم', 'Category Level')}
                                        options={CAT_LEVEL_OPTIONS}
                                        value={CAT_LEVEL_OPTIONS.find((o) => o.value === filters.level) || null}
                                        onChange={(opt) => updateFilter('level', opt?.value)}
                                    />
                                </div>
                                <div className="w-44">
                                    <SelectInput
                                        isClearable
                                        placeholder={t('التمييز بالرئيسية', 'Featured Status')}
                                        options={CAT_FEATURED_OPTIONS}
                                        value={CAT_FEATURED_OPTIONS.find((o) => o.value === String(filters.featured)) || null}
                                        onChange={(opt) => updateFilter('featured', opt?.value)}
                                    />
                                </div>
                            </>
                        }
                    />
                )}

                {activeTab === 'brands' && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {brands.length === 0 ? (
                            <div className="col-span-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center text-sm text-[var(--color-text-muted)]">
                                {t('لا توجد علامات تجارية بعد. أضف أول علامة تجارية الآن.', 'No brands yet. Add your first brand now.')}
                            </div>
                        ) : (
                            brands.map((brand) => (
                                <div key={brand.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {brand.logo ? (
                                            <img src={storageUrl(brand.logo)} alt={brand.name} className="h-11 w-11 rounded-lg object-contain border border-[var(--color-border)] bg-white p-1" />
                                        ) : (
                                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] font-bold text-[var(--color-primary)]">
                                                {brand.name.slice(0, 2)}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="font-bold text-sm truncate">{brand.name}</p>
                                            <p className="text-xs text-[var(--color-text-muted)]">{t(`${brand.products_count} منتج`, `${brand.products_count} products`)}</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => deleteBrand(brand)}
                                        className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'attributes' && (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {attributes.length === 0 ? (
                            <div className="col-span-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center text-sm text-[var(--color-text-muted)]">
                                {t('أضف خصائص المنتجات (مثل: اللون، المقاس، السعة) لاستخدامها في المنتجات المتغيرة وفلاتر الزوار.', 'Add product attributes (e.g. Color, Size, Capacity) to use in variable products and storefront filters.')}
                            </div>
                        ) : (
                            attributes.map((attr) => (
                                <div key={attr.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
                                    <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-sm">{attr.name}</h3>
                                            <Badge variant="neutral">{attr.type === 'color' ? t('لون', 'Color') : attr.type === 'size' ? t('مقاس', 'Size') : t('نص', 'Text')}</Badge>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => confirm({
                                                title: t('حذف الخاصية', 'Delete Attribute'),
                                                message: t(`هل تريد حذف الخاصية "${attr.name}" وجميع قيمها؟`, `Do you want to delete "${attr.name}" and all its values?`),
                                                confirmText: t('حذف', 'Delete'),
                                                variant: 'danger',
                                                onConfirm: () => router.delete(route('admin.attributes.destroy', attr.id), { preserveScroll: true }),
                                            })}
                                            className="rounded p-1 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {attr.values.map((val) => (
                                            <span key={val.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-medium">
                                                {attr.type === 'color' && val.color_hex && (
                                                    <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: val.color_hex }} />
                                                )}
                                                {val.value}
                                                <button
                                                    type="button"
                                                    onClick={() => router.delete(route('admin.attributes.values.destroy', val.id), { preserveScroll: true })}
                                                    className="text-[var(--color-text-muted)] hover:text-[var(--color-danger)] cursor-pointer"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>

                                    <div className="flex items-center gap-2 pt-2">
                                        <input
                                            type="text"
                                            placeholder={t('أضف قيمة جديدة (مثلاً: أحمر، XL)...', 'Add a new value (e.g. Red, XL)...')}
                                            value={valueForms[attr.id]?.value || ''}
                                            onChange={(e) => setValueForms((prev) => ({
                                                ...prev,
                                                [attr.id]: { ...prev[attr.id], value: e.target.value },
                                            }))}
                                            className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs focus:border-[var(--color-primary)] focus:outline-none"
                                        />
                                        {attr.type === 'color' && (
                                            <input
                                                type="color"
                                                value={valueForms[attr.id]?.color_hex || '#0F766E'}
                                                onChange={(e) => setValueForms((prev) => ({
                                                    ...prev,
                                                    [attr.id]: { ...prev[attr.id], color_hex: e.target.value },
                                                }))}
                                                className="h-9 w-10 rounded border border-[var(--color-border)] cursor-pointer"
                                            />
                                        )}
                                        <Button size="sm" onClick={() => addAttributeValue(attr.id)}>
                                            {t('إضافة', 'Add')}
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Category Modal */}
            <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title={editingCat ? t('تعديل القسم', 'Edit Category') : t('إضافة قسم جديد', 'Add New Category')}>
                <form onSubmit={submitCategory} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('اسم القسم', 'Category Name')}</label>
                        <input
                            type="text"
                            required
                            value={catForm.data.name}
                            onChange={(e) => catForm.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('القسم الأب (اختياري)', 'Parent Category (Optional)')}</label>
                        <SelectInput
                            isClearable
                            placeholder={t('قسم رئيسي (بدون أب)', 'Main Category (No Parent)')}
                            options={parentOptions.filter((p) => !editingCat || p.value !== editingCat.id)}
                            value={parentOptions.find((p) => p.value === catForm.data.parent_id) || null}
                            onChange={(opt) => catForm.setData('parent_id', opt?.value || null)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('صورة القسم', 'Category Image')}</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => catForm.setData('image', e.target.files[0])}
                            className="w-full text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-6">
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input type="checkbox" checked={catForm.data.is_active} onChange={(e) => catForm.setData('is_active', e.target.checked)} className="accent-[var(--color-primary)]" />
                            {t('نشط', 'Active')}
                        </label>
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input type="checkbox" checked={catForm.data.is_featured} onChange={(e) => catForm.setData('is_featured', e.target.checked)} className="accent-[var(--color-primary)]" />
                            {t('مميز في الرئيسية', 'Featured on Homepage')}
                        </label>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setCatModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={catForm.processing}>{t('حفظ', 'Save')}</Button>
                    </div>
                </form>
            </Modal>

            {/* Brand Modal */}
            <Modal open={brandModalOpen} onClose={() => setBrandModalOpen(false)} title={t('إضافة علامة تجارية', 'Add Brand')}>
                <form onSubmit={submitBrand} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('اسم العلامة التجارية', 'Brand Name')}</label>
                        <input
                            type="text"
                            required
                            value={brandForm.data.name}
                            onChange={(e) => brandForm.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('الشعار', 'Logo')}</label>
                        <input type="file" accept="image/*" onChange={(e) => brandForm.setData('logo', e.target.files[0])} className="w-full text-xs" />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setBrandModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={brandForm.processing}>{t('حفظ', 'Save')}</Button>
                    </div>
                </form>
            </Modal>

            {/* Attribute Modal */}
            <Modal open={attrModalOpen} onClose={() => setAttrModalOpen(false)} title={t('إضافة خاصية جديدة', 'Add New Attribute')}>
                <form onSubmit={submitAttribute} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('اسم الخاصية (مثلاً: اللون، المقاس)', 'Attribute Name (e.g. Color, Size)')}</label>
                        <input
                            type="text"
                            required
                            value={attrForm.data.name}
                            onChange={(e) => attrForm.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('نوع الخاصية', 'Attribute Type')}</label>
                        <SelectInput
                            options={[
                                { value: 'text', label: t('نص عام (مثال: السعة، المادة)', 'Text (e.g. Capacity, Material)') },
                                { value: 'color', label: t('لون (مع كود لون Hex)', 'Color (with Hex Swatch)') },
                                { value: 'size', label: t('مقاس (S, M, L, XL...)', 'Size (S, M, L, XL...)') },
                            ]}
                            value={{
                                value: attrForm.data.type,
                                label: attrForm.data.type === 'color'
                                    ? t('لون (مع كود لون Hex)', 'Color (with Hex Swatch)')
                                    : attrForm.data.type === 'size'
                                        ? t('مقاس (S, M, L, XL...)', 'Size (S, M, L, XL...)')
                                        : t('نص عام (مثال: السعة، المادة)', 'Text (e.g. Capacity, Material)'),
                            }}
                            onChange={(opt) => attrForm.setData('type', opt?.value || 'text')}
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setAttrModalOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={attrForm.processing}>{t('حفظ', 'Save')}</Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
