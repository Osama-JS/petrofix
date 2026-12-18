import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import SeoHead from '@/Components/SEO/SeoHead';
import ProductCard from '@/Components/Storefront/ProductCard';
import SelectInput from '@/Components/UI/SelectInput';
import Button from '@/Components/UI/Button';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function Catalog({ products, categories, brands, attributes, filters, sidebarBanners = [] }) {
    const { t } = useI18n();
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [minPrice, setMinPrice] = useState(filters.min_price || '');
    const [maxPrice, setMaxPrice] = useState(filters.max_price || '');

    const sortOptions = [
        { value: 'newest', label: t('الأحدث أولاً', 'Newest First') },
        { value: 'price_asc', label: t('السعر: من الأقل للأعلى', 'Price: Low to High') },
        { value: 'price_desc', label: t('السعر: من الأعلى للأقل', 'Price: High to Low') },
        { value: 'top_rated', label: t('الأعلى تقييماً', 'Top Rated') },
        { value: 'best_selling', label: t('الأكثر مبيعاً', 'Best Selling') },
    ];

    const selectedBrands = Array.isArray(filters.brands)
        ? filters.brands.map(String)
        : filters.brands ? String(filters.brands).split(',') : [];

    const selectedAttrs = Array.isArray(filters.attributes)
        ? filters.attributes.map(String)
        : filters.attributes ? String(filters.attributes).split(',') : [];

    const applyFilters = (patch) => {
        const next = { ...filters, ...patch, page: 1 };
        const cleaned = Object.fromEntries(
            Object.entries(next).filter(([, v]) => {
                if (Array.isArray(v)) return v.length > 0;
                return v !== '' && v !== null && v !== undefined && v !== false;
            })
        );
        router.get(route('products.index'), cleaned, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const toggleArrayItem = (key, currentList, idStr) => {
        const next = currentList.includes(idStr)
            ? currentList.filter((i) => i !== idStr)
            : [...currentList, idStr];
        applyFilters({ [key]: next });
    };

    const clearAll = () => {
        setMinPrice('');
        setMaxPrice('');
        router.get(route('products.index'), {}, { preserveState: true, replace: true });
    };

    const hasFilters = Object.keys(filters || {}).some((k) => !['page', 'sort'].includes(k) && filters[k]);

    const FilterPanel = (
        <div className="space-y-6">
            {/* Categories */}
            <div>
                <h3 className="text-sm font-bold mb-3">{t('الأقسام', 'Categories')}</h3>
                <div className="space-y-1.5">
                    <button
                        type="button"
                        onClick={() => applyFilters({ category: undefined })}
                        className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium cursor-pointer ${
                            !filters.category
                                ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                : 'hover:bg-[var(--color-bg)]'
                        }`}
                    >
                        <span>{t('جميع الأقسام', 'All Categories')}</span>
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => applyFilters({ category: cat.slug })}
                            className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium cursor-pointer ${
                                filters.category === cat.slug
                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                    : 'hover:bg-[var(--color-bg)]'
                            }`}
                        >
                            <span>{cat.name}</span>
                            <span className="opacity-70">{cat.products_count}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Price Range */}
            <div className="border-t border-[var(--color-border)] pt-5">
                <h3 className="text-sm font-bold mb-3">{t('نطاق السعر', 'Price Range')}</h3>
                <div className="grid grid-cols-2 gap-2 mb-2.5">
                    <input
                        type="number"
                        placeholder={t('من', 'Min')}
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs"
                    />
                    <input
                        type="number"
                        placeholder={t('إلى', 'Max')}
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs"
                    />
                </div>
                <Button size="sm" variant="outline" className="w-full" onClick={() => applyFilters({ min_price: minPrice, max_price: maxPrice })}>
                    {t('تطبيق السعر', 'Apply Price')}
                </Button>
            </div>

            {/* Brands */}
            {brands.length > 0 && (
                <div className="border-t border-[var(--color-border)] pt-5">
                    <h3 className="text-sm font-bold mb-3">{t('العلامات التجارية', 'Brands')}</h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {brands.map((b) => (
                            <label key={b.id} className="flex items-center justify-between text-xs cursor-pointer">
                                <span className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={selectedBrands.includes(String(b.id))}
                                        onChange={() => toggleArrayItem('brands', selectedBrands, String(b.id))}
                                        className="accent-[var(--color-primary)]"
                                    />
                                    {b.name}
                                </span>
                                <span className="text-[var(--color-text-muted)]">({b.products_count})</span>
                            </label>
                        ))}
                    </div>
                </div>
            )}

            {/* Attributes (Colors / Sizes / etc.) */}
            {attributes.map((attr) => attr.values?.length > 0 && (
                <div key={attr.id} className="border-t border-[var(--color-border)] pt-5">
                    <h3 className="text-sm font-bold mb-3">{attr.name}</h3>
                    <div className="flex flex-wrap gap-2">
                        {attr.values.map((val) => {
                            const active = selectedAttrs.includes(String(val.id));
                            return (
                                <button
                                    key={val.id}
                                    type="button"
                                    onClick={() => toggleArrayItem('attributes', selectedAttrs, String(val.id))}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                                        active
                                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                            : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]'
                                    }`}
                                >
                                    {attr.type === 'color' && val.color_hex && (
                                        <span className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: val.color_hex }} />
                                    )}
                                    {val.value}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}

            {/* Quick Toggles */}
            <div className="border-t border-[var(--color-border)] pt-5 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                        type="checkbox"
                        checked={Boolean(filters.in_stock)}
                        onChange={(e) => applyFilters({ in_stock: e.target.checked ? 1 : undefined })}
                        className="accent-[var(--color-primary)]"
                    />
                    {t('المتوفر في المخزون فقط', 'In Stock Only')}
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                        type="checkbox"
                        checked={Boolean(filters.on_sale)}
                        onChange={(e) => applyFilters({ on_sale: e.target.checked ? 1 : undefined })}
                        className="accent-[var(--color-primary)]"
                    />
                    {t('العروض والتخفيضات فقط', 'On Sale Only')}
                </label>
            </div>

            {hasFilters && (
                <Button variant="outline" size="sm" className="w-full" onClick={clearAll}>
                    <X className="h-3.5 w-3.5" />
                    {t('مسح جميع الفلاتر', 'Clear All Filters')}
                </Button>
            )}
        </div>
    );

    const activeCategory = categories.find((c) => c.slug === filters.category);

    return (
        <StorefrontLayout>
            <SeoHead
                title={activeCategory ? activeCategory.name : t('المنتجات وزيوت المحركات', 'Motor Oils & Products')}
                description={activeCategory?.description || t(
                    'تصفح جميع زيوت المحركات الأصلية وفلاتر الزيت وزيوت القير بأفضل الأسعار وتوصيل سريع في المملكة.',
                    'Browse authentic motor oils, oil filters, and transmission fluids with fast delivery.'
                )}
            />

            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Top Bar */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileFiltersOpen(true)}
                            className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs font-semibold cursor-pointer"
                        >
                            <SlidersHorizontal className="h-4 w-4" />
                            {t('الفلاتر', 'Filters')}
                        </button>
                        <div>
                            <h1 className="text-lg font-bold">{t('تصفح المنتجات', 'Browse Products')}</h1>
                            <p className="text-xs text-[var(--color-text-muted)]">
                                {t(`عرض ${products.total} منتج متاح`, `Showing ${products.total} available products`)}
                            </p>
                        </div>
                    </div>

                    <div className="w-52">
                        <SelectInput
                            placeholder={t('ترتيب حسب...', 'Sort by...')}
                            options={sortOptions}
                            value={sortOptions.find((o) => o.value === (filters.sort || 'newest'))}
                            onChange={(opt) => applyFilters({ sort: opt?.value || 'newest' })}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Desktop Filter Sidebar + Sidebar Promo Banners */}
                    <aside className="hidden lg:block lg:col-span-3 space-y-5">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sticky top-20 space-y-5">
                            <div>
                                <div className="mb-4 flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                                    <Filter className="h-4 w-4 text-[var(--color-primary)]" />
                                    <span className="text-sm font-bold">{t('تصفية النتائج', 'Filter Results')}</span>
                                </div>
                                {FilterPanel}
                            </div>

                            {sidebarBanners.length > 0 && (
                                <div className="space-y-3 border-t border-[var(--color-border)] pt-5">
                                    {sidebarBanners.map((banner) => (
                                        <div
                                            key={banner.id}
                                            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] overflow-hidden"
                                        >
                                            {banner.image_desktop && (
                                                <img
                                                    src={storageUrl(banner.image_desktop)}
                                                    alt={banner.title}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="w-full h-32 object-cover"
                                                />
                                            )}
                                            <div className="p-4 space-y-2">
                                                <h3 className="text-sm font-extrabold">{banner.title}</h3>
                                                {banner.subtitle && (
                                                    <p className="text-[11px] opacity-80 leading-relaxed">{banner.subtitle}</p>
                                                )}
                                                {banner.link_url && (
                                                    <Link
                                                        href={banner.link_url}
                                                        className="inline-flex items-center rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-[11px] font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]"
                                                    >
                                                        {banner.button_text || t('تسوق الآن', 'Shop Now')}
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </aside>

                    {/* Mobile Filter Drawer */}
                    {mobileFiltersOpen && (
                        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/50" onClick={() => setMobileFiltersOpen(false)}>
                            <div className="w-80 max-w-full bg-[var(--color-surface)] h-full overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3 mb-4">
                                    <span className="font-bold text-sm">{t('الفلاتر', 'Filters')}</span>
                                    <button type="button" onClick={() => setMobileFiltersOpen(false)} className="p-1 cursor-pointer">
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                                {FilterPanel}
                            </div>
                        </div>
                    )}

                    {/* Products Grid */}
                    <div className="lg:col-span-9">
                        {products.data.length === 0 ? (
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center">
                                <p className="text-sm text-[var(--color-text-muted)] mb-4">
                                    {t('لا توجد منتجات تطابق معايير البحث الحالية.', 'No products match your current filter criteria.')}
                                </p>
                                <Button variant="outline" size="sm" onClick={clearAll}>
                                    {t('إعادة ضبط الفلاتر', 'Reset Filters')}
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {products.data.map((p, idx) => (
                                        <ScrollReveal key={p.id} variant="fade-up" delay={Math.min((idx % 6) * 55, 275)}>
                                            <ProductCard product={p} />
                                        </ScrollReveal>
                                    ))}
                                </div>

                                {products.links && products.links.length > 3 && (
                                    <div className="mt-8 flex flex-wrap justify-center gap-1.5">
                                        {products.links.map((link, idx) => (
                                            link.url ? (
                                                <Link
                                                    key={idx}
                                                    href={link.url}
                                                    preserveState
                                                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                                                        link.active
                                                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                                            : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-bg)]'
                                                    }`}
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            ) : (
                                                <span
                                                    key={idx}
                                                    className="rounded-lg border border-[var(--color-border)] px-3.5 py-2 text-xs text-[var(--color-text-muted)] opacity-50"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            )
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </StorefrontLayout>
    );
}
