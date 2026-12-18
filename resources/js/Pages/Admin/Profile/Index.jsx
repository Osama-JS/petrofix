import { Head, useForm } from '@inertiajs/react';
import { KeyRound, Lock, Save, ShieldCheck, User } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/UI/Button';
import Badge from '@/Components/UI/Badge';
import { useI18n } from '@/lib/i18n';

export default function AdminProfileIndex({ profile, availablePermissions = {} }) {
    const { t, isRtl, locale } = useI18n();

    const infoForm = useForm({
        name: profile.name || '',
        email: profile.email || '',
        phone: profile.phone || '',
    });

    const passForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submitInfo = (e) => {
        e.preventDefault();
        infoForm.patch(route('admin.profile.update'), { preserveScroll: true });
    };

    const submitPass = (e) => {
        e.preventDefault();
        passForm.put(route('admin.profile.password'), {
            preserveScroll: true,
            onSuccess: () => passForm.reset(),
        });
    };

    const perms = profile.role === 'super_admin'
        ? Object.keys(availablePermissions)
        : (Array.isArray(profile.permissions) ? profile.permissions : Object.keys(availablePermissions));

    return (
        <AdminLayout
            title={t('الملف الشخصي للمدير', 'Admin Profile & Security')}
            subtitle={t('إدارة بيانات حسابك الإداري وتغيير كلمة المرور ومراجعة صلاحياتك.', 'Manage your admin account details, reset your password, and view your assigned permissions.')}
        >
            <Head title={t('الملف الشخصي', 'Admin Profile')} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Profile Info + Password Reset */}
                <div className="lg:col-span-7 space-y-6">
                    <form onSubmit={submitInfo} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <h2 className="text-base font-extrabold flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                            <User className="h-4 w-4 text-[var(--color-primary)]" />
                            {t('البيانات الشخصية', 'Personal Information')}
                        </h2>

                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('الاسم الكامل *', 'Full Name *')}</label>
                            <input
                                type="text"
                                required
                                value={infoForm.data.name}
                                onChange={(e) => infoForm.setData('name', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm"
                            />
                            {infoForm.errors.name && <p className="mt-1 text-xs text-[var(--color-danger)]">{infoForm.errors.name}</p>}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-bold">{t('البريد الإلكتروني *', 'Email *')}</label>
                                <input
                                    type="email"
                                    required
                                    dir="ltr"
                                    value={infoForm.data.email}
                                    onChange={(e) => infoForm.setData('email', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start"
                                />
                                {infoForm.errors.email && <p className="mt-1 text-xs text-[var(--color-danger)]">{infoForm.errors.email}</p>}
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-bold">{t('رقم الجوال', 'Phone Number')}</label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={infoForm.data.phone}
                                    onChange={(e) => infoForm.setData('phone', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button type="submit" loading={infoForm.processing}>
                                <Save className="h-4 w-4" />
                                {t('حفظ البيانات', 'Save Changes')}
                            </Button>
                        </div>
                    </form>

                    <form onSubmit={submitPass} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <h2 className="text-base font-extrabold flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                            <Lock className="h-4 w-4 text-[var(--color-primary)]" />
                            {t('تغيير كلمة المرور', 'Reset / Change Password')}
                        </h2>

                        <div>
                            <label className="mb-1 block text-xs font-bold">{t('كلمة المرور الحالية *', 'Current Password *')}</label>
                            <input
                                type="password"
                                required
                                dir="ltr"
                                value={passForm.data.current_password}
                                onChange={(e) => passForm.setData('current_password', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start"
                            />
                            {passForm.errors.current_password && <p className="mt-1 text-xs text-[var(--color-danger)]">{passForm.errors.current_password}</p>}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-bold">{t('كلمة المرور الجديدة *', 'New Password *')}</label>
                                <input
                                    type="password"
                                    required
                                    dir="ltr"
                                    value={passForm.data.password}
                                    onChange={(e) => passForm.setData('password', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start"
                                />
                                {passForm.errors.password && <p className="mt-1 text-xs text-[var(--color-danger)]">{passForm.errors.password}</p>}
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-bold">{t('تأكيد كلمة المرور *', 'Confirm New Password *')}</label>
                                <input
                                    type="password"
                                    required
                                    dir="ltr"
                                    value={passForm.data.password_confirmation}
                                    onChange={(e) => passForm.setData('password_confirmation', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button type="submit" loading={passForm.processing}>
                                <KeyRound className="h-4 w-4" />
                                {t('تحديث كلمة المرور', 'Update Password')}
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Role & Permissions Summary Card */}
                <div className="lg:col-span-5">
                    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                            <h2 className="text-base font-extrabold flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
                                {t('الدور والصلاحيات', 'Role & Permissions')}
                            </h2>
                            <Badge variant="primary">{profile.role_label}</Badge>
                        </div>

                        <div className="space-y-1.5 text-xs text-[var(--color-text-muted)]">
                            <p>
                                {t('تاريخ إنشاء الحساب:', 'Joined:')}{' '}
                                <strong className="text-[var(--color-text)]">
                                    {profile.created_at ? new Date(profile.created_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ar-SA') : '—'}
                                </strong>
                            </p>
                        </div>

                        <div className="space-y-2 pt-2">
                            <p className="text-xs font-extrabold text-[var(--color-text)]">
                                {t('الصلاحيات المفعّلة لحسابك:', 'Active Module Permissions:')}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {perms.map((pk) => (
                                    <span key={pk} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-semibold">
                                        {availablePermissions[pk]?.[isRtl ? 'ar' : 'en'] || pk}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
