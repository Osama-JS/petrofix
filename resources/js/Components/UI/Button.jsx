export default function Button({
    type = 'button',
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    children,
    ...props
}) {
    const variants = {
        primary: 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-primary-foreground)] border-transparent',
        secondary: 'bg-[var(--color-secondary)] hover:opacity-90 text-[var(--color-secondary-foreground)] border-transparent',
        outline: 'bg-[var(--color-surface)] hover:bg-[var(--color-bg)] text-[var(--color-text)] border-[var(--color-border)]',
        danger: 'bg-[var(--color-danger)] hover:opacity-90 text-white border-transparent',
        ghost: 'bg-transparent hover:bg-[var(--color-bg)] text-[var(--color-text)] border-transparent',
    };

    const sizes = {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-4 py-2 text-sm',
        lg: 'px-6 py-3 text-base',
    };

    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
            {...props}
        >
            {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {children}
        </button>
    );
}
