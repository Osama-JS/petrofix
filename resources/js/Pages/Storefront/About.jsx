import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft, ArrowRight, FolderTree, MapPin, Package, Sparkles, Store
} from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import CategoryCard from '@/Components/Storefront/CategoryCard';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import SeoHead from '@/Components/SEO/SeoHead';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function AboutPage({ aboutHeader = {}, sections = [], categories = [], highlights = {} }) {
    const { storeSettings } = usePage().props;
    const { isEn, isRtl, t } = useI18n();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

    const heroTitle = isEn
        ? (aboutHeader.title_en || aboutHeader.title_ar || 'About Us')
        : (aboutHeader.title_ar || 'من نحن');
    const heroSubtitle = isEn
        ? (aboutHeader.subtitle_en || aboutHeader.subtitle_ar || '')
        : (aboutHeader.subtitle_ar || '');
    const categoriesTitle = isEn
        ? (aboutHeader.categories_title_en || aboutHeader.categories_title_ar || 'Our Store Categories')
        : (aboutHeader.categories_title_ar || 'أقسام المتجر');

    return (
        <StorefrontLayout>
            <SeoHead title={heroTitle} description={heroSubtitle} />

            {/* Solid-Color Editorial Hero Banner */}
            <section className="border-b border-[var(--color-border)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
                    <div className="max-w-3xl space-y-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-[var(--color-primary-foreground)]">
                            <Sparkles className="h-3.5 w-3.5" />
                            {storeSettings?.store_name || 'Store-S'}
                        </span>
                        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                            {heroTitle}
                        </h1>
                        {heroSubtitle && (
                            <p className="text-sm sm:text-base opacity-85 leading-relaxed">
                                {heroSubtitle}
                            </p>
                        )}
                    </div>

                    {/* Store Highlights Strip */}
                    <div className="mt-10 grid grid-cols-3 gap-3 sm:max-w-lg sm:gap-4">
                        <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3.5">
                            <p className="text-xl sm:text-2xl font-extrabold tabular-nums">
                                {Number(highlights.products_count || 0).toLocaleString('en-US')}+
                            </p>
                            <p className="mt-0.5 text-[11px] opacity-75">{t('منتج متاح', 'Products')}</p>
                        </div>
                        <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3.5">
                            <p className="text-xl sm:text-2xl font-extrabold tabular-nums">
                                {Number(highlights.categories_count || 0).toLocaleString('en-US')}
                            </p>
                            <p className="mt-0.5 text-[11px] opacity-75">{t('قسم متخصص', 'Categories')}</p>
                        </div>
                        <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3.5">
                            <p className="text-xl sm:text-2xl font-extrabold tabular-nums">
                                {Number(highlights.branches_count || 0).toLocaleString('en-US')}
                            </p>
                            <p className="mt-0.5 text-[11px] opacity-75">{t('فرع لخدمتك', 'Branches')}</p>
                        </div>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
                {/* Dynamic Admin-Managed Sections */}
                {sections.length > 0 && (
                    <div className="space-y-10">
                        {sections.map((sec) => {
                            const title = isEn ? (sec.title_en || sec.title_ar) : sec.title_ar;
                            const subtitle = isEn ? (sec.subtitle_en || sec.subtitle_ar) : sec.subtitle_ar;
                            const content = isEn ? (sec.content_en || sec.content_ar) : sec.content_ar;
                            const hasImage = Boolean(sec.image_path);
                            const isTopImage = hasImage && sec.image_position === 'top';
                            const isStartImage = hasImage && sec.image_position === 'start';

                            if (isTopImage) {
                                return (
                                    <ScrollReveal
                                        as="article"
                                        variant="fade-up"
                                        key={sec.id}
                                        className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                                    >
                                        <div className="aspect-[21/9] w-full bg-[var(--color-bg)] overflow-hidden border-b border-[var(--color-border)]">
                                            <img
                                                src={storageUrl(sec.image_path)}
                                                alt={title}
                                                loading="lazy"
                                                decoding="async"
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <div className="p-6 sm:p-10 space-y-3">
                                            {subtitle && (
                                                <span className="inline-block rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
                                                    {subtitle}
                                                </span>
                                            )}
                                            <h2 className="text-2xl font-extrabold text-[var(--color-text)]">{title}</h2>
                                            <p className="text-sm sm:text-base leading-8 text-[var(--color-text-muted)] whitespace-pre-line">
                                                {content}
                                            </p>
                                        </div>
                                    </ScrollReveal>
                                );
                            }

                            return (
                                <ScrollReveal
                                    as="article"
                                    variant="fade-up"
                                    key={sec.id}
                                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10"
                                >
                                    <div className={hasImage ? 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12' : 'max-w-4xl'}>
                                        <div className={`${hasImage ? 'lg:col-span-7' : ''} ${isStartImage ? 'lg:order-2' : ''} space-y-3`}>
                                            {subtitle && (
                                                <span className="inline-block rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-3 py-1 text-xs font-bold text-[var(--color-primary)]">
                                                    {subtitle}
                                                </span>
                                            )}
                                            <h2 className="text-2xl font-extrabold text-[var(--color-text)]">{title}</h2>
                                            <p className="text-sm sm:text-base leading-8 text-[var(--color-text-muted)] whitespace-pre-line">
                                                {content}
                                            </p>
                                        </div>

                                        {hasImage && (
                                            <div className={`lg:col-span-5 ${isStartImage ? 'lg:order-1' : ''}`}>
                                                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                                                    <img
                                                        src={storageUrl(sec.image_path)}
                                                        alt={title}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </ScrollReveal>
                            );
                        })}
                    </div>
                )}

                {/* Store Categories Showcase */}
                {aboutHeader.show_categories && categories.length > 0 && (
                    <ScrollReveal as="section" variant="fade-up" className="space-y-6">
                        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                            <div>
                                <span className="inline-block rounded bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-primary)] mb-1.5">
                                    {t('تشكيلة متكاملة', 'Explore Our Catalog')}
                                </span>
                                <h2 className="text-2xl font-extrabold text-[var(--color-text)]">{categoriesTitle}</h2>
                            </div>
                            <Link
                                href={route('products.index')}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:underline"
                            >
                                {t('تصفح جميع المنتجات', 'Browse All Products')}
                                <ArrowIcon className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        <div className="flex flex-wrap items-stretch justify-center gap-4">
                            {categories.map((cat, idx) => (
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

                {/* Bottom Storefront CTA */}
                <ScrollReveal as="section" variant="scale-in" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] p-7 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/15">
                            <Store className="h-7 w-7" />
                        </div>
                        <div>
                            <h2 className="text-xl font-extrabold">{t('جاهز لاكتشاف منتجاتنا؟', 'Ready to Explore Our Products?')}</h2>
                            <p className="mt-1 text-xs sm:text-sm opacity-90">
                                {t('تصفح أحدث العروض والمنتجات الأصلية أو تفضل بزيارة أحد فروعنا.', 'Browse our latest deals and authentic products or visit one of our branches.')}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <Link
                            href={route('products.index')}
                            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-surface)] px-5 py-3 text-xs font-extrabold text-[var(--color-text)] hover:opacity-95 transition-opacity"
                        >
                            <Package className="h-4 w-4 text-[var(--color-primary)]" />
                            {t('تسوق الآن', 'Shop Now')}
                        </Link>
                        <Link
                            href={route('branches.index')}
                            className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 py-3 text-xs font-extrabold text-white hover:bg-white/20 transition-colors"
                        >
                            <MapPin className="h-4 w-4" />
                            {t('فروعنا', 'Our Branches')}
                        </Link>
                    </div>
                </ScrollReveal>
            </div>
        </StorefrontLayout>
    );
}
