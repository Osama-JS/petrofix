import { useState, useEffect } from 'react';
import { router, Link } from '@inertiajs/react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Filter, Search, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

const PER_PAGE_OPTIONS = [10, 15, 25, 50];

export default function DataTable({
    columns = [],
    data = [],
    pagination = null,
    routeUrl,
    filters = {},
    searchPlaceholder,
    filterSlot = null,
    emptyMessage,
}) {
    const { isRtl, t } = useI18n();
    const [search, setSearch] = useState(filters.search || '');
    const [showFilters, setShowFilters] = useState(true);

    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if ((filters.search || '') === search) return;
            applyQuery({ ...filters, search: search || undefined, page: 1 });
        }, 350);
        return () => clearTimeout(timer);
    }, [search]);

    const applyQuery = (nextParams) => {
        if (!routeUrl) return;
        const cleaned = Object.fromEntries(
            Object.entries(nextParams).filter(([, v]) => v !== '' && v !== null && v !== undefined)
        );
        router.get(routeUrl, cleaned, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSort = (columnKey) => {
        const isCurrent = filters.sort_by === columnKey;
        const nextDir = isCurrent && filters.sort_dir === 'asc' ? 'desc' : 'asc';
        applyQuery({ ...filters, sort_by: columnKey, sort_dir: nextDir });
    };

    const activeFilterCount = Object.entries(filters).filter(
        ([k, v]) => !['page', 'per_page', 'sort_by', 'sort_dir'].includes(k) && v !== '' && v !== null && v !== undefined
    ).length;

    const clearFilters = () => {
        setSearch('');
        applyQuery({ per_page: filters.per_page });
    };

    const currentPerPage = Number(filters.per_page || pagination?.per_page || 15);

    const renderPageLabel = (label) => {
        const text = String(label || '');
        if (text.includes('previous') || text.includes('&laquo;') || text.includes('السابق')) {
            return (
                <span className="inline-flex items-center gap-1">
                    {isRtl ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{t('السابق', 'Previous')}</span>
                </span>
            );
        }
        if (text.includes('next') || text.includes('&raquo;') || text.includes('التالي')) {
            return (
                <span className="inline-flex items-center gap-1">
                    <span className="hidden sm:inline">{t('التالي', 'Next')}</span>
                    {isRtl ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                </span>
            );
        }
        return <span className="tabular-nums">{text}</span>;
    };

    return (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs overflow-hidden">
            {/* Search & Filter Toolbar */}
            <div className="border-b border-[var(--color-border)] p-4 space-y-3 bg-[var(--color-surface)]">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="relative flex-1 md:max-w-md">
                        <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={searchPlaceholder ?? t('ابحث هنا...', 'Search here...')}
                            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] py-2.5 ps-10 pe-8 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)] focus:outline-none"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {filterSlot && (
                            <button
                                type="button"
                                onClick={() => setShowFilters(!showFilters)}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                    showFilters
                                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]'
                                }`}
                            >
                                <Filter className="h-3.5 w-3.5" />
                                <span>{t('الفلاتر', 'Filters')}</span>
                                {activeFilterCount > 0 && (
                                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-white tabular-nums">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>
                        )}

                        {activeFilterCount > 0 && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-semibold text-[var(--color-danger)] hover:border-[var(--color-danger)] cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('إعادة ضبط', 'Reset')}
                            </button>
                        )}

                        <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] border-s border-[var(--color-border)] ps-2">
                            <span className="hidden sm:inline">{t('عرض:', 'Show:')}</span>
                            <select
                                value={currentPerPage}
                                onChange={(e) => applyQuery({ ...filters, per_page: Number(e.target.value), page: 1 })}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-xs font-bold text-[var(--color-text)] cursor-pointer focus:border-[var(--color-primary)] focus:outline-none"
                            >
                                {PER_PAGE_OPTIONS.map((n) => (
                                    <option key={n} value={n}>{t(`${n} صف`, `${n} rows`)}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {filterSlot && showFilters && (
                    <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/70 p-3">
                        {filterSlot}
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                    <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg)] text-xs font-bold text-[var(--color-text-muted)]">
                        <tr>
                            {columns.map((col) => (
                                <th key={col.key} className={`px-4 py-3.5 text-start whitespace-nowrap ${col.className || ''}`}>
                                    {col.sortable ? (
                                        <button
                                            type="button"
                                            onClick={() => handleSort(col.key)}
                                            className={`inline-flex items-center gap-1.5 hover:text-[var(--color-primary)] cursor-pointer ${
                                                filters.sort_by === col.key ? 'text-[var(--color-primary)]' : ''
                                            }`}
                                        >
                                            <span>{col.label}</span>
                                            <ArrowUpDown className="h-3.5 w-3.5" />
                                        </button>
                                    ) : (
                                        col.label
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]">
                                    {emptyMessage ?? t('لا توجد بيانات مطابقة حالياً.', 'No matching records found.')}
                                </td>
                            </tr>
                        ) : (
                            data.map((row, idx) => (
                                <tr key={row.id ?? idx} className="hover:bg-[var(--color-bg)]/60 transition-colors">
                                    {columns.map((col) => (
                                        <td key={col.key} className={`px-4 py-3.5 text-[var(--color-text)] ${col.cellClassName || ''}`}>
                                            {col.render ? col.render(row) : row[col.key]}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Footer */}
            {pagination && (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-bg)]/40 px-4 py-3.5 sm:flex-row">
                    <div className="text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
                        {t('عرض', 'Showing')}{' '}
                        <strong className="text-[var(--color-text)]">{pagination.from ?? 0}</strong> –{' '}
                        <strong className="text-[var(--color-text)]">{pagination.to ?? 0}</strong>{' '}
                        {t('من أصل', 'of')}{' '}
                        <strong className="text-[var(--color-text)]">{pagination.total ?? 0}</strong>{' '}
                        {t('سجل', 'records')}
                        {pagination.last_page > 1 && (
                            <span className="ms-2 text-[11px]">
                                ({t(`صفحة ${pagination.current_page} من ${pagination.last_page}`, `Page ${pagination.current_page} of ${pagination.last_page}`)})
                            </span>
                        )}
                    </div>

                    {pagination.links && pagination.links.length > 3 && (
                        <nav className="flex flex-wrap items-center gap-1" aria-label={t('التصفح بين الصفحات', 'Pagination')}>
                            {pagination.links.map((link, idx) => (
                                link.url ? (
                                    <Link
                                        key={idx}
                                        href={link.url}
                                        preserveState
                                        preserveScroll
                                        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition-colors ${
                                            link.active
                                                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-xs'
                                                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                                        }`}
                                    >
                                        {renderPageLabel(link.label)}
                                    </Link>
                                ) : (
                                    <span
                                        key={idx}
                                        className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 text-xs font-medium text-[var(--color-text-muted)] opacity-50"
                                    >
                                        {renderPageLabel(link.label)}
                                    </span>
                                )
                            ))}
                        </nav>
                    )}
                </div>
            )}
        </div>
    );
}
