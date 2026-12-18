import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Info, Trash2, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

const VARIANT_STYLES = {
    danger: {
        iconBg: 'bg-[#FEE2E2] text-[var(--color-danger)]',
        confirmBtn: 'bg-[var(--color-danger)] hover:opacity-90 text-white',
        Icon: Trash2,
    },
    warning: {
        iconBg: 'bg-[#FEF3C7] text-[var(--color-warning)]',
        confirmBtn: 'bg-[var(--color-warning)] hover:opacity-90 text-white',
        Icon: AlertTriangle,
    },
    info: {
        iconBg: 'bg-[#E0F2FE] text-[var(--color-primary)]',
        confirmBtn: 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-primary-foreground)]',
        Icon: Info,
    },
};

export default function ConfirmModal({
    open,
    title,
    message,
    confirmText,
    cancelText,
    variant = 'danger',
    processing = false,
    onConfirm,
    onCancel,
}) {
    const { t } = useI18n();
    const resolvedTitle = title ?? t('تأكيد الإجراء', 'Confirm Action');
    const resolvedMessage = message ?? t('هل أنت متأكد من المتابعة؟', 'Are you sure you want to continue?');
    const resolvedConfirmText = confirmText ?? t('تأكيد', 'Confirm');
    const resolvedCancelText = cancelText ?? t('إلغاء', 'Cancel');

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !processing) {
                onCancel?.();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, processing, onCancel]);

    if (!open) return null;

    const style = VARIANT_STYLES[variant] || VARIANT_STYLES.danger;
    const IconComponent = style.Icon;

    const modalContent = (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={() => !processing && onCancel?.()}
        >
            <div
                className="w-full max-w-md rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-lg p-6"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-4">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}>
                        <IconComponent className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                            <h3 id="confirm-modal-title" className="text-base font-bold text-[var(--color-text)]">
                                {resolvedTitle}
                            </h3>
                            <button
                                type="button"
                                disabled={processing}
                                onClick={onCancel}
                                className="rounded-md p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] disabled:opacity-50"
                                aria-label={t('إغلاق', 'Close')}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                            {resolvedMessage}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--color-border)] pt-4">
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onCancel}
                        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-bg)] disabled:opacity-50 cursor-pointer"
                    >
                        {resolvedCancelText}
                    </button>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onConfirm}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer ${style.confirmBtn}`}
                    >
                        {processing && (
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        )}
                        {resolvedConfirmText}
                    </button>
                </div>
            </div>
        </div>
    );

    return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}

export function useConfirm() {
    const [state, setState] = useState({
        open: false,
        title: undefined,
        message: undefined,
        confirmText: undefined,
        cancelText: undefined,
        variant: 'danger',
        processing: false,
        onConfirmAction: null,
    });

    const confirm = useCallback((options) => {
        setState({
            open: true,
            title: options.title,
            message: options.message,
            confirmText: options.confirmText,
            cancelText: options.cancelText,
            variant: options.variant ?? 'danger',
            processing: false,
            onConfirmAction: options.onConfirm,
        });
    }, []);

    const close = useCallback(() => {
        setState((prev) => ({ ...prev, open: false, processing: false }));
    }, []);

    const handleConfirm = useCallback(async () => {
        if (!state.onConfirmAction) {
            close();
            return;
        }
        setState((prev) => ({ ...prev, processing: true }));
        try {
            await state.onConfirmAction();
            close();
        } catch {
            setState((prev) => ({ ...prev, processing: false }));
        }
    }, [state.onConfirmAction, close]);

    return {
        confirm,
        confirmProps: {
            open: state.open,
            title: state.title,
            message: state.message,
            confirmText: state.confirmText,
            cancelText: state.cancelText,
            variant: state.variant,
            processing: state.processing,
            onConfirm: handleConfirm,
            onCancel: close,
        },
    };
}
