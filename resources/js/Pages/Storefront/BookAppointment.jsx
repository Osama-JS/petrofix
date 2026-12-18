import { useForm, usePage } from '@inertiajs/react';
import { CalendarCheck, Car, CheckCircle2, Clock, MapPin, MessageCircle, ShieldCheck, Wrench } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import SelectInput from '@/Components/UI/SelectInput';
import SeoHead from '@/Components/SEO/SeoHead';
import { useI18n } from '@/lib/i18n';

export default function BookAppointment({
    branches = [],
    services = [],
    preselectedServiceId = null,
    preselectedBranchId = null,
}) {
    const { auth, storeSettings } = usePage().props;
    const { t, isRtl } = useI18n();
    const pick = (ar, en) => (isRtl ? (ar || en || '') : (en || ar || ''));

    const todayStr = new Date().toISOString().split('T')[0];

    const timeSlots = [
        { value: '08:00 - 10:00', label: t('صباحاً (8:00 ص – 10:00 ص)', 'Morning (8:00 AM – 10:00 AM)') },
        { value: '10:00 - 12:00', label: t('صباحاً (10:00 ص – 12:00 م)', 'Late Morning (10:00 AM – 12:00 PM)') },
        { value: '13:00 - 16:00', label: t('ظهراً (1:00 م – 4:00 م)', 'Afternoon (1:00 PM – 4:00 PM)') },
        { value: '16:00 - 19:00', label: t('عصراً (4:00 م – 7:00 م)', 'Evening (4:00 PM – 7:00 PM)') },
        { value: '19:00 - 23:00', label: t('مساءً (7:00 م – 11:00 م)', 'Night (7:00 PM – 11:00 PM)') },
        { value: '23:00 - 03:00', label: t('ليلاً — للفروع 24 ساعة (11:00 م – 3:00 ص)', 'Late Night — 24/7 Branches (11:00 PM – 3:00 AM)') },
    ];

    const branchOptions = branches.map((b) => ({
        value: b.id,
        label: `${b.city} — ${b.name}`,
    }));

    const serviceOptions = services.map((s) => ({
        value: s.id,
        label: pick(s.title_ar, s.title_en),
    }));

    const { data, setData, post, processing, errors, reset } = useForm({
        branch_id: preselectedBranchId || branches[0]?.id || '',
        store_service_id: preselectedServiceId || services[0]?.id || '',
        customer_name: auth?.user?.name || '',
        customer_phone: auth?.user?.phone || '',
        customer_email: auth?.user?.email || '',
        vehicle_make: '',
        vehicle_model: '',
        vehicle_year: '',
        plate_number: '',
        preferred_date: todayStr,
        preferred_time_slot: timeSlots[1].value,
        notes: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('booking.store'), {
            preserveScroll: true,
            onSuccess: () => reset('vehicle_make', 'vehicle_model', 'vehicle_year', 'plate_number', 'notes'),
        });
    };

    const selectedBranch = branches.find((b) => Number(b.id) === Number(data.branch_id));

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('حجز موعد صيانة في الفرع', 'Book a Branch Service Appointment')}
                description={t(
                    'احجز موعد تغيير الزيت أو زيت الجير أو الصيانة السريعة في أقرب فرع بتروفكس (الرياض، الدوادمي، أبها) دون انتظار.',
                    'Schedule your engine oil change, transmission flush, or quick maintenance at your nearest Petrofix branch with zero wait time.'
                )}
            />

            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
                {/* Header */}
                <div className="text-center max-w-2xl mx-auto space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-extrabold text-[var(--color-primary)]">
                        <CalendarCheck className="h-3.5 w-3.5" />
                        {t('حجز إلكتروني فوري', 'Instant Online Booking')}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-text)]">
                        {t('احجز موعد صيانة سيارتك في فروع بتروفكس', 'Book Your Vehicle Service at Petrofix')}
                    </h1>
                    <p className="text-sm text-[var(--color-text-muted)]">
                        {t(
                            'اختر الفرع والخدمة والوقت المناسب لك، وسنجهّز المسار والفنيين لاستقبالك فوراً عند وصولك.',
                            'Pick your branch, service, and time slot — our technicians will be ready the moment you arrive.'
                        )}
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Booking Form */}
                    <form onSubmit={submit} className="lg:col-span-8 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 space-y-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('اختر الفرع *', 'Select Branch *')}</label>
                                <SelectInput
                                    options={branchOptions}
                                    value={branchOptions.find((o) => Number(o.value) === Number(data.branch_id)) || null}
                                    onChange={(opt) => setData('branch_id', opt?.value || '')}
                                    placeholder={t('اختر الفرع...', 'Select branch...')}
                                />
                                {errors.branch_id && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.branch_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('الخدمة المطلوبة *', 'Requested Service *')}</label>
                                <SelectInput
                                    options={serviceOptions}
                                    value={serviceOptions.find((o) => Number(o.value) === Number(data.store_service_id)) || null}
                                    onChange={(opt) => setData('store_service_id', opt?.value || '')}
                                    placeholder={t('اختر الخدمة...', 'Select service...')}
                                />
                                {errors.store_service_id && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.store_service_id}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-[var(--color-border)] pt-5">
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('التاريخ المفضل *', 'Preferred Date *')}</label>
                                <input
                                    type="date"
                                    required
                                    min={todayStr}
                                    value={data.preferred_date}
                                    onChange={(e) => setData('preferred_date', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                />
                                {errors.preferred_date && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.preferred_date}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('الفترة الزمنية *', 'Time Slot *')}</label>
                                <SelectInput
                                    options={timeSlots}
                                    value={timeSlots.find((o) => o.value === data.preferred_time_slot) || null}
                                    onChange={(opt) => setData('preferred_time_slot', opt?.value || '')}
                                />
                                {errors.preferred_time_slot && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.preferred_time_slot}</p>}
                            </div>
                        </div>

                        {/* Vehicle Details */}
                        <div className="border-t border-[var(--color-border)] pt-5 space-y-3">
                            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--color-text)]">
                                <Car className="h-4 w-4 text-[var(--color-primary)]" />
                                {t('بيانات المركبة', 'Vehicle Details')}
                            </p>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">{t('الشركة المصنّعة *', 'Make *')}</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder={t('تويوتا / هيونداي...', 'Toyota / Hyundai...')}
                                        value={data.vehicle_make}
                                        onChange={(e) => setData('vehicle_make', e.target.value)}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {errors.vehicle_make && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.vehicle_make}</p>}
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">{t('الموديل *', 'Model *')}</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder={t('كامري / سوناتا...', 'Camry / Sonata...')}
                                        value={data.vehicle_model}
                                        onChange={(e) => setData('vehicle_model', e.target.value)}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                    {errors.vehicle_model && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.vehicle_model}</p>}
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">{t('سنة الصنع', 'Year')}</label>
                                    <input
                                        type="text"
                                        dir="ltr"
                                        placeholder="2024"
                                        value={data.vehicle_year}
                                        onChange={(e) => setData('vehicle_year', e.target.value)}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold mb-1">{t('رقم اللوحة (اختياري)', 'Plate (Optional)')}</label>
                                    <input
                                        type="text"
                                        placeholder="أ ب ج 1234"
                                        value={data.plate_number}
                                        onChange={(e) => setData('plate_number', e.target.value)}
                                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Customer Contact */}
                        <div className="border-t border-[var(--color-border)] pt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('الاسم الكامل *', 'Full Name *')}</label>
                                <input
                                    type="text"
                                    required
                                    value={data.customer_name}
                                    onChange={(e) => setData('customer_name', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                                />
                                {errors.customer_name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.customer_name}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('رقم الجوال *', 'Mobile Number *')}</label>
                                <input
                                    type="text"
                                    required
                                    dir="ltr"
                                    placeholder="05XXXXXXXX"
                                    value={data.customer_phone}
                                    onChange={(e) => setData('customer_phone', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                />
                                {errors.customer_phone && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.customer_phone}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1.5">{t('البريد الإلكتروني (اختياري)', 'Email (Optional)')}</label>
                                <input
                                    type="email"
                                    dir="ltr"
                                    value={data.customer_email}
                                    onChange={(e) => setData('customer_email', e.target.value)}
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('ملاحظات إضافية (اختياري)', 'Additional Notes (Optional)')}</label>
                            <textarea
                                rows={3}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder={t('مثلاً: نوع الزيت المفضل أو أي فحص إضافي مطلوب...', 'e.g. preferred oil viscosity or additional checkups...')}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>

                        <Button type="submit" loading={processing} className="w-full py-3">
                            <CalendarCheck className="h-4 w-4" />
                            {t('تأكيد حجز الموعد', 'Confirm Service Appointment')}
                        </Button>
                    </form>

                    {/* Side Info Card */}
                    <aside className="lg:col-span-4 space-y-4">
                        {selectedBranch && (
                            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-3">
                                <p className="text-xs font-extrabold text-[var(--color-primary)]">
                                    {t('تفاصيل الفرع المختار', 'Selected Branch Details')}
                                </p>
                                <h3 className="text-base font-extrabold text-[var(--color-text)]">{selectedBranch.name}</h3>
                                <div className="space-y-2 text-xs text-[var(--color-text-muted)]">
                                    <p className="flex items-start gap-2">
                                        <MapPin className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                                        <span>{selectedBranch.address}</span>
                                    </p>
                                    {selectedBranch.working_hours && (
                                        <p className="flex items-start gap-2">
                                            <Clock className="h-4 w-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                                            <span>{selectedBranch.working_hours}</span>
                                        </p>
                                    )}
                                </div>
                                {selectedBranch.whatsapp && (
                                    <a
                                        href={`https://wa.me/${selectedBranch.whatsapp.replace(/[^0-9]/g, '')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-success)] px-4 py-2.5 text-xs font-extrabold text-white hover:opacity-90"
                                    >
                                        <MessageCircle className="h-4 w-4" />
                                        {t('تواصل واتساب مع الفرع', 'WhatsApp This Branch')}
                                    </a>
                                )}
                            </div>
                        )}

                        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-secondary)] p-6 text-[var(--color-secondary-foreground)] space-y-3">
                            <h3 className="text-sm font-extrabold flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-[var(--color-accent)]" />
                                {t('لماذا تحجز في بتروفكس؟', 'Why Book with Petrofix?')}
                            </h3>
                            <ul className="space-y-2.5 text-xs opacity-90">
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                                    <span>{t('أسعار الجملة للزيوت والفلاتر الأصلية 100%', 'Wholesale prices on 100% genuine oils & filters')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                                    <span>{t('أحدث أجهزة تغيير زيت الجير وماء الرديتر', 'Modern ATF & coolant exchange machines')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                                    <span>{t('فنيون بخبرة +5 سنوات وفاتورة ضريبية معتمدة', '5+ year experienced technicians & ZATCA invoices')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Wrench className="h-4 w-4 text-[var(--color-accent)] shrink-0 mt-0.5" />
                                    <span>{t('تشييك شامل مجاني للسوائل والفلاتر عند كل زيارة', 'Complimentary fluids & filter checkup on every visit')}</span>
                                </li>
                            </ul>
                        </div>
                    </aside>
                </div>
            </div>
        </StorefrontLayout>
    );
}
