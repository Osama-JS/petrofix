import { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    Palette, Store, Share2, Coins, Percent, Search, ShieldAlert, RotateCcw, Upload, Save, Check, Mail, Send, ShieldCheck, Scale, Globe, ExternalLink, RefreshCw, Copy, Download
} from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import SelectInput from '@/Components/UI/SelectInput';
import { Price, SaudiRiyalIcon } from '@/Components/UI/CurrencySymbol';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

function Switch({ checked, onChange, danger = false, isRtl = true }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                checked ? (danger ? 'bg-[var(--color-danger)]' : 'bg-[var(--color-primary)]') : 'bg-[var(--color-border)]'
            }`}
        >
            <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isRtl
                        ? (checked ? '-translate-x-6' : '-translate-x-1')
                        : (checked ? 'translate-x-6' : 'translate-x-1')
                }`}
            />
        </button>
    );
}

export default function SettingsIndex({ settings, mailPasswordSet = false, mailConfigured = false, seoStats = {} }) {
    const [activeTab, setActiveTab] = useState('branding');
    const [saving, setSaving] = useState(false);
    const [testEmail, setTestEmail] = useState('');
    const [testingMail, setTestingMail] = useState(false);
    const [refreshingSitemap, setRefreshingSitemap] = useState(false);
    const [liveSeoStats, setLiveSeoStats] = useState(seoStats);
    const { confirm, confirmProps } = useConfirm();
    const { t, isRtl } = useI18n();

    const TABS = [
        { id: 'branding', label: t('الهوية والشعار', 'Identity & Logo'), desc: t('الاسم، الوصف، الشعار وأبعاده', 'Name, description & logo sizing'), icon: Store },
        { id: 'theme', label: t('الألوان الثابتة', 'Solid Theme Colors'), desc: t('تخصيص ألوان المتجر بالكامل', 'Customize all store colors'), icon: Palette },
        { id: 'social', label: t('التواصل والاجتماعي', 'Contact & Social'), desc: t('روابط المنصات والاتصال', 'Social links & contact info'), icon: Share2 },
        { id: 'commerce', label: t('العملة والشحن', 'Currency & Shipping'), desc: t('العملة، الرمز، وقواعد الشحن', 'Currency, symbol & shipping rules'), icon: Coins },
        { id: 'tax', label: t('الضريبة (VAT / ZATCA)', 'Saudi VAT & Tax'), desc: t('تفعيل الضريبة، النسبة، والفاتورة', 'VAT toggle, rate & ZATCA rules'), icon: Percent },
        { id: 'mail', label: t('البريد و OTP', 'Email, OTP & Alerts'), desc: t('SMTP وتأكيد OTP وبريد الطلبات', 'SMTP, signup OTP & order emails'), icon: Mail },
        { id: 'legal', label: t('الصفحات القانونية', 'Legal & Policies'), desc: t('الاسترجاع والخصوصية والشروط', 'Return, Privacy & Terms pages'), icon: Scale },
        { id: 'seo', label: t('SEO والتتبع', 'SEO & Tracking'), desc: t('محركات البحث و Analytics', 'Search engines & analytics'), icon: Search },
        { id: 'modes', label: t('أوضاع المتجر', 'Store Modes'), desc: t('وضع قريباً ووضع الصيانة', 'Coming Soon & Maintenance'), icon: ShieldAlert },
    ];

    const sendTestEmail = async () => {
        if (!testEmail.trim() || testingMail) return;
        setTestingMail(true);
        try {
            const res = await axios.post(route('admin.settings.test-mail'), { test_email: testEmail.trim() });
            toast.success(res.data?.message || t('تم إرسال رسالة الاختبار.', 'Test email sent.'));
        } catch (err) {
            toast.error(err?.response?.data?.message || t('فشل إرسال البريد التجريبي.', 'Failed to send test email.'));
        } finally {
            setTestingMail(false);
        }
    };

    const handleRefreshSitemap = async () => {
        if (refreshingSitemap) return;
        setRefreshingSitemap(true);
        try {
            const res = await axios.post(route('admin.settings.refresh-sitemap'));
            setLiveSeoStats((prev) => ({
                ...prev,
                indexed_products: res.data?.indexed_products ?? prev.indexed_products,
                indexed_categories: res.data?.indexed_categories ?? prev.indexed_categories,
            }));
            toast.success(res.data?.message || t('تم تحديث خريطة الموقع بنجاح.', 'Sitemap refreshed successfully.'));
        } catch (err) {
            toast.error(err?.response?.data?.message || t('تعذر تحديث خريطة الموقع.', 'Failed to refresh sitemap.'));
        } finally {
            setRefreshingSitemap(false);
        }
    };

    const copyText = (val, label) => {
        if (!val || typeof navigator === 'undefined') return;
        navigator.clipboard?.writeText(val).then(() => {
            toast.success(t(`تم نسخ ${label}`, `${label} copied`));
        });
    };

    const SOLID_PRESETS = [
        {
            name: t('بتروفكس الرسمي (الشعار)', 'Petrofix Official'),
            primary: '#AC2424',
            primary_hover: '#8E1C1C',
            secondary: '#18181B',
            accent: '#DC9C10',
            bg: '#FAF9F6',
            surface: '#FFFFFF',
            border: '#E5E7EB',
            text: '#111827',
            text_muted: '#64748B',
            warning: '#DC9C10',
            danger: '#AC2424',
        },
        { name: t('زمردي احترافي', 'Pro Emerald'), primary: '#0F766E', primary_hover: '#115E59', secondary: '#1E293B', accent: '#D97706' },
        { name: t('أزرق ملكي', 'Royal Blue'), primary: '#1D4ED8', primary_hover: '#1E40AF', secondary: '#0F172A', accent: '#EA580C' },
        { name: t('كحلي عصري', 'Modern Cyan'), primary: '#0E7490', primary_hover: '#155E75', secondary: '#18181B', accent: '#CA8A04' },
        { name: t('عنابي فاخر', 'Rich Burgundy'), primary: '#9F1239', primary_hover: '#881337', secondary: '#1C1917', accent: '#B45309' },
    ];

    const THEME_FIELDS = [
        { key: 'theme_primary', label: t('اللون الأساسي', 'Primary Color') },
        { key: 'theme_primary_hover', label: t('تحويم الأساسي', 'Primary Hover') },
        { key: 'theme_primary_foreground', label: t('نص الأساسي', 'Primary Text') },
        { key: 'theme_secondary', label: t('اللون الثانوي', 'Secondary Color') },
        { key: 'theme_secondary_foreground', label: t('نص الثانوي', 'Secondary Text') },
        { key: 'theme_accent', label: t('لون التمييز', 'Accent Color') },
        { key: 'theme_bg', label: t('خلفية الصفحات', 'Page Background') },
        { key: 'theme_surface', label: t('خلفية البطاقات', 'Card Surface') },
        { key: 'theme_border', label: t('لون الحدود', 'Border Color') },
        { key: 'theme_text', label: t('النص الرئيسي', 'Main Text') },
        { key: 'theme_text_muted', label: t('النص الثانوي', 'Muted Text') },
        { key: 'theme_success', label: t('لون النجاح', 'Success Color') },
        { key: 'theme_warning', label: t('لون التحذير', 'Warning Color') },
        { key: 'theme_danger', label: t('لون الخطأ', 'Danger Color') },
    ];

    const { data, setData, errors } = useForm({
        ...settings,
        tab: 'branding',
        store_logo: null,
        store_favicon: null,
        seo_og_image: null,
    });

    useEffect(() => {
        setData((prev) => ({
            ...prev,
            theme_primary: settings.theme_primary,
            theme_primary_hover: settings.theme_primary_hover,
            theme_primary_foreground: settings.theme_primary_foreground,
            theme_secondary: settings.theme_secondary,
            theme_secondary_foreground: settings.theme_secondary_foreground,
            theme_accent: settings.theme_accent,
            theme_bg: settings.theme_bg,
            theme_surface: settings.theme_surface,
            theme_border: settings.theme_border,
            theme_text: settings.theme_text,
            theme_text_muted: settings.theme_text_muted,
            theme_success: settings.theme_success,
            theme_warning: settings.theme_warning,
            theme_danger: settings.theme_danger,
        }));
    }, [settings.theme_primary, settings.theme_secondary, settings.theme_accent, settings.theme_bg, settings.theme_surface]);

    const handleSave = (e) => {
        e.preventDefault();

        const doPost = () => {
            setSaving(true);
            router.post(route('admin.settings.update'), { ...data, tab: activeTab }, {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => setSaving(false),
            });
        };

        if (activeTab === 'modes' && data.maintenance_enabled && !settings.maintenance_enabled) {
            confirm({
                title: t('تفعيل وضع الصيانة', 'Enable Maintenance Mode'),
                message: t('سيتم حجب المتجر عن جميع الزوار والعملاء فوراً بينما تبقى لوحة التحكم متاحة لك. هل ترغب بالمتابعة؟', 'The storefront will immediately become unavailable to visitors and customers while the admin panel remains accessible to you. Continue?'),
                confirmText: t('تفعيل الصيانة', 'Enable Maintenance'),
                variant: 'warning',
                onConfirm: doPost,
            });
            return;
        }

        doPost();
    };

    const handleResetTheme = () => {
        confirm({
            title: t('استعادة الألوان الافتراضية', 'Reset Default Colors'),
            message: t('هل أنت متأكد من إعادة جميع ألوان المتجر إلى الإعدادات الافتراضية؟', 'Are you sure you want to reset all store colors to their defaults?'),
            confirmText: t('استعادة الافتراضي', 'Reset to Default'),
            variant: 'info',
            onConfirm: () => router.post(route('admin.settings.reset-theme'), {}, { preserveScroll: true }),
        });
    };

    const applyPreset = (preset) => {
        setData((prev) => ({
            ...prev,
            theme_primary: preset.primary,
            theme_primary_hover: preset.primary_hover,
            theme_secondary: preset.secondary,
            theme_accent: preset.accent,
            ...(preset.bg ? { theme_bg: preset.bg } : {}),
            ...(preset.surface ? { theme_surface: preset.surface } : {}),
            ...(preset.border ? { theme_border: preset.border } : {}),
            ...(preset.text ? { theme_text: preset.text } : {}),
            ...(preset.text_muted ? { theme_text_muted: preset.text_muted } : {}),
            ...(preset.warning ? { theme_warning: preset.warning } : {}),
            ...(preset.danger ? { theme_danger: preset.danger } : {}),
        }));
    };

    return (
        <AdminLayout
            title={t('إعدادات المتجر الشاملة', 'Store Settings')}
            subtitle={t('تحكم كامل بالهوية التجارية، الألوان الثابتة، العملة، SEO، ووضعي قريباً والصيانة.', 'Configure branding, solid theme colors, currency, SEO, and Coming Soon / Maintenance modes.')}
        >
            <Head title={t('إعدادات المتجر', 'Store Settings')} />
            <ConfirmModal {...confirmProps} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Architectural Vertical Navigation */}
                <aside className="lg:col-span-3">
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 space-y-1 sticky top-20">
                        {TABS.map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setData('tab', tab.id);
                                    }}
                                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-start transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                            : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                                    }`}
                                >
                                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-white/15' : 'bg-[var(--color-bg)] text-[var(--color-primary)]'}`}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold truncate">{tab.label}</p>
                                        <p className={`text-[11px] truncate ${active ? 'opacity-80' : 'text-[var(--color-text-muted)]'}`}>{tab.desc}</p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </aside>

                {/* Form Panel */}
                <form onSubmit={handleSave} className="lg:col-span-9 space-y-6">
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7">
                        {activeTab === 'branding' && (
                            <div className="space-y-6">
                                <div className="border-b border-[var(--color-border)] pb-4">
                                    <h2 className="text-base font-extrabold">{t('الهوية التجارية والشعار', 'Store Identity & Logo')}</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1">{t('حدد اسم المتجر، الوصف، الشعار، الأيقونة، وتحكم بحجم الشعار بدقة.', 'Set your store name, description, logo, favicon, and exact logo dimensions.')}</p>
                                </div>

                                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold mb-1.5">{t('اسم المتجر', 'Store Name')}</label>
                                        <input type="text" value={data.store_name || ''} onChange={(e) => setData('store_name', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none" />
                                        {errors.store_name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.store_name}</p>}
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold mb-1.5">{t('وصف المتجر', 'Store Description')}</label>
                                        <textarea rows={3} value={data.store_description || ''} onChange={(e) => setData('store_description', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none" />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('شعار المتجر (Logo)', 'Store Logo')}</label>
                                        <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-xs font-medium text-[var(--color-text-muted)] hover:border-[var(--color-primary)] cursor-pointer">
                                            <Upload className="h-5 w-5 text-[var(--color-primary)]" />
                                            <span className="truncate max-w-full">{data.store_logo ? data.store_logo.name : t('اضغط لرفع الشعار (PNG / SVG / WEBP)', 'Click to upload logo (PNG / SVG / WEBP)')}</span>
                                            <input type="file" accept="image/*" className="hidden" onChange={(e) => setData('store_logo', e.target.files[0])} />
                                        </label>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('أيقونة المتصفح (Favicon)', 'Browser Favicon')}</label>
                                        <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-xs font-medium text-[var(--color-text-muted)] hover:border-[var(--color-primary)] cursor-pointer">
                                            <Upload className="h-5 w-5 text-[var(--color-primary)]" />
                                            <span className="truncate max-w-full">{data.store_favicon ? data.store_favicon.name : t('اضغط لرفع الأيقونة (PNG / ICO / SVG)', 'Click to upload favicon (PNG / ICO / SVG)')}</span>
                                            <input type="file" accept=".png,.ico,.svg,.webp" className="hidden" onChange={(e) => setData('store_favicon', e.target.files[0])} />
                                        </label>
                                    </div>

                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                        <div className="flex justify-between text-xs font-bold mb-2">
                                            <span>{t('عرض الشعار', 'Logo Width')}</span>
                                            <span className="text-[var(--color-primary)] tabular-nums">{data.logo_width}px</span>
                                        </div>
                                        <input type="range" min={40} max={300} value={data.logo_width || 140} onChange={(e) => setData('logo_width', Number(e.target.value))} className="w-full accent-[var(--color-primary)]" />
                                    </div>

                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                        <div className="flex justify-between text-xs font-bold mb-2">
                                            <span>{t('ارتفاع الشعار', 'Logo Height')}</span>
                                            <span className="text-[var(--color-primary)] tabular-nums">{data.logo_height}px</span>
                                        </div>
                                        <input type="range" min={20} max={140} value={data.logo_height || 44} onChange={(e) => setData('logo_height', Number(e.target.value))} className="w-full accent-[var(--color-primary)]" />
                                    </div>
                                </div>

                                {settings.store_logo && (
                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 flex items-center justify-between gap-4">
                                        <p className="text-xs font-bold text-[var(--color-text-muted)]">{t('معاينة الشعار بالأبعاد المحددة:', 'Logo preview at configured dimensions:')}</p>
                                        <img
                                            src={storageUrl(settings.store_logo)}
                                            alt="Logo"
                                            style={{ width: `${data.logo_width}px`, height: `${data.logo_height}px` }}
                                            className="object-contain bg-white p-1.5 rounded-lg border border-[var(--color-border)]"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'theme' && (
                            <div className="space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                                    <div>
                                        <h2 className="text-base font-extrabold">{t('تخصيص الألوان الثابتة للمتجر', 'Customize Solid Theme Colors')}</h2>
                                        <p className="text-xs text-[var(--color-text-muted)] mt-1">{t('اختر من القوالب الجاهزة أو خصّص كل لون بدقة (ألوان ثابتة احترافية 100%).', 'Choose a solid color preset or fine-tune each theme color individually.')}</p>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={handleResetTheme}>
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        {t('استعادة الافتراضي', 'Reset to Default')}
                                    </Button>
                                </div>

                                {/* Solid Color Presets */}
                                <div>
                                    <p className="text-xs font-bold text-[var(--color-text-muted)] mb-2.5">{t('قوالب ألوان ثابتة سريعة:', 'Quick Solid Color Presets:')}</p>
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                        {SOLID_PRESETS.map((preset) => {
                                            const active = data.theme_primary?.toLowerCase() === preset.primary.toLowerCase();
                                            return (
                                                <button
                                                    key={preset.name}
                                                    type="button"
                                                    onClick={() => applyPreset(preset)}
                                                    className={`rounded-xl border p-3 text-start transition-all cursor-pointer ${
                                                        active ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20 bg-[var(--color-bg)]' : 'border-[var(--color-border)] hover:border-[var(--color-primary)]'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-1.5 mb-2">
                                                        <span className="h-5 w-5 rounded-md" style={{ backgroundColor: preset.primary }} />
                                                        <span className="h-5 w-5 rounded-md" style={{ backgroundColor: preset.secondary }} />
                                                        <span className="h-5 w-5 rounded-md" style={{ backgroundColor: preset.accent }} />
                                                        {active && <Check className="h-4 w-4 ms-auto text-[var(--color-primary)]" />}
                                                    </div>
                                                    <p className="text-xs font-bold">{preset.name}</p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Live Preview */}
                                <div className="rounded-xl border p-5" style={{ backgroundColor: data.theme_bg, borderColor: data.theme_border, color: data.theme_text }}>
                                    <div className="rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3" style={{ backgroundColor: data.theme_surface, borderColor: data.theme_border }}>
                                        <div>
                                            <p className="text-sm font-extrabold">{t('معاينة حية لهوية المتجر', 'Live Theme Preview')}</p>
                                            <p className="text-xs mt-0.5" style={{ color: data.theme_text_muted }}>{t('هكذا ستظهر الأزرار والبطاقات للزوار والعملاء.', 'Preview how buttons, badges, and cards will appear to shoppers.')}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-lg px-3.5 py-2 text-xs font-bold" style={{ backgroundColor: data.theme_primary, color: data.theme_primary_foreground }}>{t('زر رئيسي', 'Primary')}</span>
                                            <span className="rounded-lg px-3.5 py-2 text-xs font-bold" style={{ backgroundColor: data.theme_secondary, color: data.theme_secondary_foreground }}>{t('زر ثانوي', 'Secondary')}</span>
                                            <span className="rounded-md px-2.5 py-1 text-xs font-bold text-white" style={{ backgroundColor: data.theme_accent }}>{t('خصم 20%', '20% OFF')}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {THEME_FIELDS.map((field) => (
                                        <div key={field.key} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5">
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold truncate">{field.label}</p>
                                                <p className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">{data[field.key]}</p>
                                            </div>
                                            <input type="color" value={data[field.key] || '#000000'} onChange={(e) => setData(field.key, e.target.value)} className="h-8 w-11 shrink-0 cursor-pointer rounded-md border border-[var(--color-border)] bg-transparent p-0.5" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'social' && (
                            <div className="space-y-5">
                                <div className="border-b border-[var(--color-border)] pb-4">
                                    <h2 className="text-base font-extrabold">{t('بيانات التواصل ووسائل التواصل الاجتماعي', 'Contact Info & Social Links')}</h2>
                                </div>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {[
                                        ['contact_email', t('البريد الإلكتروني الرسمي', 'Official Email'), 'email'],
                                        ['contact_phone', t('رقم الهاتف الرئيسي', 'Primary Phone'), 'text'],
                                        ['contact_whatsapp', t('رقم الواتساب', 'WhatsApp Number'), 'text'],
                                        ['contact_address', t('العنوان الرئيسي', 'Main Address'), 'text'],
                                        ['social_twitter', t('رابط X (تويتر)', 'X (Twitter) URL'), 'url'],
                                        ['social_instagram', t('رابط إنستغرام', 'Instagram URL'), 'url'],
                                        ['social_snapchat', t('رابط سناب شات', 'Snapchat URL'), 'url'],
                                        ['social_tiktok', t('رابط تيك توك', 'TikTok URL'), 'url'],
                                        ['social_facebook', t('رابط فيسبوك', 'Facebook URL'), 'url'],
                                        ['social_youtube', t('رابط يوتيوب', 'YouTube URL'), 'url'],
                                    ].map(([key, label, type]) => (
                                        <div key={key}>
                                            <label className="block text-xs font-bold mb-1.5">{label}</label>
                                            <input type={type} value={data[key] || ''} onChange={(e) => setData(key, e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'commerce' && (
                            <div className="space-y-5">
                                <div className="border-b border-[var(--color-border)] pb-4">
                                    <h2 className="text-base font-extrabold">{t('العملة، الضريبة، وقواعد الشحن', 'Currency, Tax & Shipping Rules')}</h2>
                                </div>

                                {/* Currency Preset Selector + Live Preview */}
                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-extrabold text-[var(--color-text)]">
                                                {t('اختر عملة المتجر الرسمية', 'Select Official Store Currency')}
                                            </p>
                                            <p className="text-[11px] text-[var(--color-text-muted)]">
                                                {t('خيار الريال السعودي يعرض التصميم الرسمي الجديد لرمز الريال السعودي تلقائياً بجانب جميع الأسعار', 'Saudi Riyal option displays the new official Saudi Riyal symbol next to all prices')}
                                            </p>
                                        </div>
                                        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-sm font-extrabold text-[var(--color-primary)]">
                                            <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">{t('معاينة:', 'Preview:')}</span>
                                            <Price
                                                amount="149.00"
                                                settingsOverride={{
                                                    currency_code: data.currency_code || 'SAR',
                                                    currency_symbol: data.currency_symbol || 'ر.س',
                                                    currency_display_mode: data.currency_display_mode || 'sar_new_symbol',
                                                    currency_position: data.currency_position || 'after',
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <SelectInput
                                        options={[
                                            { value: 'SAR_NEW', code: 'SAR', symbol: 'ر.س', mode: 'sar_new_symbol', label: t('ريال سعودي — التصميم الرسمي الجديد (رمز الريال الجديد)', 'Saudi Riyal — New Official Symbol (SAR)') },
                                            { value: 'SAR_TEXT', code: 'SAR', symbol: 'ر.س', mode: 'symbol', label: t('ريال سعودي — نص (ر.س)', 'Saudi Riyal — Text (ر.س)') },
                                            { value: 'AED', code: 'AED', symbol: 'د.إ', mode: 'symbol', label: t('درهم إماراتي (AED — د.إ)', 'UAE Dirham (AED)') },
                                            { value: 'KWD', code: 'KWD', symbol: 'د.ك', mode: 'symbol', label: t('دينار كويتي (KWD — د.ك)', 'Kuwaiti Dinar (KWD)') },
                                            { value: 'QAR', code: 'QAR', symbol: 'ر.ق', mode: 'symbol', label: t('ريال قطري (QAR — ر.ق)', 'Qatari Riyal (QAR)') },
                                            { value: 'BHD', code: 'BHD', symbol: 'د.ب', mode: 'symbol', label: t('دينار بحريني (BHD — د.ب)', 'Bahraini Dinar (BHD)') },
                                            { value: 'OMR', code: 'OMR', symbol: 'ر.ع', mode: 'symbol', label: t('ريال عماني (OMR — ر.ع)', 'Omani Rial (OMR)') },
                                            { value: 'USD', code: 'USD', symbol: '$', mode: 'symbol', label: t('دولار أمريكي (USD — $)', 'US Dollar (USD — $)') },
                                            { value: 'EUR', code: 'EUR', symbol: '€', mode: 'symbol', label: t('يورو (EUR — €)', 'Euro (EUR — €)') },
                                        ]}
                                        value={(() => {
                                            const code = (data.currency_code || 'SAR').toUpperCase();
                                            const mode = data.currency_display_mode || 'sar_new_symbol';
                                            if (code === 'SAR' && mode === 'sar_new_symbol') {
                                                return { value: 'SAR_NEW', label: t('ريال سعودي — التصميم الرسمي الجديد (رمز الريال الجديد)', 'Saudi Riyal — New Official Symbol (SAR)') };
                                            }
                                            if (code === 'SAR') {
                                                return { value: 'SAR_TEXT', label: t('ريال سعودي — نص (ر.س)', 'Saudi Riyal — Text (ر.س)') };
                                            }
                                            return { value: code, label: `${code} (${data.currency_symbol || code})` };
                                        })()}
                                        onChange={(opt) => {
                                            if (!opt) return;
                                            setData((prev) => ({
                                                ...prev,
                                                currency_code: opt.code,
                                                currency_symbol: opt.symbol,
                                                currency_display_mode: opt.mode,
                                            }));
                                        }}
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('رمز العملة الدولي (SAR)', 'ISO Currency Code (SAR)')}</label>
                                        <input type="text" value={data.currency_code || ''} onChange={(e) => setData('currency_code', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('رمز العرض النصي (احتياطي)', 'Text Display Symbol (Fallback)')}</label>
                                        <input type="text" value={data.currency_symbol || ''} onChange={(e) => setData('currency_symbol', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('موضع رمز العملة', 'Currency Symbol Position')}</label>
                                        <SelectInput
                                            options={[
                                                { value: 'after', label: t('بعد السعر (100 ﷼)', 'After Price (100 SAR)') },
                                                { value: 'before', label: t('قبل السعر (﷼ 100)', 'Before Price (SAR 100)') },
                                            ]}
                                            value={{
                                                value: data.currency_position || 'after',
                                                label: data.currency_position === 'before'
                                                    ? t('قبل السعر (ر.س 100)', 'Before Price (SAR 100)')
                                                    : t('بعد السعر (100 ر.س)', 'After Price (100 SAR)'),
                                            }}
                                            onChange={(opt) => setData('currency_position', opt?.value || 'after')}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3">
                                        <div>
                                            <p className="text-xs font-bold">{t('إعدادات ضريبة القيمة المضافة (VAT)', 'VAT & Tax Settings')}</p>
                                            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                {data.tax_enabled
                                                    ? t(`مفعّلة بنسبة ${data.vat_rate ?? 15}%`, `Enabled at ${data.vat_rate ?? 15}%`)
                                                    : t('متوقفة حالياً (0%)', 'Currently Disabled (0%)')}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setActiveTab('tax');
                                                setData('tab', 'tax');
                                            }}
                                        >
                                            {t('إدارة الضريبة', 'Manage Tax')}
                                        </Button>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('تكلفة الشحن الافتراضية', 'Default Shipping Fee')}</label>
                                        <input type="number" step="0.01" min="0" value={data.shipping_cost ?? 25} onChange={(e) => setData('shipping_cost', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('حد الشحن المجاني', 'Free Shipping Threshold')}</label>
                                        <input type="number" step="0.01" min="0" value={data.free_shipping_threshold ?? 300} onChange={(e) => setData('free_shipping_threshold', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'tax' && (() => {
                            const rate = Math.max(0, Number(data.vat_rate || 0));
                            const samplePrice = 100;
                            const sampleTax = data.tax_enabled
                                ? (data.tax_included_in_price
                                    ? Number((samplePrice - samplePrice / (1 + rate / 100)).toFixed(2))
                                    : Number((samplePrice * (rate / 100)).toFixed(2)))
                                : 0;
                            const sampleTotal = data.tax_enabled
                                ? (data.tax_included_in_price ? samplePrice : Number((samplePrice + sampleTax).toFixed(2)))
                                : samplePrice;

                            return (
                                <div className="space-y-6">
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                                        <div>
                                            <h2 className="text-base font-extrabold">
                                                {t('إعدادات ضريبة القيمة المضافة (وزارة التجارة السعودية / ZATCA)', 'Saudi VAT & Ministry of Commerce Tax Settings')}
                                            </h2>
                                            <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                                {t(
                                                    'تحكّم بتفعيل أو إيقاف الضريبة ونسبتها وبيانات المنشأة الضريبية؛ تُطبّق تلقائياً في السلة والدفع والفواتير الضريبية.',
                                                    'Enable/disable VAT, configure rate and Saudi ZATCA entity details. Applied automatically across Cart, Checkout, and Invoices.'
                                                )}
                                            </p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${data.tax_enabled ? 'bg-[#DCFCE7] text-[var(--color-success)]' : 'bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-muted)]'}`}>
                                            {data.tax_enabled ? t(`الضريبة مفعّلة (${rate}%)`, `VAT Active (${rate}%)`) : t('الضريبة متوقفة حالياً', 'VAT Disabled')}
                                        </span>
                                    </div>

                                    {/* Saudi Compliance Info Notice */}
                                    <div className="flex items-start gap-3 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-bg)] p-4 text-xs">
                                        <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--color-primary)] mt-0.5" />
                                        <div className="space-y-1 text-[var(--color-text-muted)] leading-relaxed">
                                            <p className="font-bold text-[var(--color-text)]">
                                                {t('متطلبات وزارة التجارة وهيئة الزكاة والضريبة والجمارك (ZATCA)', 'Saudi Ministry of Commerce & ZATCA Requirements')}
                                            </p>
                                            <p>
                                                {t(
                                                    'تُلزم وزارة التجارة المتاجر المسجلة ضريبياً بإظهار الرقم الضريبي (15 خانة) ورقم السجل التجاري، وإصدار فاتورة ضريبية مبسطة تحتوي على رمز استجابة سريعة (QR TLV) لكل طلب غير ملغي، مع توضيح ما إذا كانت الأسعار شاملة للضريبة.',
                                                    'Registered Saudi e-commerce stores must display their 15-digit VAT Number and CR Number, issue ZATCA TLV QR invoices for non-cancelled orders, and clearly indicate tax-inclusive pricing.'
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Master Enable/Disable Switch */}
                                    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                        <div>
                                            <p className="text-sm font-bold">{t('تفعيل ضريبة القيمة المضافة في المتجر', 'Enable VAT Across the Store')}</p>
                                            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                                {t(
                                                    'عند إيقافها لن تُحتسب أي ضريبة في السلة أو الدفع، وستُصدر الفواتير كفواتير مبيعات عادية بدون ضريبة.',
                                                    'When disabled, 0% tax is charged at cart/checkout and invoices are issued as standard non-VAT sales invoices.'
                                                )}
                                            </p>
                                        </div>
                                        <Switch checked={Boolean(data.tax_enabled)} onChange={(val) => setData('tax_enabled', val)} isRtl={isRtl} />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label className="text-xs font-bold">{t('نسبة ضريبة القيمة المضافة (%)', 'VAT Rate (%)')}</label>
                                                <button
                                                    type="button"
                                                    onClick={() => setData('vat_rate', 15)}
                                                    className="text-[11px] font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                                                >
                                                    {t('تعيين 15% (السعودية)', 'Set 15% (KSA)')}
                                                </button>
                                            </div>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                max="100"
                                                value={data.vat_rate ?? 15}
                                                onChange={(e) => setData('vat_rate', e.target.value)}
                                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono"
                                            />
                                            {errors.vat_rate && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.vat_rate}</p>}
                                        </div>

                                        {/* Live Calculation Preview */}
                                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-xs space-y-1.5">
                                            <p className="font-bold text-[var(--color-primary)]">{t('معاينة حية على منتج سعره 100:', 'Live Preview on 100 SAR Item:')}</p>
                                            <div className="flex justify-between">
                                                <span className="text-[var(--color-text-muted)]">{t('قيمة الضريبة:', 'VAT Amount:')}</span>
                                                <span className="font-bold font-mono">{sampleTax.toFixed(2)} {data.currency_code || 'SAR'}</span>
                                            </div>
                                            <div className="flex justify-between border-t border-[var(--color-border)] pt-1.5">
                                                <span className="font-bold">{t('الإجمالي النهائي للعميل:', 'Customer Total:')}</span>
                                                <span className="font-extrabold font-mono text-[var(--color-primary)]">{sampleTotal.toFixed(2)} {data.currency_code || 'SAR'}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Tax Mode Toggles */}
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                            <div>
                                                <p className="text-xs font-bold">{t('الأسعار المعروضة شاملة للضريبة', 'Displayed Prices Include VAT')}</p>
                                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                    {t('تُستخرج الضريبة من السعر المعروض دون زيادته عند الدفع (موصى به لوزارة التجارة).', 'VAT is extracted from displayed price without adding extra at checkout (KSA recommended).')}
                                                </p>
                                            </div>
                                            <Switch checked={Boolean(data.tax_included_in_price)} onChange={(val) => setData('tax_included_in_price', val)} isRtl={isRtl} />
                                        </div>

                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                            <div>
                                                <p className="text-xs font-bold">{t('تطبيق الضريبة على رسوم الشحن', 'Apply VAT to Shipping Fee')}</p>
                                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                    {t('احتساب ضريبة القيمة المضافة على تكلفة الشحن والتوصيل أيضاً.', 'Include shipping cost in the taxable base per ZATCA rules.')}
                                                </p>
                                            </div>
                                            <Switch checked={Boolean(data.tax_apply_to_shipping)} onChange={(val) => setData('tax_apply_to_shipping', val)} isRtl={isRtl} />
                                        </div>
                                    </div>

                                    {/* ZATCA & Ministry of Commerce Entity Fields */}
                                    <div className="border-t border-[var(--color-border)] pt-5">
                                        <h3 className="text-sm font-bold mb-3">{t('بيانات المنشأة الضريبية والتجارية (تظهر في الفواتير ورمز QR)', 'Tax & Commercial Entity Details (Shown on Invoices & QR)')}</h3>
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">{t('الرقم الضريبي (VAT Number — 15 خانة)', 'VAT Registration Number (15 digits)')}</label>
                                                <input
                                                    type="text"
                                                    dir="ltr"
                                                    placeholder="300000000000003"
                                                    value={data.vat_number || ''}
                                                    onChange={(e) => setData('vat_number', e.target.value)}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">{t('رقم السجل التجاري (CR Number)', 'Commercial Registration (CR)')}</label>
                                                <input
                                                    type="text"
                                                    dir="ltr"
                                                    placeholder="1010000000"
                                                    value={data.cr_number || ''}
                                                    onChange={(e) => setData('cr_number', e.target.value)}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">{t('الاسم القانوني للمنشأة (اختياري)', 'Legal Entity Name (Optional)')}</label>
                                                <input
                                                    type="text"
                                                    placeholder={data.store_name || t('مؤسسة / شركة ...', 'Company / Establishment name...')}
                                                    value={data.tax_legal_name || ''}
                                                    onChange={(e) => setData('tax_legal_name', e.target.value)}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">{t('العنوان الوطني للمنشأة', 'National Address')}</label>
                                                <input
                                                    type="text"
                                                    placeholder={t('الرياض، طريق الملك فهد، الرمز البريدي...', 'Riyadh, King Fahd Rd, Postal Code...')}
                                                    value={data.tax_national_address || ''}
                                                    onChange={(e) => setData('tax_national_address', e.target.value)}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                                                />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-bold mb-1.5">{t('ملاحظات أو إقرارات أسفل الفاتورة (اختياري)', 'Invoice Footer Notes (Optional)')}</label>
                                                <textarea
                                                    rows={2}
                                                    value={data.tax_invoice_notes || ''}
                                                    onChange={(e) => setData('tax_invoice_notes', e.target.value)}
                                                    placeholder={t('مثال: سياسة الاستبدال والاسترجاع خلال 7 أيام وفق نظام التجارة الإلكترونية السعودي...', 'e.g. Return & exchange policy within 7 days per Saudi e-commerce law...')}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        {activeTab === 'seo' && (() => {
                            const titleLen = (data.seo_meta_title || '').length;
                            const descLen = (data.seo_meta_description || '').length;
                            const previewTitle = data.seo_meta_title || data.store_name || 'بتروفكس | Petrofix';
                            const previewDesc = data.seo_meta_description || data.store_description || t('متجر زيوت المحركات الأصلية وملحقات الصيانة المعتمدة.', 'Authentic motor oils and maintenance products.');
                            const sitemapUrl = liveSeoStats?.sitemap_url || (typeof window !== 'undefined' ? `${window.location.origin}/sitemap.xml` : '/sitemap.xml');
                            const robotsUrl = liveSeoStats?.robots_url || (typeof window !== 'undefined' ? `${window.location.origin}/robots.txt` : '/robots.txt');
                            const totalIndexed = 8 + Number(liveSeoStats?.indexed_products || 0) + Number(liveSeoStats?.indexed_categories || 0);

                            return (
                                <div className="space-y-6">
                                    <div className="border-b border-[var(--color-border)] pb-4">
                                        <h2 className="text-base font-extrabold">{t('تحسين محركات البحث (SEO) والأرشفة السريعة', 'SEO, Indexing & Tracking Codes')}</h2>
                                        <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                            {t('تحكم كامل بظهور المتجر في جوجل، صور المشاركة، أكواد التحقق، وخريطة الموقع الديناميكية (Sitemap).', 'Full control over Google search appearance, social preview image, Search Console verification, and live XML Sitemap.')}
                                        </p>
                                    </div>

                                    {/* Live Google SERP Preview */}
                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                                                <Globe className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                {t('معاينة فورية لشكل المتجر في نتائج بحث جوجل (Google SERP)', 'Live Google Search Result Preview')}
                                            </span>
                                            <span className="rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-success)]">
                                                Schema.org JSON-LD ✓
                                            </span>
                                        </div>
                                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-1">
                                            <p className="text-[11px] text-[var(--color-text-muted)] truncate" dir="ltr">
                                                {typeof window !== 'undefined' ? window.location.origin : 'https://petrofix.sa'}
                                            </p>
                                            <p className="text-base font-bold text-[#1A0DAB] dark:text-[#8AB4F8] line-clamp-1">
                                                {previewTitle}
                                            </p>
                                            <p className="text-xs text-[var(--color-text-muted)] line-clamp-2 leading-relaxed">
                                                {previewDesc}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Core Meta Fields */}
                                    <div className="space-y-4">
                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label className="text-xs font-bold">{t('عنوان Meta الافتراضي', 'Default Meta Title')}</label>
                                                <span className={`text-[11px] font-bold tabular-nums ${titleLen > 60 ? 'text-[var(--color-warning)]' : 'text-[var(--color-text-muted)]'}`}>
                                                    {titleLen} / 60
                                                </span>
                                            </div>
                                            <input type="text" value={data.seo_meta_title || ''} onChange={(e) => setData('seo_meta_title', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label className="text-xs font-bold">{t('وصف Meta الافتراضي', 'Default Meta Description')}</label>
                                                <span className={`text-[11px] font-bold tabular-nums ${descLen > 160 ? 'text-[var(--color-warning)]' : 'text-[var(--color-text-muted)]'}`}>
                                                    {descLen} / 160
                                                </span>
                                            </div>
                                            <textarea rows={3} value={data.seo_meta_description || ''} onChange={(e) => setData('seo_meta_description', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1.5">{t('الكلمات المفتاحية (مفصولة بفاصلة)', 'Meta Keywords (comma-separated)')}</label>
                                            <input type="text" value={data.seo_meta_keywords || ''} onChange={(e) => setData('seo_meta_keywords', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                        </div>

                                        {/* Social Share OG Image */}
                                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-4">
                                                <div className="space-y-1">
                                                    <p className="text-xs font-extrabold">{t('صورة المشاركة الاجتماعية (Open Graph Image)', 'Social Share Preview Image (OG Image)')}</p>
                                                    <p className="text-[11px] text-[var(--color-text-muted)]">
                                                        {t('تظهر عند مشاركة رابط المتجر على واتساب وتويتر وفيسبوك (المقاس المثالي 1200×630).', 'Shown when sharing your store link on WhatsApp, X, and Facebook (recommended 1200×630).')}
                                                    </p>
                                                    <label className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-bold hover:border-[var(--color-primary)] cursor-pointer">
                                                        <Upload className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                                        <span>{data.seo_og_image ? data.seo_og_image.name : t('رفع صورة مشاركة جديدة', 'Upload OG Image')}</span>
                                                        <input
                                                            type="file"
                                                            accept="image/png,image/jpeg,image/webp"
                                                            className="hidden"
                                                            onChange={(e) => setData('seo_og_image', e.target.files?.[0] || null)}
                                                        />
                                                    </label>
                                                </div>
                                                {(settings.seo_og_image || settings.store_logo) && (
                                                    <div className="h-16 w-28 overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-1 flex items-center justify-center">
                                                        <img
                                                            src={storageUrl(settings.seo_og_image || settings.store_logo)}
                                                            alt="OG Preview"
                                                            className="max-h-full max-w-full object-contain"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Search Engine Verification Codes */}
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 border-t border-[var(--color-border)] pt-4">
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">
                                                    {t('كود التحقق من Google Search Console', 'Google Search Console Verification')}
                                                </label>
                                                <input
                                                    type="text"
                                                    dir="ltr"
                                                    placeholder="content value only (e.g. XyZ123abc...)"
                                                    value={data.seo_google_verification || ''}
                                                    onChange={(e) => setData('seo_google_verification', e.target.value)}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">
                                                    {t('كود التحقق من Bing Webmaster', 'Bing Webmaster Verification')}
                                                </label>
                                                <input
                                                    type="text"
                                                    dir="ltr"
                                                    placeholder="msvalidate.01 content value"
                                                    value={data.seo_bing_verification || ''}
                                                    onChange={(e) => setData('seo_bing_verification', e.target.value)}
                                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono"
                                                />
                                            </div>
                                        </div>

                                        {/* Analytics & Pixel */}
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">Google Analytics 4 (GA4) ID</label>
                                                <input type="text" dir="ltr" placeholder="G-XXXXXXXXXX" value={data.ga_measurement_id || ''} onChange={(e) => setData('ga_measurement_id', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold mb-1.5">Meta Pixel ID</label>
                                                <input type="text" dir="ltr" placeholder="123456789012345" value={data.meta_pixel_id || ''} onChange={(e) => setData('meta_pixel_id', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Technical SEO: Live XML Sitemap & Robots.txt */}
                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-extrabold">{t('خريطة الموقع (XML Sitemap) وملف Robots.txt', 'Dynamic XML Sitemap & Robots.txt')}</p>
                                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                    {t(
                                                        `جاهز للأرشفة: ${totalIndexed} رابط (${liveSeoStats?.indexed_products || 0} منتج + ${liveSeoStats?.indexed_categories || 0} قسم + 8 صفحات رئيسية) — تتحدث تلقائياً عند إضافة أي منتج.`,
                                                        `Ready for indexing: ${totalIndexed} URLs (${liveSeoStats?.indexed_products || 0} products + ${liveSeoStats?.indexed_categories || 0} categories + 8 core pages) — auto-updates on product changes.`
                                                    )}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    loading={refreshingSitemap}
                                                    onClick={handleRefreshSitemap}
                                                >
                                                    <RefreshCw className="h-3.5 w-3.5" />
                                                    {t('تحديث خريطة الموقع', 'Refresh Sitemap')}
                                                </Button>
                                                <a
                                                    href={route('admin.settings.download-sitemap')}
                                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    {t('إنشاء وتحميل sitemap.xml', 'Generate & Download sitemap.xml')}
                                                </a>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs">
                                                <a href={sitemapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--color-primary)] hover:underline truncate" dir="ltr">
                                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                                    sitemap.xml
                                                </a>
                                                <button type="button" onClick={() => copyText(sitemapUrl, 'Sitemap URL')} className="rounded-md p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer" title={t('نسخ الرابط', 'Copy URL')}>
                                                    <Copy className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs">
                                                <a href={robotsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--color-primary)] hover:underline truncate" dir="ltr">
                                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                                    robots.txt
                                                </a>
                                                <button type="button" onClick={() => copyText(robotsUrl, 'Robots.txt URL')} className="rounded-md p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer" title={t('نسخ الرابط', 'Copy URL')}>
                                                    <Copy className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        {activeTab === 'mail' && (
                            <div className="space-y-6">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                                    <div>
                                        <h2 className="text-base font-extrabold">{t('إعدادات الربط مع البريد الإلكتروني (SMTP)', 'Email (SMTP) Integration Settings')}</h2>
                                        <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                            {t('تفعيل إرسال الإشعارات والرسائل للعملاء عبر البريد الإلكتروني. كلمة المرور تُحفظ مشفّرة بالكامل.', 'Enable sending notifications and store emails via SMTP. Password is stored encrypted.')}
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${mailConfigured ? 'bg-[#DCFCE7] text-[var(--color-success)]' : 'bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text-muted)]'}`}>
                                        {mailConfigured ? t('البريد مهيّأ وجاهز ✓', 'SMTP Ready ✓') : t('غير مفعّل بعد', 'Not Configured')}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                    <div>
                                        <p className="text-sm font-extrabold">{t('تفعيل الإرسال عبر البريد الإلكتروني', 'Enable Email Sending (SMTP)')}</p>
                                        <p className="text-xs text-[var(--color-text-muted)]">
                                            {t('عند التفعيل سيتم تفعيل خيار الإرسال عبر الإيميل في صفحة الإشعارات وملف العميل.', 'Enables email delivery option in Notifications Center and Customer Profile.')}
                                        </p>
                                    </div>
                                    <Switch isRtl={isRtl} checked={Boolean(data.mail_enabled)} onChange={(val) => setData('mail_enabled', val)} />
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('خادم البريد (SMTP Host)', 'SMTP Host')}</label>
                                        <input type="text" dir="ltr" placeholder="smtp.gmail.com" value={data.mail_host || ''} onChange={(e) => setData('mail_host', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-bold mb-1.5">{t('المنفذ (Port)', 'Port')}</label>
                                            <input type="number" dir="ltr" placeholder="587" value={data.mail_port || 587} onChange={(e) => setData('mail_port', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1.5">{t('التشفير', 'Encryption')}</label>
                                            <SelectInput
                                                options={[
                                                    { value: 'tls', label: 'TLS (587)' },
                                                    { value: 'ssl', label: 'SSL (465)' },
                                                    { value: 'none', label: t('بدون', 'None') },
                                                ]}
                                                value={[
                                                    { value: 'tls', label: 'TLS (587)' },
                                                    { value: 'ssl', label: 'SSL (465)' },
                                                    { value: 'none', label: t('بدون', 'None') },
                                                ].find((o) => o.value === (data.mail_encryption || 'tls'))}
                                                onChange={(opt) => setData('mail_encryption', opt?.value || 'tls')}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('اسم المستخدم (Username)', 'SMTP Username')}</label>
                                        <input type="text" dir="ltr" placeholder="noreply@domain.com" value={data.mail_username || ''} onChange={(e) => setData('mail_username', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">
                                            {t('كلمة المرور (App Password)', 'SMTP Password')}
                                            {mailPasswordSet && (
                                                <span className="ms-2 text-[11px] font-semibold text-[var(--color-success)]">
                                                    ({t('محفوظة ومشفّرة — اتركها فارغة للإبقاء عليها', 'Saved & encrypted — leave blank to keep')})
                                                </span>
                                            )}
                                        </label>
                                        <input type="password" dir="ltr" placeholder="••••••••••••" value={data.mail_password || ''} onChange={(e) => setData('mail_password', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('بريد المرسل (From Address)', 'From Email Address')}</label>
                                        <input type="email" dir="ltr" placeholder="noreply@oilpro.sa" value={data.mail_from_address || ''} onChange={(e) => setData('mail_from_address', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5">{t('اسم المرسل (From Name)', 'From Display Name')}</label>
                                        <input type="text" placeholder="أويل برو | OilPro" value={data.mail_from_name || ''} onChange={(e) => setData('mail_from_name', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                    </div>
                                </div>

                                {/* Email OTP Verification & Automatic Order Emails */}
                                <div className="space-y-3 border-t border-[var(--color-border)] pt-5">
                                    <h3 className="text-sm font-extrabold">{t('تأكيد الحساب عبر OTP وبريد الطلبات التلقائي', 'Account Email OTP & Automatic Order Emails')}</h3>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                            <div>
                                                <p className="text-xs font-extrabold">{t('تفعيل تأكيد الحساب برمز OTP عبر الإيميل عند التسجيل', 'Require Email OTP on Registration')}</p>
                                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                    {t('يُرسل رمز تحقق من 6 أرقام لبريد العميل لتفعيل حسابه قبل الدخول.', 'Sends a 6-digit verification code to new customers before activating their account.')}
                                                </p>
                                            </div>
                                            <Switch isRtl={isRtl} checked={Boolean(data.auth_require_email_otp)} onChange={(val) => setData('auth_require_email_otp', val)} />
                                        </div>

                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                                            <div>
                                                <p className="text-xs font-extrabold">{t('إرسال بريد تلقائي عند إنشاء وتحديث الطلبات', 'Automatic Order Confirmation & Status Emails')}</p>
                                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                                    {t('إرسال إيميل تلقائي للعميل عند تأكيد الطلب أو تحديث حالة الشحن أو اعتماد الحوالة.', 'Automatically email customers on order placement, status updates, and bank transfer review.')}
                                                </p>
                                            </div>
                                            <Switch isRtl={isRtl} checked={Boolean(data.order_emails_enabled)} onChange={(val) => setData('order_emails_enabled', val)} />
                                        </div>
                                    </div>
                                    <div className="max-w-xs">
                                        <label className="block text-xs font-bold mb-1.5">{t('مدة صلاحية رمز OTP (بالدقائق)', 'OTP Expiration (Minutes)')}</label>
                                        <input
                                            type="number"
                                            min={2}
                                            max={60}
                                            value={data.auth_otp_expiry_minutes ?? 10}
                                            onChange={(e) => setData('auth_otp_expiry_minutes', Number(e.target.value))}
                                            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 text-sm font-mono"
                                        />
                                    </div>
                                </div>

                                {/* Test SMTP Section */}
                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-2.5">
                                    <p className="text-xs font-extrabold">{t('اختبار اتصال البريد الإلكتروني', 'Send a Test Email')}</p>
                                    <div className="flex flex-wrap gap-2">
                                        <input
                                            type="email"
                                            dir="ltr"
                                            value={testEmail}
                                            onChange={(e) => setTestEmail(e.target.value)}
                                            placeholder="test@example.com"
                                            className="flex-1 min-w-52 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs text-start"
                                        />
                                        <Button type="button" variant="outline" size="sm" loading={testingMail} onClick={sendTestEmail}>
                                            <Send className="h-3.5 w-3.5" />
                                            {t('إرسال بريد تجريبي', 'Send Test Email')}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'legal' && (
                            <div className="space-y-6">
                                <div className="border-b border-[var(--color-border)] pb-4">
                                    <h2 className="text-base font-extrabold">{t('الصفحات القانونية والسياسات (متطلبات وزارة التجارة وبوابات الدفع)', 'Legal & Policy Pages (Saudi E-Commerce Compliance)')}</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                        {t('عدّل نصوص سياسة الاستبدال والاسترجاع، سياسة الخصوصية، والشروط والأحكام باللغتين وتُعرض فوراً في صفحات المتجر.', 'Manage Return Policy, Privacy Policy, and Terms & Conditions in Arabic and English.')}
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                                        <h3 className="text-sm font-extrabold text-[var(--color-primary)]">{t('1. سياسة الاستبدال والاسترجاع (/return-policy)', '1. Return & Exchange Policy (/return-policy)')}</h3>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('النص بالعربية', 'Arabic Content')}</label>
                                            <textarea rows={4} value={data.policy_return_ar || ''} onChange={(e) => setData('policy_return_ar', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs leading-relaxed" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('النص بالإنجليزية', 'English Content')}</label>
                                            <textarea rows={4} dir="ltr" value={data.policy_return_en || ''} onChange={(e) => setData('policy_return_en', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs leading-relaxed" />
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                                        <h3 className="text-sm font-extrabold text-[var(--color-primary)]">{t('2. سياسة الخصوصية (/privacy-policy)', '2. Privacy Policy (/privacy-policy)')}</h3>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('النص بالعربية', 'Arabic Content')}</label>
                                            <textarea rows={4} value={data.policy_privacy_ar || ''} onChange={(e) => setData('policy_privacy_ar', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs leading-relaxed" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('النص بالإنجليزية', 'English Content')}</label>
                                            <textarea rows={4} dir="ltr" value={data.policy_privacy_en || ''} onChange={(e) => setData('policy_privacy_en', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs leading-relaxed" />
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-3">
                                        <h3 className="text-sm font-extrabold text-[var(--color-primary)]">{t('3. الشروط والأحكام (/terms)', '3. Terms & Conditions (/terms)')}</h3>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('النص بالعربية', 'Arabic Content')}</label>
                                            <textarea rows={4} value={data.policy_terms_ar || ''} onChange={(e) => setData('policy_terms_ar', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs leading-relaxed" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('النص بالإنجليزية', 'English Content')}</label>
                                            <textarea rows={4} dir="ltr" value={data.policy_terms_en || ''} onChange={(e) => setData('policy_terms_en', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-xs leading-relaxed" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'modes' && (
                            <div className="space-y-6">
                                <div className="border-b border-[var(--color-border)] pb-4">
                                    <h2 className="text-base font-extrabold">{t('أوضاع تشغيل المتجر (قريباً / الصيانة)', 'Store Availability Modes')}</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1">{t('عند تفعيل أي وضع، يظل بإمكان المدير تصفح المتجر ولوحة التحكم بحرية.', 'When enabled, admins can still browse both the storefront and admin panel freely.')}</p>
                                </div>

                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-extrabold">{t('وضع قريباً (Coming Soon)', 'Coming Soon Mode')}</p>
                                            <p className="text-xs text-[var(--color-text-muted)]">{t('عرض صفحة انتظار أنيقة مع نموذج إشعار عند الافتتاح.', 'Display a launch countdown page with a launch notification signup form.')}</p>
                                        </div>
                                        <Switch isRtl={isRtl} checked={Boolean(data.coming_soon_enabled)} onChange={(val) => setData('coming_soon_enabled', val)} />
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <input type="text" placeholder={t('عنوان صفحة قريباً', 'Coming Soon Page Title')} value={data.coming_soon_title || ''} onChange={(e) => setData('coming_soon_title', e.target.value)} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm" />
                                        <input type="date" value={data.coming_soon_launch_date || ''} onChange={(e) => setData('coming_soon_launch_date', e.target.value)} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm" />
                                    </div>
                                    <textarea rows={2} placeholder={t('رسالة صفحة قريباً', 'Coming Soon Message')} value={data.coming_soon_message || ''} onChange={(e) => setData('coming_soon_message', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm" />
                                </div>

                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 space-y-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-extrabold text-[var(--color-danger)]">{t('وضع الصيانة (Maintenance Mode)', 'Maintenance Mode')}</p>
                                            <p className="text-xs text-[var(--color-text-muted)]">{t('إيقاف تصفح الزوار مؤقتاً مع إرجاع 503 لمحركات البحث.', 'Temporarily pause storefront access while returning HTTP 503 to search engines.')}</p>
                                        </div>
                                        <Switch isRtl={isRtl} danger checked={Boolean(data.maintenance_enabled)} onChange={(val) => setData('maintenance_enabled', val)} />
                                    </div>
                                    <input type="text" placeholder={t('عنوان صفحة الصيانة', 'Maintenance Page Title')} value={data.maintenance_title || ''} onChange={(e) => setData('maintenance_title', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm" />
                                    <textarea rows={2} placeholder={t('رسالة الصيانة', 'Maintenance Message')} value={data.maintenance_message || ''} onChange={(e) => setData('maintenance_message', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm" />
                                </div>
                            </div>
                        )}

                        <div className="mt-7 flex items-center justify-end border-t border-[var(--color-border)] pt-5">
                            <Button type="submit" loading={saving}>
                                <Save className="h-4 w-4" />
                                {t('حفظ التغييرات', 'Save Changes')}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
