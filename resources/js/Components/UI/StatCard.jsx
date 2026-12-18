export default function StatCard({
    label,
    value,
    icon: Icon,
    tone = 'primary',
    onClick = null,
    active = false,
}) {
    const iconTones = {
        primary: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
        secondary: 'bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]',
        success: 'bg-[#DCFCE7] text-[var(--color-success)]',
        warning: 'bg-[#FEF3C7] text-[var(--color-warning)]',
        danger: 'bg-[#FEE2E2] text-[var(--color-danger)]',
        accent: 'bg-[#FEF3C7] text-[var(--color-accent)]',
    };

    const Tag = onClick ? 'button' : 'div';

    return (
        <Tag
            type={onClick ? 'button' : undefined}
            onClick={onClick || undefined}
            className={`w-full text-start rounded-xl border bg-[var(--color-surface)] px-4 py-3.5 flex items-center gap-3.5 transition-all ${
                active
                    ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/15'
                    : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50'
            } ${onClick ? 'cursor-pointer' : ''}`}
        >
            {Icon && (
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconTones[tone] || iconTones.primary}`}>
                    <Icon className="h-5 w-5" />
                </div>
            )}
            <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[var(--color-text-muted)] truncate">{label}</p>
                <p className="mt-0.5 text-xl font-extrabold text-[var(--color-text)] tabular-nums truncate">
                    {value}
                </p>
            </div>
        </Tag>
    );
}
