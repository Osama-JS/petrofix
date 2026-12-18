import { Head, useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import CustomerLayout from '@/Layouts/CustomerLayout';
import Button from '@/Components/UI/Button';
import { useI18n } from '@/lib/i18n';

export default function CustomerProfile() {
    const { auth } = usePage().props;
    const { t } = useI18n();

    const profileForm = useForm({
        name: auth?.user?.name || '',
        email: auth?.user?.email || '',
        phone: auth?.user?.phone || '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    return (
        <CustomerLayout title={t('الملف الشخصي', 'My Profile')}>
            <Head title={t('الملف الشخصي', 'My Profile')} />

            <div className="space-y-6">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        profileForm.patch(route('customer.profile.update'), { preserveScroll: true });
                    }}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4"
                >
                    <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3">{t('البيانات الشخصية', 'Personal Information')}</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('الاسم الكامل', 'Full Name')}</label>
                            <input type="text" required value={profileForm.data.name} onChange={(e) => profileForm.setData('name', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('رقم الجوال', 'Mobile Number')}</label>
                            <input type="tel" dir="ltr" value={profileForm.data.phone} onChange={(e) => profileForm.setData('phone', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start" />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold mb-1">{t('البريد الإلكتروني', 'Email Address')}</label>
                            <input type="email" dir="ltr" required value={profileForm.data.email} onChange={(e) => profileForm.setData('email', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start" />
                        </div>
                    </div>
                    <Button type="submit" loading={profileForm.processing}>
                        <Save className="h-4 w-4" />
                        {t('حفظ التعديلات', 'Save Changes')}
                    </Button>
                </form>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        passwordForm.put(route('customer.profile.password'), {
                            preserveScroll: true,
                            onSuccess: () => passwordForm.reset(),
                        });
                    }}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4"
                >
                    <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3">{t('تغيير كلمة المرور', 'Change Password')}</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('كلمة المرور الحالية', 'Current Password')}</label>
                            <input type="password" required value={passwordForm.data.current_password} onChange={(e) => passwordForm.setData('current_password', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                            {passwordForm.errors.current_password && <p className="mt-1 text-xs text-[var(--color-danger)]">{passwordForm.errors.current_password}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('كلمة المرور الجديدة', 'New Password')}</label>
                            <input type="password" required value={passwordForm.data.password} onChange={(e) => passwordForm.setData('password', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold mb-1">{t('تأكيد كلمة المرور', 'Confirm New Password')}</label>
                            <input type="password" required value={passwordForm.data.password_confirmation} onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                        </div>
                    </div>
                    <Button type="submit" variant="secondary" loading={passwordForm.processing}>
                        {t('تحديث كلمة المرور', 'Update Password')}
                    </Button>
                </form>
            </div>
        </CustomerLayout>
    );
}
