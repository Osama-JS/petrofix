import { useState } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { CalendarCheck, Clock, ExternalLink, Mail, MapPin, MessageCircle, MessageSquare, Phone, Send } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Badge from '@/Components/UI/Badge';
import Button from '@/Components/UI/Button';
import BranchMap from '@/Components/UI/BranchMap';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import SeoHead from '@/Components/SEO/SeoHead';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

export default function Branches({ branches = [] }) {
    const { auth, storeSettings } = usePage().props;
    const { t } = useI18n();
    const [selectedCity, setSelectedCity] = useState('all');
    const cities = Array.from(new Set(branches.map((b) => b.city).filter(Boolean)));
    const filteredBranches = selectedCity === 'all' ? branches : branches.filter((b) => b.city === selectedCity);
    const hasCoords = filteredBranches.some((b) => b.latitude && b.longitude);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: auth?.user?.name || '',
        email: auth?.user?.email || '',
        phone: auth?.user?.phone || '',
        subject: '',
        message: '',
    });

    const submitContact = (e) => {
        e.preventDefault();
        post(route('contact.store'), {
            preserveScroll: true,
            onSuccess: () => reset('subject', 'message'),
        });
    };

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('فروعنا ومواقعنا', 'Our Branches & Locations')}
                description={t(
                    'تعرّف على أقرب فرع إليك ووسائل التواصل المباشرة وموقع كل فرع على الخريطة.',
                    'Find your nearest branch, direct contact details, and exact map locations.'
                )}
            />

            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-5">
                    <div>
                        <h1 className="text-2xl font-bold">{t('فروعنا ومواقعنا', 'Our Branches & Locations')}</h1>
                        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                            {t(
                                'تعرّف على أقرب فرع إليك ووسائل التواصل المباشرة وموقع كل فرع على الخريطة.',
                                'Find your nearest branch, direct contact details, and exact map locations.'
                            )}
                        </p>
                    </div>
                    {cities.length > 1 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedCity('all')}
                                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                    selectedCity === 'all'
                                        ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                                }`}
                            >
                                {t('جميع المدن', 'All Cities')} ({branches.length})
                            </button>
                            {cities.map((city) => (
                                <button
                                    key={city}
                                    type="button"
                                    onClick={() => setSelectedCity(city)}
                                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                        selectedCity === city
                                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                                            : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                                    }`}
                                >
                                    {city} ({branches.filter((b) => b.city === city).length})
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {branches.length === 0 ? (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center text-sm text-[var(--color-text-muted)]">
                        {t('لم يتم إضافة فروع بعد. يمكنك إضافة فروع المتجر من لوحة التحكم.', 'No branches have been added yet. You can add store branches from the admin panel.')}
                    </div>
                ) : (
                    <>
                        {hasCoords && (
                            <BranchMap markers={filteredBranches} heightClass="h-[420px]" />
                        )}

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                            {filteredBranches.map((branch, idx) => {
                                const mapsUrl =
                                    branch.google_maps_url ||
                                    (branch.latitude && branch.longitude
                                        ? `https://www.google.com/maps/search/?api=1&query=${branch.latitude},${branch.longitude}`
                                        : null);

                                return (
                                    <ScrollReveal
                                        key={branch.id}
                                        variant="fade-up"
                                        delay={Math.min(idx * 75, 300)}
                                        className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col justify-between"
                                    >
                                        <div>
                                            {branch.image && (
                                                <div className="aspect-[16/10] w-full overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg)]">
                                                    <img
                                                        src={storageUrl(branch.image)}
                                                        alt={branch.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            )}
                                            <div className="p-6 space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <h2 className="text-base font-bold">{branch.name}</h2>
                                                        <p className="text-xs text-[var(--color-primary)] font-semibold mt-0.5">{branch.city}</p>
                                                    </div>
                                                    {branch.is_main && <Badge variant="primary">{t('الفرع الرئيسي', 'Main Branch')}</Badge>}
                                                </div>

                                                <div className="space-y-2 text-xs text-[var(--color-text-muted)]">
                                                    <p className="flex items-start gap-2">
                                                        <MapPin className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                                                        <span>{branch.address}</span>
                                                    </p>
                                                    <p className="flex items-center gap-2">
                                                        <Phone className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                                        <a href={`tel:${branch.phone}`} dir="ltr" className="font-semibold text-[var(--color-text)] hover:underline">
                                                            {branch.phone}
                                                        </a>
                                                    </p>
                                                    {branch.email && (
                                                        <p className="flex items-center gap-2">
                                                            <Mail className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                                            <span dir="ltr">{branch.email}</span>
                                                        </p>
                                                    )}
                                                    {branch.working_hours && (
                                                        <p className="flex items-center gap-2">
                                                            <Clock className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                                            <span>{branch.working_hours}</span>
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="px-6 pb-6 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-4">
                                            <Link
                                                href={route('booking.index', { branch: branch.id })}
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]"
                                            >
                                                <CalendarCheck className="h-3.5 w-3.5" />
                                                {t('حجز موعد', 'Book')}
                                            </Link>
                                            {branch.whatsapp && (
                                                <a
                                                    href={`https://wa.me/${branch.whatsapp.replace(/[^0-9]/g, '')}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-success)] px-3 py-2 text-xs font-bold text-white hover:opacity-90"
                                                >
                                                    <MessageCircle className="h-3.5 w-3.5" />
                                                    {t('واتساب', 'WhatsApp')}
                                                </a>
                                            )}
                                            {mapsUrl && (
                                                <a
                                                    href={mapsUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--color-primary)]"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                    {t('الموقع على الخريطة', 'View on Map')}
                                                </a>
                                            )}
                                        </div>
                                    </ScrollReveal>
                                );
                            })}
                        </div>
                    </>
                )}

                {/* Direct Contact & Inquiry Form (Delivered straight to Admin Contact Messages Inbox) */}
                <ScrollReveal variant="fade-up" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                        <div className="lg:col-span-4 space-y-4">
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-extrabold text-[var(--color-primary)]">
                                <MessageSquare className="h-3.5 w-3.5" />
                                {t('تواصل معنا مباشرة', 'Contact Us Directly')}
                            </span>
                            <h2 className="text-xl font-extrabold text-[var(--color-text)]">
                                {t('أرسل رسالتك أو استفسارك', 'Send Your Message or Inquiry')}
                            </h2>
                            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                                {t(
                                    'هل لديك استفسار عن نوع الزيت المناسب لسيارتك أو طلبات الجملة أو أحد فروعنا؟ اكتب رسالتك وسيتواصل معك فريق خدمة العملاء في أقرب وقت.',
                                    'Have a question about the right motor oil for your car, bulk orders, or our branches? Send us a message and our support team will reply promptly.'
                                )}
                            </p>

                            <div className="space-y-2.5 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-muted)]">
                                {storeSettings?.contact?.phone && (
                                    <div className="flex items-center gap-2.5">
                                        <Phone className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                        <a href={`tel:${storeSettings.contact.phone}`} dir="ltr" className="font-bold text-[var(--color-text)] hover:underline">
                                            {storeSettings.contact.phone}
                                        </a>
                                    </div>
                                )}
                                {storeSettings?.contact?.email && (
                                    <div className="flex items-center gap-2.5">
                                        <Mail className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                                        <span dir="ltr" className="font-semibold text-[var(--color-text)]">{storeSettings.contact.email}</span>
                                    </div>
                                )}
                                {storeSettings?.contact?.address && (
                                    <div className="flex items-start gap-2.5">
                                        <MapPin className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                                        <span>{storeSettings.contact.address}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <form onSubmit={submitContact} className="lg:col-span-8 space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-bold mb-1.5">{t('الاسم الكامل *', 'Full Name *')}</label>
                                    <input
                                        type="text"
                                        required
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder={t('أدخل اسمك', 'Enter your name')}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {errors.name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.name}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold mb-1.5">{t('البريد الإلكتروني *', 'Email Address *')}</label>
                                    <input
                                        type="email"
                                        required
                                        dir="ltr"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="name@example.com"
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.email}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-bold mb-1.5">{t('رقم الجوال (اختياري)', 'Phone Number (Optional)')}</label>
                                    <input
                                        type="text"
                                        dir="ltr"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        placeholder="05XXXXXXXX"
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {errors.phone && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.phone}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold mb-1.5">{t('موضوع الرسالة *', 'Subject *')}</label>
                                    <input
                                        type="text"
                                        required
                                        value={data.subject}
                                        onChange={(e) => setData('subject', e.target.value)}
                                        placeholder={t('استفسار عن زيت / فرع / طلب جملة...', 'Oil inquiry / Branch / Wholesale...')}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {errors.subject && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.subject}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('تفاصيل الرسالة *', 'Message Details *')}</label>
                                <textarea
                                    rows={4}
                                    required
                                    value={data.message}
                                    onChange={(e) => setData('message', e.target.value)}
                                    placeholder={t('اكتب رسالتك أو استفسارك بالتفصيل هنا...', 'Write your message or inquiry in detail here...')}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                />
                                {errors.message && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.message}</p>}
                            </div>

                            <div className="flex justify-end">
                                <Button type="submit" loading={processing} className="px-7">
                                    <Send className="h-4 w-4" />
                                    {t('إرسال الرسالة', 'Send Message')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </ScrollReveal>
            </div>
        </StorefrontLayout>
    );
}
