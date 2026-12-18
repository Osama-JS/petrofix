import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Wrench } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

/**
 * Sleek, compact Floating Action Button directing visitors to /vehicles.
 * Features a sculpted fastback sports-sedan vector silhouette gliding smoothly
 * back and forth along the top edge with animated exhaust smoke puffs.
 * Strictly solid theme colors (zero gradients).
 */
export default function FloatingVehicleFinderButton() {
    const { t, isRtl } = useI18n();
    const ArrowIcon = isRtl ? ChevronLeft : ChevronRight;

    // Hide when already on the Vehicle Finder page
    if (route().current('vehicles.*')) {
        return null;
    }

    return (
        <div className="fixed bottom-22 md:bottom-5 start-3 sm:start-5 z-40">
            <Link
                href={route('vehicles.index')}
                aria-label={t('اختر سيارتك واحصل على باقة الزيت والفلاتر', 'Select your vehicle for its oil & filter bundle')}
                className="group relative inline-flex items-center gap-2 sm:gap-2.5 rounded-lg border border-[var(--color-primary)] bg-[var(--color-secondary)] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[var(--color-secondary-foreground)] shadow-lg transition-colors duration-200 hover:bg-[var(--color-primary)] hover:border-[var(--color-primary)] active:scale-[0.98]"
            >
                {/* Top Track Rail Accent */}
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] rounded-t-lg bg-[var(--color-primary)] group-hover:bg-[var(--color-accent)] transition-colors"
                />

                {/* Sculpted Fastback Car Gliding Back & Forth with Animated Exhaust Smoke */}
                <span
                    aria-hidden="true"
                    dir="ltr"
                    className="pointer-events-none absolute -top-[16px] sm:-top-[18px] inset-x-0 h-[18px] overflow-visible"
                >
                    <svg
                        viewBox="0 0 64 22"
                        className="vehicle-car-cruise absolute bottom-0 h-[17px] w-[46px] sm:h-[19px] sm:w-[54px] overflow-visible"
                        fill="none"
                    >
                        {/* Animated Exhaust Smoke Puffs (auto-flips with car direction) */}
                        <circle cx="11.5" cy="15.8" r="1.7" fill="#9CA3AF" className="vehicle-exhaust-1" />
                        <circle cx="10.2" cy="15.2" r="2.1" fill="#D1D5DB" className="vehicle-exhaust-2" />
                        <circle cx="11.0" cy="16.0" r="1.5" fill="#9CA3AF" className="vehicle-exhaust-3" />

                        {/* Tailpipe Tip */}
                        <rect x="12.2" y="15.1" width="2.6" height="1.3" rx="0.5" fill="#71717A" />

                        {/* Sculpted Fastback Sedan Body */}
                        <path
                            d="M14.2 15.8L14.5 11.9C14.6 11.1 15.2 10.4 16 10.1L20.5 9.2L26.8 5.4C28.4 4.5 30.3 4.1 32.3 4.1H38.8C40.9 4.1 43 4.8 44.7 6.1L49.4 9.5L56.8 10.7C58.6 11 59.8 12.2 60.1 13.9L60.3 15.4C60.4 16.2 59.8 16.8 59 16.8H55.2C54.9 14.3 52.8 12.4 50.2 12.4C47.6 12.4 45.5 14.3 45.2 16.8H28.3C28 14.3 25.9 12.4 23.3 12.4C20.7 12.4 18.6 14.3 18.3 16.8H15.3C14.6 16.8 14.1 16.4 14.2 15.8Z"
                            fill="var(--color-primary)"
                            stroke="#FFFFFF"
                            strokeWidth="0.65"
                            strokeLinejoin="round"
                        />

                        {/* Aerodynamic Side Glass Greenhouse + B-Pillar */}
                        <path
                            d="M23.6 9.3L28 6.4C29.2 5.7 30.6 5.4 32 5.4H38.2C39.9 5.4 41.6 5.9 43 6.9L46.3 9.3H23.6Z"
                            fill="#FFFFFF"
                            opacity="0.92"
                        />
                        <line x1="35.3" y1="5.3" x2="34.2" y2="9.4" stroke="var(--color-secondary)" strokeWidth="1.2" />

                        {/* Sleek Beltline Crease */}
                        <path d="M17.5 11.8H56.5" stroke="#FFFFFF" strokeWidth="0.55" opacity="0.45" />

                        {/* Taillight & LED Headlight */}
                        <rect x="14.7" y="11.2" width="2.4" height="1.2" rx="0.5" fill="#F87171" />
                        <path d="M56.2 11.6L59.4 12.4L59.2 13.5L56 12.7Z" fill="var(--color-accent)" />

                        {/* Rear Alloy Wheel */}
                        <circle cx="23.3" cy="17" r="3.7" fill="var(--color-secondary)" stroke="#FFFFFF" strokeWidth="1.15" />
                        <circle cx="23.3" cy="17" r="1.4" fill="var(--color-accent)" />

                        {/* Front Alloy Wheel */}
                        <circle cx="50.2" cy="17" r="3.7" fill="var(--color-secondary)" stroke="#FFFFFF" strokeWidth="1.15" />
                        <circle cx="50.2" cy="17" r="1.4" fill="var(--color-accent)" />
                    </svg>
                </span>

                {/* Compact Crisp Icon */}
                <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary)] text-[var(--color-primary-foreground)] group-hover:bg-[var(--color-secondary)] transition-colors">
                    <Wrench className="h-3.5 w-3.5" />
                </span>

                {/* Compact Label */}
                <div className="text-start leading-tight">
                    <span className="flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-white whitespace-nowrap">
                        <span>{t('اختر سيارتك', 'Select Car')}</span>
                        <ArrowIcon className="h-3 w-3 text-[var(--color-accent)] transition-transform duration-200 group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" />
                    </span>
                    <span className="hidden sm:block text-[10px] font-medium text-white/75 whitespace-nowrap">
                        {t('باقة الزيت والفلاتر', 'Oil & Filter Bundle')}
                    </span>
                </div>
            </Link>
        </div>
    );
}
