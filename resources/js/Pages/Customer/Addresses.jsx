import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { MapPin, Plus, Star, Trash2 } from 'lucide-react';
import CustomerLayout from '@/Layouts/CustomerLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import Modal from '@/Components/UI/Modal';
import ConfirmModal, { useConfirm } from '@/Components/UI/ConfirmModal';
import { useI18n } from '@/lib/i18n';

export default function CustomerAddresses({ addresses = [] }) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const { confirm, confirmProps } = useConfirm();

    const { data, setData, post, processing, reset } = useForm({
        label: t('المنزل', 'Home'),
        recipient_name: '',
        phone: '',
        city: '',
        district: '',
        street: '',
        building: '',
        postal_code: '',
        is_default: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('customer.addresses.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <CustomerLayout title={t('عناويني', 'My Addresses')}>
            <Head title={t('عناويني', 'My Addresses')} />
            <ConfirmModal {...confirmProps} />

            <div className="mb-4 flex justify-end">
                <Button size="sm" onClick={() => setOpen(true)}>
                    <Plus className="h-4 w-4" />
                    {t('إضافة عنوان جديد', 'Add New Address')}
                </Button>
            </div>

            {addresses.length === 0 ? (
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center text-sm text-[var(--color-text-muted)]">
                    <MapPin className="mx-auto mb-2 h-9 w-9 opacity-40" />
                    {t('لا توجد عناوين محفوظة بعد.', 'No saved addresses yet.')}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {addresses.map((addr) => (
                        <div key={addr.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-sm">{addr.label}</span>
                                {addr.is_default && <Badge variant="primary">{t('افتراضي', 'Default')}</Badge>}
                            </div>
                            <p className="text-xs font-medium">{addr.recipient_name} — <span dir="ltr">{addr.phone}</span></p>
                            <p className="text-xs text-[var(--color-text-muted)]">
                                {addr.city}{addr.district ? t(`، ${addr.district}`, `, ${addr.district}`) : ''} — {addr.street}
                            </p>
                            <div className="flex items-center gap-2 pt-3 border-t border-[var(--color-border)]">
                                {!addr.is_default && (
                                    <Button size="sm" variant="outline" onClick={() => router.patch(route('customer.addresses.default', addr.id), {}, { preserveScroll: true })}>
                                        <Star className="h-3.5 w-3.5" />
                                        {t('تعيين كافتراضي', 'Set as Default')}
                                    </Button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => confirm({
                                        title: t('حذف العنوان', 'Delete Address'),
                                        message: t('هل أنت متأكد من حذف هذا العنوان؟', 'Are you sure you want to delete this address?'),
                                        confirmText: t('حذف', 'Delete'),
                                        variant: 'danger',
                                        onConfirm: () => router.delete(route('customer.addresses.destroy', addr.id), { preserveScroll: true }),
                                    })}
                                    className="ms-auto rounded-lg p-1.5 text-[var(--color-danger)] hover:bg-[#FEE2E2] cursor-pointer"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal open={open} onClose={() => setOpen(false)} title={t('إضافة عنوان جديد', 'Add New Address')}>
                <form onSubmit={submit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <input type="text" required placeholder={t('التسمية (المنزل / العمل)', 'Label (Home / Work)')} value={data.label} onChange={(e) => setData('label', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="text" required placeholder={t('اسم المستلم', 'Recipient Name')} value={data.recipient_name} onChange={(e) => setData('recipient_name', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="tel" dir="ltr" required placeholder={t('رقم الجوال', 'Mobile Number')} value={data.phone} onChange={(e) => setData('phone', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start" />
                        <input type="text" required placeholder={t('المدينة', 'City')} value={data.city} onChange={(e) => setData('city', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="text" placeholder={t('الحي', 'District')} value={data.district} onChange={(e) => setData('district', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        <input type="text" required placeholder={t('الشارع والعنوان التفصيلي', 'Street & Detailed Address')} value={data.street} onChange={(e) => setData('street', e.target.value)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                    </div>
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <input type="checkbox" checked={data.is_default} onChange={(e) => setData('is_default', e.target.checked)} className="accent-[var(--color-primary)]" />
                        {t('تعيين كعنوان افتراضي', 'Set as default address')}
                    </label>
                    <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                        <Button variant="outline" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
                        <Button type="submit" loading={processing}>{t('حفظ', 'Save')}</Button>
                    </div>
                </form>
            </Modal>
        </CustomerLayout>
    );
}
