import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Edit2, LayoutGrid, List, Package, PackageX, Plus, Search, Trash2, X } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import DataTable from '@/Components/UI/DataTable';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import SelectInput from '@/Components/UI/SelectInput';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function ProductsIndex({ products, stats = {}, categories, brands, filters, storeSettings }) {
    const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
    const [cardSearch, setCardSearch] = useState(filters.search || '');
    const { confirm, confirmProps } = useConfirm();
    const { t, currency: getCurrency } = useI18n();
    const currency = getCurrency(storeSettings);

    const TYPE_OPTIONS = [
        { value: 'simple', label: t('منتج بسيط', 'Simple Product') },
        { value: 'variable', label: t('متعدد المتغيرات', 'Variable Product') },
    ];

    const STATUS_OPTIONS = [
        { value: '1', label: t('معروض في المتجر', 'Published') },
        { value: '0', label: t('مسودة / مخفي', 'Draft / Hidden') },
    ];

    const STOCK_OPTIONS = [
        { value: 'in', label: t('متوفر بالمخزون', 'In Stock') },
        { value: 'low', label: t('مخزون منخفض', 'Low Stock') },
        { value: 'out', label: t('نفذت الكمية', 'Out of Stock') },
    ];

    const updateFilter = (key, value) => {
        const next = { ...filters, [key]: value || undefined, page: 1 };
        const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== ''));
        router.get(route('admin.products.index'), cleaned, { preserveState: true, preserveScroll: true, replace: true });
    };

    const deleteProduct = (product) => {
        confirm({
            title: t('حذف المنتج', 'Delete Product'),
            message: t(`هل أنت متأكد من حذف المنتج "${product.name}"؟`, `Are you sure you want to delete "${product.name}"?`),
            confirmText: t('حذف المنتج', 'Delete Product'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.products.destroy', product.id), { preserveScroll: true }),
        });
    };

    const filterControls = (
        <>
            <div className="w-44">
                <SelectInput
                    isClearable
                    placeholder={t('كل الأقسام', 'All Categories')}
                    options={categories}
                    value={categories.find((c) => String(c.value) === String(filters.category_id)) || null}
                    onChange={(opt) => updateFilter('category_id', opt?.value)}
                />
            </div>
            <div className="w-44">
                <SelectInput
                    isClearable
                    placeholder={t('كل العلامات', 'All Brands')}
                    options={brands}
                    value={brands.find((b) => String(b.value) === String(filters.brand_id)) || null}
                    onChange={(opt) => updateFilter('brand_id', opt?.value)}
                />
            </div>
            <div className="w-40">
                <SelectInput
                    isClearable
                    placeholder={t('نوع المنتج', 'Product Type')}
                    options={TYPE_OPTIONS}
                    value={TYPE_OPTIONS.find((opt) => opt.value === filters.type) || null}
                    onChange={(opt) => updateFilter('type', opt?.value)}
                />
            </div>
            <div className="w-40">
                <SelectInput
                    isClearable
                    placeholder={t('حالة العرض', 'Visibility')}
                    options={STATUS_OPTIONS}
                    value={STATUS_OPTIONS.find((s) => s.value === String(filters.status)) || null}
                    onChange={(opt) => updateFilter('status', opt?.value)}
                />
            </div>
            <div className="w-40">
                <SelectInput
                    isClearable
                    placeholder={t('حالة المخزون', 'Stock Status')}
                    options={STOCK_OPTIONS}
                    value={STOCK_OPTIONS.find((s) => s.value === filters.stock_state) || null}
                    onChange={(opt) => updateFilter('stock_state', opt?.value)}
                />
            </div>
        </>
    );

    const columns = [
        {
            key: 'name',
            label: t('المنتج', 'Product'),
            sortable: true,
            render: (row) => {
                const img = row.images?.[0]?.path;
                return (
                    <div className="flex items-center gap-3">
                        {img ? (
                            <img src={storageUrl(img)} alt={row.name} className="h-11 w-11 rounded-lg object-cover border border-[var(--color-border)]" />
                        ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                                <Package className="h-5 w-5" />
                            </div>
                        )}
                        <div>
                            <p className="font-bold text-[var(--color-text)]">{row.name}</p>
                            <p className="text-xs text-[var(--color-text-muted)]">
                                {row.sku ? `SKU: ${row.sku}` : t('بدون SKU', 'No SKU')} • {row.category?.name || t('بدون قسم', 'Uncategorized')}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            key: 'type',
            label: t('النوع', 'Type'),
            render: (row) => (
                <Badge variant={row.type === 'variable' ? 'primary' : 'neutral'}>
                    {row.type === 'variable'
                        ? t(`متعدد (${row.variants?.length || 0})`, `Variable (${row.variants?.length || 0})`)
                        : t('بسيط', 'Simple')}
                </Badge>
            ),
        },
        {
            key: 'price',
            label: t('السعر', 'Price'),
            sortable: true,
            render: (row) => (
                <div className="tabular-nums">
                    <p className="font-extrabold">{row.sale_price ?? row.price} {currency}</p>
                    {row.sale_price && <p className="text-xs line-through text-[var(--color-text-muted)]">{row.price} {currency}</p>}
                </div>
            ),
        },
        {
            key: 'stock_quantity',
            label: t('المخزون', 'Stock'),
            sortable: true,
            render: (row) => (
                <Badge variant={row.stock_quantity <= 0 ? 'danger' : row.stock_quantity <= row.low_stock_threshold ? 'warning' : 'success'}>
                    {t(`${row.stock_quantity} قطعة`, `${row.stock_quantity} pcs`)}
                </Badge>
            ),
        },
        {
            key: 'is_active',
            label: t('الحالة', 'Status'),
            render: (row) => <Badge variant={row.is_active ? 'success' : 'neutral'}>{row.is_active ? t('معروض', 'Published') : t('مسودة', 'Draft')}</Badge>,
        },
        {
            key: 'actions',
            label: t('إجراءات', 'Actions'),
            render: (row) => (
                <div className="flex items-center gap-2">
                    <Link
                        href={route('admin.products.edit', row.id)}
                        className="rounded-lg border border-[var(--color-border)] p-1.5 hover:bg-[var(--color-bg)]"
                        title={t('تعديل', 'Edit')}
                    >
                        <Edit2 className="h-4 w-4" />
                    </Link>
                    <button
                        type="button"
                        onClick={() => deleteProduct(row)}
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
            title={t('إدارة المنتجات والمخزون', 'Products & Inventory')}
            subtitle={t('إدارة كاملة للمنتجات البسيطة والمتعددة المتغيرات والصور والمواصفات الفنية.', 'Full management of simple & variable products, images, stock, and technical specifications.')}
            actions={
                <>
                    {/* View Mode Switcher */}
                    <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                viewMode === 'table'
                                    ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                            }`}
                        >
                            <List className="h-3.5 w-3.5" />
                            {t('جدول', 'Table')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('cards')}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                viewMode === 'cards'
                                    ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                            }`}
                        >
                            <LayoutGrid className="h-3.5 w-3.5" />
                            {t('بطاقات', 'Cards')}
                        </button>
                    </div>

                    <Link href={route('admin.products.create')}>
                        <Button>
                            <Plus className="h-4 w-4" />
                            {t('إضافة منتج جديد', 'Add Product')}
                        </Button>
                    </Link>
                </>
            }
        >
            <Head title={t('المنتجات', 'Products')} />
            <ConfirmModal {...confirmProps} />

            <div className="space-y-6">
                {/* Clean Simplified Stat Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        label={t('إجمالي المنتجات', 'Total Products')}
                        value={stats.total ?? 0}
                        icon={Package}
                        tone="primary"
                        active={!filters.stock_state && !filters.status}
                        onClick={() => router.get(route('admin.products.index'), {}, { preserveState: true })}
                    />
                    <StatCard
                        label={t('منتجات معروضة', 'Published Products')}
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        tone="success"
                        active={String(filters.status) === '1'}
                        onClick={() => updateFilter('status', String(filters.status) === '1' ? undefined : '1')}
                    />
                    <StatCard
                        label={t('مخزون منخفض', 'Low Stock')}
                        value={stats.low_stock ?? 0}
                        icon={AlertTriangle}
                        tone="warning"
                        active={filters.stock_state === 'low'}
                        onClick={() => updateFilter('stock_state', filters.stock_state === 'low' ? undefined : 'low')}
                    />
                    <StatCard
                        label={t('نفذت الكمية', 'Out of Stock')}
                        value={stats.out_of_stock ?? 0}
                        icon={PackageX}
                        tone="danger"
                        active={filters.stock_state === 'out'}
                        onClick={() => updateFilter('stock_state', filters.stock_state === 'out' ? undefined : 'out')}
                    />
                </div>

                {viewMode === 'table' ? (
                    <DataTable
                        columns={columns}
                        data={products.data}
                        pagination={products}
                        routeUrl={route('admin.products.index')}
                        filters={filters}
                        searchPlaceholder={t('ابحث باسم المنتج أو رمز SKU...', 'Search by product name or SKU...')}
                        filterSlot={filterControls}
                    />
                ) : (
                    <div className="space-y-5">
                        {/* Cards Filter Bar */}
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        updateFilter('search', cardSearch);
                                    }}
                                    className="relative flex-1 min-w-60 max-w-md"
                                >
                                    <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                    <input
                                        type="text"
                                        value={cardSearch}
                                        onChange={(e) => setCardSearch(e.target.value)}
                                        placeholder={t('ابحث باسم المنتج أو SKU ثم اضغط Enter...', 'Search by product name or SKU and press Enter...')}
                                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                </form>
                                {Object.keys(filters).length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCardSearch('');
                                            router.get(route('admin.products.index'));
                                        }}
                                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs font-bold text-[var(--color-danger)] cursor-pointer"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        {t('مسح الفلاتر', 'Clear Filters')}
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">{filterControls}</div>
                        </div>

                        {/* Product Cards Grid */}
                        {products.data.length === 0 ? (
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center text-sm text-[var(--color-text-muted)]">
                                {t('لا توجد منتجات مطابقة للفلاتر الحالية.', 'No products match the current filters.')}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {products.data.map((p) => {
                                    const img = p.images?.[0]?.path;
                                    const stockVariant = p.stock_quantity <= 0 ? 'danger' : p.stock_quantity <= p.low_stock_threshold ? 'warning' : 'success';
                                    return (
                                        <div key={p.id} className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col transition-all hover:border-[var(--color-primary)] hover:shadow-sm">
                                            <div className="relative aspect-[16/10] bg-[var(--color-bg)] border-b border-[var(--color-border)] overflow-hidden">
                                                {img ? (
                                                    <img src={storageUrl(img)} alt={p.name} className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center text-[var(--color-text-muted)]">
                                                        <Package className="h-9 w-9 opacity-35" />
                                                    </div>
                                                )}
                                                <div className="absolute top-2.5 start-2.5 flex gap-1.5">
                                                    <Badge variant={p.is_active ? 'success' : 'neutral'}>{p.is_active ? t('معروض', 'Published') : t('مسودة', 'Draft')}</Badge>
                                                    {p.type === 'variable' && <Badge variant="primary">{t('متعدد', 'Variable')}</Badge>}
                                                </div>
                                                <div className="absolute top-2.5 end-2.5">
                                                    <Badge variant={stockVariant}>{t(`${p.stock_quantity} قطعة`, `${p.stock_quantity} pcs`)}</Badge>
                                                </div>
                                            </div>

                                            <div className="p-4 flex flex-1 flex-col">
                                                <p className="text-[11px] font-bold text-[var(--color-primary)]">
                                                    {p.category?.name || t('بدون قسم', 'Uncategorized')} {p.sku ? `• ${p.sku}` : ''}
                                                </p>
                                                <h3 className="mt-1 text-sm font-bold text-[var(--color-text)] line-clamp-2">{p.name}</h3>

                                                <div className="mt-auto pt-4 flex items-center justify-between border-t border-[var(--color-border)]/70">
                                                    <div className="tabular-nums">
                                                        <p className="text-base font-extrabold text-[var(--color-text)]">
                                                            {p.sale_price ?? p.price} <span className="text-xs font-medium text-[var(--color-text-muted)]">{currency}</span>
                                                        </p>
                                                        {p.sale_price && (
                                                            <p className="text-[11px] line-through text-[var(--color-text-muted)]">{p.price} {currency}</p>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <Link
                                                            href={route('admin.products.edit', p.id)}
                                                            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                                                        >
                                                            {t('تعديل', 'Edit')}
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteProduct(p)}
                                                            className="rounded-lg border border-[var(--color-border)] p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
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

                        {/* Pagination for Cards View */}
                        {products.links && products.links.length > 3 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
                                <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                                    {t(
                                        `عرض ${products.from ?? 0} – ${products.to ?? 0} من أصل ${products.total ?? 0} منتج`,
                                        `Showing ${products.from ?? 0} – ${products.to ?? 0} of ${products.total ?? 0} products`
                                    )}
                                </span>
                                <div className="flex flex-wrap gap-1">
                                    {products.links.map((link, idx) => (
                                        link.url ? (
                                            <Link
                                                key={idx}
                                                href={link.url}
                                                preserveState
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                                    link.active
                                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                                        : 'border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)]'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ) : null
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
