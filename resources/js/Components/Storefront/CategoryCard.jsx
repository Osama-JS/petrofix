import { Link } from '@inertiajs/react';
import { Droplets, Wrench } from 'lucide-react';
import { storageUrl } from '@/lib/url';
import { useI18n } from '@/lib/i18n';

/**
 * Compact full-bleed category card:
 * - Slightly shorter, sleek compact card
 * - Edge-to-edge image across the entire card
 * - Floating product count badge at top
 * - Seamless bottom inner shadow veil (white in Light Mode, pure black in Dark Mode)
 */
export default function CategoryCard({ category }) {
    const { t } = useI18n();
    const count = Number(category.products_count ?? 0);

    return (
        <Link
            href={route('products.index', { category: category.slug })}
            className="category-card-veil group relative block h-44 w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white dark:bg-black shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-primary)] hover:shadow-md"
        >
            {/* Full-bleed Category Image */}
            {category.image ? (
                <img
                    src={storageUrl(category.image)}
                    alt={category.name}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
            ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-[var(--color-bg)] text-[var(--color-primary)]">
                    <Wrench className="h-9 w-9 opacity-40" />
                </div>
            )}

            {/* Seamless Bottom Shadow Veil (No separate box — white in light mode, black in dark mode) */}
            <div className="category-veil-overlay pointer-events-none absolute inset-0 z-10" />

            {/* Floating Product Count Badge at Top */}
            <span className="absolute top-2.5 start-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-[var(--color-secondary)]/90 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm backdrop-blur-xs tabular-nums">
                <Droplets className="h-3 w-3 text-[var(--color-accent)]" />
                <span>{t(`${count} منتج`, `${count}`)}</span>
            </span>

            {/* Category Name resting smoothly inside the bottom shadow veil */}
            <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-3 pt-6 text-center">
                <p className="text-xs sm:text-sm font-extrabold text-black dark:text-white group-hover:text-[var(--color-primary)] transition-colors line-clamp-1">
                    {category.name}
                </p>
            </div>
        </Link>
    );
}
