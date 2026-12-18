import { Head } from '@inertiajs/react';
import { Layers } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import CustomerLayout from '@/Layouts/CustomerLayout';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import { useI18n } from '@/lib/i18n';

export default function ComingModule({ title, description, scope = 'storefront' }) {
    const { t } = useI18n();
    const resolvedTitle = title || t('قريباً', 'Coming Soon');
    const resolvedDescription =
        description || t('هذه الوحدة قيد التطوير حالياً وستتوفر قريباً.', 'This module is currently under development and will be available soon.');

    const content = (
        <div className="mx-auto max-w-2xl py-12 px-4">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-sm">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-bg)] text-[var(--color-primary)] border border-[var(--color-border)]">
                    <Layers className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-[var(--color-text)] mb-2">{resolvedTitle}</h2>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">{resolvedDescription}</p>
            </div>
        </div>
    );

    if (scope === 'admin') {
        return (
            <AdminLayout title={resolvedTitle}>
                <Head title={resolvedTitle} />
                {content}
            </AdminLayout>
        );
    }

    if (scope === 'customer') {
        return (
            <CustomerLayout title={resolvedTitle}>
                <Head title={resolvedTitle} />
                {content}
            </CustomerLayout>
        );
    }

    return (
        <StorefrontLayout>
            <Head title={resolvedTitle} />
            {content}
        </StorefrontLayout>
    );
}
