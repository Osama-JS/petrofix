import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
    open,
    onClose,
    title,
    maxWidth = 'max-w-lg',
    children,
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            onClick={onClose}
        >
            <div
                className={`w-full ${maxWidth} rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg overflow-hidden`}
                onClick={(e) => e.stopPropagation()}
            >
                {title && (
                    <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
                        <h3 className="text-base font-bold text-[var(--color-text)]">{title}</h3>
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-md p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] cursor-pointer"
                            aria-label="إغلاق"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}
                <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
            </div>
        </div>
    );
}
