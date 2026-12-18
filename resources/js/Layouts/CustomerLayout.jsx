import { Link, router, usePage } from '@inertiajs/react';
import { LayoutDashboard, ShoppingBag, Bookmark, MapPin, User, LogOut } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { useI18n } from '@/lib/i18n';

export default function CustomerLayout({ title, children }) {
    const { auth } = usePage().props;
    const { t } = useI18n();
    const initials = (auth?.user?.name || 'U').trim().slice(0, 2);

    const customerNav = [
        { label: t('ملخص الحساب', 'Account Overview'), routeName: 'customer.dashboard', match: 'customer.dashboard', icon: LayoutDashboard },
        { label: t('طلباتي وتتبع الشحنات', 'Orders & Tracking'), routeName: 'customer.orders.index', match: 'customer.orders.*', icon: ShoppingBag },
        { label: t('المفضلة', 'Wishlist'), routeName: 'customer.wishlist.index', match: 'customer.wishlist.*', icon: Bookmark },
        { label: t('عناويني', 'My Addresses'), routeName: 'customer.addresses.index', match: 'customer.addresses.*', icon: MapPin },
        { label: t('الملف الشخصي', 'Profile Settings'), routeName: 'customer.profile.index', match: 'customer.profile.*', icon: User },
    ];

    return (
        <StorefrontLayout>
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <aside className="lg:col-span-3 space-y-4">
                        {/* Customer Profile Mini Card */}
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-extrabold text-base">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <p className="font-bold text-sm text-[var(--color-text)] truncate">{auth?.user?.name}</p>
                                <p className="text-xs text-[var(--color-text-muted)] truncate">{auth?.user?.email}</p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                            <nav className="space-y-1">
                                {customerNav.map((item) => {
                                    const Icon = item.icon;
                                    const active = route().current(item.match);
                                    return (
                                        <Link
                                            key={item.routeName}
                                            href={route(item.routeName)}
                                            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                                                active
                                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-xs'
                                                    : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                                            }`}
                                        >
                                            <Icon className="h-4 w-4 shrink-0" />
                                            {item.label}
                                        </Link>
                                    );
                                })}
                                <div className="pt-2 mt-2 border-t border-[var(--color-border)]">
                                    <button
                                        type="button"
                                        onClick={() => router.post(route('logout'))}
                                        className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--color-danger)] hover:bg-[#FEE2E2]/50 cursor-pointer"
                                    >
                                        <LogOut className="h-4 w-4 shrink-0" />
                                        {t('تسجيل الخروج', 'Sign Out')}
                                    </button>
                                </div>
                            </nav>
                        </div>
                    </aside>

                    <section className="lg:col-span-9">
                        {title && (
                            <div className="mb-5 border-b border-[var(--color-border)] pb-3">
                                <h1 className="text-xl font-extrabold text-[var(--color-text)]">{title}</h1>
                            </div>
                        )}
                        {children}
                    </section>
                </div>
            </div>
        </StorefrontLayout>
    );
}
