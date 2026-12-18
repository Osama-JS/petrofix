import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    ArrowLeft, ArrowRight, Car, Loader2, Minus, Package, Plus,
    ShieldCheck, ShoppingBag, Trash2, Truck, X
} from 'lucide-react';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { Price } from '@/Components/UI/CurrencySymbol';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';
import { useCartState } from '@/lib/cartStore';

export default function CartDropdown() {
    const { storeSettings } = usePage().props;
    const { t, isRtl } = useI18n();
    const { cartCount, setCartState } = useCartState();
    const { confirm, confirmProps } = useConfirm();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [busyItemId, setBusyItemId] = useState(null);
    const [clearing, setClearing] = useState(false);
    const [miniCart, setMiniCart] = useState({
        items: [],
        items_count: 0,
        subtotal: 0,
        total: 0,
        shipping_cost: 0,
    });

    const wrapRef = useRef(null);
    const closeTimerRef = useRef(null);

    const fetchMiniCart = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await axios.get(route('cart.mini'));
            setMiniCart({
                items: res.data?.items || [],
                items_count: Number(res.data?.items_count || 0),
                subtotal: Number(res.data?.subtotal || 0),
                total: Number(res.data?.total || 0),
                shipping_cost: Number(res.data?.shipping_cost || 0),
            });
        } catch {
            // Silent error handling
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    // Fetch fresh cart contents whenever opened or cartCount changes while open
    useEffect(() => {
        if (open) {
            fetchMiniCart(miniCart.items.length > 0);
        }
    }, [open, cartCount, fetchMiniCart]);

    // Close on click outside / Escape (paused while confirm modal is open)
    useEffect(() => {
        const onClickOutside = (e) => {
            if (confirmProps.open) return;
            if (wrapRef.current && !wrapRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const onEsc = (e) => {
            if (confirmProps.open) return;
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onClickOutside);
        window.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onClickOutside);
            window.removeEventListener('keydown', onEsc);
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        };
    }, [confirmProps.open]);

    const handleMouseEnter = () => {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        setOpen(true);
    };

    const handleMouseLeave = () => {
        if (confirmProps.open) return;
        closeTimerRef.current = setTimeout(() => setOpen(false), 200);
    };

    const { bundles, standaloneItems } = useMemo(() => {
        const bundleMap = new Map();
        const standalone = [];

        for (const item of miniCart.items || []) {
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
                        subtotal: 0,
                        items: [],
                    });
                }
                const group = bundleMap.get(key);
                group.items.push(item);
                group.subtotal += Number(item.line_total || 0);
            } else {
                standalone.push(item);
            }
        }

        return {
            bundles: Array.from(bundleMap.values()),
            standaloneItems: standalone,
        };
    }, [miniCart.items, isRtl]);

    const updateQty = async (item, nextQty) => {
        if (busyItemId || clearing) return;
        if (nextQty <= 0) {
            await removeItem(item);
            return;
        }
        if (nextQty > item.max_stock) {
            toast.error(t(`المتوفر في المخزون ${item.max_stock} فقط.`, `Only ${item.max_stock} available in stock.`));
            return;
        }

        setBusyItemId(item.id);
        try {
            const res = await axios.patch(route('cart.items.update', item.id), { quantity: nextQty });
            if (res.data?.success) {
                setCartState({
                    cartCount: res.data.cartCount,
                    cartItemsMap: res.data.cartItemsMap,
                });
                await fetchMiniCart(true);
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر تحديث الكمية.', 'Could not update quantity.'));
        } finally {
            setBusyItemId(null);
        }
    };

    const removeItem = async (item) => {
        if (busyItemId || clearing) return;
        setBusyItemId(item.id);
        try {
            const res = await axios.delete(route('cart.items.destroy', item.id));
            if (res.data?.success) {
                setCartState({
                    cartCount: res.data.cartCount,
                    cartItemsMap: res.data.cartItemsMap,
                });
                toast.info(res.data.message || t('تمت إزالة المنتج من السلة.', 'Removed from cart.'));
                await fetchMiniCart(true);
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر إزالة المنتج.', 'Could not remove item.'));
        } finally {
            setBusyItemId(null);
        }
    };

    const removeBundle = (bundle) => {
        if (!bundle.fitment_id || clearing) return;
        confirm({
            title: t('إزالة باقة السيارة بالكامل', 'Remove Entire Vehicle Bundle'),
            message: t(
                `هل تريد إزالة جميع مكونات باقة "${bundle.vehicle_label}" من السلة؟`,
                `Are you sure you want to remove all items in the "${bundle.vehicle_label}" bundle?`
            ),
            confirmText: t('إزالة الباقة', 'Remove Bundle'),
            variant: 'danger',
            onConfirm: async () => {
                setClearing(true);
                try {
                    const res = await axios.delete(route('cart.bundles.destroy', bundle.fitment_id));
                    if (res.data?.success) {
                        setCartState({
                            cartCount: res.data.cartCount,
                            cartItemsMap: res.data.cartItemsMap,
                        });
                        toast.info(res.data.message || t('تم إزالة الباقة من السلة.', 'Bundle removed from cart.'));
                        await fetchMiniCart(true);
                    }
                } catch (err) {
                    toast.error(err?.response?.data?.message || t('تعذر إزالة الباقة.', 'Could not remove bundle.'));
                } finally {
                    setClearing(false);
                }
            },
        });
    };

    const clearCart = () => {
        if (clearing || miniCart.items.length === 0) return;
        confirm({
            title: t('تفريغ السلة بالكامل', 'Clear Entire Cart'),
            message: t(
                `هل أنت متأكد من حذف جميع المنتجات (${cartCount || miniCart.items_count}) وتفريغ السلة بالكامل؟`,
                `Are you sure you want to remove all items (${cartCount || miniCart.items_count}) and empty your cart?`
            ),
            confirmText: t('تفريغ السلة', 'Clear Cart'),
            variant: 'danger',
            onConfirm: async () => {
                setClearing(true);
                try {
                    const res = await axios.delete(route('cart.clear'));
                    if (res.data?.success) {
                        setCartState({ cartCount: 0, cartItemsMap: {} });
                        setMiniCart({
                            items: [],
                            items_count: 0,
                            subtotal: 0,
                            total: 0,
                            shipping_cost: 0,
                        });
                        toast.info(res.data.message || t('تم تفريغ السلة بالكامل.', 'Cart cleared.'));
                    }
                } catch (err) {
                    toast.error(err?.response?.data?.message || t('تعذر تفريغ السلة.', 'Could not clear cart.'));
                } finally {
                    setClearing(false);
                }
            },
        });
    };

    const freeShipThreshold = Number(storeSettings?.free_shipping_threshold || 300);
    const remainingForFreeShip = Math.max(0, freeShipThreshold - miniCart.subtotal);
    const shipProgress = freeShipThreshold > 0 ? Math.min(100, Math.round((miniCart.subtotal / freeShipThreshold) * 100)) : 100;

    const renderMiniItem = (item, insideBundle = false) => {
        const isBusy = busyItemId === item.id || clearing;
        return (
            <div key={item.id} className="flex items-start gap-2.5 p-3 hover:bg-[var(--color-bg)]/50 transition-colors">
                <Link
                    href={item.slug ? route('products.show', item.slug) : route('cart.index')}
                    onClick={() => setOpen(false)}
                    className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-1 flex items-center justify-center"
                >
                    {item.image ? (
                        <img
                            src={storageUrl(item.image)}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="max-h-full max-w-full object-contain"
                        />
                    ) : (
                        <Package className="h-4 w-4 text-[var(--color-text-muted)] opacity-50" />
                    )}
                </Link>

                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            {insideBundle && item.bundle_meta?.bundle_role_label && (
                                <span className="inline-block mb-0.5 rounded bg-[var(--color-primary)]/10 px-1.5 py-0.5 text-[9px] font-extrabold text-[var(--color-primary)]">
                                    {item.bundle_meta.bundle_role_label}
                                </span>
                            )}
                            <Link
                                href={item.slug ? route('products.show', item.slug) : route('cart.index')}
                                onClick={() => setOpen(false)}
                                className="block text-xs font-bold text-[var(--color-text)] hover:text-[var(--color-primary)] line-clamp-2 leading-snug"
                            >
                                {item.name}
                            </Link>
                        </div>
                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => removeItem(item)}
                            className="shrink-0 rounded-md p-1 text-[var(--color-danger)] hover:bg-[#FEE2E2] disabled:opacity-40 cursor-pointer"
                            title={t('حذف من السلة', 'Remove item')}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>

                    {item.variant_label && (
                        <p className="text-[10px] text-[var(--color-text-muted)] truncate">{item.variant_label}</p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                        {/* Inline Stepper */}
                        <div className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
                            <button
                                type="button"
                                disabled={isBusy || item.quantity >= item.max_stock}
                                onClick={() => updateQty(item, item.quantity + 1)}
                                className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] disabled:opacity-40 cursor-pointer"
                                title={t('زيادة', 'Increase')}
                            >
                                <Plus className="h-3 w-3" />
                            </button>
                            <span className="min-w-6 px-1 text-center text-[11px] font-extrabold tabular-nums">
                                {busyItemId === item.id ? '…' : item.quantity}
                            </span>
                            <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => updateQty(item, item.quantity - 1)}
                                className="flex h-5 w-5 items-center justify-center rounded-md text-[var(--color-text)] hover:bg-[var(--color-bg)] disabled:opacity-40 cursor-pointer"
                                title={t('تنقيص', 'Decrease')}
                            >
                                <Minus className="h-3 w-3" />
                            </button>
                        </div>

                        <span className="text-xs font-extrabold text-[var(--color-primary)] tabular-nums">
                            <Price amount={item.line_total.toFixed(2)} />
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <>
            <ConfirmModal {...confirmProps} />

            <div
                ref={wrapRef}
                className="relative hidden md:block"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                <button
                    type="button"
                    data-cart-target="true"
                    onClick={() => setOpen((o) => !o)}
                    className={`inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                        open
                            ? 'border-[var(--color-primary)] bg-[var(--color-surface)] text-[var(--color-primary)]'
                            : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                    }`}
                    aria-expanded={open}
                    title={t('سلة المشتريات', 'Shopping Cart')}
                >
                    <ShoppingBag className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>{t('السلة', 'Cart')}</span>
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1.5 text-[10px] font-extrabold text-[var(--color-primary-foreground)] tabular-nums">
                        {cartCount || 0}
                    </span>
                </button>

                {open && (
                    <div className="absolute end-0 top-full mt-2 w-[400px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl z-50 overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 py-3">
                            <div className="flex items-center gap-2">
                                <ShoppingBag className="h-4 w-4 text-[var(--color-primary)]" />
                                <span className="text-xs font-extrabold text-[var(--color-text)]">
                                    {t(`سلة المشتريات (${cartCount || 0})`, `Shopping Cart (${cartCount || 0})`)}
                                </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                                {miniCart.items.length > 0 && (
                                    <button
                                        type="button"
                                        disabled={clearing}
                                        onClick={clearCart}
                                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-danger)]/35 px-2 py-1 text-[10px] font-extrabold text-[var(--color-danger)] hover:bg-[#FEE2E2] disabled:opacity-40 transition-colors cursor-pointer"
                                        title={t('تفريغ السلة بالكامل', 'Clear Cart')}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                        {t('تفريغ السلة', 'Clear')}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] cursor-pointer"
                                    aria-label={t('إغلاق', 'Close')}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {/* Free Shipping Progress Strip */}
                        {miniCart.items.length > 0 && freeShipThreshold > 0 && (
                            <div className="border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 space-y-1.5">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                    <Truck className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                                    {remainingForFreeShip > 0 ? (
                                        <span className="text-[var(--color-text-muted)]">
                                            {t('أضف', 'Add')}{' '}
                                            <strong className="text-[var(--color-primary)]">
                                                <Price amount={remainingForFreeShip.toFixed(0)} />
                                            </strong>{' '}
                                            {t('للحصول على شحن مجاني', 'for free shipping')}
                                        </span>
                                    ) : (
                                        <span className="text-[var(--color-success)]">
                                            {t('تهانينا! طلبك مؤهل للشحن المجاني ✓', 'Congrats! Your order qualifies for Free Shipping ✓')}
                                        </span>
                                    )}
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${
                                            remainingForFreeShip === 0 ? 'bg-[var(--color-success)]' : 'bg-[var(--color-primary)]'
                                        }`}
                                        style={{ width: `${shipProgress}%` }}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Body */}
                        {loading ? (
                            <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--color-text-muted)]">
                                <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                                <span>{t('جاري تحميل السلة...', 'Loading cart...')}</span>
                            </div>
                        ) : miniCart.items.length === 0 ? (
                            <div className="py-10 px-6 text-center space-y-3">
                                <ShoppingBag className="mx-auto h-10 w-10 text-[var(--color-text-muted)] opacity-35" />
                                <p className="text-xs font-bold text-[var(--color-text)]">
                                    {t('سلة المشتريات فارغة حالياً', 'Your cart is currently empty')}
                                </p>
                                <p className="text-[11px] text-[var(--color-text-muted)]">
                                    {t('تصفح زيوت المحركات الأصلية أو اختر باقة سيارتك الكاملة.', 'Browse our genuine motor oils or pick your vehicle bundle.')}
                                </p>
                                <div className="flex items-center justify-center gap-2">
                                    <Link
                                        href={route('vehicles.index')}
                                        onClick={() => setOpen(false)}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                                    >
                                        <Car className="h-3.5 w-3.5" />
                                        {t('اختر سيارتك', 'Select Vehicle')}
                                    </Link>
                                    <Link
                                        href={route('products.index')}
                                        onClick={() => setOpen(false)}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] transition-colors"
                                    >
                                        {t('تسوق الآن', 'Shop Now')}
                                        <ArrowIcon className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="max-h-80 overflow-y-auto p-3 space-y-3">
                                    {/* Grouped Vehicle Bundles */}
                                    {bundles.map((bundle) => (
                                        <div
                                            key={bundle.key}
                                            className="overflow-hidden rounded-xl border border-[var(--color-primary)]/45 bg-[var(--color-surface)]"
                                        >
                                            <div className="bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] px-3 py-2 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                                        <Car className="h-3.5 w-3.5" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1">
                                                            <ShieldCheck className="h-3 w-3 text-[var(--color-success)] shrink-0" />
                                                            <span className="text-[9px] font-extrabold opacity-85">
                                                                {t('باقة صيانة معتمدة', 'Vehicle Bundle')}
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] font-extrabold truncate">{bundle.vehicle_label}</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <span className="text-[11px] font-extrabold text-[var(--color-accent)] tabular-nums">
                                                        <Price amount={bundle.subtotal.toFixed(2)} />
                                                    </span>
                                                    {bundle.fitment_id && (
                                                        <button
                                                            type="button"
                                                            disabled={clearing}
                                                            onClick={() => removeBundle(bundle)}
                                                            className="rounded-md p-1 text-white/80 hover:bg-[var(--color-danger)] hover:text-white transition-colors cursor-pointer"
                                                            title={t('إزالة الباقة بالكامل', 'Remove entire bundle')}
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="divide-y divide-[var(--color-border)]">
                                                {bundle.items.map((item) => renderMiniItem(item, true))}
                                            </div>
                                        </div>
                                    ))}

                                    {/* Standalone Items */}
                                    {standaloneItems.length > 0 && (
                                        <div className="space-y-1.5">
                                            {bundles.length > 0 && (
                                                <p className="px-1 text-[10px] font-extrabold text-[var(--color-text-muted)]">
                                                    {t('منتجات أخرى في السلة', 'Other items')}
                                                </p>
                                            )}
                                            <div className="overflow-hidden rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
                                                {standaloneItems.map((item) => renderMiniItem(item, false))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Footer */}
                                <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-[var(--color-text-muted)]">
                                            {t('المجموع الفرعي', 'Subtotal')}
                                        </span>
                                        <span className="text-base font-extrabold text-[var(--color-text)] tabular-nums">
                                            <Price amount={miniCart.subtotal.toFixed(2)} />
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <Link
                                            href={route('cart.index')}
                                            onClick={() => setOpen(false)}
                                            className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-xs font-extrabold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                                        >
                                            <ShoppingBag className="h-3.5 w-3.5" />
                                            {t('الذهاب للسلة', 'View Cart')}
                                        </Link>
                                        <Link
                                            href={route('checkout.index')}
                                            onClick={() => setOpen(false)}
                                            className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3 py-2.5 text-xs font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                                        >
                                            <span>{t('إتمام الطلب', 'Checkout')}</span>
                                            <ArrowIcon className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
