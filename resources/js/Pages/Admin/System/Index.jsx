import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import {
    Server, Database, HardDrive, Cpu, RefreshCw, Trash2, Zap,
    CheckCircle2, AlertTriangle, XCircle, FileWarning, Link2, Layers, ShieldCheck, Clock
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import StatCard from '@/Components/UI/StatCard';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

function StatusBadge({ status, t }) {
    if (status === 'ok') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t('سليم', 'Healthy')}
            </span>
        );
    }
    if (status === 'warning') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                {t('تنبيه', 'Warning')}
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
            <XCircle className="h-3.5 w-3.5" />
            {t('خطأ', 'Error')}
        </span>
    );
}

export default function SystemIndex({
    checkedAt,
    healthChecks = [],
    server = {},
    disk = {},
    database = {},
    logs = {},
    extensions = [],
}) {
    const { t } = useI18n();
    const { confirm, confirmProps } = useConfirm();
    const [runningAction, setRunningAction] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    const runAction = (actionKey) => {
        setRunningAction(actionKey);
        router.post(
            route('admin.system.action'),
            { action: actionKey },
            {
                preserveScroll: true,
                onFinish: () => setRunningAction(null),
            }
        );
    };

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            preserveScroll: true,
            onFinish: () => setRefreshing(false),
        });
    };

    const maintenanceActions = [
        {
            key: 'clear_store_cache',
            title: t('حذف كاش المتجر', 'Clear Store Cache'),
            desc: t('تحديث إعدادات المتجر والألوان والبيانات المخزنة مؤقتاً فوراً.', 'Flush cached store settings, theme colors, and application cache immediately.'),
            icon: Zap,
            tone: 'primary',
            needsConfirm: false,
        },
        {
            key: 'clear_views',
            title: t('مسح كاش القوالب (Views)', 'Clear Compiled Views'),
            desc: t('إعادة بناء قوالب Blade المجمّعة لضمان أحدث التعديلات.', 'Clear compiled Blade templates so fresh views are rendered.'),
            icon: Layers,
            tone: 'default',
            needsConfirm: false,
        },
        {
            key: 'clear_routes_config',
            title: t('مسح كاش المسارات والإعدادات', 'Clear Routes & Config'),
            desc: t('مسح الكاش الخاص بملفات الإعدادات والمسارات (Config & Routes).', 'Clear cached application configuration and route tables.'),
            icon: RefreshCw,
            tone: 'default',
            needsConfirm: false,
        },
        {
            key: 'optimize_clear',
            title: t('تنظيف شامل لكاش النظام', 'Full System Cache Clear'),
            desc: t('تنفيذ optimize:clear لمسح جميع أنواع الكاش دفعة واحدة.', 'Run optimize:clear to flush all framework and store caches at once.'),
            icon: ShieldCheck,
            tone: 'warning',
            needsConfirm: true,
            confirmTitle: t('تنظيف شامل لكاش النظام', 'Full System Cache Clear'),
            confirmMessage: t('سيتم مسح جميع ملفات الكاش في المتجر والنظام وإعادة بنائها تلقائياً عند الطلب التالي. هل تريد المتابعة؟', 'All application and store caches will be flushed and rebuilt automatically on the next request. Continue?'),
        },
        {
            key: 'clear_logs',
            title: t('تفريغ ملف السجلات (Logs)', 'Clear Application Logs'),
            desc: t(`حجم ملف السجل الحالي: ${logs.size_kb || 0} كيلوبايت.`, `Current laravel.log size: ${logs.size_kb || 0} KB.`),
            icon: FileWarning,
            tone: 'danger',
            needsConfirm: true,
            confirmTitle: t('تفريغ ملف السجلات', 'Clear Log File'),
            confirmMessage: t('هل أنت متأكد من تفريغ محتوى ملف laravel.log؟ لا يمكن التراجع عن هذا الإجراء.', 'Are you sure you want to clear laravel.log? This action cannot be undone.'),
        },
        {
            key: 'prune_old_visits',
            title: t('تنظيف الزيارات القديمة (+90 يوم)', 'Prune Old Visits (90d+)'),
            desc: t('حذف سجلات الزيارات الأقدم من 90 يوماً لتخفيف حجم قاعدة البيانات.', 'Delete site visit records older than 90 days to keep the database lean.'),
            icon: Trash2,
            tone: 'danger',
            needsConfirm: true,
            confirmTitle: t('حذف سجلات الزيارات القديمة', 'Prune Old Visit Records'),
            confirmMessage: t('سيتم حذف جميع سجلات الزيارات الأقدم من 90 يوماً فقط مع الإبقاء على أحدث 3 أشهر. هل تريد المتابعة؟', 'All visit logs older than 90 days will be permanently deleted while keeping the latest 3 months. Continue?'),
        },
        {
            key: 'storage_link',
            title: t('التحقق من رابط التخزين', 'Verify Storage Symlink'),
            desc: t('التأكد من وجود رابط public/storage لعرض صور المنتجات والبنرات.', 'Ensure public/storage symbolic link exists for product and banner images.'),
            icon: Link2,
            tone: 'default',
            needsConfirm: false,
        },
    ];

    const triggerAction = (item) => {
        if (!item.needsConfirm) {
            runAction(item.key);
            return;
        }
        confirm({
            title: item.confirmTitle,
            message: item.confirmMessage,
            confirmText: t('تنفيذ الآن', 'Run Now'),
            variant: item.tone === 'danger' ? 'danger' : 'warning',
            onConfirm: () => runAction(item.key),
        });
    };

    const diskColor =
        disk.used_percent >= 85
            ? 'var(--color-danger)'
            : disk.used_percent >= 70
                ? 'var(--color-warning)'
                : 'var(--color-primary)';

    const serverSpecs = [
        { label: t('إصدار Laravel', 'Laravel Version'), value: `v${server.laravel_version || '-'}` },
        { label: t('إصدار PHP', 'PHP Version'), value: server.php_version || '-' },
        { label: t('بيئة التشغيل', 'Environment'), value: server.environment || '-' },
        { label: t('وضع التصحيح (Debug)', 'Debug Mode'), value: server.debug_mode ? t('مفعّل (تطوير)', 'Enabled (Dev)') : t('معطّل (إنتاج)', 'Disabled (Prod)') },
        { label: t('نظام التشغيل', 'Operating System'), value: server.os || '-' },
        { label: t('خادم الويب', 'Web Server'), value: server.server_software || '-' },
        { label: t('المنطقة الزمنية', 'Timezone'), value: server.timezone || '-' },
        { label: t('حد الذاكرة (Memory Limit)', 'Memory Limit'), value: `${server.memory_limit || '-'} (${server.memory_usage_mb || 0} MB)` },
        { label: t('أقصى حجم رفع ملف', 'Max Upload Size'), value: `${server.upload_max_filesize || '-'} / POST ${server.post_max_size || '-'}` },
        { label: t('مهلة التنفيذ القصوى', 'Max Execution Time'), value: server.max_execution_time || '-' },
        { label: t('مشغّل الكاش', 'Cache Driver'), value: server.cache_driver || '-' },
        { label: t('مشغّل الجلسات', 'Session Driver'), value: server.session_driver || '-' },
        { label: t('مشغّل الطوابير (Queue)', 'Queue Driver'), value: server.queue_driver || '-' },
        { label: t('مشغّل البث الفوري', 'Broadcast Driver'), value: server.broadcast_driver || '-' },
        { label: t('مشغّل البريد الإلكتروني', 'Mail Driver'), value: server.mail_driver || '-' },
    ];

    return (
        <AdminLayout
            title={t('حالة النظام والاستضافة والسيرفر', 'System, Hosting & Server Health')}
            subtitle={t(
                'مراقبة فورية لصحة السيرفر وقاعدة البيانات ومساحة التخزين، مع أدوات سريعة لحذف كاش المتجر وصيانة النظام',
                'Live server diagnostics, database & disk monitoring, and one-click cache and maintenance controls'
            )}
            actions={
                <div className="flex items-center gap-2">
                    <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        {checkedAt}
                    </span>
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-bold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer disabled:opacity-60"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        {t('فحص الآن', 'Re-check')}
                    </button>
                </div>
            }
        >
            <Head title={t('حالة النظام والسيرفر', 'System & Server Health')} />
            <ConfirmModal {...confirmProps} />

            {/* Top 4 Overview StatCards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title={t('إصدار PHP / Laravel', 'PHP / Laravel')}
                    value={`PHP ${server.php_version || '-'}`}
                    icon={Cpu}
                    color="primary"
                    subtitle={`Laravel v${server.laravel_version || '-'} • ${server.environment || ''}`}
                />
                <StatCard
                    title={t('قاعدة البيانات', 'Database')}
                    value={database.size_mb !== null ? `${database.size_mb} MB` : database.driver}
                    icon={Database}
                    color="success"
                    subtitle={`${database.driver || ''} ${database.version ? `v${database.version}` : ''}`}
                />
                <StatCard
                    title={t('مساحة القرص المتاحة', 'Available Disk Space')}
                    value={`${disk.free_gb ?? 0} GB`}
                    icon={HardDrive}
                    color={disk.used_percent >= 85 ? 'danger' : 'accent'}
                    subtitle={t(
                        `مستخدم ${disk.used_percent ?? 0}% من ${disk.total_gb ?? 0} GB`,
                        `Used ${disk.used_percent ?? 0}% of ${disk.total_gb ?? 0} GB`
                    )}
                />
                <StatCard
                    title={t('حجم ملف السجلات', 'Log File Size')}
                    value={`${logs.size_kb ?? 0} KB`}
                    icon={FileWarning}
                    color="slate"
                    subtitle={t(
                        `مرفوعات المتجر: ${disk.uploads_mb ?? 0} MB`,
                        `Store uploads: ${disk.uploads_mb ?? 0} MB`
                    )}
                />
            </div>

            {/* Live Service Health Checks */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {healthChecks.map((check) => (
                    <div
                        key={check.key}
                        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col justify-between gap-2"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-extrabold text-[var(--color-text)]">{check.name}</p>
                            <StatusBadge status={check.status} t={t} />
                        </div>
                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">{check.detail}</p>
                    </div>
                ))}
            </div>

            {/* Cache & Maintenance Control Panel */}
            <div className="mb-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-base font-extrabold text-[var(--color-text)]">
                            {t('أدوات الكاش وصيانة النظام', 'Cache & System Maintenance Controls')}
                        </h2>
                        <p className="text-xs text-[var(--color-text-muted)]">
                            {t('تحكم سريع بحذف كاش المتجر وتنظيف السجلات والزيارات القديمة بضغطة زر', 'Quick one-click tools to clear store cache, flush logs, and maintain database hygiene')}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {maintenanceActions.map((item) => {
                        const Icon = item.icon;
                        const isBusy = runningAction === item.key;
                        const btnClasses =
                            item.tone === 'primary'
                                ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]'
                                : item.tone === 'danger'
                                    ? 'bg-red-50 text-[var(--color-danger)] border border-red-200 hover:bg-[var(--color-danger)] hover:text-white'
                                    : item.tone === 'warning'
                                        ? 'bg-amber-50 text-[var(--color-warning)] border border-amber-200 hover:bg-[var(--color-warning)] hover:text-white'
                                        : 'bg-[var(--color-bg)] text-[var(--color-text)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]';

                        return (
                            <div
                                key={item.key}
                                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 flex flex-col justify-between gap-3"
                            >
                                <div>
                                    <div className="flex items-center gap-2 mb-1.5">
                                        <Icon className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                        <h3 className="text-xs font-extrabold text-[var(--color-text)]">{item.title}</h3>
                                    </div>
                                    <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">{item.desc}</p>
                                </div>
                                <button
                                    type="button"
                                    disabled={runningAction !== null}
                                    onClick={() => triggerAction(item)}
                                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${btnClasses}`}
                                >
                                    {isBusy && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                                    {isBusy ? t('جاري التنفيذ...', 'Running...') : t('تنفيذ', 'Execute')}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Disk Usage + Database Records + Server Specs */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Server & Hosting Specifications */}
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 xl:col-span-7">
                    <div className="mb-4 flex items-center gap-2">
                        <Server className="h-4 w-4 text-[var(--color-primary)]" />
                        <h3 className="text-base font-extrabold text-[var(--color-text)]">
                            {t('معلومات السيرفر وبيئة الاستضافة', 'Server & Hosting Environment')}
                        </h3>
                    </div>

                    <div className="divide-y divide-[var(--color-border)] text-xs">
                        {serverSpecs.map((spec) => (
                            <div key={spec.label} className="flex items-center justify-between gap-4 py-2.5">
                                <span className="font-semibold text-[var(--color-text-muted)]">{spec.label}</span>
                                <span className="font-bold text-[var(--color-text)] text-end break-all" dir="ltr">
                                    {spec.value}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Column: Disk Bar, DB Counts, PHP Extensions */}
                <div className="space-y-6 xl:col-span-5">
                    {/* Hosting Disk Bar */}
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-extrabold text-[var(--color-text)]">
                                {t('استهلاك مساحة القرص', 'Disk Space Usage')}
                            </h3>
                            <span className="text-xs font-extrabold tabular-nums text-[var(--color-text)]">
                                {disk.used_percent ?? 0}%
                            </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--color-bg)] border border-[var(--color-border)]">
                            <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                    width: `${Math.min(100, disk.used_percent ?? 0)}%`,
                                    backgroundColor: diskColor,
                                }}
                            />
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                            <div className="rounded-lg bg-[var(--color-bg)] p-2">
                                <p className="text-[var(--color-text-muted)]">{t('الإجمالي', 'Total')}</p>
                                <p className="font-extrabold tabular-nums mt-0.5">{disk.total_gb ?? 0} GB</p>
                            </div>
                            <div className="rounded-lg bg-[var(--color-bg)] p-2">
                                <p className="text-[var(--color-text-muted)]">{t('المستخدم', 'Used')}</p>
                                <p className="font-extrabold tabular-nums mt-0.5">{disk.used_gb ?? 0} GB</p>
                            </div>
                            <div className="rounded-lg bg-[var(--color-bg)] p-2">
                                <p className="text-[var(--color-text-muted)]">{t('المتاح', 'Free')}</p>
                                <p className="font-extrabold tabular-nums mt-0.5 text-[var(--color-success)]">{disk.free_gb ?? 0} GB</p>
                            </div>
                        </div>
                    </div>

                    {/* Database Records Summary */}
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                        <h3 className="mb-3 text-sm font-extrabold text-[var(--color-text)]">
                            {t('ملخص سجلات قاعدة البيانات والطوابير', 'Database Records & Queue Summary')}
                        </h3>
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                            {[
                                { label: t('المنتجات', 'Products'), val: database.counts?.products ?? 0 },
                                { label: t('الطلبات', 'Orders'), val: database.counts?.orders ?? 0 },
                                { label: t('المستخدمون', 'Users'), val: database.counts?.users ?? 0 },
                                { label: t('سجلات الزيارات', 'Site Visits'), val: database.counts?.visits ?? 0 },
                                { label: t('مهام بالانتظار', 'Pending Jobs'), val: database.counts?.pending_jobs ?? 0 },
                                { label: t('مهام فاشلة', 'Failed Jobs'), val: database.counts?.failed_jobs ?? 0, danger: (database.counts?.failed_jobs ?? 0) > 0 },
                            ].map((item) => (
                                <div key={item.label} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-center">
                                    <p className="text-[11px] font-medium text-[var(--color-text-muted)]">{item.label}</p>
                                    <p className={`mt-1 text-base font-extrabold tabular-nums ${item.danger ? 'text-[var(--color-danger)]' : 'text-[var(--color-text)]'}`}>
                                        {Number(item.val).toLocaleString('en-US')}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Required PHP Extensions */}
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                        <h3 className="mb-3 text-sm font-extrabold text-[var(--color-text)]">
                            {t('إضافات PHP المطلوبة', 'Required PHP Extensions')}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {extensions.map((ext) => (
                                <span
                                    key={ext.name}
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                                        ext.loaded
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                            : 'border-red-200 bg-red-50 text-red-700'
                                    }`}
                                >
                                    {ext.loaded ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                                    {ext.name}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
