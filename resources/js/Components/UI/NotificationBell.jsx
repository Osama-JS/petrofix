import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    Bell, BellRing, CheckCheck, ExternalLink, Megaphone, Package, Settings, ShieldAlert, Sparkles, Trash2, Volume2, X
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import {
    getBrowserNotificationPermission,
    playNotificationSound,
    requestBrowserNotificationPermission,
    showBrowserNotification,
} from '@/lib/browserNotifications';

const CATEGORY_ICON = {
    announcement: Megaphone,
    offer: Sparkles,
    order: Package,
    alert: ShieldAlert,
    system: Bell,
};

export default function NotificationBell({ variant = 'storefront', adminBadges = null }) {
    const { auth, userNotifications } = usePage().props;
    const { t, isRtl, locale, dir } = useI18n();
    const user = auth?.user;

    const [open, setOpen] = useState(false);
    const [items, setItems] = useState(() => userNotifications?.items || []);
    const [unreadCount, setUnreadCount] = useState(() => Number(userNotifications?.unread_count || 0));
    const [permission, setPermission] = useState(() => getBrowserNotificationPermission());
    const [activeModalNotif, setActiveModalNotif] = useState(null);

    const containerRef = useRef(null);
    const lastSeenIdRef = useRef(
        (userNotifications?.items || []).reduce((max, n) => Math.max(max, Number(n.id || 0)), 0)
    );

    // Sync when Inertia page props refresh
    useEffect(() => {
        if (!userNotifications) return;
        const incoming = userNotifications.items || [];
        setItems(incoming);
        setUnreadCount(Number(userNotifications.unread_count || 0));
        const maxId = incoming.reduce((max, n) => Math.max(max, Number(n.id || 0)), 0);
        if (maxId > lastSeenIdRef.current) {
            lastSeenIdRef.current = maxId;
        }
    }, [userNotifications]);

    const pick = useCallback(
        (ar, en) => (isRtl ? (ar || en || '') : (en || ar || '')),
        [isRtl]
    );

    const notifyUserLocally = useCallback(
        (notif) => {
            const title = pick(notif.title_ar, notif.title_en);
            const body = pick(notif.body_ar, notif.body_en);

            // 1. Play distinctive chime sound
            playNotificationSound(notif.category || 'system');

            // 2. Open centered Notification Modal immediately
            setActiveModalNotif(notif);

            // 3. Fire native Browser Notification when permission is granted
            if (notif.send_browser && getBrowserNotificationPermission() === 'granted') {
                showBrowserNotification({
                    title,
                    body,
                    actionUrl: notif.action_url || null,
                    dir,
                    lang: locale,
                    tag: `store-s-notif-${notif.id}`,
                });
            }
        },
        [pick, dir, locale]
    );

    // Subscribe to Laravel Reverb private user channel
    useEffect(() => {
        if (!user?.id || typeof window === 'undefined' || !window.Echo) return undefined;

        const channelName = `user.${user.id}`;
        try {
            const channel = window.Echo.private(channelName);
            channel.listen('.notification.created', (event) => {
                const notif = event?.notification;
                if (!notif?.id || Number(notif.id) <= lastSeenIdRef.current) return;
                lastSeenIdRef.current = Number(notif.id);
                setItems((prev) => [notif, ...prev.filter((i) => i.id !== notif.id)].slice(0, 20));
                setUnreadCount((c) => c + 1);
                notifyUserLocally(notif);
            });

            return () => {
                try {
                    window.Echo.leave(channelName);
                } catch {
                    // ignore
                }
            };
        } catch {
            return undefined;
        }
    }, [user?.id, notifyUserLocally]);

    // Responsive polling fallback (every 8s) + instant refresh trigger event
    useEffect(() => {
        if (!user?.id) return undefined;

        const poll = async () => {
            try {
                const res = await axios.get(route('notifications.feed'));
                const incoming = res.data?.items || [];
                const nextUnread = Number(res.data?.unread_count || 0);

                const newlyArrived = incoming.filter((n) => Number(n.id) > lastSeenIdRef.current);
                if (newlyArrived.length > 0) {
                    const maxId = newlyArrived.reduce((m, n) => Math.max(m, Number(n.id)), lastSeenIdRef.current);
                    lastSeenIdRef.current = maxId;
                    notifyUserLocally(newlyArrived[0]);
                }

                setItems(incoming);
                setUnreadCount(nextUnread);
            } catch {
                // Silent network fallback
            }
        };

        const timer = setInterval(poll, 8000);
        window.addEventListener('store-s-notifications-refresh', poll);
        return () => {
            clearInterval(timer);
            window.removeEventListener('store-s-notifications-refresh', poll);
        };
    }, [user?.id, notifyUserLocally]);

    // Close dropdown on click outside / ESC
    useEffect(() => {
        const onClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const onEsc = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onClickOutside);
        window.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onClickOutside);
            window.removeEventListener('keydown', onEsc);
        };
    }, []);

    const handleEnableBrowser = async () => {
        const result = await requestBrowserNotificationPermission();
        setPermission(result);
        if (result === 'granted') {
            toast.success(t('تم تفعيل إشعارات المتصفح بنجاح!', 'Browser notifications enabled!'));
            showBrowserNotification({
                title: t('إشعارات المتصفح مفعّلة', 'Browser Notifications Enabled'),
                body: t('ستصلك الآن أحدث التنبيهات والطلبات مباشرة على جهازك.', 'You will now receive real-time alerts directly in your browser.'),
                dir,
                lang: locale,
            });
        } else if (result === 'denied') {
            toast.error(t('تم حظر إشعارات المتصفح. يرجى تفعيلها من إعدادات المتصفح.', 'Browser notifications are blocked. Please enable them in browser settings.'));
        } else {
            toast.warning(t('المتصفح لا يدعم الإشعارات الفورية.', 'Browser notifications are not supported.'));
        }
    };

    const handleMarkRead = async (notif) => {
        if (!notif.read_at) {
            try {
                const res = await axios.post(route('notifications.read', notif.id));
                setItems((prev) =>
                    prev.map((item) => (item.id === notif.id ? { ...item, read_at: new Date().toISOString() } : item))
                );
                setUnreadCount(Number(res.data?.unread_count ?? Math.max(0, unreadCount - 1)));
            } catch {
                // ignore
            }
        }
        if (notif.action_url) {
            setOpen(false);
            router.visit(notif.action_url);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await axios.post(route('notifications.read-all'));
            const nowIso = new Date().toISOString();
            setItems((prev) => prev.map((item) => ({ ...item, read_at: item.read_at || nowIso })));
            setUnreadCount(0);
        } catch {
            // ignore
        }
    };

    const handleDelete = async (e, notifId) => {
        e.stopPropagation();
        try {
            const res = await axios.delete(route('notifications.destroy', notifId));
            setItems((prev) => prev.filter((item) => item.id !== notifId));
            setUnreadCount(Number(res.data?.unread_count ?? unreadCount));
        } catch {
            // ignore
        }
    };

    if (!user) return null;

    const adminBadgeTotal =
        variant === 'admin' && adminBadges
            ? (adminBadges.pending_orders || 0) +
              (adminBadges.unread_messages || 0) +
              (adminBadges.pending_reviews || 0) +
              (adminBadges.low_stock || 0)
            : 0;

    const displayCount = unreadCount > 0 ? unreadCount : adminBadgeTotal;

    const btnClass =
        variant === 'admin'
            ? 'relative rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2 text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer'
            : 'relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer';

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className={btnClass}
                aria-label={t('الإشعارات', 'Notifications')}
                title={t('الإشعارات', 'Notifications')}
            >
                {unreadCount > 0 ? <BellRing className="h-4 w-4 text-[var(--color-primary)]" /> : <Bell className="h-4 w-4" />}
                {displayCount > 0 && (
                    <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-danger)] px-1 text-[10px] font-bold text-white tabular-nums">
                        {displayCount > 99 ? '99+' : displayCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl z-50 overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 py-3">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-[var(--color-text)]">
                                {t('الإشعارات', 'Notifications')}
                            </span>
                            {unreadCount > 0 && (
                                <span className="rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-primary-foreground)] tabular-nums">
                                    {unreadCount}
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                {t('تحديد الكل كمقروء', 'Mark all read')}
                            </button>
                        )}
                    </div>

                    {/* Browser Notifications Permission Strip */}
                    {permission !== 'unsupported' && (
                        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2 text-[11px]">
                            <span className="text-[var(--color-text-muted)] font-medium">
                                {permission === 'granted'
                                    ? t('إشعارات المتصفح مفعّلة ✓', 'Browser alerts enabled ✓')
                                    : permission === 'denied'
                                        ? t('إشعارات المتصفح محظورة', 'Browser alerts blocked')
                                        : t('تفعيل إشعارات المتصفح الفورية', 'Enable browser push alerts')}
                            </span>
                            {permission !== 'granted' && (
                                <button
                                    type="button"
                                    onClick={handleEnableBrowser}
                                    className="rounded-md bg-[var(--color-primary)] px-2.5 py-1 text-[10px] font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] cursor-pointer"
                                >
                                    {t('تفعيل الآن', 'Enable')}
                                </button>
                            )}
                        </div>
                    )}

                    {/* Quick Admin Live Counters */}
                    {variant === 'admin' && adminBadges && adminBadgeTotal > 0 && (
                        <div className="grid grid-cols-2 gap-1.5 border-b border-[var(--color-border)] bg-[var(--color-bg)]/60 p-2.5 text-[11px]">
                            <Link href={route('admin.orders.index', { status: 'pending' })} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 hover:border-[var(--color-primary)]">
                                <span className="truncate">{t('طلبات معلّقة', 'Pending Orders')}</span>
                                <strong className="text-[var(--color-warning)] tabular-nums">{adminBadges.pending_orders || 0}</strong>
                            </Link>
                            <Link href={route('admin.orders.index')} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 hover:border-[var(--color-primary)]">
                                <span className="truncate">{t('رسائل شات', 'Chat Msgs')}</span>
                                <strong className="text-[var(--color-primary)] tabular-nums">{adminBadges.unread_messages || 0}</strong>
                            </Link>
                        </div>
                    )}

                    {/* Notifications List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--color-border)]">
                        {items.length === 0 ? (
                            <div className="py-10 px-4 text-center text-xs text-[var(--color-text-muted)]">
                                <Bell className="mx-auto mb-2 h-7 w-7 opacity-35" />
                                {t('لا توجد إشعارات حالياً.', 'No notifications yet.')}
                            </div>
                        ) : (
                            items.map((notif) => {
                                const Icon = CATEGORY_ICON[notif.category] || Bell;
                                const isUnread = !notif.read_at;
                                return (
                                    <div
                                        key={notif.id}
                                        onClick={() => handleMarkRead(notif)}
                                        className={`group flex items-start gap-3 px-4 py-3 text-xs transition-colors cursor-pointer ${
                                            isUnread
                                                ? 'bg-[var(--color-primary)]/8 hover:bg-[var(--color-primary)]/12'
                                                : 'hover:bg-[var(--color-bg)]'
                                        }`}
                                    >
                                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)]">
                                            <Icon className="h-4 w-4" />
                                        </span>
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className={`truncate font-bold ${isUnread ? 'text-[var(--color-text)]' : 'text-[var(--color-text-muted)]'}`}>
                                                    {pick(notif.title_ar, notif.title_en)}
                                                </p>
                                                {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)]" />}
                                            </div>
                                            <p className="text-[11px] leading-relaxed text-[var(--color-text-muted)] line-clamp-2">
                                                {pick(notif.body_ar, notif.body_en)}
                                            </p>
                                            <div className="flex items-center justify-between pt-1 text-[10px] text-[var(--color-text-muted)]">
                                                <span>
                                                    {notif.created_at
                                                        ? new Date(notif.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA', {
                                                              month: 'short',
                                                              day: 'numeric',
                                                              hour: '2-digit',
                                                              minute: '2-digit',
                                                          })
                                                        : ''}
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    {notif.action_url && <ExternalLink className="h-3 w-3 text-[var(--color-primary)]" />}
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleDelete(e, notif.id)}
                                                        className="opacity-0 group-hover:opacity-100 text-[var(--color-danger)] hover:underline cursor-pointer"
                                                        title={t('حذف', 'Delete')}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Footer for Admin */}
                    {variant === 'admin' && (
                        <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5">
                            <Link
                                href={route('admin.notifications.index')}
                                onClick={() => setOpen(false)}
                                className="flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:underline"
                            >
                                <Settings className="h-3.5 w-3.5" />
                                {t('إدارة الإشعارات وإرسال تنبيهات', 'Manage & Broadcast Notifications')}
                            </Link>
                        </div>
                    )}
                </div>
            )}

            {/* Centered Live Notification Modal with Distinctive Chime */}
            {activeModalNotif && (() => {
                const ModalIcon = CATEGORY_ICON[activeModalNotif.category] || BellRing;
                const modalTitle = pick(activeModalNotif.title_ar, activeModalNotif.title_en);
                const modalBody = pick(activeModalNotif.body_ar, activeModalNotif.body_en);

                const dismissModal = async (navigate = false) => {
                    const current = activeModalNotif;
                    setActiveModalNotif(null);
                    if (!current.read_at) {
                        try {
                            const res = await axios.post(route('notifications.read', current.id));
                            setItems((prev) =>
                                prev.map((it) => (it.id === current.id ? { ...it, read_at: new Date().toISOString() } : it))
                            );
                            setUnreadCount(Number(res.data?.unread_count ?? Math.max(0, unreadCount - 1)));
                        } catch {
                            // ignore
                        }
                    }
                    if (navigate && current.action_url) {
                        router.visit(current.action_url);
                    }
                };

                return (
                    <div
                        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => dismissModal(false)}
                    >
                        <div
                            className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Top Solid Accent Header */}
                            <div className="flex items-center justify-between gap-3 bg-[var(--color-primary)] px-5 py-4 text-[var(--color-primary-foreground)]">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                                        <ModalIcon className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <p className="text-[11px] font-semibold opacity-90">
                                            {t('إشعار جديد', 'New Notification')}
                                        </p>
                                        <h3 className="text-sm font-extrabold leading-tight">{modalTitle}</h3>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => dismissModal(false)}
                                    className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25 cursor-pointer"
                                    aria-label={t('إغلاق', 'Close')}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            {/* Body */}
                            <div className="p-6 space-y-4">
                                <p className="text-sm leading-relaxed text-[var(--color-text)] whitespace-pre-line">
                                    {modalBody}
                                </p>

                                <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] border-t border-[var(--color-border)] pt-3">
                                    <span className="inline-flex items-center gap-1">
                                        <Volume2 className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                        {t('تنبيه فوري', 'Live Alert')}
                                    </span>
                                    <span>
                                        {activeModalNotif.created_at
                                            ? new Date(activeModalNotif.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA', {
                                                  month: 'short',
                                                  day: 'numeric',
                                                  hour: '2-digit',
                                                  minute: '2-digit',
                                              })
                                            : ''}
                                    </span>
                                </div>

                                <div className="flex items-center justify-end gap-2 pt-1">
                                    {activeModalNotif.action_url && (
                                        <button
                                            type="button"
                                            onClick={() => dismissModal(true)}
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors cursor-pointer"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            {t('عرض التفاصيل', 'View Details')}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => dismissModal(false)}
                                        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] transition-colors cursor-pointer"
                                    >
                                        {t('تم الاطلاع', 'Got it')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}
