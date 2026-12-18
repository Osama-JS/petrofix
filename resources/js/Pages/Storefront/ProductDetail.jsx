import { useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import { Bookmark, Check, CheckCircle2, Minus, Package, Plus, ShoppingCart, ShieldCheck, Star, Truck } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import ProductCard from '@/Components/Storefront/ProductCard';
import ProductImageGallery from '@/Components/Storefront/ProductImageGallery';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import { Price } from '@/Components/UI/CurrencySymbol';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import SeoHead from '@/Components/SEO/SeoHead';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';
import { setCartState } from '@/lib/cartStore';
import { animateFlyToCart } from '@/lib/flyToCart';

export default function ProductDetail({ product, relatedProducts = [], inWishlist = false, reviews = [] }) {
    const { storeSettings, auth } = usePage().props;
    const { t, currency } = useI18n();
    const cur = currency(storeSettings);

    const reviewForm = useForm({
        rating: 5,
        title: '',
        comment: '',
    });

    const submitReview = (e) => {
        e.preventDefault();
        reviewForm.post(route('products.reviews.store', product.id), {
            preserveScroll: true,
            onSuccess: () => reviewForm.reset('title', 'comment'),
        });
    };

    const [activeImage, setActiveImage] = useState(product.images?.[0]?.path || null);
    const [selectedVariant, setSelectedVariant] = useState(
        product.type === 'variable' ? (product.variants?.find((v) => v.is_default) || product.variants?.[0] || null) : null
    );
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [savedWishlist, setSavedWishlist] = useState(Boolean(inWishlist));
    const [bookmarkAnim, setBookmarkAnim] = useState(false);
    const galleryRef = useRef(null);

    const activePrice = selectedVariant
        ? (selectedVariant.sale_price ?? selectedVariant.price)
        : (product.sale_price ?? product.price);
    const originalPrice = selectedVariant ? selectedVariant.price : product.price;
    const hasSale = Number(activePrice) < Number(originalPrice);
    const availableStock = selectedVariant ? Number(selectedVariant.stock_quantity) : Number(product.stock_quantity);
    const outOfStock = product.track_stock && availableStock <= 0;

    const handleAddToCart = async (e) => {
        if (adding) return;
        setAdding(true);
        const primaryImg = product.images?.[0]?.path ? storageUrl(product.images[0].path) : null;
        animateFlyToCart(e?.currentTarget || galleryRef.current, primaryImg);
        try {
            const res = await axios.post(route('cart.add'), {
                product_id: product.id,
                variant_id: selectedVariant?.id || null,
                quantity,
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
            setAdding(false);
        }
    };

    const handleWishlist = () => {
        if (!auth?.user) {
            router.visit(route('login'));
            return;
        }
        setSavedWishlist((prev) => !prev);
        setBookmarkAnim(false);
        setTimeout(() => setBookmarkAnim(true), 10);
        setTimeout(() => setBookmarkAnim(false), 460);
        router.post(route('customer.wishlist.toggle', product.id), {}, { preserveScroll: true });
    };

    return (
        <StorefrontLayout>
            <SeoHead
                title={product.meta_title || product.name}
                description={product.meta_description || product.short_description || product.description}
                keywords={[product.name, product.brand?.name, product.category?.name, product.sku].filter(Boolean).join(', ')}
                image={product.images?.[0]?.path || null}
                type="product"
            />

            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
                {/* Breadcrumb */}
                <nav className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                    <Link href={route('home')} className="hover:text-[var(--color-primary)]">{t('الرئيسية', 'Home')}</Link>
                    <span>/</span>
                    <Link href={route('products.index')} className="hover:text-[var(--color-primary)]">{t('المنتجات', 'Products')}</Link>
                    {product.category && (
                        <>
                            <span>/</span>
                            <Link href={route('products.index', { category: product.category.slug })} className="hover:text-[var(--color-primary)]">
                                {product.category.name}
                            </Link>
                        </>
                    )}
                    <span>/</span>
                    <span className="text-[var(--color-text)] font-semibold">{product.name}</span>
                </nav>

                {/* Main Product Grid */}
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
                    {/* Professional Interactive Image Gallery with Hover Zoom & Lightbox */}
                    <div ref={galleryRef} className="lg:col-span-6">
                        <ProductImageGallery images={product.images || []} productName={product.name} />
                    </div>

                    {/* Details */}
                    <div className="lg:col-span-6 flex flex-col space-y-5">
                        <div className="flex flex-wrap items-center gap-2">
                            {product.category && <Badge variant="primary">{product.category.name}</Badge>}
                            {product.brand && <Badge>{product.brand.name}</Badge>}
                            <Badge variant={outOfStock ? 'danger' : 'success'}>
                                {outOfStock
                                    ? t('نفذت الكمية', 'Out of Stock')
                                    : t(`متوفر (${availableStock})`, `In Stock (${availableStock})`)}
                            </Badge>
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold text-[var(--color-text)]">{product.name}</h1>
                            {(selectedVariant?.sku || product.sku) && (
                                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                                    {t('رمز المنتج (SKU):', 'SKU:')}{' '}
                                    <span className="font-mono">{selectedVariant?.sku || product.sku}</span>
                                </p>
                            )}
                        </div>

                        {product.short_description && (
                            <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{product.short_description}</p>
                        )}

                        <div className="flex items-baseline gap-3 border-y border-[var(--color-border)] py-4">
                            <span className="text-3xl font-extrabold text-[var(--color-primary)]">
                                <Price amount={activePrice} symbolClassName="text-lg font-semibold" />
                            </span>
                            {hasSale && (
                                <span className="text-base line-through text-[var(--color-text-muted)]">
                                    <Price amount={originalPrice} />
                                </span>
                            )}
                        </div>

                        {/* Variants Selector */}
                        {product.type === 'variable' && product.variants?.length > 0 && (
                            <div className="space-y-2.5">
                                <p className="text-sm font-bold">{t('اختر الخيار المناسب:', 'Select Option:')}</p>
                                <div className="flex flex-wrap gap-2">
                                    {product.variants.map((v) => {
                                        const isSelected = selectedVariant?.id === v.id;
                                        const label = v.attribute_values?.map((av) => av.value).join(' / ') || v.sku || t(`خيار #${v.id}`, `Option #${v.id}`);
                                        return (
                                            <button
                                                key={v.id}
                                                type="button"
                                                onClick={() => setSelectedVariant(v)}
                                                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                                                    isSelected
                                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                                                }`}
                                            >
                                                {isSelected && <Check className="h-3.5 w-3.5" />}
                                                <span>{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Quantity + Actions */}
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            <div className="inline-flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]">
                                <button
                                    type="button"
                                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                    className="p-2.5 hover:text-[var(--color-primary)] cursor-pointer"
                                >
                                    <Minus className="h-4 w-4" />
                                </button>
                                <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                                <button
                                    type="button"
                                    onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock || 99), q + 1))}
                                    className="p-2.5 hover:text-[var(--color-primary)] cursor-pointer"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>

                            <Button
                                onClick={handleAddToCart}
                                disabled={outOfStock}
                                loading={adding}
                                size="lg"
                                className="flex-1"
                            >
                                <ShoppingCart className="h-4 w-4" />
                                {outOfStock ? t('نفذت الكمية', 'Out of Stock') : t('أضف إلى السلة', 'Add to Cart')}
                            </Button>

                            <button
                                type="button"
                                onClick={handleWishlist}
                                title={savedWishlist ? t('محفوظ في المفضلة', 'Saved in Wishlist') : t('حفظ في المفضلة', 'Save to Wishlist')}
                                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                                    savedWishlist
                                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]'
                                } ${bookmarkAnim ? 'bookmark-pop' : ''}`}
                            >
                                <Bookmark className={`h-5 w-5 ${savedWishlist ? 'fill-current' : ''}`} />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-3 text-xs text-[var(--color-text-muted)]">
                            <div className="flex items-center gap-2 rounded-lg bg-[var(--color-bg)] p-3 border border-[var(--color-border)]">
                                <Truck className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                <span>{t('توصيل سريع مع رابط تتبع مباشر', 'Fast delivery with live tracking link')}</span>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg bg-[var(--color-bg)] p-3 border border-[var(--color-border)]">
                                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                <span>{t('دفع آمن (هايبر باي / تمارا / تابي)', 'Secure payment (HyperPay / Tamara / Tabby)')}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Description & Technical Specifications */}
                <ScrollReveal variant="fade-up" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {product.description && (
                        <div className="lg:col-span-7 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                            <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3 mb-4">{t('تفاصيل المنتج', 'Product Details')}</h2>
                            <div className="text-sm leading-relaxed text-[var(--color-text)] whitespace-pre-line">
                                {product.description}
                            </div>
                        </div>
                    )}

                    {product.specifications?.length > 0 && (
                        <div className="lg:col-span-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                            <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3 mb-4">{t('المواصفات الفنية', 'Technical Specifications')}</h2>
                            <dl className="divide-y divide-[var(--color-border)] text-sm">
                                {product.specifications.map((spec) => (
                                    <div key={spec.id} className="grid grid-cols-3 gap-2 py-2.5">
                                        <dt className="font-semibold text-[var(--color-text-muted)]">{spec.spec_key}</dt>
                                        <dd className="col-span-2 text-[var(--color-text)]">{spec.spec_value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}
                </ScrollReveal>

                {/* Customer Reviews Section */}
                <ScrollReveal as="section" variant="fade-up" className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                        <div>
                            <h2 className="text-base font-bold">
                                {t(`آراء وتقييمات العملاء (${reviews.length})`, `Customer Reviews (${reviews.length})`)}
                            </h2>
                            {Number(product.reviews_count) > 0 && (
                                <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                                    <Star className="h-4 w-4 fill-[var(--color-accent)] text-[var(--color-accent)]" />
                                    <strong className="text-[var(--color-text)]">{product.average_rating}</strong> {t('من 5', 'out of 5')}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-7 space-y-3">
                            {reviews.length === 0 ? (
                                <p className="text-sm text-[var(--color-text-muted)] py-4">
                                    {t('لا توجد تقييمات معتمدة لهذا المنتج بعد. كن أول من يقيّمه!', 'No verified reviews for this product yet. Be the first to review it!')}
                                </p>
                            ) : (
                                reviews.map((rev) => (
                                    <div key={rev.id} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold">{rev.user?.name}</span>
                                                {rev.is_verified_purchase && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-success)]">
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        {t('شراء مؤكد', 'Verified Purchase')}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-0.5">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <Star key={s} className={`h-3.5 w-3.5 ${s <= rev.rating ? 'fill-[var(--color-accent)] text-[var(--color-accent)]' : 'text-[var(--color-border)]'}`} />
                                                ))}
                                            </div>
                                        </div>
                                        {rev.title && <p className="text-xs font-bold">{rev.title}</p>}
                                        <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">{rev.comment}</p>
                                        {rev.admin_reply && (
                                            <div className="mt-2 rounded-md border-s-2 border-[var(--color-primary)] bg-[var(--color-surface)] p-2.5 text-xs">
                                                <span className="font-bold text-[var(--color-primary)]">{t('رد المتجر: ', 'Store Reply: ')}</span>
                                                {rev.admin_reply}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="lg:col-span-5">
                            {auth?.user ? (
                                <form onSubmit={submitReview} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-3">
                                    <h3 className="text-sm font-bold">{t('أضف تقييمك للمنتج', 'Write a Review')}</h3>
                                    <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                onClick={() => reviewForm.setData('rating', s)}
                                                className="p-0.5 cursor-pointer"
                                            >
                                                <Star className={`h-6 w-6 ${s <= reviewForm.data.rating ? 'fill-[var(--color-accent)] text-[var(--color-accent)]' : 'text-[var(--color-border)]'}`} />
                                            </button>
                                        ))}
                                    </div>
                                    <input
                                        type="text"
                                        placeholder={t('عنوان التقييم (اختياري)', 'Review Title (Optional)')}
                                        value={reviewForm.data.title}
                                        onChange={(e) => reviewForm.setData('title', e.target.value)}
                                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                    />
                                    <textarea
                                        rows={3}
                                        required
                                        placeholder={t('شاركنا رأيك وتجربتك مع هذا المنتج...', 'Share your thoughts and experience with this product...')}
                                        value={reviewForm.data.comment}
                                        onChange={(e) => reviewForm.setData('comment', e.target.value)}
                                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                    />
                                    {reviewForm.errors.comment && <p className="text-xs text-[var(--color-danger)]">{reviewForm.errors.comment}</p>}
                                    <Button type="submit" size="sm" loading={reviewForm.processing} className="w-full">
                                        {t('إرسال التقييم', 'Submit Review')}
                                    </Button>
                                </form>
                            ) : (
                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-center space-y-3">
                                    <p className="text-xs text-[var(--color-text-muted)]">
                                        {t('سجّل دخولك لتتمكن من إضافة تقييمك لهذا المنتج.', 'Sign in to leave a review for this product.')}
                                    </p>
                                    <Link href={route('login')}>
                                        <Button size="sm" variant="outline">{t('تسجيل الدخول', 'Sign In')}</Button>
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </ScrollReveal>

                {/* Related Products */}
                {relatedProducts.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up">
                        <h2 className="text-xl font-bold mb-5">{t('منتجات مشابهة قد تعجبك', 'You May Also Like')}</h2>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {relatedProducts.map((p, idx) => (
                                <ScrollReveal key={p.id} variant="fade-up" delay={idx * 70}>
                                    <ProductCard product={p} />
                                </ScrollReveal>
                            ))}
                        </div>
                    </ScrollReveal>
                )}
            </div>
        </StorefrontLayout>
    );
}
