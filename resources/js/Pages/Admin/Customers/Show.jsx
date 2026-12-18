import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    Activity, ArrowLeft, ArrowRight, Bell, BellRing, CheckCircle2, Clock, Globe, Mail, MapPin,
    Package, Phone, Send, ShoppingBag, ShoppingCart, Wallet
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import Modal from '@/Components/UI/Modal';
import SelectInput from '@/Components/UI/SelectInput';
import { Price } from '@/Components/UI/CurrencySymbol';
import { ORDER_STATUS_META, PAYMENT_STATUS_META, getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel } from '@/lib/orderStatus';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function AdminCustomerShow({
    customer,
    summary = {},
    orders = [],
    addresses = [],
    currentCart = {},
    recentVisits = [],
    mailConfigured = false,
}) {
    const { t, isRtl, locale } = useI18n();
    const BackArrow = isRtl ? ArrowRight : ArrowLeft;

    const [notifyOpen, setNotifyOpen] = useState(false);
    const [sending, setSending] = useState(false);
    const [notifyForm, setNotifyForm] = useState({
        category: 'announcement',
        title_ar: '',
        title_en: '',
        body_ar: '',
        body_en: '',
        action_url: '',
        send_in_app: true,
        send_browser: true,
        send_email: false,
    });

    const categoryOptions = [
        { value: 'announcement', label: t('إعلان / رسالة مباشرة', 'Direct Message') },
        { value: 'offer', label: t('عرض خاص للعميل', 'Special Offer') },
        { value: 'order', label: t('تحديث طلب', 'Order Update') },
        { value: 'alert', label: t('تنبيه هام', 'Important Alert') },
    ];

    const submitDirectNotification = async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        try {
            const res = await axios.post(route('admin.customers.notify', customer.id), notifyForm, {
                headers: { Accept: 'application/json' },
            });
            if (res.data?.success) {
                toast.success(res.data.message || t('تم إرسال الإشعار للعميل بنجاح.', 'Notification sent to customer.'));
                setNotifyOpen(false);
                setNotifyForm((prev) => ({ ...prev, title_ar: '', title_en: '', body_ar: '', body_en: '', action_url: '' }));
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر إرسال الإشعار.', 'Failed to send notification.'));
        } finally {
            setSending(false);
        }
    };

    const cartItems = currentCart?.items || [];

    return (
        <AdminLayout
            title={t(`ملف العميل — ${customer.name}`, `Customer Profile — ${customer.name}`)}
            subtitle={t('عرض شامل لبيانات العميل، حالة اتصاله الآن، سلة مشترياته الحالية، سجل الطلبات، ونشاطه داخل المتجر.', 'Complete 360° view of customer profile, live online status, active cart, orders, and site activity.')}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <Link href={route('admin.customers.index')}>
                        <Button variant="outline" size="sm">
                            <BackArrow className="h-4 w-4" />
                            {t('العودة للعملاء', 'Back to Customers')}
                        </Button>
                    </Link>
                    <Button size="sm" onClick={() => setNotifyOpen(true)}>
                        <Send className="h-4 w-4" />
                        {t('إرسال إشعار مباشر للعميل', 'Send Direct Notification')}
                    </Button>
                </div>
            }
        >
            <Head title={t(`ملف العميل: ${customer.name}`, `Customer: ${customer.name}`)} />

            <div className="space-y-6">
                {/* Profile Header + Online Presence Banner */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4">
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] text-lg font-extrabold">
                            {(customer.name || 'C').slice(0, 2)}
                            <span
                                className={`absolute -bottom-1 -end-1 h-4 w-4 rounded-full border-2 border-[var(--color-surface)] ${
                                    customer.is_online ? 'bg-[var(--color-success)]' : 'bg-[var(--color-text-muted)]'
                                }`}
                                title={customer.is_online ? t('متصل الآن', 'Online Now') : t('غير متصل', 'Offline')}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-lg font-extrabold text-[var(--color-text)]">{customer.name}</h2>
                                <Badge variant={customer.is_online ? 'success' : 'neutral'}>
                                    {customer.is_online ? t('● متصل ونشط الآن في المتجر', '● Online Now') : t('غير متصل حالياً', 'Offline')}
                                </Badge>
                                <Badge variant={customer.is_active ? 'primary' : 'danger'}>
                                    {customer.is_active ? t('حساب مفعّل', 'Active Account') : t('حساب موقوف', 'Suspended')}
                                </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-muted)]">
                                <span className="inline-flex items-center gap-1.5">
                                    <Mail className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                    {customer.email}
                                </span>
                                {customer.phone && (
                                    <span className="inline-flex items-center gap-1.5" dir="ltr">
                                        <Phone className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                        {customer.phone}
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                    {t('آخر نشاط:', 'Last Seen:')}{' '}
                                    {customer.last_seen_at
                                        ? new Date(customer.last_seen_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA')
                                        : t('غير مسجل', 'N/A')}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 shrink-0">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-center">
                            <p className="text-[11px] text-[var(--color-text-muted)]">{t('إجمالي المشتريات', 'Total Spent')}</p>
                            <p className="mt-1 text-base font-extrabold text-[var(--color-primary)]">
                                <Price amount={Number(summary.total_spent || 0).toFixed(2)} />
                            </p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-center">
                            <p className="text-[11px] text-[var(--color-text-muted)]">{t('الطلبات', 'Orders')}</p>
                            <p className="mt-1 text-base font-extrabold tabular-nums">{summary.orders_count ?? 0}</p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-center">
                            <p className="text-[11px] text-[var(--color-text-muted)]">{t('في السلة الآن', 'In Cart Now')}</p>
                            <p className="mt-1 text-base font-extrabold tabular-nums">{summary.cart_items_count ?? 0}</p>
                        </div>
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-center">
                            <p className="text-[11px] text-[var(--color-text-muted)]">{t('زيارات الصفحات', 'Page Visits')}</p>
                            <p className="mt-1 text-base font-extrabold tabular-nums">{summary.visits_count ?? 0}</p>
                        </div>
                    </div>
                </div>

                {/* Main Grid: Orders + Active Cart & Activity */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Left 7 cols: Purchase History + Site Activity */}
                    <div className="lg:col-span-7 space-y-6">
                        {/* Purchase History */}
                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                <h3 className="text-sm font-extrabold flex items-center gap-2">
                                    <ShoppingBag className="h-4 w-4 text-[var(--color-primary)]" />
                                    {t(`سجلات المشتريات والطلبات (${orders.length})`, `Purchase History & Orders (${orders.length})`)}
                                </h3>
                            </div>

                            {orders.length === 0 ? (
                                <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">
                                    {t('لم يقم هذا العميل بأي طلبات حتى الآن.', 'No orders placed by this customer yet.')}
                                </p>
                            ) : (
                                <div className="divide-y divide-[var(--color-border)]">
                                    {orders.map((ord) => {
                                        const st = ORDER_STATUS_META[ord.status] || { variant: 'neutral' };
                                        const pst = PAYMENT_STATUS_META[ord.payment_status] || { variant: 'neutral' };
                                        return (
                                            <Link
                                                key={ord.id}
                                                href={route('admin.orders.show', ord.id)}
                                                className="flex flex-wrap items-center justify-between gap-3 py-3.5 hover:bg-[var(--color-bg)] px-2 rounded-xl transition-colors"
                                            >
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-mono text-xs font-extrabold text-[var(--color-primary)]">{ord.order_number}</span>
                                                        <Badge variant={st.variant}>{getOrderStatusLabel(ord.status, locale)}</Badge>
                                                        <Badge variant={pst.variant}>{getPaymentStatusLabel(ord.payment_status, locale)}</Badge>
                                                    </div>
                                                    <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                                                        {t(`${ord.items_count} منتجات`, `${ord.items_count} items`)} •{' '}
                                                        {getPaymentMethodLabel(ord.payment_method, locale)} •{' '}
                                                        {ord.created_at ? new Date(ord.created_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ar-SA') : ''}
                                                    </p>
                                                </div>
                                                <span className="text-sm font-extrabold text-[var(--color-text)]">
                                                    <Price amount={ord.total} />
                                                </span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Website Activity Log */}
                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                <h3 className="text-sm font-extrabold flex items-center gap-2">
                                    <Activity className="h-4 w-4 text-[var(--color-primary)]" />
                                    {t('نشاط العميل في الموقع (آخر 25 زيارة)', 'Website Activity Log (Last 25 Visits)')}
                                </h3>
                            </div>

                            {recentVisits.length === 0 ? (
                                <p className="py-6 text-center text-xs text-[var(--color-text-muted)]">
                                    {t('لا توجد زيارات مسجلة لهذا العميل بعد.', 'No recorded page visits for this customer yet.')}
                                </p>
                            ) : (
                                <div className="max-h-80 overflow-y-auto divide-y divide-[var(--color-border)] text-xs">
                                    {recentVisits.map((v) => (
                                        <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Globe className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                                                <span className="font-mono text-[11px] font-bold truncate" dir="ltr">/{v.path || ''}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-muted)] shrink-0">
                                                {v.device_type && <Badge variant="neutral">{v.device_type}</Badge>}
                                                {v.browser && <span>{v.browser}</span>}
                                                <span className="tabular-nums">
                                                    {v.visited_at ? new Date(v.visited_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA') : ''}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right 5 cols: Live Current Cart + Saved Addresses */}
                    <div className="lg:col-span-5 space-y-6">
                        {/* Current Live Cart */}
                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                                <h3 className="text-sm font-extrabold flex items-center gap-2">
                                    <ShoppingCart className="h-4 w-4 text-[var(--color-primary)]" />
                                    {t(`سلة المشتريات الحالية (${currentCart.items_count || 0})`, `Current Shopping Cart (${currentCart.items_count || 0})`)}
                                </h3>
                                {cartItems.length > 0 && (
                                    <span className="text-xs font-extrabold text-[var(--color-primary)]">
                                        <Price amount={Number(currentCart.subtotal || 0).toFixed(2)} />
                                    </span>
                                )}
                            </div>

                            {cartItems.length === 0 ? (
                                <p className="py-6 text-center text-xs text-[var(--color-text-muted)]">
                                    {t('سلة العميل فارغة حالياً.', 'Customer cart is currently empty.')}
                                </p>
                            ) : (
                                <div className="divide-y divide-[var(--color-border)]">
                                    {cartItems.map((item) => {
                                        const img = item.product?.images?.[0]?.path;
                                        return (
                                            <div key={item.id} className="flex items-center gap-3 py-3">
                                                {img ? (
                                                    <img src={storageUrl(img)} alt={item.product?.name} className="h-12 w-12 rounded-lg object-cover border border-[var(--color-border)] shrink-0" />
                                                ) : (
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] shrink-0">
                                                        <Package className="h-5 w-5 text-[var(--color-text-muted)]" />
                                                    </div>
                                                )}
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold truncate">{item.product?.name}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                                                        <Price amount={item.unit_price} /> × {item.quantity}
                                                    </p>
                                                </div>
                                                <span className="text-xs font-extrabold text-[var(--color-primary)] shrink-0">
                                                    <Price amount={(Number(item.unit_price) * Number(item.quantity)).toFixed(2)} />
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Saved Addresses */}
                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <h3 className="text-sm font-extrabold flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                                <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
                                {t(`العناوين المحفوظة (${addresses.length})`, `Saved Addresses (${addresses.length})`)}
                            </h3>
                            {addresses.length === 0 ? (
                                <p className="py-4 text-center text-xs text-[var(--color-text-muted)]">
                                    {t('لا توجد عناوين محفوظة.', 'No saved addresses.')}
                                </p>
                            ) : (
                                <div className="space-y-2.5 text-xs">
                                    {addresses.map((addr) => (
                                        <div key={addr.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold">{addr.label}</span>
                                                {addr.is_default && <Badge variant="primary">{t('افتراضي', 'Default')}</Badge>}
                                            </div>
                                            <p>{addr.recipient_name} — <span dir="ltr">{addr.phone}</span></p>
                                            <p className="text-[var(--color-text-muted)]">
                                                {addr.city}{addr.district ? `، ${addr.district}` : ''} — {addr.street}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Direct Notification Modal with Channel Selection (In-App / Browser / Email) */}
            <Modal
                open={notifyOpen}
                onClose={() => setNotifyOpen(false)}
                title={t(`إرسال إشعار مباشر إلى ${customer.name}`, `Send Direct Notification to ${customer.name}`)}
                size="lg"
            >
                <form onSubmit={submitDirectNotification} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-bold">{t('تصنيف الإشعار', 'Category')}</label>
                        <SelectInput
                            options={categoryOptions}
                            value={categoryOptions.find((o) => o.value === notifyForm.category)}
                            onChange={(opt) => setNotifyForm((p) => ({ ...p, category: opt?.value || 'announcement' }))}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('العنوان (عربي) *', 'Title (Arabic) *')}</label>
                            <input
                                type="text"
                                required
                                value={notifyForm.title_ar}
                                onChange={(e) => setNotifyForm((p) => ({ ...p, title_ar: e.target.value }))}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('العنوان (إنجليزي)', 'Title (English)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={notifyForm.title_en}
                                onChange={(e) => setNotifyForm((p) => ({ ...p, title_en: e.target.value }))}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('الرسالة (عربي) *', 'Message (Arabic) *')}</label>
                            <textarea
                                rows={3}
                                required
                                value={notifyForm.body_ar}
                                onChange={(e) => setNotifyForm((p) => ({ ...p, body_ar: e.target.value }))}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('الرسالة (إنجليزي)', 'Message (English)')}</label>
                            <textarea
                                rows={3}
                                dir="ltr"
                                value={notifyForm.body_en}
                                onChange={(e) => setNotifyForm((p) => ({ ...p, body_en: e.target.value }))}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-bold">{t('رابط الانتقال (اختياري)', 'Action URL (Optional)')}</label>
                        <input
                            type="text"
                            dir="ltr"
                            placeholder="/cart"
                            value={notifyForm.action_url}
                            onChange={(e) => setNotifyForm((p) => ({ ...p, action_url: e.target.value }))}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start"
                        />
                    </div>

                    {/* Delivery Channels Selection: In-App, Browser, Email */}
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-2.5">
                        <p className="text-xs font-extrabold">{t('اختر طرق الإرسال *', 'Select Delivery Channels *')}</p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <label className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-xs font-bold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={notifyForm.send_in_app}
                                    onChange={(e) => setNotifyForm((p) => ({ ...p, send_in_app: e.target.checked }))}
                                    className="h-4 w-4 accent-[var(--color-primary)]"
                                />
                                <Bell className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                <span>{t('إشعار داخلي', 'In-App')}</span>
                            </label>

                            <label className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-xs font-bold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={notifyForm.send_browser}
                                    onChange={(e) => setNotifyForm((p) => ({ ...p, send_browser: e.target.checked }))}
                                    className="h-4 w-4 accent-[var(--color-primary)]"
                                />
                                <BellRing className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                                <span>{t('إشعار متصفح', 'Browser')}</span>
                            </label>

                            <label className={`flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-xs font-bold ${mailConfigured ? 'cursor-pointer' : 'opacity-60'}`}>
                                <input
                                    type="checkbox"
                                    disabled={!mailConfigured}
                                    checked={notifyForm.send_email}
                                    onChange={(e) => setNotifyForm((p) => ({ ...p, send_email: e.target.checked }))}
                                    className="h-4 w-4 accent-[var(--color-primary)]"
                                />
                                <Mail className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                <span>{t('بريد إلكتروني', 'Email')}</span>
                            </label>
                        </div>
                        {!mailConfigured && (
                            <p className="text-[11px] text-[var(--color-text-muted)]">
                                {t('لتفعيل الإرسال عبر البريد الإلكتروني، قم بتهيئة إعدادات SMTP من ', 'To enable email delivery, configure SMTP in ')}
                                <Link href={route('admin.settings.index')} className="font-bold text-[var(--color-primary)] hover:underline">
                                    {t('إعدادات المتجر', 'Store Settings')}
                                </Link>
                            </p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-3">
                        <Button type="button" variant="outline" onClick={() => setNotifyOpen(false)}>
                            {t('إلغاء', 'Cancel')}
                        </Button>
                        <Button type="submit" loading={sending}>
                            <Send className="h-4 w-4" />
                            {t('إرسال الآن', 'Send Now')}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}
