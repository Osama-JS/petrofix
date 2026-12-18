import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Package, X, ZoomIn, ZoomOut } from 'lucide-react';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function ProductImageGallery({ images = [], productName = '' }) {
    const { isRtl, t } = useI18n();
    const [activeIndex, setActiveIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxZoomed, setLightboxZoomed] = useState(false);
    const [hoverZoom, setHoverZoom] = useState({ active: false, x: 50, y: 50 });

    const safeImages = Array.isArray(images) ? images : [];
    const total = safeImages.length;
    const current = safeImages[activeIndex] || safeImages[0] || null;

    const goNext = () => {
        if (total <= 1) return;
        setActiveIndex((prev) => (prev + 1) % total);
        setLightboxZoomed(false);
    };

    const goPrev = () => {
        if (total <= 1) return;
        setActiveIndex((prev) => (prev - 1 + total) % total);
        setLightboxZoomed(false);
    };

    useEffect(() => {
        if (!lightboxOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setLightboxOpen(false);
                setLightboxZoomed(false);
            } else if (e.key === 'ArrowRight') {
                isRtl ? goPrev() : goNext();
            } else if (e.key === 'ArrowLeft') {
                isRtl ? goNext() : goPrev();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lightboxOpen, total, isRtl]);

    const handleMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        setHoverZoom({ active: true, x, y });
    };

    if (!current) {
        return (
            <div className="aspect-square rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] flex flex-col items-center justify-center gap-2 text-[var(--color-text-muted)]">
                <Package className="h-16 w-16 opacity-35" />
                <span className="text-xs font-medium opacity-70">{t('لا توجد صور لهذا المنتج', 'No images available')}</span>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Main Interactive Stage with Hover Zoom */}
            <div
                className="group relative aspect-square rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] overflow-hidden cursor-zoom-in select-none"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHoverZoom((prev) => ({ ...prev, active: false }))}
                onClick={() => setLightboxOpen(true)}
            >
                <img
                    src={storageUrl(current.path)}
                    alt={current.alt_text || productName}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-200 ease-out"
                    style={
                        hoverZoom.active
                            ? {
                                  transform: 'scale(1.85)',
                                  transformOrigin: `${hoverZoom.x}% ${hoverZoom.y}%`,
                              }
                            : undefined
                    }
                />

                {/* Top Controls: Counter & Fullscreen Button */}
                <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
                    {total > 1 ? (
                        <span className="rounded-lg bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
                            {activeIndex + 1} / {total}
                        </span>
                    ) : <span />}

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setLightboxOpen(true);
                        }}
                        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-black/85 transition-colors cursor-pointer"
                        title={t('عرض بملء الشاشة', 'View Fullscreen')}
                    >
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t('تكبير', 'Zoom')}</span>
                    </button>
                </div>

                {/* Prev / Next Arrows */}
                {total > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                goPrev();
                            }}
                            className="absolute start-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/95 text-[var(--color-text)] shadow-sm hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                            aria-label={t('الصورة السابقة', 'Previous Image')}
                        >
                            {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                goNext();
                            }}
                            className="absolute end-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/95 text-[var(--color-text)] shadow-sm hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                            aria-label={t('الصورة التالية', 'Next Image')}
                        >
                            {isRtl ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                    </>
                )}
            </div>

            {/* Thumbnail Strip with Lazy Loading */}
            {total > 1 && (
                <div className="grid grid-cols-5 gap-2.5">
                    {safeImages.map((img, idx) => {
                        const active = idx === activeIndex;
                        return (
                            <button
                                key={img.id ?? idx}
                                type="button"
                                onClick={() => setActiveIndex(idx)}
                                className={`aspect-square rounded-lg border-2 overflow-hidden transition-all cursor-pointer ${
                                    active
                                        ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                                        : 'border-[var(--color-border)] opacity-80 hover:opacity-100'
                                }`}
                            >
                                <img
                                    src={storageUrl(img.path)}
                                    alt={img.alt_text || `${productName} ${idx + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Fullscreen Lightbox Viewer */}
            {lightboxOpen && (
                <div
                    className="fixed inset-0 z-50 flex flex-col bg-black/92 p-4"
                    role="dialog"
                    aria-modal="true"
                    onClick={() => {
                        setLightboxOpen(false);
                        setLightboxZoomed(false);
                    }}
                >
                    {/* Lightbox Header */}
                    <div className="flex items-center justify-between text-white pb-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold tabular-nums">
                                {activeIndex + 1} / {total}
                            </span>
                            <p className="truncate text-sm font-bold">{productName}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => setLightboxZoomed((z) => !z)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25 cursor-pointer"
                            >
                                {lightboxZoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                                <span className="hidden sm:inline">
                                    {lightboxZoomed ? t('تصغير', 'Zoom Out') : t('تكبير', 'Zoom In')}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setLightboxOpen(false);
                                    setLightboxZoomed(false);
                                }}
                                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                                aria-label={t('إغلاق', 'Close')}
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {/* Lightbox Main Image */}
                    <div
                        className="relative flex-1 flex items-center justify-center overflow-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={storageUrl(current.path)}
                            alt={current.alt_text || productName}
                            onClick={() => setLightboxZoomed((z) => !z)}
                            className={`rounded-xl object-contain transition-transform duration-200 ${
                                lightboxZoomed ? 'max-h-none w-auto scale-150 cursor-zoom-out' : 'max-h-[75vh] max-w-full cursor-zoom-in'
                            }`}
                        />

                        {total > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={goPrev}
                                    className="fixed start-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 cursor-pointer"
                                    aria-label={t('الصورة السابقة', 'Previous')}
                                >
                                    {isRtl ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
                                </button>
                                <button
                                    type="button"
                                    onClick={goNext}
                                    className="fixed end-4 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 cursor-pointer"
                                    aria-label={t('الصورة التالية', 'Next')}
                                >
                                    {isRtl ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                                </button>
                            </>
                        )}
                    </div>

                    {/* Lightbox Bottom Thumbnails */}
                    {total > 1 && (
                        <div className="pt-3 flex items-center justify-center gap-2 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
                            {safeImages.map((img, idx) => (
                                <button
                                    key={img.id ?? idx}
                                    type="button"
                                    onClick={() => {
                                        setActiveIndex(idx);
                                        setLightboxZoomed(false);
                                    }}
                                    className={`h-14 w-14 shrink-0 rounded-lg border-2 overflow-hidden cursor-pointer transition-all ${
                                        idx === activeIndex ? 'border-[var(--color-primary)] opacity-100' : 'border-white/25 opacity-55 hover:opacity-90'
                                    }`}
                                >
                                    <img
                                        src={storageUrl(img.path)}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
