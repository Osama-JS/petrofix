import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    AlertTriangle, Calendar, Car, Check, ChevronLeft, ChevronRight,
    Droplets, Gauge, GitBranch, Loader2, MessageCircle, MoveHorizontal,
    PackageCheck, RotateCcw, Search, Send, ShieldCheck, ShoppingCart, Sparkles, X
} from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import SeoHead from '@/Components/SEO/SeoHead';
import { Price } from '@/Components/UI/CurrencySymbol';
import { storageUrl } from '@/lib/url';
import { setCartState } from '@/lib/cartStore';
import { animateFlyToCart } from '@/lib/flyToCart';
import { useI18n } from '@/lib/i18n';

const BRAND_ICON_SLUGS = {
    toyota: 'toyota/EB0A1E',
    hyundai: 'hyundai/002C5F',
    ford: 'ford/003478',
    nissan: 'nissan/C3002F',
    honda: 'honda/CC0000',
    kia: 'kia/05141F',
    chevrolet: 'chevrolet/D1A03E',
    lexus: 'lexus/18181B',
    mazda: 'mazda/18181B',
    mitsubishi: 'mitsubishi/E60012',
    mercedes: 'mercedes/18181B',
    bmw: 'bmw/0066B1',
    audi: 'audi/18181B',
    volkswagen: 'volkswagen/001E50',
    jeep: 'jeep/18181B',
    dodge: 'dodge/D50000',
    gmc: 'gmc/CC0000',
    cadillac: 'cadillac/18181B',
    infiniti: 'infiniti/18181B',
    subaru: 'subaru/013C74',
    suzuki: 'suzuki/E30613',
    peugeot: 'peugeot/18181B',
    renault: 'renault/18181B',
    porsche: 'porsche/B12B28',
    landrover: 'landrover/005A2B',
    volvo: 'volvo/18181B',
    tesla: 'tesla/CC0000',
    mg: 'mg/C8102E',
    changan: 'changan/004C97',
    geely: 'geely/0033A0',
    isuzu: 'isuzu/CC0000',
    genesis: 'genesis/18181B',
    ram: 'ram/18181B',
    chrysler: 'chrysler/18181B',
    lincoln: 'lincoln/18181B',
    jaguar: 'jaguar/18181B',
    mini: 'mini/18181B',
    fiat: 'fiat/94171C',
    alfaromeo: 'alfaromeo/981E32',
    skoda: 'skoda/4BA82E',
    haval: 'greatwall/18181B',
    chery: 'chery/B22222',
    byd: 'byd/C8102E',
};

function easeInOutSine(t) {
    return -(Math.cos(Math.PI * t) - 1) / 2;
}

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let activeWindowScrollRaf = null;
let activeWindowScrollCleanup = null;

/**
 * Calm, human-hand vertical glide using requestAnimationFrame + easeInOutSine.
 * Explicitly uses behavior: 'instant' per frame so CSS `html { scroll-behavior: smooth }`
 * never fights or stutters the animation.
 */
function glideWindowTo(element, block = 'center') {
    if (!element || typeof window === 'undefined') return;

    if (activeWindowScrollRaf) {
        cancelAnimationFrame(activeWindowScrollRaf);
        activeWindowScrollRaf = null;
    }
    if (activeWindowScrollCleanup) {
        activeWindowScrollCleanup();
        activeWindowScrollCleanup = null;
    }

    const rect = element.getBoundingClientRect();
    const startY = window.scrollY || window.pageYOffset || 0;
    const elTop = rect.top + startY;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    let targetY;
    if (block === 'start') {
        targetY = elTop - 96;
    } else {
        targetY = elTop - Math.max(88, (window.innerHeight - Math.min(rect.height, window.innerHeight * 0.65)) / 2);
    }
    targetY = Math.max(0, Math.min(maxY, targetY));

    const diff = targetY - startY;
    if (Math.abs(diff) < 16) return;

    if (prefersReducedMotion()) {
        window.scrollTo({ top: targetY, behavior: 'instant' });
        return;
    }

    const duration = Math.min(1050, Math.max(650, Math.abs(diff) * 1.35));
    const startTime = performance.now();

    const stop = () => {
        if (activeWindowScrollRaf) {
            cancelAnimationFrame(activeWindowScrollRaf);
            activeWindowScrollRaf = null;
        }
        if (activeWindowScrollCleanup) {
            activeWindowScrollCleanup();
            activeWindowScrollCleanup = null;
        }
    };

    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    activeWindowScrollCleanup = () => {
        window.removeEventListener('wheel', stop);
        window.removeEventListener('touchstart', stop);
    };

    const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        window.scrollTo({
            top: startY + diff * easeInOutSine(progress),
            behavior: 'instant',
        });
        if (progress < 1) {
            activeWindowScrollRaf = requestAnimationFrame(step);
        } else {
            stop();
        }
    };

    activeWindowScrollRaf = requestAnimationFrame(step);
}

/**
 * Calm, human-hand horizontal glide inside a branch rail (RTL & LTR safe, 60fps locked).
 */
function glideContainerToCenter(container, targetEl, rafRef) {
    if (!container || !targetEl) return;
    if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
    }

    const containerRect = container.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const deltaX = (targetRect.left + targetRect.width / 2) - (containerRect.left + containerRect.width / 2);
    if (Math.abs(deltaX) < 10) return;

    const startLeft = container.scrollLeft;

    if (prefersReducedMotion()) {
        container.scrollTo({ left: startLeft + deltaX, behavior: 'instant' });
        return;
    }

    const duration = Math.min(820, Math.max(520, Math.abs(deltaX) * 1.1));
    const startTime = performance.now();

    const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        container.scrollTo({
            left: startLeft + deltaX * easeInOutSine(progress),
            behavior: 'instant',
        });
        if (progress < 1) {
            rafRef.current = requestAnimationFrame(step);
        } else {
            rafRef.current = null;
        }
    };

    rafRef.current = requestAnimationFrame(step);
}

function resolveMakeLogo(make) {
    if (make?.logo) return storageUrl(make.logo);
    const key = String(make?.slug || make?.name_en || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (BRAND_ICON_SLUGS[key]) {
        return `https://cdn.simpleicons.org/${BRAND_ICON_SLUGS[key]}`;
    }
    return null;
}

/**
 * Animated vertical tree trunk connecting parent level to child branch rail.
 * Strictly solid theme colors (zero gradients).
 */
function TreeTrunk({ label, stepNumber, active = true }) {
    return (
        <div className="tree-trunk-grow flex flex-col items-center select-none" aria-hidden="true">
            <div className={`h-4 sm:h-6 w-[2.5px] ${active ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`} />
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-surface)] px-3 sm:px-3.5 py-1 shadow-xs">
                {stepNumber && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-primary)] text-[10px] font-extrabold text-[var(--color-primary-foreground)] tabular-nums">
                        {stepNumber}
                    </span>
                )}
                <span className="text-[11px] font-extrabold text-[var(--color-primary)] whitespace-nowrap">{label}</span>
            </div>
            <div className={`h-4 sm:h-5 w-[2.5px] ${active ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`} />
        </div>
    );
}

/**
 * Responsive continuous horizontal tree branch rail with invisible scrollbar
 * and smooth click-and-drag panning on desktop + native touch swipe on mobile.
 */
function TreeBranchRow({ items, renderNode, dragHint }) {
    const count = items.length;
    const scrollRef = useRef(null);
    const horizontalRafRef = useRef(null);
    const dragState = useRef({
        isDown: false,
        startX: 0,
        scrollLeft: 0,
        moved: false,
    });
    const [dragging, setDragging] = useState(false);
    const [canPan, setCanPan] = useState(false);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        const checkOverflow = () => {
            setCanPan(el.scrollWidth > el.clientWidth + 6);
        };
        checkOverflow();
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkOverflow) : null;
        ro?.observe(el);
        window.addEventListener('resize', checkOverflow);
        return () => {
            ro?.disconnect();
            window.removeEventListener('resize', checkOverflow);
        };
    }, [count]);

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        const selectedEl = el.querySelector('[data-tree-selected="true"]');
        if (selectedEl) {
            glideContainerToCenter(el, selectedEl, horizontalRafRef);
        }
        return () => {
            if (horizontalRafRef.current) {
                cancelAnimationFrame(horizontalRafRef.current);
            }
        };
    }, [items.find((i) => i.selected)?.key]);

    const onMouseDown = (e) => {
        const el = scrollRef.current;
        if (!el || el.scrollWidth <= el.clientWidth + 4) return;
        if (horizontalRafRef.current) {
            cancelAnimationFrame(horizontalRafRef.current);
            horizontalRafRef.current = null;
        }
        dragState.current = {
            isDown: true,
            startX: e.pageX,
            scrollLeft: el.scrollLeft,
            moved: false,
        };
        setDragging(true);
    };

    const onMouseMove = (e) => {
        const state = dragState.current;
        const el = scrollRef.current;
        if (!state.isDown || !el) return;
        const dx = e.pageX - state.startX;
        if (Math.abs(dx) > 6) {
            state.moved = true;
            e.preventDefault();
            el.scrollLeft = state.scrollLeft - dx * 1.15;
        }
    };

    const stopDragging = () => {
        if (!dragState.current.isDown) return;
        dragState.current.isDown = false;
        setDragging(false);
        if (dragState.current.moved) {
            setTimeout(() => {
                dragState.current.moved = false;
            }, 60);
        }
    };

    const onClickCapture = (e) => {
        if (dragState.current.moved) {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    return (
        <div className="w-full flex flex-col items-center">
            <div
                ref={scrollRef}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={stopDragging}
                onMouseLeave={stopDragging}
                onClickCapture={onClickCapture}
                className={`w-full overflow-x-auto tree-scroll pb-1 select-none ${
                    canPan ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
                }`}
            >
                <div className="mx-auto flex w-max min-w-full justify-center px-2 sm:px-4">
                    <div className="inline-flex flex-nowrap items-start">
                        {items.map((item, idx) => {
                            const isFirst = idx === 0;
                            const isLast = idx === count - 1;
                            const isOnly = count === 1;

                            return (
                                <div
                                    key={item.key}
                                    data-tree-selected={item.selected ? 'true' : undefined}
                                    className="relative flex shrink-0 flex-col items-center px-1.5 sm:px-2.5 pt-5 pb-1.5"
                                >
                                    {/* Continuous Horizontal Branch Rail (works in both RTL & LTR on ALL screen sizes) */}
                                    {!isOnly && (
                                        <>
                                            {!isFirst && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute top-0 start-0 w-1/2 h-[2.5px] bg-[var(--color-primary)]/45"
                                                />
                                            )}
                                            {!isLast && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute top-0 end-0 w-1/2 h-[2.5px] bg-[var(--color-primary)]/45"
                                                />
                                            )}
                                        </>
                                    )}

                                    {/* Vertical drop stem into top center of node */}
                                    <span
                                        aria-hidden="true"
                                        className={`absolute top-0 left-1/2 -translate-x-1/2 h-5 w-[2.5px] transition-colors ${
                                            item.selected ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-primary)]/40'
                                        }`}
                                    />

                                    {/* Top junction dot */}
                                    <span
                                        aria-hidden="true"
                                        className={`absolute top-[16px] left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-surface)] transition-transform ${
                                            item.selected
                                                ? 'bg-[var(--color-primary)] scale-110'
                                                : 'bg-[var(--color-border)]'
                                        }`}
                                    />

                                    {renderNode(item)}

                                    {/* Active node bottom flow anchor dot */}
                                    {item.selected && (
                                        <span
                                            aria-hidden="true"
                                            className="mt-1.5 h-2 w-2 rounded-full bg-[var(--color-primary)]"
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {canPan && dragHint && (
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-bg)] border border-[var(--color-border)] px-3 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)] select-none">
                    <MoveHorizontal className="h-3 w-3 text-[var(--color-primary)]" />
                    <span>{dragHint}</span>
                </p>
            )}
        </div>
    );
}

export default function VehicleFinder({ makes = [] }) {
    const { storeSettings } = usePage().props;
    const { t, isRtl } = useI18n();
    const pick = (ar, en) => (isRtl ? (ar || en || '') : (en || ar || ''));
    const PathChevron = isRtl ? ChevronLeft : ChevronRight;

    const [makeSearch, setMakeSearch] = useState('');
    const [selectedMakeId, setSelectedMakeId] = useState('');
    const [selectedModelId, setSelectedModelId] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [years, setYears] = useState([]);
    const [loadingYears, setLoadingYears] = useState(false);

    const [fitments, setFitments] = useState([]);
    const [requiresEngineSelection, setRequiresEngineSelection] = useState(false);
    const [selectedFitmentId, setSelectedFitmentId] = useState(null);
    const [loadingFitments, setLoadingFitments] = useState(false);
    const [addingBundle, setAddingBundle] = useState(false);

    // Smart Quick-Describe Floating Assistant state
    const [describeOpen, setDescribeOpen] = useState(false);
    const [describeText, setDescribeText] = useState('');
    const [parsingDesc, setParsingDesc] = useState(false);
    const [autoStepping, setAutoStepping] = useState(false);
    const pendingAutoRef = useRef(null);
    const autoTimersRef = useRef([]);

    const clearAutoTimers = () => {
        autoTimersRef.current.forEach((id) => clearTimeout(id));
        autoTimersRef.current = [];
    };

    const scheduleAuto = (fn, delayMs) => {
        const id = setTimeout(fn, delayMs);
        autoTimersRef.current.push(id);
    };

    const modelsSectionRef = useRef(null);
    const yearsSectionRef = useRef(null);
    const enginesSectionRef = useRef(null);
    const bundleRef = useRef(null);

    const smoothScrollTo = (ref, block = 'center') => {
        requestAnimationFrame(() => {
            setTimeout(() => {
                if (ref?.current) {
                    glideWindowTo(ref.current, block);
                }
            }, 130);
        });
    };

    const filteredMakes = useMemo(() => {
        const q = makeSearch.trim().toLowerCase();
        if (!q) return makes;
        return makes.filter(
            (m) =>
                (m.name_ar || '').toLowerCase().includes(q) ||
                (m.name_en || '').toLowerCase().includes(q)
        );
    }, [makes, makeSearch]);

    const selectedMake = useMemo(
        () => makes.find((m) => String(m.id) === String(selectedMakeId)) || null,
        [makes, selectedMakeId]
    );

    const availableModels = useMemo(() => selectedMake?.models || [], [selectedMake]);

    const selectedModel = useMemo(
        () => availableModels.find((m) => String(m.id) === String(selectedModelId)) || null,
        [availableModels, selectedModelId]
    );

    useEffect(() => {
        if (selectedMakeId) {
            smoothScrollTo(modelsSectionRef, 'center');
        }
    }, [selectedMakeId]);

    useEffect(() => {
        setSelectedYear('');
        setYears([]);
        setFitments([]);
        setSelectedFitmentId(null);
        setRequiresEngineSelection(false);

        if (!selectedModelId) return;

        setLoadingYears(true);
        axios
            .get(route('vehicles.years'), { params: { model_id: selectedModelId } })
            .then((res) => {
                const loadedYears = res.data?.years || [];
                setYears(loadedYears);
                smoothScrollTo(yearsSectionRef, 'center');

                const pending = pendingAutoRef.current;
                if (pending && String(pending.modelId) === String(selectedModelId)) {
                    if (pending.year && loadedYears.map(String).includes(String(pending.year))) {
                        scheduleAuto(() => {
                            setSelectedYear(String(pending.year));
                        }, 920);
                    } else {
                        setAutoStepping(false);
                        toast.info(pending.message);
                        pendingAutoRef.current = null;
                    }
                }
            })
            .catch(() => {
                setYears([]);
                if (pendingAutoRef.current) {
                    setAutoStepping(false);
                    pendingAutoRef.current = null;
                }
            })
            .finally(() => setLoadingYears(false));
    }, [selectedModelId]);

    useEffect(() => {
        setFitments([]);
        setSelectedFitmentId(null);
        setRequiresEngineSelection(false);

        if (!selectedModelId || !selectedYear) return;

        setLoadingFitments(true);
        axios
            .get(route('vehicles.fitments'), { params: { model_id: selectedModelId, year: selectedYear } })
            .then((res) => {
                const list = res.data?.fitments || [];
                setFitments(list);
                setRequiresEngineSelection(Boolean(res.data?.requires_engine_selection));

                const pending = pendingAutoRef.current;
                if (pending && String(pending.year) === String(selectedYear)) {
                    if (pending.fitmentId && list.some((f) => Number(f.id) === Number(pending.fitmentId))) {
                        if (list.length > 1) {
                            smoothScrollTo(enginesSectionRef, 'center');
                        }
                        scheduleAuto(() => {
                            setSelectedFitmentId(Number(pending.fitmentId));
                            setAutoStepping(false);
                            toast.success(pending.message);
                            pendingAutoRef.current = null;
                        }, list.length > 1 ? 920 : 620);
                        return;
                    }
                    if (list.length === 1) {
                        scheduleAuto(() => {
                            setSelectedFitmentId(list[0].id);
                            setAutoStepping(false);
                            toast.success(pending.message);
                            pendingAutoRef.current = null;
                        }, 620);
                        return;
                    }
                    // Multiple engines and description didn't specify which -> stop cleanly at Year branch!
                    setSelectedFitmentId(null);
                    setAutoStepping(false);
                    toast.info(pending.message);
                    pendingAutoRef.current = null;
                    smoothScrollTo(enginesSectionRef, 'center');
                    return;
                }

                if (list.length === 1) {
                    setSelectedFitmentId(list[0].id);
                } else {
                    setSelectedFitmentId(null);
                    smoothScrollTo(enginesSectionRef, 'center');
                }
            })
            .catch(() => {
                setFitments([]);
                if (pendingAutoRef.current) {
                    setAutoStepping(false);
                    pendingAutoRef.current = null;
                }
            })
            .finally(() => setLoadingFitments(false));
    }, [selectedModelId, selectedYear]);

    const activeBundle = useMemo(
        () => fitments.find((f) => Number(f.id) === Number(selectedFitmentId)) || null,
        [fitments, selectedFitmentId]
    );

    useEffect(() => {
        if (activeBundle) {
            smoothScrollTo(bundleRef, 'start');
        }
    }, [activeBundle?.id]);

    const resetAll = () => {
        clearAutoTimers();
        pendingAutoRef.current = null;
        setAutoStepping(false);
        setSelectedMakeId('');
        setSelectedModelId('');
        setSelectedYear('');
        setFitments([]);
        setSelectedFitmentId(null);
        setMakeSearch('');
    };

    const runQuickDescribe = async (textToParse) => {
        const query = String(textToParse ?? describeText).trim();
        if (!query || parsingDesc) return;

        setParsingDesc(true);
        clearAutoTimers();
        pendingAutoRef.current = null;

        try {
            const res = await axios.post(route('vehicles.parse-description'), { description: query });
            const data = res.data || {};
            const msg = isRtl ? (data.message_ar || data.message_en) : (data.message_en || data.message_ar);

            if (!data.make_id || data.stopped_at === 'none') {
                toast.warning(msg || t('لم نتمكن من تحديد السيارة من الوصف.', 'Could not identify the vehicle.'));
                return;
            }

            // Close popover so user watches the live tree select itself step-by-step!
            setDescribeOpen(false);
            setMakeSearch('');
            setAutoStepping(true);

            // Reset downstream state cleanly before visually stepping down the tree
            setSelectedModelId('');
            setSelectedYear('');
            setYears([]);
            setFitments([]);
            setSelectedFitmentId(null);

            // Step 1: Select Brand immediately
            setSelectedMakeId(String(data.make_id));

            if (!data.model_id) {
                setAutoStepping(false);
                toast.info(msg);
                return;
            }

            // Queue remaining steps for visual cascading animation
            pendingAutoRef.current = {
                modelId: data.model_id,
                year: data.year || null,
                fitmentId: data.fitment_id || null,
                stoppedAt: data.stopped_at,
                message: msg,
            };

            // Step 2: Select Model after calm visual glide so user sees Make -> Models branch
            scheduleAuto(() => {
                setSelectedModelId(String(data.model_id));
            }, 950);
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر تحليل الوصف حالياً.', 'Could not analyze description.'));
            setAutoStepping(false);
        } finally {
            setParsingDesc(false);
        }
    };

    const handleQuickDescribeSubmit = (e) => {
        e.preventDefault();
        runQuickDescribe(describeText);
    };

    const quickExamples = [
        t('كامري 2022 6 سلندر', 'Camry 2022 V6'),
        t('جمس يوكن 2023 دينالي', 'GMC Yukon 2023 Denali'),
        t('سوناتا 2022', 'Sonata 2022'),
        t('لاندكروزر 2024 ديزل', 'Land Cruiser 2024 Diesel'),
    ];

    const handleAddBundle = async (e) => {
        if (!activeBundle || !activeBundle.is_purchasable || addingBundle) return;
        const triggerEl = e?.currentTarget || bundleRef.current;
        setAddingBundle(true);
        try {
            const res = await axios.post(route('vehicles.add-bundle'), {
                fitment_id: activeBundle.id,
                year: Number(selectedYear) || activeBundle.selected_year,
            });
            if (res.data?.success) {
                // Parabolic Ball-to-Cart throw animation for the bundle components
                const bundleItems = (activeBundle.items || []).slice(0, 4);
                const fallbackLogo = selectedMake ? resolveMakeLogo(selectedMake) : null;
                if (bundleItems.length > 0) {
                    bundleItems.forEach((item, idx) => {
                        setTimeout(() => {
                            const thumbEl = bundleRef.current?.querySelector(`[data-bundle-item-idx="${idx}"]`);
                            const srcEl = thumbEl || triggerEl;
                            const imgSrc = item.image ? storageUrl(item.image) : fallbackLogo;
                            animateFlyToCart(srcEl, imgSrc);
                        }, idx * 130);
                    });
                } else if (triggerEl) {
                    animateFlyToCart(triggerEl, fallbackLogo);
                }

                setCartState({
                    cartCount: res.data.cartCount,
                    cartItemsMap: res.data.cartItemsMap,
                });
                toast.success(res.data.message);
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر إضافة الباقة للسلة.', 'Could not add bundle to cart.'));
        } finally {
            setAddingBundle(false);
        }
    };

    const rawWhatsapp = String(storeSettings?.contact?.whatsapp || storeSettings?.contact?.phone || '').replace(/[^0-9]/g, '');
    const waNormalized = rawWhatsapp.startsWith('05') && rawWhatsapp.length === 10
        ? `966${rawWhatsapp.slice(1)}`
        : rawWhatsapp;

    const inquiryVehicleText = [
        selectedMake ? pick(selectedMake.name_ar, selectedMake.name_en) : '',
        selectedModel ? pick(selectedModel.name_ar, selectedModel.name_en) : '',
        selectedYear,
        activeBundle?.engine_label_ar || '',
    ].filter(Boolean).join(' ');

    const whatsappConfirmHref = waNormalized
        ? `https://wa.me/${waNormalized}?text=${encodeURIComponent(
              `مرحباً فريق بتروفكس، أرغب بتأكيد باقة الزيت والفلاتر المناسبة لسيارتي: ${inquiryVehicleText || '(سيارتي)'}`
          )}`
        : route('contact.index');

    const formatNumber = (val) => {
        const n = Number(val);
        return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
    };

    const makeNodes = filteredMakes.map((mk) => ({
        key: `make-${mk.id}`,
        data: mk,
        selected: String(selectedMakeId) === String(mk.id),
    }));

    const modelNodes = availableModels.map((md) => ({
        key: `model-${md.id}`,
        data: md,
        selected: String(selectedModelId) === String(md.id),
    }));

    const yearNodes = years.map((y) => ({
        key: `year-${y}`,
        data: y,
        selected: String(selectedYear) === String(y),
    }));

    const engineNodes = fitments.map((f) => ({
        key: `eng-${f.id}`,
        data: f,
        selected: Number(selectedFitmentId) === Number(f.id),
    }));

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('اختر سيارتك — شجرة اختيار باقة الزيت والفلاتر', 'Select Your Vehicle — Interactive Service Tree')}
                description={t(
                    'اختر سيارتك عبر الشجرة التفاعلية (الماركة ← السيارة ← سنة الموديل ← المحرك) واحصل فوراً على باقة الزيت والفلاتر المعتمدة.',
                    'Use our interactive visual vehicle tree (Make → Model → Year → Engine) to get your certified motor oil & OEM filter bundle.'
                )}
            />

            {/* Compact Solid Header */}
            <section className="border-b-4 border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1.5 min-w-0">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-primary-foreground)]">
                                <GitBranch className="h-3.5 w-3.5 shrink-0" />
                                {t('شجرة اختيار السيارة المعتمدة', 'Interactive Vehicle Fitment Tree')}
                            </span>
                            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold leading-tight">
                                {t('اختر سيارتك وتفرّع مباشرةً إلى باقتها الكاملة', 'Trace Your Vehicle Tree to Its Exact Oil & Filter Bundle')}
                            </h1>
                            <p className="text-xs sm:text-sm opacity-80 max-w-2xl">
                                {t(
                                    'اضغط على ماركة سيارتك ثم تتبع الفروع لتحديد الموديل والسنة والمحرك، وستظهر لك الباقة الكاملة بالزيت والفلاتر المعتمدة.',
                                    'Tap your vehicle brand and follow the live branches to reveal your certified oil and filter bundle.'
                                )}
                            </p>
                        </div>

                        {selectedMakeId && (
                            <button
                                type="button"
                                onClick={resetAll}
                                className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                {t('إعادة اختيار السيارة', 'Reset Tree')}
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* LIVE VISUAL DECISION TREE CANVAS */}
            <section className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-9 lg:px-8">
                <div className="overflow-hidden rounded-2xl sm:rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
                    {/* Interactive Active Path Bar (always visible once a brand is selected) */}
                    {selectedMake && (
                        <div className="border-b border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs font-bold">
                                <span className="text-[var(--color-text-muted)] me-1 hidden sm:inline">
                                    {t('مسارك:', 'Path:')}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedModelId('');
                                        setSelectedYear('');
                                        setFitments([]);
                                        setSelectedFitmentId(null);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-surface)] px-2.5 py-1 text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors cursor-pointer"
                                >
                                    {pick(selectedMake.name_ar, selectedMake.name_en)}
                                </button>

                                {selectedModel && (
                                    <>
                                        <PathChevron className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedYear('');
                                                setFitments([]);
                                                setSelectedFitmentId(null);
                                            }}
                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-surface)] px-2.5 py-1 text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors cursor-pointer"
                                        >
                                            {pick(selectedModel.name_ar, selectedModel.name_en)}
                                        </button>
                                    </>
                                )}

                                {selectedYear && (
                                    <>
                                        <PathChevron className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                                        <button
                                            type="button"
                                            onClick={() => setSelectedFitmentId(null)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-surface)] px-2.5 py-1 text-[var(--color-primary)] tabular-nums hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors cursor-pointer"
                                        >
                                            {selectedYear}
                                        </button>
                                    </>
                                )}

                                {activeBundle && (activeBundle.engine_label_ar || activeBundle.engine_label_en) && (
                                    <>
                                        <PathChevron className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                                        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary)] px-2.5 py-1 text-[var(--color-primary-foreground)]">
                                            {pick(activeBundle.engine_label_ar, activeBundle.engine_label_en)}
                                        </span>
                                    </>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={resetAll}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                            >
                                <RotateCcw className="h-3 w-3" />
                                {t('مسح', 'Clear')}
                            </button>
                        </div>
                    )}

                    {/* TREE CANVAS BODY */}
                    <div className="px-2.5 py-6 sm:p-8 lg:p-10">
                        <div className="flex flex-col items-center">
                            {/* TREE ROOT NODE */}
                            <div className="relative inline-flex items-center gap-2.5 rounded-2xl border-2 border-[var(--color-primary)] bg-[var(--color-secondary)] px-5 py-2.5 sm:px-6 sm:py-3 text-[var(--color-secondary-foreground)] shadow-md">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                    <Car className="h-4 w-4 sm:h-5 sm:w-5" />
                                </span>
                                <div className="text-start">
                                    <p className="text-xs sm:text-sm font-extrabold leading-tight">
                                        {t('اختر سيارتك', 'Select Your Vehicle')}
                                    </p>
                                    <p className="text-[10px] opacity-75">
                                        {t(`${makes.length} ماركة معتمدة`, `${makes.length} verified brands`)}
                                    </p>
                                </div>
                            </div>

                            {/* Quick Brand Filter (only when > 6 brands) */}
                            {makes.length > 6 && (
                                <div className="relative mt-4 w-full max-w-xs px-2">
                                    <Search className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                                    <input
                                        type="text"
                                        value={makeSearch}
                                        onChange={(e) => setMakeSearch(e.target.value)}
                                        placeholder={t('ابحث عن ماركة سيارتك...', 'Search brand...')}
                                        className="w-full rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] py-2 ps-9 pe-8 text-xs focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {makeSearch && (
                                        <button
                                            type="button"
                                            onClick={() => setMakeSearch('')}
                                            className="absolute end-4 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                                            aria-label={t('مسح البحث', 'Clear search')}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* LEVEL 1 TRUNK -> MAKES */}
                            <TreeTrunk stepNumber="1" label={t('الماركة', 'Brand')} active />

                            {makeNodes.length === 0 ? (
                                <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3 text-xs text-[var(--color-text-muted)]">
                                    {t('لا توجد ماركة مطابقة للبحث.', 'No matching brand found.')}
                                </p>
                            ) : (
                                <TreeBranchRow
                                    items={makeNodes}
                                    dragHint={t('اضغط واسحب يميناً أو يساراً لاستعراض جميع الماركات', 'Click & drag horizontally to browse all brands')}
                                    renderNode={({ data: mk, selected }) => {
                                        const logo = resolveMakeLogo(mk);
                                        const dimmed = Boolean(selectedMakeId) && !selected;
                                        return (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedMakeId(String(mk.id));
                                                    setSelectedModelId('');
                                                    setSelectedYear('');
                                                    setFitments([]);
                                                    setSelectedFitmentId(null);
                                                }}
                                                className={`relative group flex flex-col items-center gap-2 rounded-2xl border-2 px-3 py-2.5 sm:px-4 sm:py-3 w-[94px] sm:w-[116px] transition-all duration-200 cursor-pointer ${
                                                    selected
                                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-lg ring-4 ring-[var(--color-primary)]/15 -translate-y-0.5'
                                                        : dimmed
                                                            ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--color-primary)]'
                                                            : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] hover:-translate-y-0.5 hover:shadow-sm'
                                                }`}
                                            >
                                                {selected && (
                                                    <span className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-success)] text-white shadow-xs">
                                                        <Check className="h-3 w-3 stroke-[3]" />
                                                    </span>
                                                )}
                                                <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white p-2 border border-black/10 shadow-2xs">
                                                    {logo ? (
                                                        <img
                                                            src={logo}
                                                            alt={pick(mk.name_ar, mk.name_en)}
                                                            referrerPolicy="no-referrer"
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    ) : (
                                                        <Car className="h-6 w-6 text-[var(--color-primary)]" />
                                                    )}
                                                </span>
                                                <span className="text-[11px] sm:text-xs font-extrabold text-center leading-tight line-clamp-1">
                                                    {pick(mk.name_ar, mk.name_en)}
                                                </span>
                                            </button>
                                        );
                                    }}
                                />
                            )}

                            {/* LEVEL 2 BRANCHES -> MODELS OF SELECTED MAKE */}
                            {selectedMake && (
                                <div ref={modelsSectionRef} className="tree-level-enter scroll-mt-24 w-full flex flex-col items-center">
                                    <TreeTrunk
                                        stepNumber="2"
                                        label={t(`سيارات ${pick(selectedMake.name_ar, selectedMake.name_en)}`, `${pick(selectedMake.name_ar, selectedMake.name_en)} Models`)}
                                        active
                                    />

                                    {modelNodes.length === 0 ? (
                                        <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3 text-xs text-[var(--color-text-muted)]">
                                            {t('لا توجد سيارات مضافة لهذه الماركة بعد.', 'No models added for this brand yet.')}
                                        </p>
                                    ) : (
                                        <TreeBranchRow
                                            items={modelNodes}
                                            dragHint={t('اضغط واسحب لاستعراض باقي الموديلات', 'Click & drag to browse more models')}
                                            renderNode={({ data: md, selected }) => {
                                                const dimmed = Boolean(selectedModelId) && !selected;
                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedModelId(String(md.id));
                                                            setSelectedYear('');
                                                            setFitments([]);
                                                            setSelectedFitmentId(null);
                                                        }}
                                                        className={`relative flex flex-col items-center justify-center rounded-2xl border-2 px-4 py-2.5 sm:px-5 sm:py-3 min-w-[104px] sm:min-w-[126px] min-h-[54px] transition-all duration-200 cursor-pointer ${
                                                            selected
                                                                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-lg ring-4 ring-[var(--color-primary)]/15 -translate-y-0.5'
                                                                : dimmed
                                                                    ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--color-primary)]'
                                                                    : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] hover:-translate-y-0.5 hover:shadow-sm'
                                                        }`}
                                                    >
                                                        {selected && (
                                                            <span className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-success)] text-white shadow-xs">
                                                                <Check className="h-3 w-3 stroke-[3]" />
                                                            </span>
                                                        )}
                                                        <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                                                            {pick(md.name_ar, md.name_en)}
                                                        </span>
                                                        {md.name_en && isRtl && (
                                                            <span
                                                                className={`text-[10px] font-semibold mt-0.5 ${selected ? 'opacity-85' : 'text-[var(--color-text-muted)]'}`}
                                                                dir="ltr"
                                                            >
                                                                {md.name_en}
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            }}
                                        />
                                    )}
                                </div>
                            )}

                            {/* LEVEL 3 BRANCHES -> YEARS OF SELECTED MODEL */}
                            {selectedModel && (
                                <div ref={yearsSectionRef} className="tree-level-enter scroll-mt-24 w-full flex flex-col items-center">
                                    <TreeTrunk stepNumber="3" label={t('سنة الموديل', 'Model Year')} active />

                                    {loadingYears ? (
                                        <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3 text-xs font-bold text-[var(--color-text-muted)]">
                                            <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                                            {t('جاري تحميل السنوات...', 'Loading years...')}
                                        </div>
                                    ) : yearNodes.length === 0 ? (
                                        <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-4 text-center space-y-2.5">
                                            <p className="text-xs font-bold">
                                                {t('تواصل معنا لتأكيد الباقة المناسبة لسيارتك', 'Contact us to confirm your bundle')}
                                            </p>
                                            <a
                                                href={whatsappConfirmHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-success)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                                            >
                                                <MessageCircle className="h-3.5 w-3.5" />
                                                {t('تواصل عبر واتساب', 'WhatsApp')}
                                            </a>
                                        </div>
                                    ) : (
                                        <TreeBranchRow
                                            items={yearNodes}
                                            dragHint={t('اضغط واسحب لاختيار سنة الموديل', 'Click & drag to pick model year')}
                                            renderNode={({ data: y, selected }) => {
                                                const dimmed = Boolean(selectedYear) && !selected;
                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedYear(String(y))}
                                                        className={`relative flex items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 py-2.5 sm:px-4 min-w-[78px] sm:min-w-[90px] min-h-[44px] text-xs sm:text-sm font-extrabold tabular-nums transition-all duration-200 cursor-pointer ${
                                                            selected
                                                                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-md ring-4 ring-[var(--color-primary)]/15 -translate-y-0.5'
                                                                : dimmed
                                                                    ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] opacity-55 hover:opacity-100 hover:border-[var(--color-primary)]'
                                                                    : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] hover:-translate-y-0.5'
                                                        }`}
                                                    >
                                                        {selected && (
                                                            <span className="absolute -top-2 -end-2 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-success)] text-white shadow-xs">
                                                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                                                            </span>
                                                        )}
                                                        <Calendar className="h-3.5 w-3.5 opacity-80 shrink-0" />
                                                        <span>{y}</span>
                                                    </button>
                                                );
                                            }}
                                        />
                                    )}
                                </div>
                            )}

                            {/* LEVEL 4 LOADING */}
                            {selectedYear && loadingFitments && (
                                <div className="tree-level-enter flex flex-col items-center">
                                    <TreeTrunk label={t('جاري الفحص...', 'Checking...')} active />
                                    <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3 text-xs font-bold text-[var(--color-text-muted)]">
                                        <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                                        {t('جاري جلب الباقة المعتمدة...', 'Loading certified bundle...')}
                                    </div>
                                </div>
                            )}

                            {/* LEVEL 4 BRANCHES -> ENGINES / VERSIONS (when 2+ exist for same year) */}
                            {selectedYear && !loadingFitments && requiresEngineSelection && engineNodes.length > 1 && (
                                <div ref={enginesSectionRef} className="tree-level-enter scroll-mt-24 w-full flex flex-col items-center">
                                    <TreeTrunk stepNumber="4" label={t('اختر المحرك / الفئة', 'Engine / Trim')} active />

                                    <TreeBranchRow
                                        items={engineNodes}
                                        dragHint={t('اضغط واسحب لاختيار المحرك', 'Click & drag to choose engine')}
                                        renderNode={({ data: f, selected }) => {
                                            const dimmed = Boolean(selectedFitmentId) && !selected;
                                            const engineTitle = pick(f.engine_label_ar, f.engine_label_en) || t('النسخة القياسية', 'Standard');
                                            const trimTitle = pick(f.trim_label_ar, f.trim_label_en);
                                            return (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedFitmentId(f.id)}
                                                    className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 px-4 py-3 sm:px-5 sm:py-3.5 min-w-[152px] sm:min-w-[192px] transition-all duration-200 cursor-pointer ${
                                                        selected
                                                            ? 'border-[var(--color-accent)] bg-[var(--color-secondary)] text-white shadow-lg ring-4 ring-[var(--color-accent)]/20 -translate-y-0.5'
                                                            : dimmed
                                                                ? 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] opacity-60 hover:opacity-100 hover:border-[var(--color-primary)]'
                                                                : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] hover:-translate-y-0.5 hover:shadow-sm'
                                                    }`}
                                                >
                                                    {selected && (
                                                        <span className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-success)] text-white shadow-xs">
                                                            <Check className="h-3 w-3 stroke-[3]" />
                                                        </span>
                                                    )}
                                                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold whitespace-nowrap">
                                                        <Gauge className={`h-4 w-4 shrink-0 ${selected ? 'text-[var(--color-accent)]' : 'text-[var(--color-primary)]'}`} />
                                                        {engineTitle}
                                                    </span>
                                                    {trimTitle && (
                                                        <span className={`text-[11px] text-center ${selected ? 'opacity-80' : 'text-[var(--color-text-muted)]'}`}>
                                                            {trimTitle}
                                                        </span>
                                                    )}
                                                    {f.is_ready && (
                                                        <span
                                                            className={`mt-1 rounded-md px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${
                                                                selected
                                                                    ? 'bg-[var(--color-accent)] text-white'
                                                                    : 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                                                            }`}
                                                        >
                                                            {f.oil_viscosity} • {f.oil_bottles_count} {t('علب', 'bottles')}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        }}
                                    />
                                </div>
                            )}

                            {/* LEAF NODE: UNVERIFIED / INCOMPLETE BUNDLE */}
                            {selectedYear && !loadingFitments && (fitments.length === 0 || (activeBundle && !activeBundle.is_ready)) && (
                                <div className="tree-level-enter w-full max-w-2xl flex flex-col items-center px-1">
                                    <TreeTrunk label={t('تأكيد المطابقة', 'Verification')} active />
                                    <div className="w-full rounded-2xl border-2 border-[var(--color-accent)] bg-[var(--color-bg)] p-5 sm:p-7 text-center space-y-4">
                                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                                            <MessageCircle className="h-6 w-6" />
                                        </span>
                                        <h3 className="text-sm sm:text-base font-extrabold text-[var(--color-text)]">
                                            {t('تواصل معنا لتأكيد الباقة المناسبة لسيارتك', 'Contact us to confirm the right bundle for your vehicle')}
                                        </h3>
                                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                                            {t(
                                                'بيانات المطابقة لهذه النسخة قيد الاعتماد من فريق بتروفكس. راسلنا الآن وسنؤكد لك اللزوجة وعدد العلب وأرقام الفلاتر الدقيقة لسيارتك.',
                                                'Fitment verification for this version is pending. Contact our specialists to confirm your exact bundle.'
                                            )}
                                        </p>
                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
                                            <a
                                                href={whatsappConfirmHref}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-success)] px-6 py-3 text-xs font-extrabold text-white hover:opacity-90"
                                            >
                                                <MessageCircle className="h-4 w-4" />
                                                {t('تواصل عبر واتساب', 'Confirm via WhatsApp')}
                                            </a>
                                            <Link
                                                href={route('contact.index')}
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-3 text-xs font-bold hover:border-[var(--color-primary)]"
                                            >
                                                {t('نموذج اتصل بنا', 'Contact Form')}
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* LEAF NODE: VERIFIED COMPLETE BUNDLE BRANCH */}
                            {selectedYear && !loadingFitments && activeBundle && activeBundle.is_ready && (
                                <div ref={bundleRef} className="tree-level-enter scroll-mt-24 w-full flex flex-col items-center">
                                    <TreeTrunk label={t('الباقة المعتمدة لسيارتك', 'Your Verified Bundle')} active />

                                    <div className="w-full overflow-hidden rounded-2xl border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-lg">
                                        {/* Bundle Summary Header — responsive stacked on mobile, horizontal on sm+ */}
                                        <div className="bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] p-4 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0">
                                                {selectedMake && resolveMakeLogo(selectedMake) && (
                                                    <span className="flex h-11 w-11 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-xl bg-white p-2 border border-black/10">
                                                        <img
                                                            src={resolveMakeLogo(selectedMake)}
                                                            alt={pick(selectedMake.name_ar, selectedMake.name_en)}
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    </span>
                                                )}
                                                <div className="space-y-1 min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-success)] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                            <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                                            {t('مطابقة معتمدة من بتروفكس', 'Verified by Petrofix')}
                                                        </span>
                                                        {activeBundle.verification_source && (
                                                            <span className="text-[10px] sm:text-[11px] opacity-75">
                                                                {activeBundle.verification_source}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h2 className="text-base sm:text-xl font-extrabold leading-snug">
                                                        {pick(activeBundle.vehicle_label_ar, activeBundle.vehicle_label_en)}
                                                    </h2>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between sm:block sm:text-end rounded-xl bg-white/10 sm:bg-transparent px-3.5 py-2.5 sm:p-0 shrink-0">
                                                <p className="text-[11px] opacity-80">{t('سعر الباقة كاملاً', 'Complete Bundle Price')}</p>
                                                <p className="text-xl sm:text-3xl font-extrabold text-[var(--color-accent)] tabular-nums">
                                                    <Price amount={activeBundle.bundle_total} />
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                                            {/* Exact Oil Capacity & Bottle Count Lines */}
                                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 sm:p-5 grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-center">
                                                <div className="lg:col-span-7 space-y-2">
                                                    <p className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[var(--color-text)]">
                                                        <Droplets className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
                                                        <span>
                                                            {t('تحتاج سيارتك مع تغيير السيفون:', 'Your vehicle requires (with oil filter):')}{' '}
                                                            <span className="font-extrabold text-[var(--color-primary)] tabular-nums whitespace-nowrap">
                                                                {formatNumber(activeBundle.oil_capacity_liters)} {t('لتر', 'L')}
                                                            </span>
                                                        </span>
                                                    </p>
                                                    <p className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[var(--color-text)]">
                                                        <PackageCheck className="h-4 w-4 shrink-0 text-[var(--color-accent)] mt-0.5" />
                                                        <span>
                                                            {t('ستستلم في الباقة:', 'You will receive in this bundle:')}{' '}
                                                            <span className="font-extrabold text-[var(--color-accent)] tabular-nums whitespace-nowrap">
                                                                {activeBundle.oil_bottles_count} {t('علب', 'bottles')} × {formatNumber(activeBundle.oil_pack_size_liters)} {t('لتر', 'L')}
                                                            </span>
                                                        </span>
                                                    </p>
                                                </div>

                                                <div className="lg:col-span-5 flex flex-wrap gap-2 lg:justify-end">
                                                    {activeBundle.oil_viscosity && (
                                                        <span className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-[11px] sm:text-xs font-extrabold">
                                                            <span className="text-[var(--color-text-muted)] me-1">{t('اللزوجة:', 'Viscosity:')}</span>
                                                            <span dir="ltr">{activeBundle.oil_viscosity}</span>
                                                        </span>
                                                    )}
                                                    {activeBundle.oil_spec && (
                                                        <span className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-[11px] sm:text-xs font-extrabold">
                                                            <span className="text-[var(--color-text-muted)] me-1">{t('المواصفة:', 'Spec:')}</span>
                                                            <span dir="ltr">{activeBundle.oil_spec}</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Stock Warning */}
                                            {!activeBundle.is_purchasable && activeBundle.out_of_stock_items?.length > 0 && (
                                                <div className="rounded-xl border border-[var(--color-danger)] bg-[#FEE2E2]/40 dark:bg-[#7F1D1D]/25 p-3.5 sm:p-4 flex items-start gap-3">
                                                    <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--color-danger)] mt-0.5" />
                                                    <div className="text-xs space-y-1">
                                                        <p className="font-extrabold text-[var(--color-danger)]">
                                                            {t('الباقة غير متاحة للشراء حالياً لعدم توفر الكمية الكاملة في المخزون', 'Bundle unavailable — insufficient stock for required quantity')}
                                                        </p>
                                                        {activeBundle.out_of_stock_items.map((o, i) => (
                                                            <p key={i}>
                                                                • {o.name} ({o.sku}): {t(`المطلوب ${o.required_qty} والمتوفر ${o.available_stock} فقط`, `Required ${o.required_qty}, only ${o.available_stock} available`)}
                                                            </p>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* 4 Components Grid */}
                                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                                {activeBundle.items.map((item, idx) => (
                                                    <div
                                                        key={`${item.role}-${item.product_id}`}
                                                        className={`flex items-start sm:items-center gap-3 rounded-xl border p-3 sm:p-3.5 transition-colors ${
                                                            item.in_stock
                                                                ? 'border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)]/40'
                                                                : 'border-[var(--color-danger)] bg-[#FEE2E2]/25'
                                                        }`}
                                                    >
                                                        <div
                                                            data-bundle-item-idx={idx}
                                                            className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--color-border)] bg-white p-1.5 flex items-center justify-center"
                                                        >
                                                            {item.image ? (
                                                                <img
                                                                    src={storageUrl(item.image)}
                                                                    alt={item.name}
                                                                    className="max-h-full max-w-full object-contain"
                                                                />
                                                            ) : (
                                                                <Droplets className="h-6 w-6 text-[var(--color-primary)]" />
                                                            )}
                                                        </div>

                                                        <div className="min-w-0 flex-1 space-y-1">
                                                            <div className="flex flex-wrap items-center justify-between gap-1">
                                                                <span className="rounded-md bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-primary)]">
                                                                    {pick(item.role_label_ar, item.role_label_en)}
                                                                </span>
                                                                <Badge variant={item.in_stock ? 'success' : 'danger'}>
                                                                    {item.in_stock
                                                                        ? t(`متوفر (${item.required_qty}×)`, `In Stock (${item.required_qty}×)`)
                                                                        : t(`متوفر ${item.available_stock}/${item.required_qty}`, `Only ${item.available_stock}/${item.required_qty}`)}
                                                                </Badge>
                                                            </div>

                                                            <Link
                                                                href={route('products.show', item.slug)}
                                                                className="block text-xs font-extrabold text-[var(--color-text)] hover:text-[var(--color-primary)] line-clamp-2 leading-snug"
                                                            >
                                                                {item.name}
                                                            </Link>

                                                            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-[var(--color-text-muted)]">
                                                                <span className="font-mono font-semibold" dir="ltr">SKU: {item.sku}</span>
                                                                <span className="font-extrabold text-[var(--color-text)] tabular-nums">
                                                                    {item.required_qty} × <Price amount={item.unit_price} /> = <Price amount={item.line_total} />
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Add Bundle CTA — full-width on mobile, clean horizontal bar on sm+ */}
                                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--color-border)] pt-4 sm:pt-5">
                                                <div className="flex items-center justify-between sm:block">
                                                    <p className="text-xs text-[var(--color-text-muted)]">
                                                        {t('إجمالي الباقة الكاملة', 'Complete Bundle Total')}
                                                    </p>
                                                    <p className="text-xl sm:text-2xl font-extrabold text-[var(--color-primary)] tabular-nums">
                                                        <Price amount={activeBundle.bundle_total} />
                                                    </p>
                                                </div>

                                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                                                    {activeBundle.is_purchasable ? (
                                                        <>
                                                            <Button
                                                                type="button"
                                                                loading={addingBundle}
                                                                onClick={handleAddBundle}
                                                                className="w-full sm:w-auto justify-center px-7 py-3 text-sm"
                                                            >
                                                                <ShoppingCart className="h-4 w-4" />
                                                                {t('أضف الباقة للسلة', 'Add Bundle to Cart')}
                                                            </Button>
                                                            <Link
                                                                href={route('cart.index')}
                                                                className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-xs font-bold hover:border-[var(--color-primary)] transition-colors"
                                                            >
                                                                {t('عرض السلة', 'View Cart')}
                                                            </Link>
                                                        </>
                                                    ) : (
                                                        <a
                                                            href={whatsappConfirmHref}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[var(--color-success)] px-6 py-3 text-xs font-extrabold text-white hover:opacity-90"
                                                        >
                                                            <MessageCircle className="h-4 w-4" />
                                                            {t('تواصل معنا لتوفير الباقة', 'Contact Us to Restock')}
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* FLOATING SMART QUICK-DESCRIBE ASSISTANT (Vehicles Page Only) */}
            <div className="fixed bottom-22 md:bottom-5 start-3 sm:start-5 z-40 flex flex-col items-start gap-2.5">
                {describeOpen && (
                    <div className="tree-level-enter w-[calc(100vw-24px)] max-w-sm rounded-xl border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-2xl overflow-hidden">
                        {/* Popover Header */}
                        <div className="bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] px-4 py-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                    <Sparkles className="h-4 w-4" />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-xs font-extrabold leading-tight">
                                        {t('وصف سريع لسيارتك', 'Quick Car Description')}
                                    </p>
                                    <p className="text-[10px] opacity-75 truncate">
                                        {t('اكتب وصف سيارتك وسنحددها لك على الشجرة تلقائياً', 'Type your car & watch the tree auto-select')}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDescribeOpen(false)}
                                className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label={t('إغلاق', 'Close')}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Popover Body */}
                        <form onSubmit={handleQuickDescribeSubmit} className="p-3.5 space-y-3">
                            <div className="relative">
                                <textarea
                                    rows={2}
                                    value={describeText}
                                    onChange={(e) => setDescribeText(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            runQuickDescribe(describeText);
                                        }
                                    }}
                                    placeholder={t(
                                        'مثال: كامري 2022 6 سلندر، أو جمس يوكن 2023 دينالي، أو تويوتا...',
                                        'e.g. Camry 2022 V6, GMC Yukon 2023 Denali, or Toyota...'
                                    )}
                                    className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
                                    autoFocus
                                />
                            </div>

                            {/* Quick Example Chips */}
                            <div className="space-y-1.5">
                                <p className="text-[10px] font-bold text-[var(--color-text-muted)]">
                                    {t('أمثلة سريعة للتجربة:', 'Quick examples:')}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {quickExamples.map((ex) => (
                                        <button
                                            key={ex}
                                            type="button"
                                            disabled={parsingDesc}
                                            onClick={() => {
                                                setDescribeText(ex);
                                                runQuickDescribe(ex);
                                            }}
                                            className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-[10px] font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                                        >
                                            {ex}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                                <span className="text-[10px] text-[var(--color-text-muted)]">
                                    {t('إن نقص تفصيل سنقف عند آخر فرع', 'Stops at last matched branch if partial')}
                                </span>
                                <Button type="submit" size="sm" loading={parsingDesc} className="shrink-0">
                                    <Send className="h-3.5 w-3.5" />
                                    {t('تحديد تلقائي', 'Auto-Select')}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Compact Floating Trigger Button */}
                <button
                    type="button"
                    onClick={() => setDescribeOpen((o) => !o)}
                    className="group inline-flex items-center gap-2 rounded-lg border border-[var(--color-primary)] bg-[var(--color-secondary)] px-3 py-2 text-[var(--color-secondary-foreground)] shadow-lg transition-colors duration-200 hover:bg-[var(--color-primary)] active:scale-[0.98] cursor-pointer"
                >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary)] text-[var(--color-primary-foreground)] group-hover:bg-[var(--color-secondary)] transition-colors">
                        {autoStepping || parsingDesc ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                        )}
                    </span>
                    <div className="text-start leading-tight">
                        <span className="block text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
                            {autoStepping
                                ? t('جاري التحديد على الشجرة...', 'Selecting on tree...')
                                : t('وصف سريع لسيارتك', 'Quick Car Describe')}
                        </span>
                        <span className="hidden sm:block text-[10px] font-medium text-white/75 whitespace-nowrap">
                            {t('تحليل تلقائي للشجرة', 'Smart Tree Auto-Match')}
                        </span>
                    </div>
                </button>
            </div>
        </StorefrontLayout>
    );
}
