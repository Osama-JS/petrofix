import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    Bookmark, MapPin, ShoppingBag, User, Menu, X, ShieldCheck, Search,
    Phone, Truck, Sparkles, Mail, Home, LayoutGrid, LogOut, ChevronLeft, ChevronRight, Package, Loader2, Info, Droplets, Gauge, MessageCircle, Wrench, CalendarCheck, Building2, Car
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import FlashToaster from '@/Components/UI/FlashToaster';
import LanguageSwitcher from '@/Components/UI/LanguageSwitcher';
import ThemeToggle from '@/Components/UI/ThemeToggle';
import NotificationBell from '@/Components/UI/NotificationBell';
import CartDropdown from '@/Components/Storefront/CartDropdown';
import FloatingVehicleFinderButton from '@/Components/Storefront/FloatingVehicleFinderButton';
import PaymentLogos from '@/Components/UI/PaymentLogos';
import { Price } from '@/Components/UI/CurrencySymbol';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';
import { useCartState } from '@/lib/cartStore';

export default function StorefrontLayout({ children }) {
    const { auth, storeSettings, topBarBanner, popupBanner, navCategories = [] } = usePage().props;
    const { cartCount } = useCartState();
    const { isRtl, t, currency } = useI18n();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [popupOpen, setPopupOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (!popupBanner?.id) {
            setPopupOpen(false);
            return undefined;
        }
        const storageKey = `store_s_popup_dismissed_${popupBanner.id}_${popupBanner.updated_at || ''}`;
        if (typeof window !== 'undefined' && window.sessionStorage?.getItem(storageKey)) {
            return undefined;
        }
        const timer = setTimeout(() => setPopupOpen(true), 700);
        return () => clearTimeout(timer);
    }, [popupBanner?.id, popupBanner?.updated_at]);

    const dismissPopup = () => {
        if (popupBanner?.id && typeof window !== 'undefined') {
            const storageKey = `store_s_popup_dismissed_${popupBanner.id}_${popupBanner.updated_at || ''}`;
            window.sessionStorage?.setItem(storageKey, '1');
        }
        setPopupOpen(false);
    };
    const [liveOpen, setLiveOpen] = useState(false);
    const [liveLoading, setLiveLoading] = useState(false);
    const [liveResults, setLiveResults] = useState({ products: [], categories: [] });
    const searchContainerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
                setLiveOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === 'Escape') setLiveOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleEsc);
        };
    }, []);

    useEffect(() => {
        const q = searchQuery.trim();
        if (q.length < 2) {
            setLiveResults({ products: [], categories: [] });
            setLiveLoading(false);
            return;
        }
        const timer = setTimeout(() => {
            setLiveLoading(true);
            axios
                .get(route('search.live'), { params: { q } })
                .then((res) => {
                    setLiveResults({
                        products: res.data?.products || [],
                        categories: res.data?.categories || [],
                    });
                })
                .catch(() => {})
                .finally(() => setLiveLoading(false));
        }, 250);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleSearch = (e) => {
        e.preventDefault();
        setLiveOpen(false);
        setMobileOpen(false);
        router.get(route('products.index'), searchQuery.trim() ? { q: searchQuery.trim() } : {});
    };

    const hasLiveMatches = liveResults.products.length > 0 || liveResults.categories.length > 0;

    const socialLinks = [
        { key: 'twitter', label: 'X' },
        { key: 'instagram', label: 'Instagram' },
        { key: 'snapchat', label: 'Snapchat' },
        { key: 'tiktok', label: 'TikTok' },
        { key: 'facebook', label: 'Facebook' },
        { key: 'youtube', label: 'YouTube' },
    ].filter((s) => storeSettings?.social?.[s.key]);

    const initials = (auth?.user?.name || 'U').trim().slice(0, 2);
    const curr = currency(storeSettings);
    const DirectionalChevron = isRtl ? ChevronLeft : ChevronRight;

    const rawWhatsapp = String(storeSettings?.contact?.whatsapp || storeSettings?.contact?.phone || '').replace(/[^0-9]/g, '');
    const normalizedWhatsapp = rawWhatsapp.startsWith('05') && rawWhatsapp.length === 10
        ? `966${rawWhatsapp.slice(1)}`
        : rawWhatsapp;
    const whatsappHref = normalizedWhatsapp
        ? `https://wa.me/${normalizedWhatsapp}?text=${encodeURIComponent(
              t('مرحباً، أرغب بالاستفسار عن زيوت السيارات ومنتجات المتجر.', 'Hello, I would like to inquire about your motor oils and products.')
          )}`
        : null;

    return (
        <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)] pb-24 md:pb-0">
            <FlashToaster />

            {auth?.user?.is_admin && (storeSettings?.modes?.maintenance_enabled || storeSettings?.modes?.coming_soon_enabled) && (
                <div className="bg-[var(--color-warning)] text-white text-xs font-bold py-2 px-4 text-center">
                    {storeSettings.modes.maintenance_enabled
                        ? t('تنبيه للمدير: المتجر يعمل حالياً في وضع الصيانة (الزوار لا يمكنهم التصفح).', 'Admin Notice: Store is currently in Maintenance Mode (hidden from guests).')
                        : t('تنبيه للمدير: المتجر يعمل حالياً في وضع قريباً (الزوار لا يمكنهم التصفح).', 'Admin Notice: Store is currently in Coming Soon Mode (hidden from guests).')}
                </div>
            )}

            {/* Slim Top Utility Bar */}
            {topBarBanner ? (
                <div className="bg-[var(--color-primary)] text-[var(--color-primary-foreground)] text-xs font-bold py-2 px-4 text-center">
                    <span>{topBarBanner.title}</span>
                    {topBarBanner.link_url && (
                        <Link href={topBarBanner.link_url} className="ms-2 underline opacity-95 hover:opacity-100">
                            {topBarBanner.button_text || t('تسوق الآن', 'Shop Now')}
                        </Link>
                    )}
                </div>
            ) : (
                <div className="hidden sm:block bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] text-[11px] py-2">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                        <div className="flex items-center gap-5">
                            <span className="inline-flex items-center gap-1.5 font-medium">
                                <Truck className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                                <span>{t('شحن مجاني للطلبات فوق', 'Free shipping on orders over')}</span>
                                <Price amount={storeSettings?.free_shipping_threshold || 300} className="font-bold" />
                            </span>
                            {storeSettings?.contact?.phone && (
                                <a href={`tel:${storeSettings.contact.phone}`} className="inline-flex items-center gap-1 opacity-85 hover:opacity-100" dir="ltr">
                                    <Phone className="h-3 w-3" />
                                    {storeSettings.contact.phone}
                                </a>
                            )}
                        </div>
                        <div className="flex items-center gap-4">
                            <Link href={route('branches.index')} className="inline-flex items-center gap-1 opacity-90 hover:text-[var(--color-accent)] font-medium">
                                <MapPin className="h-3 w-3" />
                                {t('فروعنا', 'Our Branches')}
                            </Link>
                            {storeSettings?.contact?.email && (
                                <span className="hidden md:inline-flex items-center gap-1 opacity-75">
                                    <Mail className="h-3 w-3" />
                                    {storeSettings.contact.email}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modern Architectural Header */}
            <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="md:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
                            aria-label={t('القائمة الجانبية', 'Open Menu')}
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        <Link href={route('home')} className="flex items-center gap-2.5 shrink-0">
                            {storeSettings?.store_logo ? (
                                <div className="flex items-center gap-2.5">
                                    <span className="inline-flex items-center justify-center">
                                        <img
                                            src={storageUrl(storeSettings.store_logo)}
                                            alt={storeSettings.store_name}
                                            style={{
                                                maxWidth: `${storeSettings.logo_width || 140}px`,
                                                height: `${storeSettings.logo_height || 48}px`,
                                            }}
                                            className="w-auto object-contain"
                                        />
                                    </span>
                                    {Number(storeSettings.logo_width || 140) <= 90 && (
                                        <div className="leading-tight">
                                            <span className="block text-sm sm:text-base font-extrabold leading-none text-[var(--color-text)]">
                                                {storeSettings?.store_name || 'بتروفكس | Petrofix'}
                                            </span>
                                            <span className="hidden sm:block text-[10px] font-bold text-[var(--color-primary)] mt-1 tracking-wide">
                                                {t('زيوت السيارات الأصلية', 'Genuine Motor Oils')}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-extrabold">
                                        <Droplets className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <span className="block text-sm sm:text-base font-extrabold leading-none text-[var(--color-text)]">
                                            {storeSettings?.store_name || 'بتروفكس | Petrofix'}
                                        </span>
                                        <span className="hidden sm:block text-[10px] font-bold text-[var(--color-primary)] mt-0.5 tracking-wide">
                                            {t('زيوت السيارات الأصلية', 'Genuine Motor Oils')}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </Link>
                    </div>

                    {/* Desktop Pill Search with Live Autocomplete Dropdown */}
                    <div ref={searchContainerRef} className="hidden lg:block relative flex-1 max-w-xl">
                        <form onSubmit={handleSearch}>
                            <div className="relative flex w-full items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] p-1 focus-within:border-[var(--color-primary)] focus-within:bg-[var(--color-surface)] transition-colors">
                                <Search className="ms-3 h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onFocus={() => setLiveOpen(true)}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setLiveOpen(true);
                                    }}
                                    placeholder={t('ابحث بدرجة اللزوجة (5W-30، 0W-20) أو اسم الزيت أو الشركة...', 'Search by viscosity (5W-30, 0W-20), oil name, or brand...')}
                                    className="search-input-clean flex-1 border-0 bg-transparent px-3 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus-visible:outline-none focus:ring-0"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setLiveResults({ products: [], categories: [] });
                                        }}
                                        className="me-1 rounded-full p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                                        aria-label={t('مسح البحث', 'Clear search')}
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="rounded-full bg-[var(--color-primary)] px-5 py-1.5 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors cursor-pointer"
                                >
                                    {t('بحث', 'Search')}
                                </button>
                            </div>
                        </form>

                        {liveOpen && searchQuery.trim().length >= 2 && (
                            <div className="absolute inset-x-0 top-full mt-2 z-50 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden">
                                {liveLoading ? (
                                    <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--color-text-muted)]">
                                        <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                                        <span>{t('جاري البحث...', 'Searching...')}</span>
                                    </div>
                                ) : !hasLiveMatches ? (
                                    <div className="py-6 px-4 text-center text-xs text-[var(--color-text-muted)]">
                                        {t(`لا توجد نتائج مطابقة لـ "${searchQuery.trim()}"`, `No results matching "${searchQuery.trim()}"`)}
                                    </div>
                                ) : (
                                    <div className="max-h-96 overflow-y-auto divide-y divide-[var(--color-border)]">
                                        {liveResults.categories.length > 0 && (
                                            <div className="p-3">
                                                <p className="mb-2 px-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                                                    {t('الأقسام', 'Categories')}
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {liveResults.categories.map((cat) => (
                                                        <Link
                                                            key={cat.id}
                                                            href={cat.url}
                                                            onClick={() => setLiveOpen(false)}
                                                            className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                                                        >
                                                            {cat.name}
                                                        </Link>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {liveResults.products.length > 0 && (
                                            <div className="p-2">
                                                <p className="mb-1.5 px-2 pt-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                                                    {t('المنتجات', 'Products')}
                                                </p>
                                                <div className="space-y-1">
                                                    {liveResults.products.map((prod) => {
                                                        const hasSale = prod.sale_price && Number(prod.sale_price) < Number(prod.price);
                                                        return (
                                                            <Link
                                                                key={prod.id}
                                                                href={prod.url}
                                                                onClick={() => setLiveOpen(false)}
                                                                className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--color-bg)] transition-colors"
                                                            >
                                                                {prod.image ? (
                                                                    <img
                                                                        src={storageUrl(prod.image)}
                                                                        alt={prod.name}
                                                                        className="h-10 w-10 shrink-0 rounded-lg border border-[var(--color-border)] object-cover"
                                                                    />
                                                                ) : (
                                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]">
                                                                        <Package className="h-4 w-4 opacity-60" />
                                                                    </span>
                                                                )}
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="truncate text-xs font-bold text-[var(--color-text)]">{prod.name}</p>
                                                                    {prod.category_name && (
                                                                        <p className="truncate text-[11px] text-[var(--color-text-muted)]">{prod.category_name}</p>
                                                                    )}
                                                                </div>
                                                                <div className="shrink-0 text-end tabular-nums">
                                                                    <p className="text-xs font-extrabold text-[var(--color-primary)]">
                                                                        <Price amount={hasSale ? prod.sale_price : prod.price} />
                                                                    </p>
                                                                    {hasSale && (
                                                                        <p className="text-[10px] line-through text-[var(--color-text-muted)]">
                                                                            <Price amount={prod.price} />
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleSearch}
                                            className="w-full bg-[var(--color-bg)] px-4 py-2.5 text-center text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors cursor-pointer"
                                        >
                                            {t(`عرض جميع نتائج البحث عن "${searchQuery.trim()}"`, `View all results for "${searchQuery.trim()}"`)}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Action Icons + Theme Toggle + Language Switcher */}
                    <div className="flex items-center gap-2">
                        <ThemeToggle className="h-9 w-9 sm:h-10 sm:w-10 rounded-full p-0" />
                        <NotificationBell variant="storefront" />
                        <LanguageSwitcher className="h-9 sm:h-10 rounded-full px-3" />

                        <Link
                            href={auth?.user ? route('customer.wishlist.index') : route('login')}
                            className="hidden md:flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                            title={t('المفضلة', 'Wishlist')}
                        >
                            <Bookmark className="h-4 w-4" />
                        </Link>

                        <CartDropdown />

                        {auth?.user ? (
                            <div className="flex items-center gap-2">
                                {auth.user.is_admin && (
                                    <Link
                                        href={route('admin.dashboard')}
                                        className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full bg-[var(--color-secondary)] px-3 sm:px-3.5 text-xs font-bold text-[var(--color-secondary-foreground)] hover:opacity-90"
                                    >
                                        <ShieldCheck className="h-4 w-4" />
                                        <span className="hidden sm:inline">{t('الإدارة', 'Admin')}</span>
                                    </Link>
                                )}
                                <Link
                                    href={route('customer.dashboard')}
                                    className="hidden md:inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-bold hover:border-[var(--color-primary)]"
                                >
                                    <User className="h-4 w-4 text-[var(--color-primary)]" />
                                    <span className="max-w-24 truncate">{auth.user.name}</span>
                                </Link>
                            </div>
                        ) : (
                            <Link
                                href={route('login')}
                                className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-4 sm:px-5 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                            >
                                {t('دخول', 'Sign In')}
                            </Link>
                        )}
                    </div>
                </div>

                {/* Desktop Category Bar */}
                <div className="hidden md:block border-t border-[var(--color-border)] bg-[var(--color-surface)]">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
                        <nav className="flex items-center gap-6 overflow-x-auto text-xs font-bold">
                            <Link
                                href={route('home')}
                                className={`py-3 border-b-2 whitespace-nowrap transition-colors ${
                                    route().current('home')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                {t('الرئيسية', 'Home')}
                            </Link>
                            <Link
                                href={route('products.index')}
                                className={`py-3 border-b-2 whitespace-nowrap transition-colors ${
                                    route().current('products.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                {t('جميع المنتجات', 'All Products')}
                            </Link>
                            {navCategories.map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={route('products.index', { category: cat.slug })}
                                    className="py-3 border-b-2 border-transparent whitespace-nowrap text-[var(--color-text-muted)] hover:text-[var(--color-primary)] transition-colors"
                                >
                                    {cat.name}
                                </Link>
                            ))}
                            <Link
                                href={route('products.index', { on_sale: 1 })}
                                className="py-3 border-b-2 border-transparent whitespace-nowrap inline-flex items-center gap-1 text-[var(--color-accent)] hover:opacity-80"
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                {t('العروض والتخفيضات', 'Deals & Offers')}
                            </Link>
                        </nav>

                        <div className="flex items-center gap-4 shrink-0">
                            <Link
                                href={route('vehicles.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-extrabold ${
                                    route().current('vehicles.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-primary)] hover:opacity-80'
                                }`}
                            >
                                <Car className="h-3.5 w-3.5" />
                                {t('اختر سيارتك', 'Select Your Car')}
                            </Link>
                            <Link
                                href={route('services.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-bold ${
                                    route().current('services.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                <Wrench className="h-3.5 w-3.5" />
                                {t('خدماتنا', 'Services')}
                            </Link>
                            <Link
                                href={route('equipment.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-bold ${
                                    route().current('equipment.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                <Gauge className="h-3.5 w-3.5" />
                                {t('الأجهزة', 'Equipment')}
                            </Link>
                            <Link
                                href={route('wholesale.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-bold ${
                                    route().current('wholesale.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                <Building2 className="h-3.5 w-3.5" />
                                {t('الجملة', 'Wholesale')}
                            </Link>
                            <Link
                                href={route('booking.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-extrabold ${
                                    route().current('booking.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-primary)] hover:opacity-80'
                                }`}
                            >
                                <CalendarCheck className="h-3.5 w-3.5" />
                                {t('حجز موعد', 'Book Service')}
                            </Link>
                            <Link
                                href={route('about.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-bold ${
                                    route().current('about.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                <Info className="h-3.5 w-3.5" />
                                {t('من نحن', 'About Us')}
                            </Link>
                            <Link
                                href={route('branches.index')}
                                className={`py-3 border-b-2 whitespace-nowrap inline-flex items-center gap-1.5 text-xs font-bold ${
                                    route().current('branches.*')
                                        ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
                                }`}
                            >
                                <MapPin className="h-3.5 w-3.5" />
                                {t('فروعنا على الخريطة', 'Store Locator')}
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            {/* Professional Mobile App Slide-Over Side Drawer */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-50 md:hidden flex bg-black/55"
                    onClick={() => setMobileOpen(false)}
                >
                    <aside
                        className="w-[82%] max-w-xs h-full bg-[var(--color-surface)] flex flex-col shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Drawer Header / Profile Banner */}
                        <div className="bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] p-5">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2 min-w-0">
                                    {storeSettings?.store_logo && (
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden">
                                            <img
                                                src={storageUrl(storeSettings.store_logo)}
                                                alt={storeSettings.store_name}
                                                className="h-full w-full object-contain"
                                            />
                                        </span>
                                    )}
                                    <span className="text-sm font-extrabold truncate">{storeSettings?.store_name || 'بتروفكس | Petrofix'}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMobileOpen(false)}
                                    className="rounded-lg bg-white/10 p-1.5 text-white cursor-pointer shrink-0"
                                    aria-label={t('إغلاق', 'Close')}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            {auth?.user ? (
                                <Link
                                    href={route('customer.dashboard')}
                                    onClick={() => setMobileOpen(false)}
                                    className="flex items-center gap-3 rounded-xl bg-white/10 p-3"
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white font-extrabold text-sm">
                                        {initials}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-bold truncate">{auth.user.name}</p>
                                        <p className="text-[11px] opacity-75 truncate">{auth.user.email}</p>
                                    </div>
                                    <DirectionalChevron className="h-4 w-4 opacity-70" />
                                </Link>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <Link
                                        href={route('login')}
                                        onClick={() => setMobileOpen(false)}
                                        className="rounded-lg bg-[var(--color-primary)] py-2 text-center text-xs font-bold text-white"
                                    >
                                        {t('تسجيل الدخول', 'Sign In')}
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        onClick={() => setMobileOpen(false)}
                                        className="rounded-lg border border-white/25 py-2 text-center text-xs font-bold text-white"
                                    >
                                        {t('حساب جديد', 'Create Account')}
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Search inside Drawer with Live Results */}
                        <div className="p-4 border-b border-[var(--color-border)] space-y-2.5">
                            <form onSubmit={handleSearch} className="relative flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] focus-within:border-[var(--color-primary)] focus-within:bg-[var(--color-surface)] transition-colors">
                                <Search className="pointer-events-none absolute start-3 h-4 w-4 text-[var(--color-text-muted)]" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={t('ابحث عن منتج...', 'Search products...')}
                                    className="search-input-clean w-full border-0 bg-transparent py-2.5 ps-9 pe-3 text-xs focus:outline-none focus-visible:outline-none focus:ring-0"
                                />
                            </form>

                            {searchQuery.trim().length >= 2 && (
                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] max-h-56 overflow-y-auto divide-y divide-[var(--color-border)]">
                                    {liveLoading ? (
                                        <p className="py-3 text-center text-[11px] text-[var(--color-text-muted)]">
                                            {t('جاري البحث...', 'Searching...')}
                                        </p>
                                    ) : !hasLiveMatches ? (
                                        <p className="py-3 text-center text-[11px] text-[var(--color-text-muted)]">
                                            {t('لا توجد نتائج مطابقة', 'No matching results')}
                                        </p>
                                    ) : (
                                        <>
                                            {liveResults.products.map((prod) => (
                                                <Link
                                                    key={prod.id}
                                                    href={prod.url}
                                                    onClick={() => setMobileOpen(false)}
                                                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-[var(--color-surface)]"
                                                >
                                                    <span className="truncate font-bold text-[var(--color-text)]">{prod.name}</span>
                                                    <span className="shrink-0 font-extrabold text-[var(--color-primary)] tabular-nums">
                                                        <Price amount={prod.sale_price || prod.price} />
                                                    </span>
                                                </Link>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={handleSearch}
                                                className="w-full py-2 text-center text-[11px] font-bold text-[var(--color-primary)] cursor-pointer"
                                            >
                                                {t('عرض كل النتائج', 'View all results')}
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Drawer Links */}
                        <div className="flex-1 overflow-y-auto p-3 space-y-5">
                            <div className="space-y-1">
                                <p className="px-3 text-[11px] font-bold text-[var(--color-text-muted)]">{t('التصفح', 'Browse')}</p>
                                <Link href={route('home')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('home') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <Home className="h-4 w-4" />
                                    {t('الرئيسية', 'Home')}
                                </Link>
                                <Link href={route('products.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('products.index') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <LayoutGrid className="h-4 w-4" />
                                    {t('جميع المنتجات', 'All Products')}
                                </Link>
                                <Link href={route('products.index', { on_sale: 1 })} onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-[var(--color-accent)] hover:bg-[var(--color-bg)]">
                                    <Sparkles className="h-4 w-4" />
                                    {t('العروض والتخفيضات', 'Deals & Offers')}
                                </Link>
                                <Link href={route('vehicles.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-extrabold ${route().current('vehicles.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'text-[var(--color-primary)] hover:bg-[var(--color-bg)]'}`}>
                                    <Car className="h-4 w-4" />
                                    {t('اختر سيارتك (باقة الصيانة)', 'Select Your Car (Bundle)')}
                                </Link>
                                <Link href={route('services.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('services.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <Wrench className="h-4 w-4" />
                                    {t('خدماتنا', 'Our Services')}
                                </Link>
                                <Link href={route('equipment.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('equipment.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <Gauge className="h-4 w-4" />
                                    {t('الأجهزة والتقنيات', 'Equipment')}
                                </Link>
                                <Link href={route('booking.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('booking.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <CalendarCheck className="h-4 w-4" />
                                    {t('حجز موعد صيانة', 'Book Appointment')}
                                </Link>
                                <Link href={route('wholesale.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('wholesale.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <Building2 className="h-4 w-4" />
                                    {t('مبيعات الجملة (B2B)', 'Wholesale (B2B)')}
                                </Link>
                                <Link href={route('about.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('about.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <Info className="h-4 w-4" />
                                    {t('من نحن', 'About Us')}
                                </Link>
                                <Link href={route('branches.index')} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold ${route().current('branches.*') ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'hover:bg-[var(--color-bg)]'}`}>
                                    <MapPin className="h-4 w-4" />
                                    {t('فروعنا على الخريطة', 'Store Locator')}
                                </Link>
                            </div>

                            {navCategories.length > 0 && (
                                <div className="space-y-1 border-t border-[var(--color-border)] pt-4">
                                    <p className="px-3 text-[11px] font-bold text-[var(--color-text-muted)]">{t('الأقسام', 'Categories')}</p>
                                    {navCategories.map((cat) => (
                                        <Link
                                            key={cat.id}
                                            href={route('products.index', { category: cat.slug })}
                                            onClick={() => setMobileOpen(false)}
                                            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-[var(--color-text)] hover:bg-[var(--color-bg)]"
                                        >
                                            <span>{cat.name}</span>
                                            <DirectionalChevron className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                                        </Link>
                                    ))}
                                </div>
                            )}

                            {auth?.user?.is_admin && (
                                <div className="border-t border-[var(--color-border)] pt-4">
                                    <Link
                                        href={route('admin.dashboard')}
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-3 rounded-xl bg-[var(--color-secondary)] px-3.5 py-2.5 text-xs font-bold text-white"
                                    >
                                        <ShieldCheck className="h-4 w-4" />
                                        {t('الانتقال للوحة الإدارة', 'Go to Admin Panel')}
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Drawer Footer */}
                        {auth?.user && (
                            <div className="border-t border-[var(--color-border)] p-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileOpen(false);
                                        router.post(route('logout'));
                                    }}
                                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] py-2.5 text-xs font-bold text-[var(--color-danger)] hover:bg-[#FEE2E2]/40 cursor-pointer"
                                >
                                    <LogOut className="h-4 w-4" />
                                    {t('تسجيل الخروج', 'Sign Out')}
                                </button>
                            </div>
                        )}
                    </aside>
                </div>
            )}

            <main className="flex-1">{children}</main>

            {/* Popup Promotional Banner Modal */}
            {popupOpen && popupBanner && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                    role="dialog"
                    aria-modal="true"
                    onClick={dismissPopup}
                >
                    <div
                        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={dismissPopup}
                            className="absolute top-3 end-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                            aria-label={t('إغلاق الإعلان', 'Close Popup')}
                        >
                            <X className="h-4 w-4" />
                        </button>

                        {popupBanner.image_desktop && (
                            <div className="aspect-[16/9] w-full bg-[var(--color-bg)] overflow-hidden">
                                <img
                                    src={storageUrl(popupBanner.image_desktop)}
                                    alt={popupBanner.title}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        )}

                        <div className="p-6 text-center space-y-3">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-3 py-1 text-[11px] font-bold text-[var(--color-primary)]">
                                <Sparkles className="h-3.5 w-3.5" />
                                {t('عرض خاص', 'Special Offer')}
                            </span>
                            <h3 className="text-xl font-extrabold text-[var(--color-text)]">{popupBanner.title}</h3>
                            {popupBanner.subtitle && (
                                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{popupBanner.subtitle}</p>
                            )}
                            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                                {popupBanner.link_url && (
                                    <Link
                                        href={popupBanner.link_url}
                                        onClick={dismissPopup}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-xs font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                                    >
                                        {popupBanner.button_text || t('اكتشف العرض الآن', 'Explore Offer')}
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={dismissPopup}
                                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                                >
                                    {t('لاحقاً', 'Maybe Later')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Footer */}
            <footer className="border-t border-[var(--color-border)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] mt-16">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
                        <div className="md:col-span-4 space-y-4">
                            <div className="flex items-center gap-3">
                                {storeSettings?.store_logo ? (
                                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden">
                                        <img
                                            src={storageUrl(storeSettings.store_logo)}
                                            alt={storeSettings.store_name}
                                            className="h-full w-full object-contain"
                                        />
                                    </span>
                                ) : (
                                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-extrabold">
                                        <Droplets className="h-5 w-5" />
                                    </span>
                                )}
                                <div>
                                    <h3 className="text-lg font-extrabold leading-tight">{storeSettings?.store_name || 'بتروفكس | Petrofix'}</h3>
                                    <p className="text-[10px] font-bold text-[var(--color-accent)] uppercase tracking-wider">
                                        {t('زيوت أصلية 100% ومعتمدة', '100% Authentic Lubricants')}
                                    </p>
                                </div>
                            </div>
                            <p className="text-xs opacity-80 leading-relaxed">
                                {storeSettings?.store_description}
                            </p>
                            {socialLinks.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                    {socialLinks.map((s) => (
                                        <a
                                            key={s.key}
                                            href={storeSettings.social[s.key]}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold hover:bg-[var(--color-primary)] transition-colors"
                                        >
                                            {s.label}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="md:col-span-3">
                            <h4 className="text-sm font-extrabold mb-4">{t('التسوق السريع', 'Quick Links')}</h4>
                            <ul className="space-y-2.5 text-xs opacity-85">
                                <li><Link href={route('vehicles.index')} className="hover:underline font-bold">{t('اختر سيارتك (باقة الزيت والفلاتر)', 'Select Your Car (Oil & Filters)')}</Link></li>
                                <li><Link href={route('products.index')} className="hover:underline">{t('جميع المنتجات', 'All Products')}</Link></li>
                                <li><Link href={route('services.index')} className="hover:underline">{t('خدمات الصيانة السريعة', 'Quick Auto Services')}</Link></li>
                                <li><Link href={route('equipment.index')} className="hover:underline">{t('الأجهزة والتقنيات', 'Modern Equipment')}</Link></li>
                                <li><Link href={route('booking.index')} className="hover:underline">{t('حجز موعد صيانة', 'Book Service Appointment')}</Link></li>
                                <li><Link href={route('wholesale.index')} className="hover:underline">{t('مبيعات الجملة والورش', 'Wholesale & B2B')}</Link></li>
                                <li><Link href={route('about.index')} className="hover:underline">{t('من نحن', 'About Us')}</Link></li>
                                <li><Link href={route('branches.index')} className="hover:underline">{t('فروعنا على الخريطة', 'Store Locator')}</Link></li>
                            </ul>
                        </div>

                        <div className="md:col-span-2">
                            <h4 className="text-sm font-extrabold mb-4">{t('حساب العميل والسياسات', 'Account & Policies')}</h4>
                            <ul className="space-y-2.5 text-xs opacity-85">
                                <li><Link href={auth?.user ? route('customer.dashboard') : route('login')} className="hover:underline">{t('لوحة العميل', 'My Account')}</Link></li>
                                <li><Link href={auth?.user ? route('customer.orders.index') : route('login')} className="hover:underline">{t('تتبع طلباتي', 'Track Orders')}</Link></li>
                                <li><Link href={route('policy.return')} className="hover:underline">{t('سياسة الاستبدال والاسترجاع', 'Return Policy')}</Link></li>
                                <li><Link href={route('policy.privacy')} className="hover:underline">{t('سياسة الخصوصية', 'Privacy Policy')}</Link></li>
                                <li><Link href={route('policy.terms')} className="hover:underline">{t('الشروط والأحكام', 'Terms & Conditions')}</Link></li>
                                <li><Link href={route('contact.index')} className="hover:underline">{t('اتصل بنا والشكاوى', 'Contact Us')}</Link></li>
                            </ul>
                        </div>

                        <div className="md:col-span-3 space-y-3">
                            <h4 className="text-sm font-extrabold">{t('خدمة العملاء والدفع', 'Support & Payments')}</h4>
                            <div className="space-y-1.5 text-xs opacity-85">
                                {storeSettings?.contact?.email && <p>{t('البريد:', 'Email:')} {storeSettings.contact.email}</p>}
                                {storeSettings?.contact?.phone && <p>{t('الهاتف:', 'Phone:')} <span dir="ltr">{storeSettings.contact.phone}</span></p>}
                                {storeSettings?.contact?.address && <p>{t('العنوان:', 'Address:')} {storeSettings.contact.address}</p>}
                            </div>
                            <div className="pt-2">
                                <p className="text-[11px] opacity-75 mb-2.5 font-semibold">{t('وسائل الدفع الآمنة:', 'Secure Payment Methods:')}</p>
                                <PaymentLogos />
                            </div>
                        </div>
                    </div>

                    <div className="mt-10 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs opacity-70">
                        <p>
                            © {new Date().getFullYear()} {storeSettings?.store_name || 'Store-S'} — {t('جميع الحقوق محفوظة.', 'All rights reserved.')}
                        </p>
                        <p>{t('تجربة تسوق آمنة وموثوقة', 'Safe & Reliable Shopping Experience')}</p>
                    </div>
                </div>
            </footer>

            {/* Floating Professional WhatsApp Button (Managed from Admin Settings) */}
            {whatsappHref && (
                <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('تواصل معنا عبر واتساب', 'Chat with us on WhatsApp')}
                    className="group fixed bottom-24 md:bottom-6 end-4 md:end-6 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#16A34A] text-white p-3.5 md:px-4 md:py-3 shadow-lg hover:bg-[#15803D] transition-all duration-200"
                >
                    <span className="relative flex h-6 w-6 items-center justify-center">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/40 opacity-75" />
                        <MessageCircle className="relative h-6 w-6 fill-white/15" />
                    </span>
                    <span className="hidden md:inline-block text-xs font-extrabold whitespace-nowrap">
                        {t('تواصل عبر واتساب', 'WhatsApp Us')}
                    </span>
                </a>
            )}

            {/* Professional Floating Mobile App Bottom Navigation Dock (Zero Gradients) */}
            <nav
                className="fixed bottom-3 inset-x-3 z-40 md:hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.16)] px-1.5 py-1.5"
                aria-label={t('التنقل السفلي', 'Bottom Navigation')}
            >
                <div className="grid grid-cols-5 items-center">
                    <Link
                        href={route('home')}
                        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors ${
                            route().current('home')
                                ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                    >
                        {route().current('home') && (
                            <span className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-[var(--color-primary)]" />
                        )}
                        <Home className="h-[19px] w-[19px]" strokeWidth={route().current('home') ? 2.4 : 2} />
                        <span>{t('الرئيسية', 'Home')}</span>
                    </Link>

                    <Link
                        href={route('products.index')}
                        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors ${
                            route().current('products.*')
                                ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                    >
                        {route().current('products.*') && (
                            <span className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-[var(--color-primary)]" />
                        )}
                        <LayoutGrid className="h-[19px] w-[19px]" strokeWidth={route().current('products.*') ? 2.4 : 2} />
                        <span>{t('المتجر', 'Shop')}</span>
                    </Link>

                    {/* Elevated Center Cart Action */}
                    <Link
                        href={route('cart.index')}
                        data-cart-target="true"
                        className="relative flex flex-col items-center justify-center -mt-6"
                    >
                        <span
                            className={`relative flex h-13 w-13 items-center justify-center rounded-2xl border-4 border-[var(--color-bg)] shadow-lg transition-transform active:scale-95 ${
                                route().current('cart.*')
                                    ? 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]'
                                    : 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                            }`}
                        >
                            <ShoppingBag className="h-5 w-5" strokeWidth={2.3} />
                            {cartCount > 0 && (
                                <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1 text-[10px] font-extrabold text-white tabular-nums shadow-sm">
                                    {cartCount}
                                </span>
                            )}
                        </span>
                        <span
                            className={`mt-1 text-[10px] font-extrabold ${
                                route().current('cart.*') ? 'text-[var(--color-primary)]' : 'text-[var(--color-text)]'
                            }`}
                        >
                            {t('السلة', 'Cart')}
                        </span>
                    </Link>

                    <Link
                        href={route('booking.index')}
                        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors ${
                            route().current('booking.*') || route().current('services.*')
                                ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                    >
                        {(route().current('booking.*') || route().current('services.*')) && (
                            <span className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-[var(--color-primary)]" />
                        )}
                        <CalendarCheck className="h-[19px] w-[19px]" strokeWidth={route().current('booking.*') ? 2.4 : 2} />
                        <span>{t('حجز موعد', 'Book')}</span>
                    </Link>

                    <Link
                        href={auth?.user ? route('customer.dashboard') : route('login')}
                        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors ${
                            route().current('customer.*')
                                ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                    >
                        {route().current('customer.*') && (
                            <span className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-[var(--color-primary)]" />
                        )}
                        <User className="h-[19px] w-[19px]" strokeWidth={route().current('customer.*') ? 2.4 : 2} />
                        <span>{t('حسابي', 'Account')}</span>
                    </Link>
                </div>
            </nav>

            {/* Animated Graphic Floating Vehicle Finder Button */}
            <FloatingVehicleFinderButton />
        </div>
    );
}
