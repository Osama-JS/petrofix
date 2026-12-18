import { Link, usePage, router } from '@inertiajs/react';
import axios from 'axios';
import {
    LayoutDashboard, BarChart3, Activity, Package, FolderTree, ShoppingCart, Tag, Image,
    Star, MapPin, Info, FileText, Settings, CreditCard, Server, LogOut, Store, Menu, X,
    PanelRightClose, PanelRightOpen, Plus, ExternalLink, Search, Bell, Mail, Users, ShieldCheck, Command, ChevronLeft, ChevronRight, CalendarCheck, Building2, Cpu, Car
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import FlashToaster from '@/Components/UI/FlashToaster';
import LanguageSwitcher from '@/Components/UI/LanguageSwitcher';
import ThemeToggle from '@/Components/UI/ThemeToggle';
import NotificationBell from '@/Components/UI/NotificationBell';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function AdminLayout({ title, subtitle = null, actions = null, children }) {
    const { auth, storeSettings, adminBadges } = usePage().props;
    const { isRtl, t } = useI18n();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);

    // Global Search State
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchLoading, setSearchLoading] = useState(false);
    const [results, setResults] = useState({ orders: [], products: [], categories: [], customers: [], coupons: [] });
    const searchInputRef = useRef(null);

    const userPerms = Array.isArray(auth?.user?.permissions) ? auth.user.permissions : [];
    const isSuperAdmin = auth?.user?.role === 'super_admin';
    const canSee = (perm) => !perm || isSuperAdmin || userPerms.includes(perm);

    const rawNavGroups = [
        {
            title: t('نظرة عامة', 'Overview'),
            items: [
                { label: t('لوحة التحكم', 'Dashboard'), routeName: 'admin.dashboard', match: 'admin.dashboard', icon: LayoutDashboard },
                { label: t('التقارير والإحصائيات', 'Analytics & Reports'), routeName: 'admin.analytics.index', match: 'admin.analytics.*', icon: BarChart3, permission: 'view_analytics' },
                { label: t('تقارير النمو والطباعة (PDF)', 'Business Reports (PDF)'), routeName: 'admin.reports.index', match: 'admin.reports.*', icon: FileText, permission: 'view_analytics' },
                { label: t('الزوار واكتساب العملاء', 'Traffic & Acquisition'), routeName: 'admin.traffic.index', match: 'admin.traffic.*', icon: Activity, permission: 'view_analytics' },
            ],
        },
        {
            title: t('المبيعات والمنتجات', 'Sales & Catalog'),
            items: [
                { label: t('الطلبات والشات', 'Orders & Chat'), routeName: 'admin.orders.index', match: 'admin.orders.*', icon: ShoppingCart, badgeKey: 'orders', permission: 'manage_orders' },
                { label: t('حجوزات الصيانة', 'Service Bookings'), routeName: 'admin.appointments.index', match: 'admin.appointments.*', icon: CalendarCheck, badgeKey: 'pending_appointments', permission: 'manage_appointments' },
                { label: t('طلبات الجملة (B2B)', 'Wholesale (B2B)'), routeName: 'admin.wholesale.index', match: 'admin.wholesale.*', icon: Building2, badgeKey: 'new_wholesale', permission: 'manage_wholesale' },
                { label: t('التحويلات البنكية', 'Bank Transfers'), routeName: 'admin.bank-transfers.index', match: 'admin.bank-transfers.*', icon: CreditCard, permission: 'manage_orders' },
                { label: t('المنتجات والمخزون', 'Products & Inventory'), routeName: 'admin.products.index', match: 'admin.products.*', icon: Package, badgeKey: 'low_stock', permission: 'manage_products' },
                { label: t('السيارات والباقات', 'Vehicles & Bundles'), routeName: 'admin.vehicles.index', match: 'admin.vehicles.*', icon: Car, permission: 'manage_vehicles' },
                { label: t('الأقسام والعلامات', 'Categories & Brands'), routeName: 'admin.categories.index', match: 'admin.categories.*', icon: FolderTree, permission: 'manage_products' },
            ],
        },
        {
            title: t('التسويق والتفاعل', 'Marketing & Engagement'),
            items: [
                { label: t('الكوبونات والعروض', 'Coupons & Offers'), routeName: 'admin.coupons.index', match: 'admin.coupons.*', icon: Tag, permission: 'manage_coupons' },
                { label: t('الإعلانات والبنرات', 'Ads & Banners'), routeName: 'admin.banners.index', match: 'admin.banners.*', icon: Image, permission: 'manage_banners' },
                { label: t('التقييمات والآراء', 'Reviews & Ratings'), routeName: 'admin.reviews.index', match: 'admin.reviews.*', icon: Star, badgeKey: 'pending_reviews', permission: 'manage_reviews' },
                { label: t('الفروع والخرائط', 'Branches & Maps'), routeName: 'admin.branches.index', match: 'admin.branches.*', icon: MapPin, permission: 'manage_content' },
                { label: t('صفحة من نحن', 'About Us Page'), routeName: 'admin.about.index', match: 'admin.about.*', icon: Info, permission: 'manage_content' },
                { label: t('الأجهزة والتقنيات', 'Equipment & Machines'), routeName: 'admin.equipment.index', match: 'admin.equipment.*', icon: Cpu, permission: 'manage_equipment' },
                { label: t('إدارة محتوى الموقع', 'Site Content (CMS)'), routeName: 'admin.content.index', match: 'admin.content.*', icon: FileText, permission: 'manage_content' },
                { label: t('رسائل اتصل بنا', 'Contact Messages'), routeName: 'admin.messages.index', match: 'admin.messages.*', icon: Mail, permission: 'manage_content' },
                { label: t('إدارة الإشعارات', 'Notifications Center'), routeName: 'admin.notifications.index', match: 'admin.notifications.*', icon: Bell, permission: 'manage_notifications' },
            ],
        },
        {
            title: t('المستخدمون والصلاحيات', 'Users & Access'),
            items: [
                { label: t('إدارة العملاء', 'Customers'), routeName: 'admin.customers.index', match: 'admin.customers.*', icon: Users, permission: 'manage_customers' },
                { label: t('الإداريون والصلاحيات', 'Admins & Permissions'), routeName: 'admin.staff.index', match: 'admin.staff.*', icon: ShieldCheck, permission: 'manage_staff' },
                { label: t('سجل عمليات الإداريين', 'Audit Logs'), routeName: 'admin.audit-logs.index', match: 'admin.audit-logs.*', icon: Activity, permission: 'manage_system' },
                { label: t('ملفي الشخصي', 'My Profile'), routeName: 'admin.profile.index', match: 'admin.profile.*', icon: Settings },
            ],
        },
        {
            title: t('الإعدادات والربط', 'Settings & Integrations'),
            items: [
                { label: t('بوابات الدفع', 'Payment Gateways'), routeName: 'admin.settings.payments', match: 'admin.settings.payments', icon: CreditCard, permission: 'manage_settings' },
                { label: t('إعدادات المتجر', 'Store Settings'), routeName: 'admin.settings.index', match: 'admin.settings.index', icon: Settings, permission: 'manage_settings' },
                { label: t('حالة النظام والسيرفر', 'System & Server'), routeName: 'admin.system.index', match: 'admin.system.*', icon: Server, permission: 'manage_system' },
            ],
        },
    ];

    const navGroups = rawNavGroups
        .map((group) => ({ ...group, items: group.items.filter((item) => canSee(item.permission)) }))
        .filter((group) => group.items.length > 0);

    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen(true);
            } else if (e.key === 'Escape') {
                setSearchOpen(false);
                setNotifOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        if (searchOpen) {
            setTimeout(() => searchInputRef.current?.focus(), 60);
        }
    }, [searchOpen]);

    useEffect(() => {
        if (!searchOpen) return;
        const q = searchQuery.trim();
        if (q.length < 2) {
            setResults({ orders: [], products: [], categories: [], customers: [], coupons: [] });
            return;
        }
        const timer = setTimeout(() => {
            setSearchLoading(true);
            axios
                .get(route('admin.global-search'), { params: { q } })
                .then((res) => setResults(res.data))
                .catch(() => {})
                .finally(() => setSearchLoading(false));
        }, 250);
        return () => clearTimeout(timer);
    }, [searchQuery, searchOpen]);

    const getBadgeCount = (key) => {
        if (!adminBadges || !key) return 0;
        if (key === 'orders') return (adminBadges.pending_orders || 0) + (adminBadges.unread_messages || 0);
        return adminBadges[key] || 0;
    };

    const totalNotifications =
        (adminBadges?.pending_orders || 0) +
        (adminBadges?.unread_messages || 0) +
        (adminBadges?.low_stock || 0) +
        (adminBadges?.pending_reviews || 0);

    const modeStatus = storeSettings?.modes?.maintenance_enabled
        ? { label: t('وضع الصيانة', 'Maintenance Mode'), dot: 'bg-[var(--color-danger)]', text: 'text-[var(--color-danger)]' }
        : storeSettings?.modes?.coming_soon_enabled
            ? { label: t('وضع قريباً', 'Coming Soon'), dot: 'bg-[var(--color-warning)]', text: 'text-[var(--color-warning)]' }
            : { label: t('المتجر مفتوح', 'Store Live'), dot: 'bg-[var(--color-success)]', text: 'text-[var(--color-success)]' };

    const initials = (auth?.user?.name || 'A').trim().slice(0, 2);

    const searchSections = [
        { key: 'orders', label: t('الطلبات', 'Orders'), icon: ShoppingCart },
        { key: 'products', label: t('المنتجات', 'Products'), icon: Package },
        { key: 'categories', label: t('الأقسام', 'Categories'), icon: FolderTree },
        { key: 'customers', label: t('العملاء', 'Customers'), icon: Users },
        { key: 'coupons', label: t('الكوبونات', 'Coupons'), icon: Tag },
    ];
    const hasAnyResult = searchSections.some((s) => (results[s.key] || []).length > 0);
    const isDashboard = route().current('admin.dashboard');
    const closedTranslate = isRtl ? 'translate-x-full' : '-translate-x-full';

    return (
        <div className="min-h-screen flex bg-[var(--color-bg)] text-[var(--color-text)]">
            <FlashToaster />

            {sidebarOpen && (
                <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar — fixed viewport height with independent scroll */}
            <aside
                className={`fixed inset-y-0 start-0 z-40 h-screen border-e border-white/10 bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] flex flex-col transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
                    collapsed ? 'lg:w-20' : 'lg:w-64'
                } w-64 ${sidebarOpen ? 'translate-x-0' : `${closedTranslate} lg:translate-x-0`}`}
            >
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
                    {!collapsed ? (
                        <Link href={route('admin.dashboard')} className="flex items-center gap-2.5 min-w-0">
                            {storeSettings?.store_logo ? (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden">
                                    <img
                                        src={storageUrl(storeSettings.store_logo)}
                                        alt={storeSettings.store_name || 'Petrofix'}
                                        className="h-full w-full object-contain"
                                    />
                                </span>
                            ) : (
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-extrabold text-sm">
                                    P
                                </span>
                            )}
                            <div className="min-w-0">
                                <p className="font-bold text-sm truncate">{storeSettings?.store_name || 'بتروفكس | Petrofix'}</p>
                                <p className="text-[11px] opacity-65">{t('لوحة التحكم', 'Admin Panel')}</p>
                            </div>
                        </Link>
                    ) : (
                        storeSettings?.store_logo && (
                            <Link
                                href={route('admin.dashboard')}
                                title={storeSettings?.store_name || 'Petrofix'}
                                className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden"
                            >
                                <img
                                    src={storageUrl(storeSettings.store_logo)}
                                    alt={storeSettings.store_name || 'Petrofix'}
                                    className="h-full w-full object-contain"
                                />
                            </Link>
                        )
                    )}

                    <button
                        type="button"
                        onClick={() => setCollapsed(!collapsed)}
                        className={`hidden lg:inline-flex rounded-lg p-2 text-white/75 hover:bg-white/10 hover:text-white cursor-pointer ${collapsed && !storeSettings?.store_logo ? 'mx-auto' : ''}`}
                        title={collapsed ? t('توسيع القائمة', 'Expand Sidebar') : t('طي القائمة', 'Collapse Sidebar')}
                    >
                        {collapsed
                            ? <PanelRightOpen className={`h-4 w-4 ${!isRtl ? 'rotate-180' : ''}`} />
                            : <PanelRightClose className={`h-4 w-4 ${!isRtl ? 'rotate-180' : ''}`} />}
                    </button>

                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-5">
                    {navGroups.map((group) => (
                        <div key={group.title}>
                            {!collapsed && (
                                <p className="px-3 mb-2 text-[11px] font-bold text-white/45">{group.title}</p>
                            )}
                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = route().current(item.match);
                                    const badge = getBadgeCount(item.badgeKey);

                                    return (
                                        <Link
                                            key={item.routeName}
                                            href={route(item.routeName)}
                                            title={collapsed ? item.label : undefined}
                                            className={`group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                                                active
                                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                                            }`}
                                        >
                                            <span className={`flex items-center gap-3 min-w-0 ${collapsed ? 'mx-auto' : ''}`}>
                                                <Icon className="h-4 w-4 shrink-0" />
                                                {!collapsed && <span className="truncate">{item.label}</span>}
                                            </span>
                                            {!collapsed && badge > 0 && (
                                                <span
                                                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                                                        active
                                                            ? 'bg-white text-[var(--color-primary)]'
                                                            : 'bg-[var(--color-accent)] text-white'
                                                    }`}
                                                >
                                                    {badge}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="border-t border-white/10 p-3 space-y-1 shrink-0">
                    <a
                        href={route('home')}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t('زيارة المتجر', 'Visit Storefront')}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white ${collapsed ? 'justify-center' : ''}`}
                    >
                        <Store className="h-4 w-4 shrink-0" />
                        {!collapsed && <span>{t('زيارة المتجر', 'Visit Storefront')}</span>}
                    </a>
                    <button
                        type="button"
                        onClick={() => router.post(route('logout'))}
                        title={t('تسجيل الخروج', 'Sign Out')}
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-red-300 hover:bg-white/10 cursor-pointer ${collapsed ? 'justify-center' : ''}`}
                    >
                        <LogOut className="h-4 w-4 shrink-0" />
                        {!collapsed && <span>{t('تسجيل الخروج', 'Sign Out')}</span>}
                    </button>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Clean Utility Top Navbar */}
                <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden rounded-lg border border-[var(--color-border)] p-2 hover:bg-[var(--color-bg)] cursor-pointer"
                        >
                            <Menu className="h-4 w-4" />
                        </button>

                        {/* Global Search Trigger */}
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            className="flex items-center justify-between gap-3 w-full max-w-md rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-xs text-[var(--color-text-muted)] hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                        >
                            <span className="inline-flex items-center gap-2 truncate">
                                <Search className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                                <span className="truncate">
                                    {t('بحث عام في الطلبات، المنتجات، العملاء...', 'Search orders, products, customers...')}
                                </span>
                            </span>
                            <kbd className="hidden sm:inline-flex items-center rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-bold shrink-0">
                                Ctrl K
                            </kbd>
                        </button>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                        <Link
                            href={route('admin.settings.index')}
                            className="hidden xl:inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-bold"
                        >
                            <span className={`h-2 w-2 rounded-full ${modeStatus.dot}`} />
                            <span className={modeStatus.text}>{modeStatus.label}</span>
                        </Link>

                        {/* Theme Mode Toggle (Light / Dark) */}
                        <ThemeToggle />

                        {/* Language Switcher */}
                        <LanguageSwitcher />

                        {/* Live In-App + Browser Notifications Bell */}
                        <NotificationBell variant="admin" adminBadges={adminBadges} />

                        <Link
                            href={route('admin.products.create')}
                            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {t('منتج جديد', 'New Product')}
                        </Link>

                        <a
                            href={route('home')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hidden sm:inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2 text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
                            title={t('معاينة المتجر', 'View Storefront')}
                        >
                            <ExternalLink className="h-4 w-4" />
                        </a>

                        <div className="flex items-center gap-2 border-s border-[var(--color-border)] ps-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] text-xs font-bold">
                                {initials}
                            </div>
                            <div className="hidden lg:block leading-tight">
                                <p className="text-xs font-bold text-[var(--color-text)]">{auth?.user?.name}</p>
                                <p className="text-[11px] text-[var(--color-text-muted)]">{auth?.user?.role_label || t('مدير', 'Admin')}</p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Dedicated Transparent Page Header */}
                {title && (
                    <div className="bg-transparent">
                        <div className="max-w-[1600px] w-full mx-auto px-4 pt-6 pb-1 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)] mb-1">
                                    <Link href={route('admin.dashboard')} className="hover:text-[var(--color-primary)]">
                                        {t('لوحة التحكم', 'Dashboard')}
                                    </Link>
                                    {!isDashboard && (
                                        <>
                                            {isRtl ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                            <span className="text-[var(--color-primary)] font-semibold">{title}</span>
                                        </>
                                    )}
                                </div>
                                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text)] tracking-tight">
                                    {title}
                                </h1>
                                {subtitle && (
                                    <p className="mt-1 text-xs sm:text-sm text-[var(--color-text-muted)]">{subtitle}</p>
                                )}
                            </div>
                            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
                        </div>
                    </div>
                )}

                <main className="flex-1 p-4 sm:p-6 lg:px-8 lg:pt-5 lg:pb-8 max-w-[1600px] w-full mx-auto">{children}</main>
            </div>

            {/* Global Search Modal (Ctrl + K) */}
            {searchOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-16 sm:pt-24"
                    onClick={() => setSearchOpen(false)}
                >
                    <div
                        className="w-full max-w-xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3.5">
                            <Search className="h-5 w-5 text-[var(--color-primary)] shrink-0" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t(
                                    'ابحث برقم الطلب، اسم المنتج أو SKU، اسم العميل، القسم، أو الكوبون...',
                                    'Search by order #, product name or SKU, customer, category, or coupon...'
                                )}
                                className="search-input-clean flex-1 border-0 bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus-visible:outline-none focus:ring-0"
                            />
                            <button
                                type="button"
                                onClick={() => setSearchOpen(false)}
                                className="rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
                            {searchQuery.trim().length < 2 ? (
                                <div className="py-8 text-center text-xs text-[var(--color-text-muted)] space-y-2">
                                    <Command className="mx-auto h-7 w-7 opacity-40" />
                                    <p>{t('اكتب حرفين على الأقل للبحث الفوري في جميع أقسام لوحة التحكم.', 'Type at least 2 characters to search across the admin panel.')}</p>
                                </div>
                            ) : searchLoading ? (
                                <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">{t('جاري البحث...', 'Searching...')}</p>
                            ) : !hasAnyResult ? (
                                <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">
                                    {t(`لا توجد نتائج مطابقة لـ "${searchQuery}".`, `No results matching "${searchQuery}".`)}
                                </p>
                            ) : (
                                searchSections.map((sec) => {
                                    const items = results[sec.key] || [];
                                    if (items.length === 0) return null;
                                    const Icon = sec.icon;
                                    return (
                                        <div key={sec.key}>
                                            <p className="px-2.5 mb-1.5 text-[11px] font-bold text-[var(--color-text-muted)] flex items-center gap-1.5">
                                                <Icon className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                {sec.label}
                                            </p>
                                            <div className="space-y-1">
                                                {items.map((item) => (
                                                    <Link
                                                        key={`${sec.key}-${item.id}`}
                                                        href={item.url}
                                                        onClick={() => setSearchOpen(false)}
                                                        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-[var(--color-bg)] transition-colors"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-bold text-[var(--color-text)] truncate">{item.title}</p>
                                                            <p className="text-xs text-[var(--color-text-muted)] truncate">{item.subtitle}</p>
                                                        </div>
                                                        <span className="text-[11px] font-semibold text-[var(--color-primary)] shrink-0">{t('فتح', 'Open')}</span>
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
