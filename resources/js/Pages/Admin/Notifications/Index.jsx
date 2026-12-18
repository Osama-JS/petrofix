import { useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    Bell, BellRing, CheckCheck, History, Mail, Megaphone, Save, Send, ShieldCheck, Trash2, Users
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import SelectInput from '@/Components/UI/SelectInput';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';
import {
    getBrowserNotificationPermission,
    playNotificationSound,
    requestBrowserNotificationPermission,
    showBrowserNotification,
} from '@/lib/browserNotifications';

export default function AdminNotificationsIndex({
    systemEvents = {},
    routingMatrix = [],
    allUsers = [],
    audienceStats = {},
    inbox = [],
    sentLog = [],
    mailConfigured = false,
}) {
    const { t, isRtl, locale, dir } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [activeTab, setActiveTab] = useState('broadcast');
    const [browserPerm, setBrowserPerm] = useState(() => getBrowserNotificationPermission());

    // Broadcast Form
    const form = useForm({
        audience: 'all_users',
        user_ids: [],
        category: 'announcement',
        title_ar: '',
        title_en: '',
        body_ar: '',
        body_en: '',
        action_url: '',
        send_browser: true,
        send_email: false,
    });

    // Routing Matrix & Sent Log live states (zero page reload)
    const [matrix, setMatrix] = useState(() => routingMatrix);
    const [savingMatrix, setSavingMatrix] = useState(false);
    const [sending, setSending] = useState(false);
    const [sentBatches, setSentBatches] = useState(() => sentLog);

    const audienceOptions = useMemo(
        () => [
            {
                value: 'all_users',
                label: t(
                    `جميع المستخدمين بالكامل — العملاء والإداريون (${audienceStats.all_users || 0})`,
                    `All Users — Customers & Admins (${audienceStats.all_users || 0})`
                ),
            },
            {
                value: 'all_customers',
                label: t(
                    `جميع العملاء فقط (${audienceStats.all_customers || 0})`,
                    `All Customers Only (${audienceStats.all_customers || 0})`
                ),
            },
            {
                value: 'all_admins',
                label: t(
                    `جميع المستخدمين الإداريين فقط (${audienceStats.all_admins || 0})`,
                    `All Admin/Staff Users Only (${audienceStats.all_admins || 0})`
                ),
            },
            {
                value: 'specific_users',
                label: t('مستخدمون محددون (اختيار يدوي)', 'Specific Users (Manual Selection)'),
            },
        ],
        [t, audienceStats]
    );

    const categoryOptions = useMemo(
        () => [
            { value: 'announcement', label: t('إعلان عام', 'Announcement') },
            { value: 'offer', label: t('عرض وتخفيض', 'Offer / Promotion') },
            { value: 'order', label: t('تحديث طلب', 'Order Update') },
            { value: 'system', label: t('تنبيه نظام', 'System Notice') },
            { value: 'alert', label: t('تنبيه هام / عاجل', 'Important Alert') },
        ],
        [t]
    );

    const userSelectOptions = useMemo(
        () =>
            allUsers.map((u) => ({
                value: u.id,
                label: `${u.name} — ${u.email} (${u.is_admin ? t('إداري', 'Admin') : t('عميل', 'Customer')})`,
            })),
        [allUsers, t]
    );

    const eventEntries = Object.entries(systemEvents);

    const handleSendBroadcast = async (e) => {
        e.preventDefault();
        if (sending) return;
        setSending(true);
        form.clearErrors();

        try {
            const res = await axios.post(route('admin.notifications.send'), form.data, {
                headers: { Accept: 'application/json' },
            });
            if (res.data?.success) {
                toast.success(res.data.message || t('تم إرسال الإشعار بنجاح.', 'Notification sent successfully.'));
                if (res.data.batch) {
                    setSentBatches((prev) => [res.data.batch, ...prev]);
                }
                form.reset('title_ar', 'title_en', 'body_ar', 'body_en', 'action_url', 'user_ids');
                window.dispatchEvent(new Event('store-s-notifications-refresh'));
            }
        } catch (err) {
            const respErrors = err?.response?.data?.errors;
            if (respErrors) {
                Object.entries(respErrors).forEach(([k, v]) => {
                    form.setError(k, Array.isArray(v) ? v[0] : String(v));
                });
            }
            toast.error(err?.response?.data?.message || t('تعذر إرسال الإشعار.', 'Failed to send notification.'));
        } finally {
            setSending(false);
        }
    };

    const toggleMatrixCell = (adminId, eventKey, field) => {
        setMatrix((prev) =>
            prev.map((admin) => {
                if (admin.id !== adminId) return admin;
                return {
                    ...admin,
                    events: {
                        ...admin.events,
                        [eventKey]: {
                            ...admin.events[eventKey],
                            [field]: !admin.events[eventKey]?.[field],
                        },
                    },
                };
            })
        );
    };

    const setAllForAdmin = (adminId, enabled) => {
        setMatrix((prev) =>
            prev.map((admin) => {
                if (admin.id !== adminId) return admin;
                const nextEvents = {};
                eventEntries.forEach(([key]) => {
                    nextEvents[key] = { in_app_enabled: enabled, browser_enabled: enabled };
                });
                return { ...admin, events: nextEvents };
            })
        );
    };

    const saveRoutingMatrix = async () => {
        if (savingMatrix) return;
        setSavingMatrix(true);
        const rules = [];
        matrix.forEach((admin) => {
            eventEntries.forEach(([eventKey]) => {
                const cell = admin.events?.[eventKey] || { in_app_enabled: true, browser_enabled: true };
                rules.push({
                    user_id: admin.id,
                    event_key: eventKey,
                    in_app_enabled: Boolean(cell.in_app_enabled),
                    browser_enabled: Boolean(cell.browser_enabled),
                });
            });
        });

        try {
            const res = await axios.post(
                route('admin.notifications.routing.update'),
                { rules },
                { headers: { Accept: 'application/json' } }
            );
            toast.success(res.data?.message || t('تم حفظ قواعد التوجيه بنجاح.', 'Routing rules saved.'));
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر حفظ القواعد.', 'Could not save routing rules.'));
        } finally {
            setSavingMatrix(false);
        }
    };

    const handleEnableOrTestBrowser = async () => {
        playNotificationSound('announcement');
        const perm = await requestBrowserNotificationPermission();
        setBrowserPerm(perm);
        if (perm === 'granted') {
            showBrowserNotification({
                title: t('اختبار إشعار المتصفح نجح!', 'Browser Notification Test Passed!'),
                body: t('نظام إشعارات المتصفح يعمل الآن بشكل فوري.', 'Your browser push notification system is working.'),
                dir,
                lang: locale,
            });
            toast.success(t('تم إرسال إشعار تجريبي للمتصفح.', 'Test browser notification sent.'));
        } else if (perm === 'denied') {
            toast.error(t('المتصفح يحظر الإشعارات حالياً. يرجى السماح بها من شريط العنوان.', 'Browser notifications are blocked. Allow them in your browser address bar.'));
        } else {
            toast.warning(t('المتصفح لا يدعم Web Notifications.', 'Web Notifications are not supported by this browser.'));
        }
    };

    const deleteBatch = (batch) => {
        confirm({
            title: t('حذف سجل الإشعار', 'Delete Notification Batch'),
            message: t(
                `هل تريد حذف الإشعار "${batch.title_ar}" من سجل الإرسال لدى جميع المستلمين؟`,
                `Delete "${batch.title_en || batch.title_ar}" from all recipients?`
            ),
            confirmText: t('حذف', 'Delete'),
            variant: 'danger',
            onConfirm: () => router.delete(route('admin.notifications.batches.destroy', batch.batch_key), { preserveScroll: true }),
        });
    };

    const tabs = [
        { id: 'broadcast', label: t('إرسال إشعار للمستخدمين', 'Send Notifications'), icon: Send },
        { id: 'routing', label: t('توجيه إشعارات الإداريين', 'Admin Routing Rules'), icon: ShieldCheck },
        { id: 'log', label: t('سجل الإرسال والوارد', 'Sent Log & Inbox'), icon: History },
    ];

    return (
        <AdminLayout
            title={t('مركز إدارة الإشعارات', 'Notifications Management Center')}
            subtitle={t(
                'التحكم في الإشعارات الداخلية وإشعارات المتصفح، وتحديد لمن تصل تنبيهات النظام من الإداريين، وإرسال إشعارات لجميع المستخدمين.',
                'Manage in-app & browser notifications, configure which admins receive system alerts, and broadcast messages to all users.'
            )}
            actions={
                <Button variant="outline" size="sm" onClick={handleEnableOrTestBrowser}>
                    <BellRing className="h-4 w-4 text-[var(--color-primary)]" />
                    {browserPerm === 'granted'
                        ? t('اختبار إشعار المتصفح', 'Test Browser Alert')
                        : t('تفعيل إشعارات المتصفح', 'Enable Browser Alerts')}
                </Button>
            }
        >
            <Head title={t('إدارة الإشعارات', 'Notifications Center')} />
            <ConfirmModal {...confirmProps} />

            {/* Top Stats Strip */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('إجمالي المستخدمين النشطين', 'Total Active Users')}</p>
                        <p className="mt-1 text-2xl font-extrabold tabular-nums">{audienceStats.all_users || 0}</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                        <Users className="h-5 w-5" />
                    </div>
                </div>
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('العملاء المسجلون', 'Registered Customers')}</p>
                        <p className="mt-1 text-2xl font-extrabold tabular-nums">{audienceStats.all_customers || 0}</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
                        <Megaphone className="h-5 w-5" />
                    </div>
                </div>
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('المستخدمون الإداريون', 'Admin & Staff Users')}</p>
                        <p className="mt-1 text-2xl font-extrabold tabular-nums">{audienceStats.all_admins || 0}</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                        <ShieldCheck className="h-5 w-5" />
                    </div>
                </div>
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-[var(--color-text-muted)]">{t('حالة إشعارات المتصفح', 'Browser Alerts Status')}</p>
                        <p className="mt-1 text-sm font-extrabold">
                            {browserPerm === 'granted' ? (
                                <span className="text-[var(--color-success)]">{t('مفعّلة وتعمل ✓', 'Active & Ready ✓')}</span>
                            ) : browserPerm === 'denied' ? (
                                <span className="text-[var(--color-danger)]">{t('محظورة من المتصفح', 'Blocked by Browser')}</span>
                            ) : (
                                <span className="text-[var(--color-warning)]">{t('بانتظار التفعيل', 'Needs Permission')}</span>
                            )}
                        </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-primary)]">
                        <BellRing className="h-5 w-5" />
                    </div>
                </div>
            </div>

            {/* Tabs Navigation */}
            <div className="mb-6 flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                                active
                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                    : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                            }`}
                        >
                            <Icon className="h-4 w-4" />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* TAB 1: Broadcast / Targeted Notification Sender */}
            {activeTab === 'broadcast' && (
                <form
                    onSubmit={handleSendBroadcast}
                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-5 max-w-4xl"
                >
                    <div className="border-b border-[var(--color-border)] pb-4">
                        <h2 className="text-base font-extrabold text-[var(--color-text)]">
                            {t('إرسال إشعار جديد إلى المستخدمين', 'Send New Notification to Users')}
                        </h2>
                        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                            {t(
                                'يصل الإشعار فوراً إلى جرس الإشعارات الداخلي، كما يظهر كإشعار متصفح منبثق للمستخدمين المفعّلين لإشعارات المتصفح.',
                                'Delivered instantly to the in-app notification bell and as a native browser push alert for enabled users.'
                            )}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('الفئة المستهدفة *', 'Target Audience *')}</label>
                            <SelectInput
                                options={audienceOptions}
                                value={audienceOptions.find((o) => o.value === form.data.audience)}
                                onChange={(opt) => form.setData('audience', opt?.value || 'all_users')}
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('تصنيف الإشعار *', 'Notification Category *')}</label>
                            <SelectInput
                                options={categoryOptions}
                                value={categoryOptions.find((o) => o.value === form.data.category)}
                                onChange={(opt) => form.setData('category', opt?.value || 'announcement')}
                            />
                        </div>
                    </div>

                    {form.data.audience === 'specific_users' && (
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('اختر المستخدمين المستلمين *', 'Select Specific Recipients *')}</label>
                            <SelectInput
                                isMulti
                                options={userSelectOptions}
                                value={userSelectOptions.filter((o) => form.data.user_ids.includes(o.value))}
                                onChange={(opts) => form.setData('user_ids', (opts || []).map((o) => o.value))}
                                placeholder={t('ابحث بالاسم أو البريد الإلكتروني...', 'Search by name or email...')}
                            />
                            {form.errors.user_ids && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.user_ids}</p>}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('عنوان الإشعار (عربي) *', 'Title (Arabic) *')}</label>
                            <input
                                type="text"
                                required
                                value={form.data.title_ar}
                                onChange={(e) => form.setData('title_ar', e.target.value)}
                                placeholder={t('مثال: عروض نهاية الأسبوع على زيوت السيارات', 'e.g. Weekend Motor Oil Deals')}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm"
                            />
                            {form.errors.title_ar && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.title_ar}</p>}
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('عنوان الإشعار (إنجليزي)', 'Title (English)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={form.data.title_en}
                                onChange={(e) => form.setData('title_en', e.target.value)}
                                placeholder="Weekend Motor Oil Deals"
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm text-start"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('نص الإشعار (عربي) *', 'Message Body (Arabic) *')}</label>
                            <textarea
                                rows={4}
                                required
                                value={form.data.body_ar}
                                onChange={(e) => form.setData('body_ar', e.target.value)}
                                placeholder={t('اكتب تفاصيل الإشعار هنا...', 'Write notification message...')}
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm"
                            />
                            {form.errors.body_ar && <p className="mt-1 text-xs text-[var(--color-danger)]">{form.errors.body_ar}</p>}
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('نص الإشعار (إنجليزي)', 'Message Body (English)')}</label>
                            <textarea
                                rows={4}
                                dir="ltr"
                                value={form.data.body_en}
                                onChange={(e) => form.setData('body_en', e.target.value)}
                                placeholder="Write notification message in English..."
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm text-start"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
                        <div>
                            <label className="mb-1.5 block text-xs font-bold">{t('رابط الانتقال عند الضغط (اختياري)', 'Action URL on Click (Optional)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                value={form.data.action_url}
                                onChange={(e) => form.setData('action_url', e.target.value)}
                                placeholder="/products?on_sale=1"
                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm text-start"
                            />
                        </div>

                        <div className="mt-4 sm:mt-6 space-y-2">
                            <label className="flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-bold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(form.data.send_browser)}
                                    onChange={(e) => form.setData('send_browser', e.target.checked)}
                                    className="h-4 w-4 accent-[var(--color-primary)]"
                                />
                                <span>{t('إظهار كإشعار متصفح منبثق أيضاً (Browser Push)', 'Also trigger native Browser Notification')}</span>
                            </label>

                            <label className={`flex items-center justify-between gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-bold ${mailConfigured ? 'cursor-pointer' : 'opacity-70'}`}>
                                <span className="inline-flex items-center gap-2.5">
                                    <input
                                        type="checkbox"
                                        disabled={!mailConfigured}
                                        checked={Boolean(form.data.send_email)}
                                        onChange={(e) => form.setData('send_email', e.target.checked)}
                                        className="h-4 w-4 accent-[var(--color-primary)]"
                                    />
                                    <Mail className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                    <span>{t('إرسال نسخة عبر البريد الإلكتروني (Email)', 'Also send via Email (SMTP)')}</span>
                                </span>
                                {!mailConfigured && (
                                    <Link href={route('admin.settings.index')} className="text-[11px] font-extrabold text-[var(--color-primary)] hover:underline shrink-0">
                                        {t('تهيئة الإيميل ←', 'Configure SMTP →')}
                                    </Link>
                                )}
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end border-t border-[var(--color-border)] pt-4">
                        <Button type="submit" loading={sending}>
                            <Send className="h-4 w-4" />
                            {t('إرسال الإشعار الآن', 'Send Notification Now')}
                        </Button>
                    </div>
                </form>
            )}

            {/* TAB 2: Admin Notification Routing Matrix */}
            {activeTab === 'routing' && (
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                        <div>
                            <h2 className="text-base font-extrabold text-[var(--color-text)]">
                                {t('تحديد لمن تصل إشعارات النظام من المستخدمين الإداريين', 'Configure System Notification Recipients (Admin & Staff)')}
                            </h2>
                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                                {t(
                                    'تحكم بدقة في كل حدث بالنظام (طلب جديد، إلغاء طلب، دفع، شات، تقييم، مخزون) وحدد أي إداري يستلم الإشعار الداخلي وإشعار المتصفح.',
                                    'Control which Admin/Staff users receive In-App and Browser alerts for each store event.'
                                )}
                            </p>
                        </div>
                        <Button onClick={saveRoutingMatrix} loading={savingMatrix}>
                            <Save className="h-4 w-4" />
                            {t('حفظ قواعد التوجيه', 'Save Routing Rules')}
                        </Button>
                    </div>

                    {matrix.length === 0 ? (
                        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
                            {t('لا يوجد مستخدمون إداريون مسجلون.', 'No admin/staff users found.')}
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                        <th className="p-3 text-start font-extrabold min-w-52">
                                            {t('المستخدم الإداري', 'Admin / Staff Member')}
                                        </th>
                                        {eventEntries.map(([key, meta]) => (
                                            <th key={key} className="p-3 text-center font-extrabold min-w-36">
                                                <p>{isRtl ? meta.label_ar : meta.label_en}</p>
                                            </th>
                                        ))}
                                        <th className="p-3 text-center font-extrabold">{t('سريع', 'Quick')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-border)]">
                                    {matrix.map((admin) => (
                                        <tr key={admin.id} className="hover:bg-[var(--color-bg)]/60">
                                            <td className="p-3">
                                                <p className="font-bold text-[var(--color-text)]">{admin.name}</p>
                                                <p className="text-[11px] text-[var(--color-text-muted)]">{admin.email}</p>
                                                <Badge variant="primary" className="mt-1">
                                                    {admin.role}
                                                </Badge>
                                            </td>
                                            {eventEntries.map(([eventKey]) => {
                                                const cell = admin.events?.[eventKey] || {
                                                    in_app_enabled: true,
                                                    browser_enabled: true,
                                                };
                                                return (
                                                    <td key={eventKey} className="p-3 text-center">
                                                        <div className="inline-flex flex-col gap-1.5 items-start">
                                                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={Boolean(cell.in_app_enabled)}
                                                                    onChange={() => toggleMatrixCell(admin.id, eventKey, 'in_app_enabled')}
                                                                    className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                                                                />
                                                                <span>{t('داخلي', 'In-App')}</span>
                                                            </label>
                                                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={Boolean(cell.browser_enabled)}
                                                                    onChange={() => toggleMatrixCell(admin.id, eventKey, 'browser_enabled')}
                                                                    className="h-3.5 w-3.5 accent-[var(--color-accent)]"
                                                                />
                                                                <span>{t('متصفح', 'Browser')}</span>
                                                            </label>
                                                        </div>
                                                    </td>
                                                );
                                            })}
                                            <td className="p-3 text-center">
                                                <div className="flex flex-col gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setAllForAdmin(admin.id, true)}
                                                        className="rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-[10px] font-bold text-[var(--color-primary)] hover:border-[var(--color-primary)] cursor-pointer"
                                                    >
                                                        {t('تفعيل الكل', 'Enable All')}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setAllForAdmin(admin.id, false)}
                                                        className="rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-[10px] font-bold text-[var(--color-danger)] hover:border-[var(--color-danger)] cursor-pointer"
                                                    >
                                                        {t('إيقاف الكل', 'Disable All')}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 3: Sent Log & Personal Inbox */}
            {activeTab === 'log' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Sent Broadcast & Event Batches */}
                    <div className="lg:col-span-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <h2 className="text-base font-extrabold border-b border-[var(--color-border)] pb-3">
                            {t('سجل الإشعارات المرسلة', 'Sent Notifications Log')}
                        </h2>
                        {sentBatches.length === 0 ? (
                            <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">
                                {t('لم يتم إرسال إشعارات جماعية بعد.', 'No broadcast notifications sent yet.')}
                            </p>
                        ) : (
                            <div className="divide-y divide-[var(--color-border)]">
                                {sentBatches.map((batch) => (
                                    <div key={batch.batch_key} className="py-3.5 flex items-start justify-between gap-3">
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="text-sm font-bold text-[var(--color-text)]">
                                                    {isRtl ? batch.title_ar : (batch.title_en || batch.title_ar)}
                                                </p>
                                                <Badge variant="primary">{batch.category}</Badge>
                                                <Badge variant="neutral">
                                                    {t(
                                                        `${batch.recipients_count} مستلم (${batch.read_count} مقروء)`,
                                                        `${batch.recipients_count} recipients (${batch.read_count} read)`
                                                    )}
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{batch.body_ar}</p>
                                            <p className="text-[11px] text-[var(--color-text-muted)]">
                                                {batch.sender_name
                                                    ? t(`بواسطة: ${batch.sender_name}`, `By: ${batch.sender_name}`)
                                                    : t('إشعار نظام تلقائي', 'Automated System Alert')}
                                                {' • '}
                                                {batch.created_at ? new Date(batch.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'ar-SA') : ''}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => deleteBatch(batch)}
                                            className="rounded-lg p-2 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer shrink-0"
                                            title={t('حذف الدفعة', 'Delete Batch')}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Personal Admin Inbox */}
                    <div className="lg:col-span-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                            <h2 className="text-base font-extrabold">{t('إشعاراتي الواردة', 'My Inbox')}</h2>
                            <button
                                type="button"
                                onClick={() => router.post(route('notifications.read-all'), {}, { preserveScroll: true })}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                {t('تحديد الكل كمقروء', 'Mark all read')}
                            </button>
                        </div>

                        {inbox.length === 0 ? (
                            <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">
                                <Bell className="mx-auto mb-2 h-6 w-6 opacity-40" />
                                {t('صندوق إشعاراتك فارغ.', 'Your inbox is empty.')}
                            </p>
                        ) : (
                            <div className="divide-y divide-[var(--color-border)] max-h-[540px] overflow-y-auto">
                                {inbox.map((item) => (
                                    <div key={item.id} className="py-3 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className={`text-xs font-bold ${item.read_at ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}`}>
                                                {isRtl ? item.title_ar : (item.title_en || item.title_ar)}
                                            </p>
                                            {!item.read_at && <span className="h-2 w-2 rounded-full bg-[var(--color-primary)] shrink-0" />}
                                        </div>
                                        <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">
                                            {isRtl ? item.body_ar : (item.body_en || item.body_ar)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
