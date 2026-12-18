import { useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Car, Droplets, Minus, Package, PackageCheck, Plus,
    ShieldCheck, ShoppingBag, Tag, Trash2, X
} from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { Price } from '@/Components/UI/CurrencySymbol';
import { storageUrl } from '@/lib/url';
import { setCartState } from '@/lib/cartStore';
import { useI18n } from '@/lib/i18n';

export default function Cart({ cart }) {
    const { storeSettings } = usePage().props;
    const { t, isRtl } = useI18n();
    const [couponCode, setCouponCode] = useState('');
    const { confirm, confirmProps } = useConfirm();

    const formatNumber = (val) => {
        const n = Number(val);
        return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
    };

    // Group cart items into Vehicle Bundles vs Standalone Products
    const { bundles, standaloneItems } = useMemo(() => {
        const bundleMap = new Map();
        const standalone = [];

        for (const item of cart.items || []) {
            const meta = item.bundle_meta;
            if (meta && (meta.vehicle_fitment_id || meta.vehicle_label)) {
                const key = String(meta.vehicle_fitment_id || meta.vehicle_label);
                if (!bundleMap.has(key)) {
                    bundleMap.set(key, {
                        key,
                        fitment_id: meta.vehicle_fitment_id ? Number(meta.vehicle_fitment_id) : null,
                        vehicle_label: isRtl
                            ? (meta.vehicle_label || meta.vehicle_label_en || '')
                            : (meta.vehicle_label_en || meta.vehicle_label || ''),
                        oil_capacity_liters: null,
                        oil_pack_size_liters: null,
                        oil_bottles_count: null,
                        subtotal: 0,
                        totalUnits: 0,
                        items: [],
                    });
                }
                const group = bundleMap.get(key);
                group.items.push(item);
                group.subtotal += Number(item.unit_price || 0) * Number(item.quantity || 0);
                group.totalUnits += Number(item.quantity || 0);
                if (meta.bundle_role === 'engine_oil' || meta.oil_capacity_liters) {
                    group.oil_capacity_liters = meta.oil_capacity_liters ?? group.oil_capacity_liters;
                    group.oil_pack_size_liters = meta.oil_pack_size_liters ?? group.oil_pack_size_liters;
                    group.oil_bottles_count = Number(item.quantity || 0);
                }
            } else {
                standalone.push(item);
            }
        }

        return {
            bundles: Array.from(bundleMap.values()),
            standaloneItems: standalone,
        };
    }, [cart.items, isRtl]);

    const updateQty = (item, nextQty) => {
        if (nextQty < 1) return;
        router.patch(route('cart.items.update', item.id), { quantity: nextQty }, { preserveScroll: true });
    };

    const removeItem = (item) => {
        confirm({
            title: t('إزالة المنتج من السلة', 'Remove Item from Cart'),
            message: t(
                `هل تريد إزالة "${item.product?.name}" من سلة المشتريات؟`,
                `Are you sure you want to remove "${item.product?.name}" from your cart?`
            ),
            confirmText: t('إزالة', 'Remove'),
            variant: 'danger',
            onConfirm: () => router.delete(route('cart.items.destroy', item.id), { preserveScroll: true }),
        });
    };

    const removeBundle = (bundle) => {
        if (!bundle.fitment_id) return;
        confirm({
            title: t('إزالة باقة السيارة بالكامل', 'Remove Entire Vehicle Bundle'),
            message: t(
                `هل تريد إزالة جميع منتجات باقة "${bundle.vehicle_label}" (${bundle.items.length} أصناف) من سلة المشتريات؟`,
                `Are you sure you want to remove all items in the "${bundle.vehicle_label}" bundle from your cart?`
            ),
            confirmText: t('إزالة الباقة', 'Remove Bundle'),
            variant: 'danger',
            onConfirm: () => router.delete(route('cart.bundles.destroy', bundle.fitment_id), { preserveScroll: true }),
        });
    };

    const clearCart = () => {
        confirm({
            title: t('تفريغ السلة بالكامل', 'Clear Entire Cart'),
            message: t(
                `هل أنت متأكد من حذف جميع المنتجات (${cart.items_count}) وتفريغ سلة المشتريات بالكامل؟`,
                `Are you sure you want to remove all items (${cart.items_count}) and empty your shopping cart?`
            ),
            confirmText: t('تفريغ السلة', 'Clear Cart'),
            variant: 'danger',
            onConfirm: () => {
                router.delete(route('cart.clear'), {
                    preserveScroll: true,
                    onSuccess: () => {
                        setCartState({ cartCount: 0, cartItemsMap: {} });
                    },
                });
            },
        });
    };

    const applyCoupon = (e) => {
        e.preventDefault();
        if (!couponCode.trim()) return;
        router.post(route('cart.coupon.apply'), { code: couponCode }, {
            preserveScroll: true,
            onSuccess: () => setCouponCode(''),
        });
    };

    const renderItemRow = (item, insideBundle = false) => {
        const img = item.product?.images?.[0]?.path;
        const variantLabel = item.variant?.attribute_values?.map((av) => av.value).join(' / ');
        const lineTotal = Number(item.unit_price || 0) * Number(item.quantity || 0);

        return (
            <div
                key={item.id}
                className={
                    insideBundle
                        ? 'p-3.5 sm:p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 bg-[var(--color-surface)]'
                        : 'rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4'
                }
            >
                <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl border border-[var(--color-border)] bg-white p-1.5 flex items-center justify-center overflow-hidden">
                        {img ? (
                            <img src={storageUrl(img)} alt={item.product?.name} className="max-h-full max-w-full object-contain" />
                        ) : (
                            <Package className="h-6 w-6 text-[var(--color-text-muted)]" />
                        )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                        {insideBundle && item.bundle_meta?.bundle_role_label && (
                            <span className="inline-flex items-center rounded-md bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-primary)]">
                                {item.bundle_meta.bundle_role_label}
                            </span>
                        )}

                        <Link
                            href={route('products.show', item.product.slug)}
                            className="block font-bold text-xs sm:text-sm hover:text-[var(--color-primary)] leading-snug line-clamp-2"
                        >
                            {item.product.name}
                        </Link>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--color-text-muted)]">
                            {item.product?.sku && (
                                <span className="font-mono font-semibold" dir="ltr">SKU: {item.product.sku}</span>
                            )}
                            {variantLabel && <span>{variantLabel}</span>}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm pt-0.5">
                            <span className="font-bold text-[var(--color-primary)] tabular-nums">
                                <Price amount={item.unit_price} />
                            </span>
                            {item.quantity > 1 && (
                                <span className="text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                                    ({item.quantity} × = <strong className="text-[var(--color-text)]"><Price amount={lineTotal} /></strong>)
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 border-t border-[var(--color-border)] pt-2.5 sm:border-t-0 sm:pt-0 shrink-0">
                    <div className="inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                        <button
                            type="button"
                            onClick={() => updateQty(item, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            className="p-2 cursor-pointer disabled:opacity-40"
                            aria-label={t('تقليل الكمية', 'Decrease quantity')}
                        >
                            <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-extrabold tabular-nums">{item.quantity}</span>
                        <button
                            type="button"
                            onClick={() => updateQty(item, item.quantity + 1)}
                            className="p-2 cursor-pointer"
                            aria-label={t('زيادة الكمية', 'Increase quantity')}
                        >
                            <Plus className="h-3.5 w-3.5" />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => removeItem(item)}
                        className="rounded-xl p-2 text-[var(--color-danger)] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                        title={t('إزالة المنتج', 'Remove item')}
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            </div>
        );
    };

    return (
        <StorefrontLayout>
            <Head title={t('سلة المشتريات', 'Shopping Cart')} />
            <ConfirmModal {...confirmProps} />

            <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8 sm:px-6 lg:px-8">
                {/* Page Header with Clear Cart Action */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold">
                            {t(`سلة المشتريات (${cart.items_count})`, `Shopping Cart (${cart.items_count})`)}
                        </h1>
                        {bundles.length > 0 && (
                            <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                {t(
                                    `تحتوي سلتك على ${bundles.length} باقة صيانة سيارة معتمدة`,
                                    `Your cart includes ${bundles.length} certified vehicle service bundle(s)`
                                )}
                            </p>
                        )}
                    </div>

                    {cart.items.length > 0 && (
                        <button
                            type="button"
                            onClick={clearCart}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-danger)]/40 bg-[var(--color-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-danger)] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('تفريغ السلة بالكامل', 'Clear Cart')}
                        </button>
                    )}
                </div>

                {cart.items.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 sm:p-12 text-center">
                        <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-[var(--color-text-muted)] opacity-50" />
                        <p className="text-base font-bold mb-2">{t('سلة المشتريات فارغة حالياً', 'Your shopping cart is currently empty')}</p>
                        <p className="text-sm text-[var(--color-text-muted)] mb-6">
                            {t('تصفح منتجاتنا أو اختر باقة سيارتك الكاملة بضغطة واحدة.', 'Browse our products or pick your vehicle service bundle in one click.')}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <Link href={route('vehicles.index')}>
                                <Button>
                                    <Car className="h-4 w-4" />
                                    {t('اختر سيارتك', 'Select Your Vehicle')}
                                </Button>
                            </Link>
                            <Link href={route('products.index')}>
                                <Button variant="secondary">{t('تصفح المنتجات', 'Browse Products')}</Button>
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* Cart Items Column */}
                        <div className="lg:col-span-8 space-y-5">
                            {/* Grouped Vehicle Service Bundles */}
                            {bundles.map((bundle) => (
                                <div
                                    key={bundle.key}
                                    className="overflow-hidden rounded-2xl border-2 border-[var(--color-primary)]/45 bg-[var(--color-surface)] shadow-xs"
                                >
                                    {/* Solid Bundle Header */}
                                    <div className="bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] px-4 py-3.5 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                                <Car className="h-5 w-5" />
                                            </span>
                                            <div className="min-w-0 space-y-0.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-success)] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                        <ShieldCheck className="h-3 w-3" />
                                                        {t('باقة صيانة معتمدة', 'Certified Vehicle Bundle')}
                                                    </span>
                                                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                                                        {t(`${bundle.items.length} أصناف`, `${bundle.items.length} components`)}
                                                    </span>
                                                </div>
                                                <h2 className="text-sm sm:text-base font-extrabold leading-snug">
                                                    {bundle.vehicle_label}
                                                </h2>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3 border-t border-white/15 pt-2.5 sm:border-t-0 sm:pt-0 shrink-0">
                                            <div className="sm:text-end">
                                                <p className="text-[10px] opacity-75">{t('إجمالي الباقة', 'Bundle Total')}</p>
                                                <p className="text-base sm:text-lg font-extrabold text-[var(--color-accent)] tabular-nums">
                                                    <Price amount={bundle.subtotal} />
                                                </p>
                                            </div>

                                            {bundle.fitment_id && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeBundle(bundle)}
                                                    className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--color-danger)] hover:border-[var(--color-danger)] transition-colors cursor-pointer"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    {t('إزالة الباقة', 'Remove Bundle')}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Oil Capacity & Pack Info Bar */}
                                    {bundle.oil_capacity_liters && (
                                        <div className="border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2 sm:px-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold text-[var(--color-text)]">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Droplets className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                {t('سعة التعبئة مع السيفون:', 'Oil capacity (with filter):')}{' '}
                                                <strong className="text-[var(--color-primary)] tabular-nums">
                                                    {formatNumber(bundle.oil_capacity_liters)} {t('لتر', 'L')}
                                                </strong>
                                            </span>
                                            {bundle.oil_bottles_count && bundle.oil_pack_size_liters && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <PackageCheck className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                                                    {t('كمية الزيت بالباقة:', 'Oil in bundle:')}{' '}
                                                    <strong className="text-[var(--color-accent)] tabular-nums">
                                                        {bundle.oil_bottles_count} {t('علب', 'bottles')} × {formatNumber(bundle.oil_pack_size_liters)} {t('لتر', 'L')}
                                                    </strong>
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {/* Bundled Components List */}
                                    <div className="divide-y divide-[var(--color-border)]">
                                        {bundle.items.map((item) => renderItemRow(item, true))}
                                    </div>
                                </div>
                            ))}

                            {/* Standalone Products (if any) */}
                            {standaloneItems.length > 0 && (
                                <div className="space-y-3">
                                    {bundles.length > 0 && (
                                        <div className="flex items-center gap-2 pt-1">
                                            <Package className="h-4 w-4 text-[var(--color-primary)]" />
                                            <h2 className="text-sm font-extrabold text-[var(--color-text)]">
                                                {t('منتجات أخرى في السلة', 'Other Products in Cart')}
                                            </h2>
                                        </div>
                                    )}
                                    {standaloneItems.map((item) => renderItemRow(item, false))}
                                </div>
                            )}
                        </div>

                        {/* Order Summary */}
                        <div className="lg:col-span-4">
                            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6 space-y-5 sticky top-20">
                                <h2 className="text-base font-extrabold border-b border-[var(--color-border)] pb-3">
                                    {t('ملخص الطلب', 'Order Summary')}
                                </h2>

                                {/* Coupon Form */}
                                {cart.coupon_code ? (
                                    <div className="flex items-center justify-between rounded-xl border border-[var(--color-success)] bg-[#DCFCE7] px-3 py-2 text-xs font-bold text-[var(--color-success)]">
                                        <span className="flex items-center gap-1.5">
                                            <Tag className="h-3.5 w-3.5" />
                                            {t(`كوبون مفعل: ${cart.coupon_code}`, `Coupon Applied: ${cart.coupon_code}`)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => router.delete(route('cart.coupon.remove'), { preserveScroll: true })}
                                            className="cursor-pointer"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <form onSubmit={applyCoupon} className="flex gap-2">
                                        <input
                                            type="text"
                                            value={couponCode}
                                            onChange={(e) => setCouponCode(e.target.value)}
                                            placeholder={t('أدخل كود الخصم...', 'Enter promo code...')}
                                            className="flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs uppercase"
                                        />
                                        <Button type="submit" size="sm" variant="secondary">{t('تطبيق', 'Apply')}</Button>
                                    </form>
                                )}

                                <dl className="space-y-2.5 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--color-text-muted)]">{t('المجموع الفرعي', 'Subtotal')}</dt>
                                        <dd className="font-semibold tabular-nums"><Price amount={cart.subtotal} /></dd>
                                    </div>
                                    {cart.discount > 0 && (
                                        <div className="flex justify-between text-[var(--color-success)]">
                                            <dt>{t('خصم الكوبون', 'Coupon Discount')}</dt>
                                            <dd className="font-semibold tabular-nums">- <Price amount={cart.discount} /></dd>
                                        </div>
                                    )}
                                    {cart.tax_enabled && (
                                        <div className="flex justify-between">
                                            <dt className="text-[var(--color-text-muted)]">
                                                {cart.tax_included_in_price
                                                    ? t(`ضريبة القيمة المضافة (${cart.vat_rate}% مشمولة)`, `VAT (${cart.vat_rate}% included)`)
                                                    : t(`ضريبة القيمة المضافة (${cart.vat_rate}%)`, `VAT (${cart.vat_rate}%)`)}
                                            </dt>
                                            <dd className="font-semibold tabular-nums"><Price amount={cart.tax_amount} /></dd>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--color-text-muted)]">{t('الشحن', 'Shipping')}</dt>
                                        <dd className="font-semibold tabular-nums">
                                            {cart.shipping_cost === 0 ? t('مجاني', 'Free') : <Price amount={cart.shipping_cost} />}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between border-t border-[var(--color-border)] pt-3 text-base font-extrabold">
                                        <dt>{t('الإجمالي النهائي', 'Total')}</dt>
                                        <dd className="text-[var(--color-primary)] tabular-nums"><Price amount={cart.total} /></dd>
                                    </div>
                                </dl>

                                <Link href={route('checkout.index')} className="block">
                                    <Button className="w-full py-3">{t('إتمام الطلب والدفع', 'Proceed to Checkout')}</Button>
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </StorefrontLayout>
    );
}
