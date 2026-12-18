import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, Quote, Star } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export default function TestimonialsCarousel({ testimonials = [] }) {
    const { t, isRtl } = useI18n();
    const [perView, setPerView] = useState(3);
    const [index, setIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [autoPlay, setAutoPlay] = useState(true);

    // Responsive cards-per-view (1 mobile, 2 tablet, 3 desktop)
    useEffect(() => {
        const updatePerView = () => {
            if (window.innerWidth < 768) {
                setPerView(1);
            } else if (window.innerWidth < 1024) {
                setPerView(2);
            } else {
                setPerView(3);
            }
        };
        updatePerView();
        window.addEventListener('resize', updatePerView);
        return () => window.removeEventListener('resize', updatePerView);
    }, []);

    const effectivePerView = Math.min(perView, Math.max(1, testimonials.length));
    const maxIndex = Math.max(0, testimonials.length - effectivePerView);

    useEffect(() => {
        if (index > maxIndex) {
            setIndex(0);
        }
    }, [index, maxIndex]);

    const goNext = useCallback(() => {
        if (maxIndex === 0) return;
        setIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, [maxIndex]);

    const goPrev = useCallback(() => {
        if (maxIndex === 0) return;
        setIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
    }, [maxIndex]);

    // Auto-play timer (pauses on hover/focus or when reduced motion is preferred)
    useEffect(() => {
        if (!autoPlay || isPaused || maxIndex === 0) return undefined;
        const prefersReduced =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) return undefined;

        const timer = setInterval(goNext, 4500);
        return () => clearInterval(timer);
    }, [autoPlay, isPaused, maxIndex, goNext]);

    const dots = useMemo(() => Array.from({ length: maxIndex + 1 }, (_, i) => i), [maxIndex]);

    if (testimonials.length === 0) return null;

    const slideWidthPercent = 100 / effectivePerView;
    const translatePercent = -(index * slideWidthPercent);

    return (
        <div
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
        >
            {/* Header + Controls */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--color-border)] pb-5">
                <div>
                    <span className="inline-block rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-3 py-1 text-xs font-bold text-[var(--color-primary)] mb-2">
                        {t('ثقة ملاك السيارات', 'Trusted by Drivers')}
                    </span>
                    <h2 className="text-2xl font-extrabold text-[var(--color-text)]">
                        {t('آراء وتقييمات العملاء', 'Customer Reviews & Ratings')}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        {t('تجارب حقيقية لعملاء وثقوا بجودة زيوتنا وسرعة توصيلنا', 'Real experiences from drivers who trust our authentic oils and fast delivery')}
                    </p>
                </div>

                {maxIndex > 0 && (
                    <div className="flex items-center gap-2 self-start sm:self-end shrink-0">
                        <button
                            type="button"
                            onClick={() => setAutoPlay((v) => !v)}
                            aria-label={autoPlay ? t('إيقاف الحركة التلقائية', 'Pause Auto-Play') : t('تشغيل الحركة التلقائية', 'Resume Auto-Play')}
                            title={autoPlay ? t('إيقاف تلقائي', 'Pause') : t('تشغيل تلقائي', 'Auto-Play')}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                        >
                            {autoPlay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </button>
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label={t('السابق', 'Previous')}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors cursor-pointer"
                        >
                            {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label={t('التالي', 'Next')}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors cursor-pointer"
                        >
                            {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                    </div>
                )}
            </div>

            {/* Smooth Sliding Viewport */}
            <div className="overflow-hidden -mx-2.5" dir="ltr">
                <div
                    className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `translate3d(${translatePercent}%, 0, 0)` }}
                >
                    {testimonials.map((rev) => (
                        <div
                            key={rev.id}
                            style={{ flex: `0 0 ${slideWidthPercent}%`, maxWidth: `${slideWidthPercent}%` }}
                            className="px-2.5"
                            dir={isRtl ? 'rtl' : 'ltr'}
                        >
                            <div className="h-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-6 flex flex-col justify-between gap-4 hover:border-[var(--color-primary)] transition-colors">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                        <div className="flex items-center gap-1">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star
                                                    key={star}
                                                    className={`h-4 w-4 ${star <= rev.rating ? 'fill-[var(--color-accent)] text-[var(--color-accent)]' : 'text-[var(--color-border)]'}`}
                                                />
                                            ))}
                                        </div>
                                        <Quote className="h-5 w-5 text-[var(--color-primary)] opacity-30 shrink-0" />
                                    </div>
                                    {rev.title && <p className="text-sm font-bold text-[var(--color-text)] mb-1.5">{rev.title}</p>}
                                    <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">"{rev.comment}"</p>
                                </div>

                                <div className="border-t border-[var(--color-border)] pt-3 flex items-center justify-between gap-2 text-xs">
                                    <div className="min-w-0">
                                        <p className="font-bold text-[var(--color-text)] truncate">{rev.user?.name}</p>
                                        {rev.product && (
                                            <Link href={route('products.show', rev.product.slug)} className="block truncate text-[11px] text-[var(--color-primary)] hover:underline">
                                                {rev.product.name}
                                            </Link>
                                        )}
                                    </div>
                                    {rev.is_verified_purchase && (
                                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[var(--color-success)]">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            {t('مشتري موثق', 'Verified Buyer')}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Pagination Dots */}
            {maxIndex > 0 && (
                <div className="mt-6 flex items-center justify-center gap-2">
                    {dots.map((dotIdx) => (
                        <button
                            key={dotIdx}
                            type="button"
                            onClick={() => setIndex(dotIdx)}
                            aria-label={t(`الانتقال للشريحة ${dotIdx + 1}`, `Go to slide ${dotIdx + 1}`)}
                            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                                dotIdx === index
                                    ? 'w-7 bg-[var(--color-primary)]'
                                    : 'w-2 bg-[var(--color-border)] hover:bg-[var(--color-text-muted)]'
                            }`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
