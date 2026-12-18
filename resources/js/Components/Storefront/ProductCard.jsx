import { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import { Bookmark, Check, Droplets, Eye, Minus, Package, Plus, ShoppingCart, Star, Trash2 } from 'lucide-react';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';
import { useCartState } from '@/lib/cartStore';
import { animateFlyToCart } from '@/lib/flyToCart';
import { Price } from '@/Components/UI/CurrencySymbol';

export default function ProductCard({ product }) {
    const { auth, wishlistProductIds = [] } = usePage().props;
    const { t } = useI18n();
    const { cartItemsMap, setCartState } = useCartState();
    const [busy, setBusy] = useState(false);
    const [isWishlisted, setIsWishlisted] = useState(() => wishlistProductIds.includes(Number(product.id)));
    const [bookmarkAnim, setBookmarkAnim] = useState(false);
    const mediaRef = useRef(null);

    useEffect(() => {
        setIsWishlisted(wishlistProductIds.includes(Number(product.id)));
    }, [wishlistProductIds, product.id]);

    const image = product.images?.[0]?.path ? storageUrl(product.images[0].path) : null;
    const hasSale = product.sale_price && Number(product.sale_price) < Number(product.price);
    const discountPercent = hasSale
        ? Math.round(((Number(product.price) - Number(product.sale_price)) / Number(product.price)) * 100)
        : 0;
    const outOfStock = product.track_stock && Number(product.stock_quantity) <= 0;

    const cartEntry = cartItemsMap?.[String(product.id)] || null;
    const inCartQty = cartEntry ? Number(cartEntry.quantity) : 0;
    const isInCart = inCartQty > 0;
    const maxStock = product.track_stock ? Number(product.stock_quantity) : 99;
    const viscosityMatch = String(product.name || '').match(/\b(0W-20|0W-30|0W-40|5W-20|5W-30|5W-40|10W-30|10W-40|15W-40|20W-50|ATF\s?VI|ATF|CVT)\b/i);
    const viscosityBadge = viscosityMatch ? viscosityMatch[0].toUpperCase() : null;

    const addToCart = async (e) => {
        e.preventDefault();
        if (product.type === 'variable') {
            router.visit(route('products.show', product.slug));
            return;
        }
        if (busy || outOfStock) return;

        setBusy(true);
        animateFlyToCart(e.currentTarget, image);
        try {
            const res = await axios.post(route('cart.add'), {
                product_id: product.id,
                quantity: 1,
            });
            if (res.data?.success) {
                setCartState({
                    cartCount: res.data.cartCount,
                    cartItemsMap: res.data.cartItemsMap,
                });
                toast.success(res.data.message || t('تمت إضافة المنتج إلى السلة.', 'Added to cart.'));
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر إضافة المنتج للسلة.', 'Could not add product to cart.'));
        } finally {
            setBusy(false);
        }
    };

    const updateCartQty = async (nextQty, triggerEl = null) => {
        if (!cartEntry?.item_id || busy) return;

        if (nextQty <= 0) {
            await removeFromCart();
            return;
        }

        if (product.track_stock && nextQty > maxStock) {
            toast.error(t(`المتوفر في المخزون ${maxStock} فقط.`, `Only ${maxStock} available in stock.`));
            return;
        }

        setBusy(true);
        if (nextQty > inCartQty) {
            animateFlyToCart(triggerEl || mediaRef.current, image);
        }
        try {
            const res = await axios.patch(route('cart.items.update', cartEntry.item_id), {
                quantity: nextQty,
            });
            if (res.data?.success) {
                setCartState({
                    cartCount: res.data.cartCount,
                    cartItemsMap: res.data.cartItemsMap,
                });
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر تحديث الكمية.', 'Could not update quantity.'));
        } finally {
            setBusy(false);
        }
    };

    const removeFromCart = async () => {
        if (!cartEntry?.item_id || busy) return;

        setBusy(true);
        try {
            const res = await axios.delete(route('cart.items.destroy', cartEntry.item_id));
            if (res.data?.success) {
                setCartState({
                    cartCount: res.data.cartCount,
                    cartItemsMap: res.data.cartItemsMap,
                });
                toast.info(res.data.message || t('تمت إزالة المنتج من السلة.', 'Removed from cart.'));
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر إزالة المنتج.', 'Could not remove item.'));
        } finally {
            setBusy(false);
        }
    };

    const toggleWishlist = (e) => {
        e.preventDefault();
        if (!auth?.user) {
            router.visit(route('login'));
            return;
        }
        setIsWishlisted((prev) => !prev);
        setBookmarkAnim(false);
        setTimeout(() => setBookmarkAnim(true), 10);
        setTimeout(() => setBookmarkAnim(false), 460);
        router.post(route('customer.wishlist.toggle', product.id), {}, { preserveScroll: true });
    };

    return (
        <div
            className={`group rounded-xl border bg-[var(--color-surface)] overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md ${
                isInCart
                    ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/20'
                    : 'border-[var(--color-border)] hover:border-[var(--color-primary)]'
            }`}
        >
            <Link
                ref={mediaRef}
                href={route('products.show', product.slug)}
                className="relative block aspect-[4/3] bg-[var(--color-bg)] overflow-hidden border-b border-[var(--color-border)]"
            >
                {image ? (
                    <img
                        src={image}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] p-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                            <Droplets className="h-6 w-6" />
                        </div>
                        {viscosityBadge && (
                            <span className="rounded-md border border-white/20 bg-white/10 px-3 py-0.5 text-sm font-extrabold tracking-wider tabular-nums" dir="ltr">
                                {viscosityBadge}
                            </span>
                        )}
                        <span className="text-[11px] font-semibold opacity-75 text-center line-clamp-1">
                            {product.brand?.name || product.category?.name || 'OilPro'}
                        </span>
                    </div>
                )}

                {/* Status Badges */}
                <div className="absolute top-3 start-3 flex flex-col gap-1.5">
                    {viscosityBadge && image && (
                        <span className="rounded-md bg-[var(--color-secondary)] px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-white tabular-nums shadow-xs" dir="ltr">
                            {viscosityBadge}
                        </span>
                    )}
                    {isInCart && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-primary)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-primary-foreground)] shadow-xs">
                            <Check className="h-3 w-3" />
                            {t(`في السلة (${inCartQty})`, `In Cart (${inCartQty})`)}
                        </span>
                    )}
                    {hasSale && (
                        <span className="rounded-md bg-[var(--color-accent)] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs">
                            {t(`خصم ${discountPercent}%`, `${discountPercent}% OFF`)}
                        </span>
                    )}
                    {product.type === 'variable' && !outOfStock && (
                        <span className="rounded-md bg-[var(--color-secondary)] px-2 py-0.5 text-[10px] font-bold text-white">
                            {t('خيارات متعددة', 'Multiple Options')}
                        </span>
                    )}
                    {outOfStock && (
                        <span className="rounded-md bg-[var(--color-danger)] px-2.5 py-1 text-[11px] font-bold text-white">
                            {t('نفذت الكمية', 'Out of Stock')}
                        </span>
                    )}
                </div>

                {/* Floating Quick Actions */}
                <div className="absolute top-3 end-3 flex flex-col gap-1.5">
                    <button
                        type="button"
                        onClick={toggleWishlist}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer shadow-xs ${
                            isWishlisted
                                ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]'
                        } ${bookmarkAnim ? 'bookmark-pop' : ''}`}
                        title={isWishlisted ? t('محفوظ في المفضلة', 'Saved in Wishlist') : t('حفظ في المفضلة', 'Save to Wishlist')}
                    >
                        <Bookmark className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                    </button>
                    <span
                        className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] opacity-0 group-hover:opacity-100 transition-opacity shadow-xs"
                        title={t('عرض سريع', 'Quick View')}
                    >
                        <Eye className="h-4 w-4" />
                    </span>
                </div>
            </Link>

            <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                    {product.category ? (
                        <Link
                            href={route('products.index', { category: product.category.slug })}
                            className="text-[11px] font-bold text-[var(--color-primary)] hover:underline truncate"
                        >
                            {product.category.name}
                        </Link>
                    ) : <span />}

                    {Number(product.reviews_count) > 0 && (
                        <div className="flex items-center gap-1 text-[11px] font-bold text-[var(--color-text)] shrink-0">
                            <Star className="h-3.5 w-3.5 fill-[var(--color-accent)] text-[var(--color-accent)]" />
                            <span className="tabular-nums">{product.average_rating}</span>
                        </div>
                    )}
                </div>

                <Link
                    href={route('products.show', product.slug)}
                    className="text-sm font-bold text-[var(--color-text)] line-clamp-2 leading-snug hover:text-[var(--color-primary)] transition-colors"
                >
                    {product.name}
                </Link>

                {product.short_description && (
                    <p className="mt-1.5 text-xs text-[var(--color-text-muted)] line-clamp-2 leading-relaxed">
                        {product.short_description}
                    </p>
                )}

                <div className="mt-auto pt-4 flex items-end justify-between gap-2 border-t border-[var(--color-border)]/70">
                    <div className="tabular-nums">
                        <p className="text-base font-extrabold text-[var(--color-text)]">
                            <Price
                                amount={hasSale ? product.sale_price : product.price}
                                symbolClassName="text-xs font-semibold text-[var(--color-text-muted)]"
                            />
                        </p>
                        {hasSale && (
                            <p className="text-[11px] line-through text-[var(--color-text-muted)]">
                                <Price amount={product.price} />
                            </p>
                        )}
                    </div>

                    {product.type !== 'variable' && isInCart ? (
                        <div className="inline-flex items-center rounded-lg border border-[var(--color-primary)] bg-[var(--color-bg)] p-0.5">
                            <button
                                type="button"
                                disabled={busy || (product.track_stock && inCartQty >= maxStock)}
                                onClick={(e) => updateCartQty(inCartQty + 1, e.currentTarget)}
                                className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] disabled:opacity-40 transition-colors cursor-pointer"
                                title={t('زيادة الكمية', 'Increase quantity')}
                            >
                                <Plus className="h-3.5 w-3.5" />
                            </button>

                            <span className="min-w-8 px-1.5 text-center text-xs font-extrabold text-[var(--color-text)] tabular-nums">
                                {inCartQty}
                            </span>

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => updateCartQty(inCartQty - 1)}
                                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer disabled:opacity-40 ${
                                    inCartQty === 1
                                        ? 'text-[var(--color-danger)] hover:bg-red-50'
                                        : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]'
                                }`}
                                title={inCartQty === 1 ? t('إزالة من السلة', 'Remove from cart') : t('تقليل الكمية', 'Decrease quantity')}
                            >
                                {inCartQty === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            disabled={outOfStock || busy}
                            onClick={addToCart}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            <span>
                                {product.type === 'variable'
                                    ? t('اختر', 'Select')
                                    : busy
                                        ? t('جاري...', 'Adding...')
                                        : t('أضف للسلة', 'Add to Cart')}
                            </span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
