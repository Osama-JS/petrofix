import { Link } from '@inertiajs/react';
import {
    ArrowLeft, ArrowRight, Award, CalendarCheck, CheckCircle2, Clock, Droplets, Flame,
    Gauge, MapPin, ShieldCheck, Sparkles, Truck, Wrench
} from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import SeoHead from '@/Components/SEO/SeoHead';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

const ICON_MAP = {
    droplets: Droplets,
    gauge: Gauge,
    shield: ShieldCheck,
    flame: Flame,
    sparkles: Sparkles,
    wrench: Wrench,
    check: CheckCircle2,
    award: Award,
    truck: Truck,
};

export default function Services({ services = [], equipmentPreview = [], branchesCount = 0 }) {
    const { t, isRtl } = useI18n();
    const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
    const pick = (ar, en) => (isRtl ? (ar || en || '') : (en || ar || ''));

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('خدماتنا — مراكز الخدمة السريعة وصيانة السيارات', 'Our Services — Quick Auto Care & Oil Change')}
                description={t(
                    'خدمات بتروفكس السريعة منذ 2017: تغيير زيوت المحرك والجير بأحدث الأجهزة، الفلاتر الأصلية، ماء الرديتر، تنظيف البخاخات، والبواجي بأسعار الجملة.',
                    'Petrofix quick auto care services since 2017: wholesale-price engine & transmission oil changes, OEM filters, coolant flush, injector cleaning, and spark plugs.'
                )}
            />

            {/* Solid Corporate Hero Header */}
            <section className="border-b-4 border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
                    <div className="max-w-3xl space-y-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-3 py-1 text-xs font-extrabold text-[var(--color-primary-foreground)]">
                            <Wrench className="h-3.5 w-3.5" />
                            {t('مراكز بتروفكس للخدمة السريعة منذ 2017', 'Petrofix Quick-Service Centers Since 2017')}
                        </span>
                        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                            {t('خدمات صيانة متكاملة وعناية شاملة بمركبتك بأسعار الجملة', 'Complete Quick-Service Auto Care at Wholesale Prices')}
                        </h1>
                        <p className="text-sm sm:text-base opacity-85 leading-relaxed">
                            {t(
                                'نقدم في فروع بتروفكس خدمات تغيير زيوت المحركات والجير بأحدث الأجهزة المعتمدة، مع فريق فني بخبرة لا تقل عن 5 سنوات وفواتير ضريبية رسمية.',
                                'Visit any Petrofix branch for machine-assisted engine & transmission oil changes, OEM filters, and full maintenance performed by 5+ year certified technicians.'
                            )}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            <Link
                                href={route('booking.index')}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                            >
                                <CalendarCheck className="h-4 w-4" />
                                {t('احجز موعد صيانة الآن', 'Book a Service Appointment')}
                            </Link>
                            <Link
                                href={route('equipment.index')}
                                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3 text-sm font-bold text-white hover:bg-white/10 transition-colors"
                            >
                                {t('تعرّف على أجهزتنا الحديثة', 'Explore Our Equipment')}
                                <ArrowIcon className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* All Services Grid */}
            <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-5">
                    <div>
                        <h2 className="text-2xl font-extrabold text-[var(--color-text)]">
                            {t('قائمة خدمات الصيانة السريعة', 'Quick Maintenance Services')}
                        </h2>
                        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                            {t(
                                `متوفرة في جميع فروعنا (${branchesCount} فروع) بدون انتظار طويل وبأعلى معايير الدقة.`,
                                `Available across all ${branchesCount} Petrofix branches with fast turnaround and certified precision.`
                            )}
                        </p>
                    </div>
                    <Link
                        href={route('branches.index')}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:underline"
                    >
                        <MapPin className="h-4 w-4" />
                        {t('استعراض أقرب فرع إليك', 'Find Your Nearest Branch')}
                    </Link>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {services.map((svc, idx) => {
                        const Icon = ICON_MAP[svc.icon] || Wrench;
                        const priceLabel = pick(svc.price_label_ar, svc.price_label_en);
                        return (
                            <ScrollReveal
                                key={svc.id}
                                variant="fade-up"
                                delay={Math.min(idx * 55, 250)}
                                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] transition-colors hover:border-[var(--color-primary)]"
                            >
                                <div>
                                    <div className="p-6 space-y-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                                                {svc.image ? (
                                                    <img
                                                        src={storageUrl(svc.image)}
                                                        alt={pick(svc.title_ar, svc.title_en)}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-9 w-9 object-contain"
                                                    />
                                                ) : (
                                                    <Icon className="h-6 w-6" />
                                                )}
                                            </span>
                                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                                                {priceLabel && (
                                                    <span className="rounded-lg bg-[var(--color-accent)]/15 px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-accent)]">
                                                        {priceLabel}
                                                    </span>
                                                )}
                                                {svc.duration_minutes && (
                                                    <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                                                        <Clock className="h-3 w-3" />
                                                        {svc.duration_minutes} {t('دقيقة', 'min')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <h3 className="text-base font-extrabold text-[var(--color-text)]">
                                                {pick(svc.title_ar, svc.title_en)}
                                            </h3>
                                            <p className="mt-2 text-xs text-[var(--color-text-muted)] leading-relaxed">
                                                {pick(svc.description_ar, svc.description_en)}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {svc.is_bookable && (
                                    <div className="px-6 pb-6 pt-3 border-t border-[var(--color-border)]">
                                        <Link
                                            href={route('booking.index', { service: svc.id })}
                                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-2.5 text-xs font-extrabold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-foreground)] transition-colors"
                                        >
                                            <CalendarCheck className="h-4 w-4" />
                                            {t('حجز موعد لهذه الخدمة', 'Book This Service')}
                                        </Link>
                                    </div>
                                )}
                            </ScrollReveal>
                        );
                    })}
                </div>

                {/* Equipment Highlight Banner */}
                {equipmentPreview.length > 0 && (
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-secondary)] p-7 sm:p-9 text-[var(--color-secondary-foreground)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        <div className="space-y-2 max-w-2xl">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-accent)] px-2.5 py-1 text-[11px] font-extrabold text-white">
                                <Gauge className="h-3.5 w-3.5" />
                                {t('تقنيات وأجهزة معتمدة', 'Certified Modern Equipment')}
                            </span>
                            <h3 className="text-xl font-extrabold">
                                {t('نستخدم أحدث أجهزة تغيير زيت الجير والرديتر وتنظيف البخاخات', 'We Use Advanced Machines for Transmission, Coolant & Injector Care')}
                            </h3>
                            <p className="text-xs opacity-80 leading-relaxed">
                                {t(
                                    'شاهد تفاصيل الأجهزة المتخصصة المتوفرة في مراكز بتروفكس وكيف تحمي محرك وناقل حركة سيارتك.',
                                    'Discover the specialized diagnostic and exchange machines inside Petrofix centers.'
                                )}
                            </p>
                        </div>
                        <Link
                            href={route('equipment.index')}
                            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 text-xs font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                        >
                            {t('استعراض الأجهزة', 'View Equipment')}
                            <ArrowIcon className="h-4 w-4" />
                        </Link>
                    </div>
                )}
            </section>
        </StorefrontLayout>
    );
}
