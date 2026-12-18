import { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft, ArrowRight, Building2, ChevronDown, ChevronLeft, ChevronRight, Clock, Droplets,
    Gauge, ShieldCheck, Star, Truck, Headphones, CheckCircle2,
    MapPin, Tag, Wrench, Flame, Award, HelpCircle, Phone, MessageCircle, Info, Sparkles
} from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import ProductCard from '@/Components/Storefront/ProductCard';
import CategoryCard from '@/Components/Storefront/CategoryCard';
import TestimonialsCarousel from '@/Components/Storefront/TestimonialsCarousel';
import AutomotiveBackgroundShapes from '@/Components/Storefront/AutomotiveBackgroundShapes';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import SeoHead from '@/Components/SEO/SeoHead';
import { assetUrl, storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

const ICON_MAP = {
    droplets: Droplets,
    building: Building2,
    gauge: Gauge,
    map_pin: MapPin,
    shield: ShieldCheck,
    truck: Truck,
    headphones: Headphones,
    wrench: Wrench,
    award: Award,
    sparkles: Sparkles,
    flame: Flame,
    clock: Clock,
    check: CheckCircle2,
    phone: Phone,
};

export default function Home({
    storeSettings,
    heroBanners = [],
    midBanners = [],
    featuredCategories = [],
    brands = [],
    onSaleProducts = [],
    latestProducts = [],
    testimonials = [],
    branchesCount = 0,
    services = [],
    faqs = [],
    trustPillars = [],
}) {
    const { t, isRtl } = useI18n();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
    const [heroIndex, setHeroIndex] = useState(0);
    const [openFaq, setOpenFaq] = useState(0);

    const pick = (ar, en) => (isRtl ? (ar || en || '') : (en || ar || ''));

    const totalSlides = heroBanners.length;
    const primaryBanner = heroBanners[heroIndex] || heroBanners[0] || null;

    useEffect(() => {
        if (totalSlides <= 1) return undefined;
        const timer = setInterval(() => {
            setHeroIndex((prev) => (prev + 1) % totalSlides);
        }, 6500);
        return () => clearInterval(timer);
    }, [totalSlides]);

    const heroBgSrc = assetUrl('images/hero-motor-oil.webp');
    const heroCutoutSrc = primaryBanner?.image_desktop
        ? storageUrl(primaryBanner.image_desktop)
        : storageUrl('banners/hero-oil-1.webp');

    const marqueeBrands = brands.length > 0 ? [...brands, ...brands] : [];

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('الرئيسية — زيوت السيارات الأصلية', 'Home — Genuine Motor Oils')}
                description={storeSettings?.seo?.description || storeSettings?.store_description}
            />

            {/* Motorsport Hero Section with Automotive & Motor Oil Background */}
            <section className="relative overflow-hidden border-b-4 border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                {/* Full-bleed Automotive Background Image + Solid Dark Scrim (Zero Gradients) */}
                <img
                    src={heroBgSrc}
                    alt={primaryBanner?.title || 'Motor Oil'}
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
                />
                <div className="pointer-events-none absolute inset-0 bg-[var(--color-secondary)]/65" />

                <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
                    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <div key={`hero-text-${heroIndex}`} className="hero-slide-text-enter lg:col-span-7 space-y-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-3 py-1 text-xs font-extrabold text-[var(--color-primary-foreground)]">
                                <Droplets className="h-3.5 w-3.5" />
                                {storeSettings?.store_name || 'OilPro'}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-black/35 px-2.5 py-1 text-[11px] font-bold tracking-wider" dir="ltr">
                                API SP • ILSAC GF-6A • ACEA
                            </span>
                        </div>

                        <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl lg:text-[52px]">
                            {primaryBanner?.title || t('زيوت محركات أصلية 100% لحماية فائقة لمحرك سيارتك', '100% Genuine Motor Oils Engineered for Peak Engine Protection')}
                        </h1>

                        <p className="max-w-2xl text-sm sm:text-base text-white/90 leading-relaxed">
                            {primaryBanner?.subtitle || storeSettings?.store_description || t(
                                'متجرك المتخصص في زيوت المحركات الأصلية من أشهر العلامات العالمية (موبيل 1، كاسترول، شل هيلكس، ليكوي مولي، وبترومين) مع شحن سريع وضمان الأصالة 100%.',
                                'Your specialist store for genuine motor oils from Mobil 1, Castrol, Shell Helix, Liqui Moly, and Petromin with fast delivery and 100% authenticity guarantee.'
                            )}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            <Link
                                href={primaryBanner?.link_url || route('products.index')}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-7 py-3.5 text-sm font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                            >
                                {primaryBanner?.button_text || t('تسوق زيوت السيارات', 'Shop Motor Oils')}
                                <ArrowIcon className="h-4 w-4" />
                            </Link>
                            <Link
                                href={route('products.index', { on_sale: 1 })}
                                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-black/35 px-6 py-3.5 text-sm font-bold text-white hover:bg-black/55 transition-colors"
                            >
                                <Tag className="h-4 w-4 text-[var(--color-accent)]" />
                                {t('عروض وتخفيضات الزيوت', 'Oil Deals & Offers')}
                            </Link>
                            <Link
                                href={route('about.index')}
                                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition-colors"
                            >
                                <Info className="h-4 w-4" />
                                {t('من نحن', 'About Us')}
                            </Link>
                        </div>

                        {/* Mini Authenticity Strip */}
                        <div className="grid grid-cols-3 gap-3 pt-5 border-t border-white/15 max-w-lg text-xs font-bold text-white/95">
                            <div className="flex items-center gap-1.5">
                                <ShieldCheck className="h-4 w-4 text-[var(--color-accent)] shrink-0" />
                                <span>{t('أصلي 100% ومختوم', '100% Factory Sealed')}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Truck className="h-4 w-4 text-[var(--color-accent)] shrink-0" />
                                <span>{t('توصيل سريع للمملكة', 'Fast KSA Delivery')}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Award className="h-4 w-4 text-[var(--color-accent)] shrink-0" />
                                <span>{t('وكلاء معتمدون', 'Authorized Stock')}</span>
                            </div>
                        </div>
                    </div>

                    {/* Floating Transparent Cutout Hero Product Showcase (No background box!) */}
                    <div className="lg:col-span-5 flex items-center justify-center">
                        <div className="relative flex items-center justify-center">
                            <div className="pointer-events-none absolute h-64 w-64 sm:h-72 sm:w-72 rounded-full border-2 border-dashed border-[var(--color-accent)]/35" />
                            <div className="pointer-events-none absolute h-52 w-52 sm:h-60 sm:w-60 rounded-full bg-[var(--color-primary)]/18" />
                            <div key={`hero-img-${heroIndex}`} className="hero-slide-media-enter relative z-10">
                                <img
                                    src={heroCutoutSrc}
                                    alt={primaryBanner?.title || 'Motor Oil'}
                                    decoding="async"
                                    className="hero-cutout-float h-64 w-64 sm:h-80 sm:w-80 object-contain drop-shadow-[0_24px_32px_rgba(0,0,0,0.55)]"
                                />
                            </div>
                        </div>
                    </div>
                    </div>

                    {/* Multi-Slide Hero Slider Controls */}
                    {totalSlides > 1 && (
                        <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
                            <div className="flex items-center gap-2">
                                {heroBanners.map((slide, idx) => (
                                    <button
                                        key={slide.id ?? idx}
                                        type="button"
                                        onClick={() => setHeroIndex(idx)}
                                        aria-label={t(`الشريحة ${idx + 1}`, `Slide ${idx + 1}`)}
                                        className={`h-2 rounded-full transition-all cursor-pointer ${
                                            idx === heroIndex
                                                ? 'w-7 bg-[var(--color-primary)]'
                                                : 'w-2 bg-white/30 hover:bg-white/60'
                                        }`}
                                    />
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setHeroIndex((prev) => (prev - 1 + totalSlides) % totalSlides)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
                                    aria-label={t('السابق', 'Previous')}
                                >
                                    {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setHeroIndex((prev) => (prev + 1) % totalSlides)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
                                    aria-label={t('التالي', 'Next')}
                                >
                                    {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            <div className="relative overflow-x-clip">
                <AutomotiveBackgroundShapes />
                <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
                {/* Featured Automotive Categories */}
                {featuredCategories.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up">
                        <div className="mb-6 flex items-end justify-between border-b border-[var(--color-border)] pb-4">
                            <div>
                                <h2 className="text-xl font-extrabold">{t('أقسام الزيوت والعناية بالمحرك', 'Lubricants & Engine Care Categories')}</h2>
                                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t('كل ما تحتاجه لصيانة محرك وناقل حركة سيارتك', 'Everything your engine and transmission need')}</p>
                            </div>
                            <Link href={route('products.index')} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)] hover:underline">
                                {t('عرض الكل', 'View All')}
                                <ArrowIcon className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-stretch justify-center gap-4">
                            {featuredCategories.map((cat, idx) => (
                                <ScrollReveal
                                    key={cat.id}
                                    variant="scale-in"
                                    delay={Math.min(idx * 60, 360)}
                                    className="w-[calc(50%-0.5rem)] sm:w-44 lg:w-48 flex"
                                >
                                    <CategoryCard category={cat} />
                                </ScrollReveal>
                            ))}
                        </div>
                    </ScrollReveal>
                )}

                {/* Animated Global Oil Brands Carousel */}
                {marqueeBrands.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 overflow-hidden">
                        <div className="mb-5 text-center">
                            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--color-text)]">
                                {t('أشهر شركات الزيوت العالمية المعتمدة', 'Authorized Global Motor Oil Brands')}
                            </h2>
                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                                {t('اضغط على أي شركة لتصفح جميع زيوتها المتوفرة — مرّر الماوس لإيقاف الحركة', 'Click any brand to browse its genuine lubricants — hover to pause')}
                            </p>
                        </div>

                        <div className="brand-marquee-wrap relative overflow-hidden py-1" dir="ltr">
                            <div className="brand-marquee-track gap-4">
                                {marqueeBrands.map((brand, idx) => (
                                    <Link
                                        key={`${brand.id}-${idx}`}
                                        href={route('products.index', { brands: [brand.id] })}
                                        className="group flex w-44 sm:w-48 shrink-0 flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-5 text-center transition-all hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] hover:shadow-sm"
                                    >
                                        {brand.logo ? (
                                            <img src={storageUrl(brand.logo)} alt={brand.name} loading="lazy" decoding="async" className="h-10 object-contain mb-2" />
                                        ) : (
                                            <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-secondary)] text-[var(--color-accent)] font-extrabold text-sm">
                                                {(brand.name || 'B').slice(0, 2).toUpperCase()}
                                            </span>
                                        )}
                                        <p className="text-sm font-extrabold text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors truncate max-w-full">
                                            {brand.name}
                                        </p>
                                        <p className="mt-1 text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums" dir={isRtl ? 'rtl' : 'ltr'}>
                                            {t(`${brand.products_count} منتج`, `${brand.products_count} items`)}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </ScrollReveal>
                )}

                {/* On-Sale Products */}
                {onSaleProducts.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up">
                        <div className="mb-6 flex items-end justify-between border-b border-[var(--color-border)] pb-4">
                            <div>
                                <span className="inline-flex items-center gap-1 rounded bg-[var(--color-accent)] px-2.5 py-0.5 text-[10px] font-bold text-white mb-1.5">
                                    <Flame className="h-3 w-3" />
                                    {t('وفر على غيار الزيت', 'Save on Your Next Oil Change')}
                                </span>
                                <h2 className="text-xl font-extrabold">{t('عروض وتخفيضات الزيوت', 'Featured Motor Oil Deals')}</h2>
                            </div>
                            <Link href={route('products.index', { on_sale: 1 })} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)] hover:underline">
                                {t('جميع العروض', 'All Deals')}
                                <ArrowIcon className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {onSaleProducts.map((p, idx) => (
                                <ScrollReveal key={p.id} variant="fade-up" delay={Math.min(idx * 65, 320)}>
                                    <ProductCard product={p} />
                                </ScrollReveal>
                            ))}
                        </div>
                    </ScrollReveal>
                )}

                {/* Mid Promo Banners */}
                {midBanners.length > 0 && (
                    <ScrollReveal as="section" variant="scale-in" className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {midBanners.map((banner) => (
                            <div key={banner.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] p-7 flex items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-extrabold">{banner.title}</h3>
                                    {banner.subtitle && <p className="mt-1.5 text-xs opacity-80 leading-relaxed">{banner.subtitle}</p>}
                                    {banner.link_url && (
                                        <Link
                                            href={banner.link_url}
                                            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]"
                                        >
                                            {banner.button_text || t('اكتشف العرض', 'Explore Offer')}
                                            <ArrowIcon className="h-3.5 w-3.5" />
                                        </Link>
                                    )}
                                </div>
                                {banner.image_desktop && (
                                    <img src={storageUrl(banner.image_desktop)} alt={banner.title} loading="lazy" decoding="async" className="h-24 w-24 rounded-lg object-cover shrink-0 border border-white/15" />
                                )}
                            </div>
                        ))}
                    </ScrollReveal>
                )}

                {/* Latest Products */}
                <ScrollReveal as="section" variant="fade-up">
                    <div className="mb-6 flex items-end justify-between border-b border-[var(--color-border)] pb-4">
                        <div>
                            <h2 className="text-xl font-extrabold">{t('أحدث الزيوت والإضافات', 'Latest Motor Oils & Additives')}</h2>
                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t('دفعات حديثة الإنتاج ومخزنة بدرجات حرارة مثالية', 'Fresh-batch stock stored in climate-controlled facilities')}</p>
                        </div>
                        <Link href={route('products.index')} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)] hover:underline">
                            {t('تصفح جميع المنتجات', 'Browse All Products')}
                            <ArrowIcon className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {latestProducts.length === 0 ? (
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center text-sm text-[var(--color-text-muted)]">
                            {t('لا توجد منتجات منشورة حالياً.', 'No products published yet.')}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {latestProducts.map((p, idx) => (
                                <ScrollReveal key={p.id} variant="fade-up" delay={Math.min(idx * 65, 320)}>
                                    <ProductCard product={p} />
                                </ScrollReveal>
                            ))}
                        </div>
                    )}
                </ScrollReveal>

                {/* Why Drivers Trust Us — Admin-Managed Trust Pillars */}
                {trustPillars.length > 0 && (
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {trustPillars.map((pillar, idx) => {
                            const Icon = ICON_MAP[pillar.icon] || ShieldCheck;
                            return (
                                <ScrollReveal
                                    key={pillar.id}
                                    variant="fade-up"
                                    delay={Math.min(idx * 80, 320)}
                                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-2.5"
                                >
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                                        <Icon className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-sm font-extrabold text-[var(--color-text)]">
                                        {pick(pillar.title_ar, pillar.title_en)}
                                    </h3>
                                    <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                                        {pick(pillar.description_ar, pillar.description_en)}
                                    </p>
                                </ScrollReveal>
                            );
                        })}
                    </section>
                )}

                {/* Customer Testimonials & Reviews — Auto-playing Interactive Carousel */}
                {testimonials.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up">
                        <TestimonialsCarousel testimonials={testimonials} />
                    </ScrollReveal>
                )}

                {/* Hybrid Corporate Section: Admin-Managed Services (Retail + B2B) */}
                {services.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10">
                        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                            <div>
                                <span className="inline-flex items-center gap-1 rounded bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-primary)] mb-1.5">
                                    <Building2 className="h-3.5 w-3.5" />
                                    {t('متجر ومنصة متكاملة للأفراد والشركات', 'Hybrid Retail & Corporate Platform')}
                                </span>
                                <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text)]">
                                    {t('خدماتنا في عالم زيوت السيارات', 'Our Automotive Lubricant Services')}
                                </h2>
                            </div>
                            <Link
                                href={route('about.index')}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:underline"
                            >
                                <Info className="h-3.5 w-3.5" />
                                {t('تعرف علينا أكثر (من نحن)', 'Learn More About Us')}
                                <ArrowIcon className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {services.map((srv, idx) => {
                                const Icon = ICON_MAP[srv.icon] || Droplets;
                                return (
                                    <ScrollReveal
                                        key={srv.id}
                                        variant="scale-in"
                                        delay={Math.min(idx * 75, 300)}
                                        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-2.5"
                                    >
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                                            <Icon className="h-5 w-5 text-[var(--color-accent)]" />
                                        </div>
                                        <h3 className="text-sm font-extrabold text-[var(--color-text)]">
                                            {pick(srv.title_ar, srv.title_en)}
                                        </h3>
                                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                                            {pick(srv.description_ar, srv.description_en)}
                                        </p>
                                    </ScrollReveal>
                                );
                            })}
                        </div>
                    </ScrollReveal>
                )}

                {/* Corporate FAQ & Driver Oil Guide (Admin-Managed) */}
                {faqs.length > 0 && (
                    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                        <ScrollReveal variant="slide-start" className="lg:col-span-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] p-6 sm:p-8 space-y-4">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-[var(--color-primary-foreground)]">
                                <HelpCircle className="h-3.5 w-3.5" />
                                {t('دليل ملاك السيارات', 'Drivers Oil Guide')}
                            </span>
                            <h2 className="text-2xl font-extrabold leading-snug">
                                {t('الأسئلة الشائعة حول زيوت السيارات وطلبات الجملة', 'Frequently Asked Questions & Wholesale Inquiries')}
                            </h2>
                            <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                                {t(
                                    'نجمع بين خبرة الموزع المعتمد وسهولة المتجر الإلكتروني. هل لديك استفسار عن الزيت المناسب لسيارتك أو طلب جملة لورشتك؟ تواصل معنا مباشرة.',
                                    'Combining authorized distributor expertise with modern online ordering. Need advice for your engine or a B2B quote? Reach our team directly.'
                                )}
                            </p>
                            <div className="pt-2 flex flex-wrap gap-2.5">
                                {storeSettings?.contact?.phone && (
                                    <a
                                        href={`tel:${storeSettings.contact.phone}`}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]"
                                    >
                                        <Phone className="h-3.5 w-3.5" />
                                        {t('اتصل بنا الآن', 'Call Us Now')}
                                    </a>
                                )}
                                {storeSettings?.contact?.whatsapp && (
                                    <a
                                        href={`https://wa.me/${storeSettings.contact.whatsapp}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20"
                                    >
                                        <MessageCircle className="h-3.5 w-3.5" />
                                        {t('واتساب المبيعات والجملة', 'WhatsApp Sales & B2B')}
                                    </a>
                                )}
                                <Link
                                    href={route('about.index')}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20"
                                >
                                    <Info className="h-3.5 w-3.5" />
                                    {t('من نحن', 'About Us')}
                                </Link>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal variant="slide-end" delay={90} className="lg:col-span-7 space-y-3">
                            {faqs.map((item, idx) => {
                                const isOpen = openFaq === idx;
                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                                            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-start text-sm font-extrabold text-[var(--color-text)] hover:text-[var(--color-primary)] cursor-pointer"
                                        >
                                            <span>{pick(item.question_ar, item.question_en)}</span>
                                            <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--color-primary)] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                        </button>
                                        {isOpen && (
                                            <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-4 text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)]">
                                                {pick(item.answer_ar, item.answer_en)}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </ScrollReveal>
                    </section>
                )}

                {/* Branches CTA Strip */}
                {branchesCount > 0 && (
                    <ScrollReveal as="section" variant="scale-in" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] p-7 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/15">
                                <MapPin className="h-7 w-7" />
                            </div>
                            <div>
                                <h2 className="text-xl font-extrabold">{t('تفضل بزيارة أقرب فرع ومستودع استلام', 'Visit Our Nearest Branch & Pickup Center')}</h2>
                                <p className="mt-1 text-xs sm:text-sm opacity-90">
                                    {t(
                                        `لدينا ${branchesCount} فروع جاهزة لخدمتك — استعرض العناوين وأرقام التواصل والمواقع على الخريطة التفاعلية.`,
                                        `We have ${branchesCount} branches ready to serve you — view addresses, contact numbers, and interactive map locations.`
                                    )}
                                </p>
                            </div>
                        </div>
                        <Link
                            href={route('branches.index')}
                            className="shrink-0 inline-flex items-center gap-2 rounded-lg bg-[var(--color-surface)] px-5 py-3 text-xs font-extrabold text-[var(--color-text)] hover:opacity-95 transition-opacity"
                        >
                            {t('استعراض الفروع والخريطة', 'Explore Branches & Map')}
                            <ArrowIcon className="h-4 w-4" />
                        </Link>
                    </ScrollReveal>
                )}
                </div>
            </div>
        </StorefrontLayout>
    );
}
