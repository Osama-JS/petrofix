import { Head, useForm, usePage } from '@inertiajs/react';
import { Mail, MapPin, MessageSquare, Phone, Send } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import SeoHead from '@/Components/SEO/SeoHead';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

export default function Contact() {
    const { storeSettings, auth } = usePage().props;
    const { t } = useI18n();

    const { data, setData, post, processing, errors, reset } = useForm({
        name: auth?.user?.name || '',
        email: auth?.user?.email || '',
        phone: auth?.user?.phone || '',
        subject: '',
        message: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('contact.store'), {
            preserveScroll: true,
            onSuccess: () => reset('subject', 'message'),
        });
    };

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('اتصل بنا والشكاوى', 'Contact Us & Support')}
                description={t('تواصل مع خدمة عملاء المتجر للاستفسارات والطلبات والشكاوى.', 'Contact our customer support for inquiries, orders, and assistance.')}
            />
            <div className="mx-auto max-w-5xl px-4 py-12 space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-2xl font-extrabold">{t('اتصل بنا وخدمة العملاء', 'Contact Us & Customer Support')}</h1>
                    <p className="text-sm text-[var(--color-text-muted)] max-w-xl mx-auto">
                        {t('يسعدنا الرد على جميع استفساراتك ومقترحاتك وشكاواك في أسرع وقت ممكن.', 'We are happy to answer your inquiries, suggestions, and complaints as quickly as possible.')}
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5 space-y-4">
                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <h2 className="text-base font-extrabold border-b border-[var(--color-border)] pb-3">
                                {t('بيانات التواصل الرسمية', 'Official Contact Details')}
                            </h2>
                            {storeSettings?.contact?.phone && (
                                <div className="flex items-start gap-3 text-sm">
                                    <Phone className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-1" />
                                    <div>
                                        <p className="text-xs text-[var(--color-text-muted)]">{t('الهاتف', 'Phone')}</p>
                                        <p className="font-bold" dir="ltr">{storeSettings.contact.phone}</p>
                                    </div>
                                </div>
                            )}
                            {storeSettings?.contact?.email && (
                                <div className="flex items-start gap-3 text-sm">
                                    <Mail className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-1" />
                                    <div>
                                        <p className="text-xs text-[var(--color-text-muted)]">{t('البريد الإلكتروني', 'Email')}</p>
                                        <p className="font-bold" dir="ltr">{storeSettings.contact.email}</p>
                                    </div>
                                </div>
                            )}
                            {storeSettings?.contact?.address && (
                                <div className="flex items-start gap-3 text-sm">
                                    <MapPin className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-1" />
                                    <div>
                                        <p className="text-xs text-[var(--color-text-muted)]">{t('العنوان', 'Address')}</p>
                                        <p className="font-semibold">{storeSettings.contact.address}</p>
                                    </div>
                                </div>
                            )}
                            {(storeSettings?.tax?.cr_number || storeSettings?.tax?.vat_number) && (
                                <div className="border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)] space-y-1 font-mono">
                                    {storeSettings.tax.cr_number && <p>{t('السجل التجاري:', 'CR:')} {storeSettings.tax.cr_number}</p>}
                                    {storeSettings.tax.vat_number && <p>{t('الرقم الضريبي:', 'VAT:')} {storeSettings.tax.vat_number}</p>}
                                </div>
                            )}
                        </div>
                    </div>

                    <form onSubmit={submit} className="lg:col-span-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-7 space-y-4">
                        <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                            <MessageSquare className="h-5 w-5 text-[var(--color-primary)]" />
                            <h2 className="text-base font-extrabold">{t('أرسل رسالتك مباشرة للإدارة', 'Send Us a Message')}</h2>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('الاسم الكامل', 'Full Name')} *</label>
                                <input type="text" required value={data.name} onChange={(e) => setData('name', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                {errors.name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.name}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('البريد الإلكتروني', 'Email Address')} *</label>
                                <input type="email" dir="ltr" required value={data.email} onChange={(e) => setData('email', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                                {errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.email}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('رقم الجوال (اختياري)', 'Phone (Optional)')}</label>
                                <input type="text" dir="ltr" value={data.phone} onChange={(e) => setData('phone', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('موضوع الرسالة', 'Subject')} *</label>
                                <input type="text" required value={data.subject} onChange={(e) => setData('subject', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                                {errors.subject && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.subject}</p>}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('نص الرسالة أو الشكوى', 'Message / Inquiry')} *</label>
                            <textarea rows={5} required value={data.message} onChange={(e) => setData('message', e.target.value)} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm" />
                            {errors.message && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.message}</p>}
                        </div>

                        <Button type="submit" loading={processing} className="w-full sm:w-auto px-8 py-3">
                            <Send className="h-4 w-4" />
                            {t('إرسال الرسالة', 'Send Message')}
                        </Button>
                    </form>
                </div>
            </div>
        </StorefrontLayout>
    );
}
