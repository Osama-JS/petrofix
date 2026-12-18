export default function Badge({ variant = 'neutral', className = '', children }) {
    const styles = {
        neutral: 'bg-[var(--color-bg)] text-[var(--color-text-muted)] border-[var(--color-border)]',
        primary: 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] border-transparent',
        success: 'bg-[#DCFCE7] text-[var(--color-success)] border-[#BBF7D0]',
        warning: 'bg-[#FEF3C7] text-[var(--color-warning)] border-[#FDE68A]',
        danger: 'bg-[#FEE2E2] text-[var(--color-danger)] border-[#FECACA]',
    };

    return (
        <span
            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${styles[variant] || styles.neutral} ${className}`}
        >
            {children}
        </span>
    );
}
