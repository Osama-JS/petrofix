import { Link } from '@inertiajs/react';
import {
    CalendarCheck, CheckCircle2, Cpu, Droplets, Flame, Gauge, ShieldCheck, Sparkles, Wrench
} from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import ScrollReveal from '@/Components/UI/ScrollReveal';
import SeoHead from '@/Components/SEO/SeoHead';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

const ICON_MAP = {
    gauge: Gauge,
    flame: Flame,
    sparkles: Sparkles,
    shield: ShieldCheck,
    droplets: Droplets,
    wrench: Wrench,
    cpu: Cpu,
};

export default function Equipment({ equipment = [] }) {
    const { t, isRtl } = useI18n();
    const pick = (ar, en) => (isRtl ? (ar || en || '') : (en || ar || ''));

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('الأجهزة والتقنيات الحديثة في مراكز بتروفكس', 'Modern Workshop Equipment & Machines')}
                description={t(
                    'تعرف على أحدث الأجهزة المتخصصة في فروع بتروفكس: جهاز تغيير زيت الجير الكامل، جهاز تغيير ماء الرديتر، جهاز تنظيف البخاخات، وجهاز زيت الفرامل.',
                    'Explore Petrofix advanced automotive service equipment: ATF exchange machines, radiator flush stations, ultrasonic fuel injector cleaners, and pressurized brake bleeders.'
                )}
            />

            {/* Solid Dark Industrial Header */}
            <section className="border-b-4 border-[var(--color-accent)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
                    <div className="max-w-3xl space-y-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-accent)] px-3 py-1 text-xs font-extrabold text-white">
                            <Cpu className="h-3.5 w-3.5" />
                            {t('تقنيات الفحص والصيانة الحديثة', 'Modern Service Technology')}
                        </span>
                        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                            {t('أحدث الأجهزة المخصصة للعناية بمحرك وجير سيارتك', 'Advanced Machines Built for Engine & Transmission Precision')}
                        </h1>
                        <p className="text-sm sm:text-base opacity-85 leading-relaxed">
                            {t(
                                'نعتمد في مراكز بتروفكس على أجهزة إلكترونية وميكانيكية دقيقة تضمن استبدال السوائل بنسبة 100% دون فك أو تعريض أجزاء المركبة الحساسة لأي مخاطر.',
                                'Petrofix centers utilize specialized electronic fluid exchange machines to deliver 100% replacement accuracy while safeguarding sensitive vehicle systems.'
                            )}
                        </p>
                    </div>
                </div>
            </section>

            {/* Equipment Cards */}
            <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {equipment.map((item, idx) => {
                        const Icon = ICON_MAP[item.icon] || Wrench;
                        const benefits = Array.isArray(item.benefits_json) ? item.benefits_json : [];

                        return (
                            <ScrollReveal
                                key={item.id}
                                variant="fade-up"
                                delay={Math.min(idx * 70, 280)}
                                className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] flex flex-col justify-between"
                            >
                                <div>
                                    {item.image && (
                                        <div className="flex h-64 w-full items-center justify-center overflow-hidden border-b border-[var(--color-border)] bg-white p-5 dark:bg-[var(--color-bg)]">
                                            <img
                                                src={storageUrl(item.image)}
                                                alt={pick(item.name_ar, item.name_en)}
                                                loading="lazy"
                                                decoding="async"
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        </div>
                                    )}
                                    <div className="p-6 sm:p-8 space-y-4">
                                        <div className="flex items-start gap-4">
                                            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                                                <Icon className="h-7 w-7" />
                                            </span>
                                            <div className="min-w-0">
                                                {(item.category_ar || item.category_en) && (
                                                    <span className="inline-block rounded-md bg-[var(--color-accent)]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--color-accent)] mb-1.5">
                                                        {pick(item.category_ar, item.category_en)}
                                                    </span>
                                                )}
                                                <h2 className="text-lg font-extrabold text-[var(--color-text)] leading-snug">
                                                    {pick(item.name_ar, item.name_en)}
                                                </h2>
                                            </div>
                                        </div>

                                        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                                            {pick(item.description_ar, item.description_en)}
                                        </p>

                                        {benefits.length > 0 && (
                                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 space-y-2">
                                                <p className="text-xs font-extrabold text-[var(--color-text)]">
                                                    {t('أبرز المزايا لمركبتك:', 'Key Benefits for Your Vehicle:')}
                                                </p>
                                                <ul className="space-y-2">
                                                    {benefits.map((b, bIdx) => (
                                                        <li key={bIdx} className="flex items-start gap-2 text-xs text-[var(--color-text-muted)]">
                                                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-success)] mt-0.5" />
                                                            <span>{b}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="px-6 sm:px-8 pb-6 pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)]">
                                    <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                                        {t('متوفر في فروع بتروفكس بإشراف فنيين مختصين', 'Available at Petrofix branches with certified specialists')}
                                    </span>
                                    <Link
                                        href={route('booking.index')}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-extrabold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] transition-colors"
                                    >
                                        <CalendarCheck className="h-3.5 w-3.5" />
                                        {t('احجز موعداً الآن', 'Book Now')}
                                    </Link>
                                </div>
                            </ScrollReveal>
                        );
                    })}
                </div>
            </section>
        </StorefrontLayout>
    );
}
