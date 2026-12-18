import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Plus, Save, Trash2, Upload } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import SelectInput from '@/Components/UI/SelectInput';
import { useI18n } from '@/lib/i18n';

export default function ProductForm({ product, categories, brands, attributes }) {
    const isEdit = Boolean(product);
    const { t, isRtl } = useI18n();

    const allAttrValueOptions = attributes.flatMap((attr) =>
        attr.values.map((v) => ({
            value: v.id,
            label: `${attr.name}: ${v.value}`,
        }))
    );

    const { data, setData, post, processing, errors } = useForm({
        name: product?.name || '',
        type: product?.type || 'simple',
        category_id: product?.category_id || null,
        brand_id: product?.brand_id || null,
        sku: product?.sku || '',
        short_description: product?.short_description || '',
        description: product?.description || '',
        price: product?.price ?? '',
        sale_price: product?.sale_price ?? '',
        sale_starts_at: product?.sale_starts_at ? product.sale_starts_at.slice(0, 10) : '',
        sale_ends_at: product?.sale_ends_at ? product.sale_ends_at.slice(0, 10) : '',
        cost_price: product?.cost_price ?? '',
        stock_quantity: product?.stock_quantity ?? 0,
        low_stock_threshold: product?.low_stock_threshold ?? 5,
        track_stock: product?.track_stock ?? true,
        weight: product?.weight ?? '',
        is_active: product?.is_active ?? true,
        is_featured: product?.is_featured ?? false,
        meta_title: product?.meta_title || '',
        meta_description: product?.meta_description || '',
        specifications: product?.specifications?.map((s) => ({ spec_key: s.spec_key, spec_value: s.spec_value })) || [
            { spec_key: '', spec_value: '' },
        ],
        variants: product?.variants?.map((v) => ({
            sku: v.sku || '',
            price: v.price ?? '',
            sale_price: v.sale_price ?? '',
            stock_quantity: v.stock_quantity ?? 0,
            attribute_value_ids: v.attribute_values?.map((av) => av.id) || [],
        })) || [],
        new_images: [],
    });

    const submit = (e) => {
        e.preventDefault();
        const url = isEdit ? route('admin.products.update', product.id) : route('admin.products.store');
        post(url, { forceFormData: true });
    };

    const addSpec = () => setData('specifications', [...data.specifications, { spec_key: '', spec_value: '' }]);
    const removeSpec = (idx) => setData('specifications', data.specifications.filter((_, i) => i !== idx));
    const updateSpec = (idx, field, val) => {
        const next = [...data.specifications];
        next[idx][field] = val;
        setData('specifications', next);
    };

    const addVariant = () =>
        setData('variants', [
            ...data.variants,
            { sku: '', price: data.price || 0, sale_price: '', stock_quantity: 10, attribute_value_ids: [] },
        ]);
    const removeVariant = (idx) => setData('variants', data.variants.filter((_, i) => i !== idx));
    const updateVariant = (idx, field, val) => {
        const next = [...data.variants];
        next[idx][field] = val;
        setData('variants', next);
    };

    return (
        <AdminLayout title={isEdit ? t(`تعديل المنتج: ${product.name}`, `Edit Product: ${product.name}`) : t('إضافة منتج جديد', 'Add New Product')}>
            <Head title={isEdit ? t('تعديل منتج', 'Edit Product') : t('إضافة منتج', 'Add Product')} />

            <div className="mb-5">
                <Link href={route('admin.products.index')} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-primary)]">
                    {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
                    {t('العودة لقائمة المنتجات', 'Back to Products')}
                </Link>
            </div>

            <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Main Column */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Basic Info */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3">{t('المعلومات الأساسية', 'Basic Information')}</h2>
                        <div>
                            <label className="block text-sm font-medium mb-1">{t('اسم المنتج *', 'Product Name *')}</label>
                            <input
                                type="text"
                                required
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                            {errors.name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.name}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">{t('وصف مختصر', 'Short Description')}</label>
                            <input
                                type="text"
                                value={data.short_description}
                                onChange={(e) => setData('short_description', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">{t('الوصف التفصيلي', 'Full Description')}</label>
                            <textarea
                                rows={5}
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                        </div>
                    </div>

                    {/* Pricing & Inventory */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3">{t('التسعير والمخزون', 'Pricing & Inventory')}</h2>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                                <label className="block text-sm font-medium mb-1">{t('السعر الأساسي *', 'Base Price *')}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    value={data.price}
                                    onChange={(e) => setData('price', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">{t('سعر التخفيض (اختياري)', 'Sale Price (Optional)')}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={data.sale_price}
                                    onChange={(e) => setData('sale_price', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">{t('رمز SKU', 'SKU Code')}</label>
                                <input
                                    type="text"
                                    value={data.sku}
                                    onChange={(e) => setData('sku', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                                />
                            </div>
                            {data.type === 'simple' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">{t('الكمية في المخزون', 'Stock Quantity')}</label>
                                        <input
                                            type="number"
                                            value={data.stock_quantity}
                                            onChange={(e) => setData('stock_quantity', e.target.value)}
                                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">{t('حد تنبيه انخفاض المخزون', 'Low Stock Threshold')}</label>
                                        <input
                                            type="number"
                                            value={data.low_stock_threshold}
                                            onChange={(e) => setData('low_stock_threshold', e.target.value)}
                                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                                        />
                                    </div>
                                </>
                            )}
                            <div>
                                <label className="block text-sm font-medium mb-1">{t('الوزن (كجم)', 'Weight (kg)')}</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={data.weight}
                                    onChange={(e) => setData('weight', e.target.value)}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Variable Product Variants */}
                    {data.type === 'variable' && (
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                <div>
                                    <h2 className="text-base font-bold">{t('متغيرات المنتج', 'Product Variants')}</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">{t('حدد الخصائص (لون/مقاس...) وسعر ومخزون كل متغير.', 'Define attributes (color, size, etc.), pricing, and stock for each variant.')}</p>
                                </div>
                                <Button size="sm" variant="outline" onClick={addVariant}>
                                    <Plus className="h-4 w-4" />
                                    {t('إضافة متغير', 'Add Variant')}
                                </Button>
                            </div>

                            {data.variants.length === 0 && (
                                <p className="text-sm text-[var(--color-text-muted)] text-center py-4">
                                    {t('اضغط "إضافة متغير" لإنشاء خيارات هذا المنتج.', 'Click "Add Variant" to create options for this product.')}
                                </p>
                            )}

                            <div className="space-y-4">
                                {data.variants.map((variant, idx) => (
                                    <div key={idx} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-[var(--color-primary)]">{t(`متغير #${idx + 1}`, `Variant #${idx + 1}`)}</span>
                                            <button type="button" onClick={() => removeVariant(idx)} className="text-[var(--color-danger)] hover:opacity-80 cursor-pointer">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium mb-1">{t('الخصائص (مثل: اللون + المقاس)', 'Attributes (e.g. Color + Size)')}</label>
                                            <SelectInput
                                                isMulti
                                                placeholder={t('اختر قيم الخصائص...', 'Select attribute values...')}
                                                options={allAttrValueOptions}
                                                value={allAttrValueOptions.filter((o) => variant.attribute_value_ids.includes(o.value))}
                                                onChange={(opts) => updateVariant(idx, 'attribute_value_ids', (opts || []).map((o) => o.value))}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                            <input
                                                type="text"
                                                placeholder="SKU"
                                                value={variant.sku}
                                                onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                            />
                                            <input
                                                type="number"
                                                step="0.01"
                                                placeholder={t('السعر *', 'Price *')}
                                                value={variant.price}
                                                onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                            />
                                            <input
                                                type="number"
                                                step="0.01"
                                                placeholder={t('سعر التخفيض', 'Sale Price')}
                                                value={variant.sale_price}
                                                onChange={(e) => updateVariant(idx, 'sale_price', e.target.value)}
                                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                            />
                                            <input
                                                type="number"
                                                placeholder={t('المخزون *', 'Stock *')}
                                                value={variant.stock_quantity}
                                                onChange={(e) => updateVariant(idx, 'stock_quantity', e.target.value)}
                                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Technical Specifications */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                            <h2 className="text-base font-bold">{t('المواصفات الفنية (جدول المواصفات)', 'Technical Specifications')}</h2>
                            <Button size="sm" variant="outline" onClick={addSpec}>
                                <Plus className="h-4 w-4" />
                                {t('إضافة صف', 'Add Row')}
                            </Button>
                        </div>
                        <div className="space-y-2.5">
                            {data.specifications.map((spec, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        placeholder={t('المواصفة (مثلاً: الخامة، الضمان)', 'Spec name (e.g. Material, Warranty)')}
                                        value={spec.spec_key}
                                        onChange={(e) => updateSpec(idx, 'spec_key', e.target.value)}
                                        className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder={t('القيمة (مثلاً: قطن 100%، سنتان)', 'Value (e.g. 100% Cotton, 2 Years)')}
                                        value={spec.spec_value}
                                        onChange={(e) => updateSpec(idx, 'spec_value', e.target.value)}
                                        className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                                    />
                                    <button type="button" onClick={() => removeSpec(idx)} className="p-2 text-[var(--color-danger)] hover:bg-[#FEE2E2] rounded-lg cursor-pointer">
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Images */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3">{t('صور المنتج', 'Product Images')}</h2>
                        {isEdit && product.images?.length > 0 && (
                            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                                {product.images.map((img) => (
                                    <div key={img.id} className="relative rounded-lg border border-[var(--color-border)] overflow-hidden group">
                                        <img src={`/storage/${img.path}`} alt="" className="h-24 w-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => router.delete(`/admin/products/${product.id}/images/${img.id}`, { preserveScroll: true })}
                                            className="absolute top-1 end-1 rounded bg-[var(--color-danger)] p-1 text-white opacity-90 hover:opacity-100 cursor-pointer"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                        <label className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-6 text-xs text-[var(--color-text-muted)] hover:border-[var(--color-primary)] cursor-pointer">
                            <Upload className="h-5 w-5" />
                            <span>
                                {data.new_images.length > 0
                                    ? t(`تم اختيار ${data.new_images.length} صور للرفع`, `${data.new_images.length} image(s) selected for upload`)
                                    : t('اضغط لرفع صور المنتج (PNG, JPG, WEBP)', 'Click to upload product images (PNG, JPG, WEBP)')}
                            </span>
                            <input
                                type="file"
                                multiple
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => setData('new_images', Array.from(e.target.files))}
                            />
                        </label>
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4">
                        <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-3">{t('التصنيف والنوع', 'Classification & Type')}</h2>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5">{t('نوع المنتج', 'Product Type')}</label>
                            <SelectInput
                                options={[
                                    { value: 'simple', label: t('منتج بسيط', 'Simple Product') },
                                    { value: 'variable', label: t('منتج متعدد المتغيرات', 'Variable Product') },
                                ]}
                                value={{
                                    value: data.type,
                                    label: data.type === 'variable' ? t('منتج متعدد المتغيرات', 'Variable Product') : t('منتج بسيط', 'Simple Product'),
                                }}
                                onChange={(opt) => setData('type', opt?.value || 'simple')}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5">{t('القسم', 'Category')}</label>
                            <SelectInput
                                isClearable
                                placeholder={t('اختر القسم...', 'Select category...')}
                                options={categories}
                                value={categories.find((c) => c.value === data.category_id) || null}
                                onChange={(opt) => setData('category_id', opt?.value || null)}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5">{t('العلامة التجارية', 'Brand')}</label>
                            <SelectInput
                                isClearable
                                placeholder={t('اختر العلامة التجارية...', 'Select brand...')}
                                options={brands}
                                value={brands.find((b) => b.value === data.brand_id) || null}
                                onChange={(opt) => setData('brand_id', opt?.value || null)}
                            />
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-[var(--color-border)]">
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} className="accent-[var(--color-primary)]" />
                                {t('منتج نشط ومعروض في المتجر', 'Active & visible in store')}
                            </label>
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input type="checkbox" checked={data.is_featured} onChange={(e) => setData('is_featured', e.target.checked)} className="accent-[var(--color-primary)]" />
                                {t('منتج مميز في الصفحة الرئيسية', 'Featured on homepage')}
                            </label>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-3">
                        <h2 className="text-sm font-bold border-b border-[var(--color-border)] pb-3">{t('تحسين محركات البحث (SEO)', 'Search Engine Optimization (SEO)')}</h2>
                        <input
                            type="text"
                            placeholder={t('عنوان Meta (اختياري)', 'Meta title (optional)')}
                            value={data.meta_title}
                            onChange={(e) => setData('meta_title', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                        />
                        <textarea
                            rows={3}
                            placeholder={t('وصف Meta (اختياري)', 'Meta description (optional)')}
                            value={data.meta_description}
                            onChange={(e) => setData('meta_description', e.target.value)}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs"
                        />
                    </div>

                    <Button type="submit" loading={processing} className="w-full py-3">
                        <Save className="h-4 w-4" />
                        {isEdit ? t('حفظ التعديلات', 'Save Changes') : t('نشر المنتج', 'Publish Product')}
                    </Button>
                </div>
            </form>
        </AdminLayout>
    );
}
