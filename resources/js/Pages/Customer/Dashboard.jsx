import { Head, Link, usePage } from '@inertiajs/react';
import { Bookmark, MapPin, Package, ShoppingBag } from 'lucide-react';
import CustomerLayout from '@/Layouts/CustomerLayout';
import Badge from '@/Components/UI/Badge';
import { Price } from '@/Components/UI/CurrencySymbol';
import { ORDER_STATUS_META, getOrderStatusLabel } from '@/lib/orderStatus';
import { useI18n } from '@/lib/i18n';

export default function CustomerDashboard({ stats = {}, recentOrders = [] }) {
    const { auth, storeSettings } = usePage().props;
    const { t, locale, currency } = useI18n();
    const cur = currency(storeSettings);

    const cards = [
        { label: t('إجمالي الطلبات', 'Total Orders'), value: stats.orders_count ?? 0, icon: ShoppingBag },
        { label: t('طلبات جارية', 'Active Orders'), value: stats.active_orders_count ?? 0, icon: Package },
        { label: t('المفضلة', 'Wishlist'), value: stats.wishlist_count ?? 0, icon: Bookmark },
        { label: t('العناوين المحفوظة', 'Saved Addresses'), value: stats.addresses_count ?? 0, icon: MapPin },
    ];

    return (
        <CustomerLayout title={t('ملخص الحساب', 'Account Overview')}>
            <Head title={t('حسابي', 'My Account')} />
            <div className="space-y-6">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                    <h2 className="text-lg font-bold">
                        {t(`مرحباً بك، ${auth?.user?.name}`, `Welcome back, ${auth?.user?.name}`)}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                        {t(
                            'تابع طلباتك وروابط التتبع وتواصل مع المتجر بسهولة من لوحة التحكم الخاصة بك.',
                            'Track your orders, check shipment links, and chat directly with our store from your dashboard.'
                        )}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {cards.map((c) => {
                        const Icon = c.icon;
                        return (
                            <div key={c.label} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-[var(--color-text-muted)]">{c.label}</p>
                                    <p className="mt-1 text-xl font-bold">{c.value}</p>
                                </div>
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-bg)] text-[var(--color-primary)]">
                                    <Icon className="h-5 w-5" />
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
                        <h3 className="text-sm font-bold">{t('أحدث الطلبات', 'Recent Orders')}</h3>
                        <Link href={route('customer.orders.index')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
                            {t('عرض الكل', 'View All')}
                        </Link>
                    </div>
                    {recentOrders.length === 0 ? (
                        <div className="p-8 text-center text-sm text-[var(--color-text-muted)]">
                            {t('لم تقم بأي طلبات بعد.', "You haven't placed any orders yet.")}
                        </div>
                    ) : (
                        <div className="divide-y divide-[var(--color-border)]">
                            {recentOrders.map((order) => {
                                const st = ORDER_STATUS_META[order.status] || { variant: 'neutral' };
                                return (
                                    <Link
                                        key={order.id}
                                        href={route('customer.orders.show', order.id)}
                                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--color-bg)] transition-colors"
                                    >
                                        <div>
                                            <p className="font-mono text-sm font-bold text-[var(--color-primary)]">{order.order_number}</p>
                                            <p className="text-xs text-[var(--color-text-muted)]">
                                                {t(`${order.items_count} منتجات`, `${order.items_count} items`)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Badge variant={st.variant}>{getOrderStatusLabel(order.status, locale)}</Badge>
                                            <span className="text-sm font-bold"><Price amount={order.total} /></span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </CustomerLayout>
    );
}
