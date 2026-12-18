import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { storageUrl } from '@/lib/url';

const FADE_OUT_MS = 140;

export default function PageTransitionLoader({ initialProps = {} }) {
    const [brand, setBrand] = useState(() => ({
        logo: initialProps?.storeSettings?.store_logo || null,
        name: initialProps?.storeSettings?.store_name || 'بتروفكس | Petrofix',
        locale: initialProps?.locale === 'en' ? 'en' : 'ar',
    }));

    const [visible, setVisible] = useState(false);
    const [exiting, setExiting] = useState(false);

    const visibleRef = useRef(false);
    const activeVisitsRef = useRef(0);
    const fadeTimerRef = useRef(null);
    const rafRef = useRef(null);

    const clearPendingExit = () => {
        if (fadeTimerRef.current) {
            clearTimeout(fadeTimerRef.current);
            fadeTimerRef.current = null;
        }
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
    };

    const startLoader = () => {
        clearPendingExit();
        visibleRef.current = true;
        setExiting(false);
        setVisible(true);
    };

    const finishLoaderImmediately = () => {
        if (!visibleRef.current) return;
        clearPendingExit();

        // Wait two animation frames so React paints the loader & new page cleanly, then fade out immediately (zero artificial timer)
        rafRef.current = requestAnimationFrame(() => {
            rafRef.current = requestAnimationFrame(() => {
                setExiting(true);
                fadeTimerRef.current = setTimeout(() => {
                    visibleRef.current = false;
                    setVisible(false);
                    setExiting(false);
                }, FADE_OUT_MS);
            });
        });
    };

    useEffect(() => {
        const shouldTrackVisit = (visit) => {
            if (!visit) return true;
            if (visit.prefetch) return false;
            const method = String(visit.method || 'get').toLowerCase();
            if (method !== 'get' && visit.preserveState) {
                return false;
            }
            return true;
        };

        const unbindStart = router.on('start', (event) => {
            const visit = event?.detail?.visit;
            if (!shouldTrackVisit(visit)) return;

            activeVisitsRef.current += 1;
            startLoader();
        });

        const handleEnd = (event) => {
            const visit = event?.detail?.visit;
            if (visit && !shouldTrackVisit(visit)) return;

            activeVisitsRef.current = Math.max(0, activeVisitsRef.current - 1);
            if (activeVisitsRef.current === 0) {
                finishLoaderImmediately();
            }
        };

        const forceEnd = () => {
            activeVisitsRef.current = 0;
            finishLoaderImmediately();
        };

        const unbindFinish = router.on('finish', handleEnd);
        const unbindError = router.on('error', forceEnd);
        const unbindInvalid = router.on('invalid', forceEnd);
        const unbindException = router.on('exception', forceEnd);

        const unbindNavigate = router.on('navigate', (event) => {
            const props = event?.detail?.page?.props;
            if (!props) return;
            setBrand({
                logo: props?.storeSettings?.store_logo || null,
                name: props?.storeSettings?.store_name || 'بتروفكس | Petrofix',
                locale: props?.locale === 'en' ? 'en' : 'ar',
            });
        });

        return () => {
            clearPendingExit();
            unbindStart();
            unbindFinish();
            unbindError();
            unbindInvalid();
            unbindException();
            unbindNavigate();
        };
    }, []);

    if (!visible) return null;

    const logoSrc = brand.logo ? storageUrl(brand.logo) : null;
    const isEn = brand.locale === 'en';

    // 12 precision tachometer / oil-gauge dial ticks around the center
    const gaugeTicks = Array.from({ length: 12 }, (_, i) => i * 30);

    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            aria-label={isEn ? 'Loading page' : 'جاري تحميل الصفحة'}
            className={`fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--color-bg)]/80 backdrop-blur-sm transition-opacity duration-150 ${
                exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
        >
            {/* Top Solid Progress Bar */}
            <div className="fixed inset-x-0 top-0 h-[3px] overflow-hidden bg-[var(--color-border)]/70">
                <div className="page-loader-top-bar h-full w-2/5 bg-[var(--color-primary)]" />
            </div>

            {/* Automotive Oil-Gauge & Mechanical Gear Loader Card (Zero Gradients) */}
            <div
                className={`relative flex flex-col items-center gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-9 py-7 shadow-2xl transition-all duration-150 ${
                    exiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
                }`}
            >
                {/* Top Solid Accent Strip */}
                <div className="absolute inset-x-6 top-0 h-1 rounded-b-full bg-[var(--color-primary)]" aria-hidden="true" />

                {/* Mechanical Gear + Tachometer Gauge + Brand Logo */}
                <div className="relative flex h-28 w-28 items-center justify-center">
                    {/* Expanding Solid Pulse Halo */}
                    <span
                        aria-hidden="true"
                        className="page-loader-halo absolute inset-1 rounded-full border-2 border-[var(--color-accent)]/35"
                    />

                    {/* Precision Tachometer / Oil-Pressure Dial SVG */}
                    <svg
                        viewBox="0 0 120 120"
                        className="absolute inset-0 h-full w-full"
                        aria-hidden="true"
                    >
                        {/* Outer Gauge Ring */}
                        <circle
                            cx="60"
                            cy="60"
                            r="55"
                            fill="none"
                            stroke="var(--color-border)"
                            strokeWidth="2"
                        />

                        {/* 12 Precision Gauge Tick Marks */}
                        {gaugeTicks.map((deg, idx) => (
                            <line
                                key={deg}
                                x1="60"
                                y1="7"
                                x2="60"
                                y2={idx % 3 === 0 ? '14' : '11'}
                                stroke={idx % 3 === 0 ? 'var(--color-accent)' : 'var(--color-border)'}
                                strokeWidth={idx % 3 === 0 ? '2.5' : '1.5'}
                                strokeLinecap="round"
                                transform={`rotate(${deg} 60 60)`}
                            />
                        ))}
                    </svg>

                    {/* Fast Spinning Primary RPM Sweep Arc */}
                    <svg
                        viewBox="0 0 120 120"
                        className="page-loader-spin absolute inset-0 h-full w-full"
                        aria-hidden="true"
                    >
                        <circle
                            cx="60"
                            cy="60"
                            r="50"
                            fill="none"
                            stroke="var(--color-primary)"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeDasharray="92 225"
                        />
                    </svg>

                    {/* Center Store Logo with Smooth Breathing Animation */}
                    <div className="page-loader-logo relative z-10 flex h-16 w-16 items-center justify-center">
                        {logoSrc ? (
                            <img
                                src={logoSrc}
                                alt={brand.name}
                                className="h-full w-full object-contain select-none"
                                draggable={false}
                            />
                        ) : (
                            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)] text-lg font-extrabold">
                                {brand.name.slice(0, 1)}
                            </span>
                        )}
                    </div>
                </div>

                {/* Brand Name + Motor-Oil Drop Pulse & Status */}
                <div className="flex flex-col items-center gap-2 text-center">
                    <p className="text-sm font-extrabold tracking-tight text-[var(--color-text)]">
                        {brand.name}
                    </p>

                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)]">
                        {/* Golden Oil Drop Micro-Icon */}
                        <svg
                            viewBox="0 0 24 24"
                            className="page-loader-drop h-3.5 w-3.5 shrink-0 fill-[var(--color-accent)]"
                            aria-hidden="true"
                        >
                            <path d="M12 2.2C9.6 5.8 6 10.1 6 14a6 6 0 1 0 12 0c0-3.9-3.6-8.2-6-11.8z" />
                        </svg>
                        <span>{isEn ? 'Loading...' : 'جاري التحميل...'}</span>
                    </div>

                    {/* Segmented RPM / Oil-Flow Solid Indicator */}
                    <div className="mt-0.5 flex items-center gap-1" aria-hidden="true">
                        <span className="page-loader-rpm-bar h-1.5 w-4 rounded-full bg-[var(--color-primary)]" />
                        <span
                            className="page-loader-rpm-bar h-1.5 w-4 rounded-full bg-[var(--color-primary)]"
                            style={{ animationDelay: '120ms' }}
                        />
                        <span
                            className="page-loader-rpm-bar h-1.5 w-4 rounded-full bg-[var(--color-accent)]"
                            style={{ animationDelay: '240ms' }}
                        />
                        <span
                            className="page-loader-rpm-bar h-1.5 w-4 rounded-full bg-[var(--color-accent)]"
                            style={{ animationDelay: '360ms' }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
