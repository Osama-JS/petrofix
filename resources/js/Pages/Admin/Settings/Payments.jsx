import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Check, Copy, CreditCard, Lock, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import SelectInput from '@/Components/UI/SelectInput';
import { getPaymentStatusLabel } from '@/lib/orderStatus';
import { useI18n } from '@/lib/i18n';

function GatewayCard({ title, subtitle, gatewayKey, initial, fields, webhookUrl }) {
    const { t } = useI18n();
    const MODE_OPTIONS = [
        { value: 'sandbox', label: t('وضع التجربة (Sandbox)', 'Sandbox Mode') },
        { value: 'live', label: t('وضع التشغيل الفعلي (Live)', 'Live Production Mode') },
    ];
    const TEST_MODE_TYPES = [
        { value: 'INTERNAL', label: t('داخلي — INTERNAL (الافتراضي للاختبار)', 'INTERNAL (Default Test)') },
        { value: 'EXTERNAL', label: t('خارجي — EXTERNAL (مع محاكاة 3DS2)', 'EXTERNAL (With 3DS2 Simulation)') },
    ];

    const [form, setForm] = useState({
        gateway: gatewayKey,
        enabled: Boolean(initial.enabled),
        mada_enabled: initial.mada_enabled ?? true,
        visa_master_enabled: initial.visa_master_enabled ?? true,
        apple_pay_enabled: initial.apple_pay_enabled ?? false,
        mode: initial.mode || 'sandbox',
        test_mode_type: initial.test_mode_type || 'INTERNAL',
        ...Object.fromEntries(fields.map((f) => [f.name, f.secret ? '' : (initial[f.name] || '')])),
    });
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);

    const submit = (e) => {
        e.preventDefault();
        setSaving(true);
        router.post(route('admin.settings.payments.update'), form, {
            preserveScroll: true,
            onFinish: () => setSaving(false),
        });
    };

    const copyWebhook = () => {
        navigator.clipboard?.writeText(webhookUrl);
        setCopied(true);
        toast.success(t('تم نسخ رابط Webhook', 'Webhook URL copied'));
        setTimeout(() => setCopied(false), 1800);
    };

    return (
        <form onSubmit={submit} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-primary)]">
                        <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold">{title}</h2>
                            <Badge variant={form.enabled ? 'success' : 'neutral'}>{form.enabled ? t('مفعل', 'Enabled') : t('متوقف', 'Disabled')}</Badge>
                        </div>
                        <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{subtitle}</p>
                    </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                        type="checkbox"
                        checked={form.enabled}
                        onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                        className="h-4 w-4 accent-[var(--color-primary)]"
                    />
                    {t('تفعيل البوابة', 'Enable Gateway')}
                </label>
            </div>

            {!['cod', 'bank_transfer'].includes(gatewayKey) && (
                <div className={gatewayKey === 'hyperpay' && form.mode === 'sandbox' ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : ''}>
                    <div>
                        <label className="block text-xs font-semibold mb-1.5">{t('بيئة التشغيل', 'Environment Mode')}</label>
                        <SelectInput
                            options={MODE_OPTIONS}
                            value={MODE_OPTIONS.find((m) => m.value === form.mode)}
                            onChange={(opt) => setForm({ ...form, mode: opt?.value || 'sandbox' })}
                        />
                    </div>
                    {gatewayKey === 'hyperpay' && form.mode === 'sandbox' && (
                        <div>
                            <label className="block text-xs font-semibold mb-1.5">{t('نوع وضع الاختبار (Test Mode)', 'Sandbox Test Mode Type')}</label>
                            <SelectInput
                                options={TEST_MODE_TYPES}
                                value={TEST_MODE_TYPES.find((m) => m.value === form.test_mode_type)}
                                onChange={(opt) => setForm({ ...form, test_mode_type: opt?.value || 'INTERNAL' })}
                            />
                        </div>
                    )}
                </div>
            )}

            {gatewayKey === 'hyperpay' && (
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[var(--color-text)]">
                        {t('تفعيل / إيقاف وسائل الدفع الفرعية عبر هايبر باي:', 'Enable / Disable Individual HyperPay Methods:')}
                    </p>
                    <div className="flex flex-wrap gap-4 text-xs font-semibold">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={Boolean(form.mada_enabled)} onChange={(e) => setForm({ ...form, mada_enabled: e.target.checked })} className="h-4 w-4 accent-[var(--color-primary)]" />
                            <span>{t('بطاقة مدى (Mada)', 'Mada Card')}</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={Boolean(form.visa_master_enabled)} onChange={(e) => setForm({ ...form, visa_master_enabled: e.target.checked })} className="h-4 w-4 accent-[var(--color-primary)]" />
                            <span>{t('فيزا / ماستركارد (Visa / MC)', 'Visa / Mastercard')}</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={Boolean(form.apple_pay_enabled)} onChange={(e) => setForm({ ...form, apple_pay_enabled: e.target.checked })} className="h-4 w-4 accent-[var(--color-primary)]" />
                            <span>Apple Pay</span>
                        </label>
                    </div>
                </div>
            )}

            {fields.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {fields.map((f) => {
                        const savedFlag = f.secret && initial[`has_${f.name}`];
                        return (
                            <div key={f.name} className={f.full ? 'sm:col-span-2' : ''}>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="text-xs font-semibold">{f.label}</label>
                                    {savedFlag && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-success)]">
                                            <Lock className="h-3 w-3" />
                                            {t('محفوظ ومشفّر', 'Encrypted & Saved')}
                                        </span>
                                    )}
                                </div>
                                <input
                                    type={f.secret ? 'password' : 'text'}
                                    dir="ltr"
                                    value={form[f.name]}
                                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                                    placeholder={savedFlag ? t('•••••••• (اتركه فارغاً للإبقاء على المفتاح الحالي)', '•••••••• (Leave blank to keep existing key)') : f.placeholder || ''}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-mono focus:border-[var(--color-primary)] focus:outline-none"
                                />
                            </div>
                        );
                    })}
                </div>
            )}

            {webhookUrl && (
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[var(--color-text-muted)]">{t('رابط Webhook (أضفه في لوحة البوابة):', 'Webhook URL (add this in your gateway dashboard):')}</p>
                        <p className="text-xs font-mono truncate text-[var(--color-text)] mt-0.5" dir="ltr">{webhookUrl}</p>
                    </div>
                    <button
                        type="button"
                        onClick={copyWebhook}
                        className="shrink-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-2 hover:bg-[var(--color-bg)] cursor-pointer"
                        title={t('نسخ الرابط', 'Copy URL')}
                    >
                        {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
                    </button>
                </div>
            )}

            <div className="flex justify-end pt-2 border-t border-[var(--color-border)]">
                <Button type="submit" size="sm" loading={saving}>
                    <Save className="h-4 w-4" />
                    {t(`حفظ إعدادات ${title}`, `Save ${title} Settings`)}
                </Button>
            </div>
        </form>
    );
}

export default function AdminPaymentsSettings({ gateways, transactions = [] }) {
    const { t, locale } = useI18n();

    return (
        <AdminLayout title={t('إعدادات بوابات الدفع الإلكتروني', 'Payment Gateways Settings')}>
            <Head title={t('بوابات الدفع', 'Payment Gateways')} />

            <div className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                <ShieldCheck className="h-5 w-5 text-[var(--color-primary)] shrink-0" />
                <span>
                    {t(
                        'جميع مفاتيح الربط السرية (Access Tokens, Secrets, Entity IDs) تُحفظ مشفرة بالكامل في قاعدة البيانات ولا تُعرض كنص صريح أبداً في المتصفح.',
                        'All secret API credentials (Access Tokens, Secrets, Entity IDs) are stored encrypted in the database and never exposed in plain text to the browser.'
                    )}
                </span>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <GatewayCard
                    title={t('هايبر باي (HyperPay)', 'HyperPay')}
                    subtitle={t('مدى، فيزا، ماستركارد، و Apple Pay', 'Mada, Visa, Mastercard, and Apple Pay')}
                    gatewayKey="hyperpay"
                    initial={gateways.hyperpay}
                    webhookUrl={gateways.hyperpay.webhook_url}
                    fields={[
                        { name: 'access_token', label: 'Access Token (Bearer)', secret: true, full: true },
                        { name: 'entity_id_mada', label: t('Entity ID (مدى)', 'Entity ID (Mada)'), secret: true },
                        { name: 'entity_id_visa_master', label: 'Entity ID (Visa / Master)', secret: true },
                        { name: 'entity_id_applepay', label: t('Entity ID (Apple Pay - اختياري)', 'Entity ID (Apple Pay - Optional)'), secret: true },
                        { name: 'webhook_secret', label: 'Webhook Secret', secret: true },
                    ]}
                />

                <GatewayCard
                    title={t('تمارا (Tamara)', 'Tamara')}
                    subtitle={t('اشترِ الآن وقسّمها على دفعات بدون فوائد', 'Buy now and split into interest-free installments')}
                    gatewayKey="tamara"
                    initial={gateways.tamara}
                    webhookUrl={gateways.tamara.webhook_url}
                    fields={[
                        { name: 'public_key', label: 'Public Key', secret: false, full: true },
                        { name: 'api_token', label: 'API Token', secret: true },
                        { name: 'notification_token', label: 'Notification Token (Webhook)', secret: true },
                    ]}
                />

                <GatewayCard
                    title={t('تابي (Tabby)', 'Tabby')}
                    subtitle={t('قسّم فاتورتك على 4 دفعات شهرية', 'Split your purchase into 4 monthly payments')}
                    gatewayKey="tabby"
                    initial={gateways.tabby}
                    webhookUrl={gateways.tabby.webhook_url}
                    fields={[
                        { name: 'public_key', label: 'Public Key', secret: false },
                        { name: 'merchant_code', label: t('Merchant Code (مثلاً: SA)', 'Merchant Code (e.g. SA)'), secret: false },
                        { name: 'secret_key', label: 'Secret Key', secret: true },
                        { name: 'webhook_secret', label: 'Webhook Secret', secret: true },
                    ]}
                />

                <GatewayCard
                    title={t('التحويل البنكي (Bank Transfer)', 'Bank Transfer')}
                    subtitle={t('تفعيل التحويل البنكي مع عرض بيانات الحساب للعميل ورفع الإيصال للمراجعة', 'Enable manual bank transfers with receipt upload & admin approval')}
                    gatewayKey="bank_transfer"
                    initial={gateways.bank_transfer || {}}
                    fields={[
                        { name: 'bank_name', label: t('اسم البنك', 'Bank Name'), secret: false },
                        { name: 'account_name', label: t('اسم صاحب الحساب / المؤسسة', 'Account Holder Name'), secret: false },
                        { name: 'iban', label: t('رقم الآيبان (IBAN)', 'IBAN'), secret: false, full: true },
                        { name: 'account_number', label: t('رقم الحساب (اختياري)', 'Account Number (Optional)'), secret: false },
                        { name: 'instructions', label: t('تعليمات للعميل', 'Customer Instructions'), secret: false, full: true },
                    ]}
                />

                <GatewayCard
                    title={t('الدفع عند الاستلام (COD)', 'Cash on Delivery (COD)')}
                    subtitle={t('تمكين أو تعطيل خيار الدفع النقدي عند التوصيل', 'Enable or disable cash payment upon delivery')}
                    gatewayKey="cod"
                    initial={gateways.cod}
                    fields={[]}
                />
            </div>

            {/* Recent Payment Transactions */}
            <div className="mt-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
                <div className="border-b border-[var(--color-border)] px-6 py-4">
                    <h2 className="text-sm font-bold">{t('سجل معاملات الدفع الإلكتروني الأخيرة', 'Recent Payment Transactions')}</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs">
                        <thead className="bg-[var(--color-bg)] border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                            <tr>
                                <th className="px-4 py-3 text-start">{t('الطلب', 'Order')}</th>
                                <th className="px-4 py-3 text-start">{t('البوابة', 'Gateway')}</th>
                                <th className="px-4 py-3 text-start">{t('الوضع', 'Mode')}</th>
                                <th className="px-4 py-3 text-start">{t('المبلغ', 'Amount')}</th>
                                <th className="px-4 py-3 text-start">{t('الحالة', 'Status')}</th>
                                <th className="px-4 py-3 text-start">{t('المعرّف الخارجي', 'External ID')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border)]">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                                        {t('لا توجد معاملات دفع مسجلة حتى الآن.', 'No payment transactions recorded yet.')}
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((tx) => (
                                    <tr key={tx.id}>
                                        <td className="px-4 py-3 font-mono font-bold text-[var(--color-primary)]">{tx.order?.order_number}</td>
                                        <td className="px-4 py-3 uppercase font-semibold">{tx.gateway}</td>
                                        <td className="px-4 py-3"><Badge>{tx.mode}</Badge></td>
                                        <td className="px-4 py-3 font-bold">{tx.amount} {tx.currency}</td>
                                        <td className="px-4 py-3">
                                            <Badge variant={tx.status === 'paid' ? 'success' : tx.status === 'failed' ? 'danger' : 'warning'}>
                                                {getPaymentStatusLabel(tx.status, locale)}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-[var(--color-text-muted)]">{tx.external_id || tx.checkout_id || '—'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminLayout>
    );
}
