import { useForm, usePage } from '@inertiajs/react';
import { Building2, CheckCircle2, FileSpreadsheet, PackageCheck, Send, ShieldCheck, Truck } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import SelectInput from '@/Components/UI/SelectInput';
import SeoHead from '@/Components/SEO/SeoHead';
import { useI18n } from '@/lib/i18n';

export default function Wholesale() {
    const { auth } = usePage().props;
    const { t } = useI18n();

    const businessTypes = [
        { value: 'workshop', label: t('ورشة صيانة سيارات', 'Auto Repair Workshop') },
        { value: 'quick_service', label: t('مركز خدمة سريعة / بنشر', 'Quick-Service / Oil Center') },
        { value: 'fleet', label: t('أسطول سيارات / شركة نقليات', 'Corporate Fleet / Logistics') },
        { value: 'distributor', label: t('موزع / متجر قطع غيار', 'Distributor / Spare Parts Shop') },
        { value: 'individual_bulk', label: t('طلب كميات للأفراد (كراتين)', 'Individual Bulk Order (Cartons)') },
    ];

    const volumeOptions = [
        { value: '10-30 cartons', label: t('10 – 30 كرتون شهرياً', '10 – 30 cartons / month') },
        { value: '30-100 cartons', label: t('30 – 100 كرتون شهرياً', '30 – 100 cartons / month') },
        { value: '100+ cartons', label: t('أكثر من 100 كرتون / براميل', '100+ cartons / drums') },
        { value: 'one_time', label: t('طلب جملة لمرة واحدة', 'One-time wholesale order') },
    ];

    const { data, setData, post, processing, errors, reset } = useForm({
        company_name: '',
        business_type: 'workshop',
        contact_name: auth?.user?.name || '',
        phone: auth?.user?.phone || '',
        email: auth?.user?.email || '',
        city: '',
        cr_number: '',
        estimated_monthly_volume: '10-30 cartons',
        products_needed: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('wholesale.store'), {
            preserveScroll: true,
            onSuccess: () => reset('company_name', 'cr_number', 'products_needed'),
        });
    };

    const pillars = [
        {
            icon: FileSpreadsheet,
            title: t('أسعار جملة تنافسية مباشرة', 'Direct Competitive Wholesale Pricing'),
            desc: t('خصومات خاصة لورش الصيانة ومحلات الخدمة السريعة وأساطيل الشركات على الكراتين والبراميل.', 'Special tiered pricing for workshops, quick-service centers, and fleets on cartons and drums.'),
        },
        {
            icon: ShieldCheck,
            title: t('زيوت وفلاتر أصلية 100% وفواتير ضريبية', '100% Genuine Stock & ZATCA Invoices'),
            desc: t('نضمن أصالة جميع الزيوت العالمية والفلاتر مع إصدار فواتير ضريبية إلكترونية معتمدة.', 'Guaranteed authentic global brands with compliant Saudi ZATCA B2B tax invoices.'),
        },
        {
            icon: Truck,
            title: t('توريد منتظم وسريع لجميع المناطق', 'Fast Reliable Delivery Across KSA'),
            desc: t('تجهيز وشحن سريع لطلبات الجملة في الرياض، الدوادمي، أبها، وكافة مدن المملكة.', 'Rapid order fulfillment across Riyadh, Dawadmi, Abha, and all Saudi regions.'),
        },
    ];

    return (
        <StorefrontLayout>
            <SeoHead
                title={t('مبيعات الجملة والورش والشركات (B2B)', 'Wholesale & B2B Fleet Supply')}
                description={t(
                    'اطلب عرض سعر جملة لزيوت المحركات والفلاتر الأصلية من بتروفكس لورش الصيانة ومراكز الخدمة السريعة والشركات في السعودية.',
                    'Request wholesale pricing for genuine motor oils and OEM filters from Petrofix for workshops, quick-service centers, and corporate fleets in Saudi Arabia.'
                )}
            />

            {/* Solid Corporate B2B Header */}
            <section className="border-b-4 border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                    <div className="max-w-3xl space-y-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-primary)] px-3 py-1 text-xs font-extrabold text-[var(--color-primary-foreground)]">
                            <Building2 className="h-3.5 w-3.5" />
                            {t('قطاع الأعمال ومبيعات الجملة (B2B)', 'Wholesale & Corporate Supply (B2B)')}
                        </span>
                        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                            {t('توريد الزيوت والفلاتر بأسعار الجملة للورش والشركات', 'Wholesale Motor Oils & Filters for Workshops & Fleets')}
                        </h1>
                        <p className="text-sm sm:text-base opacity-85 leading-relaxed">
                            {t(
                                'نوفّر لورش الصيانة، محلات الخدمة السريعة، وأساطيل الشركات جميع الزيوت الأصلية والفلاتر ومنتجات العناية بالسيارات بأسعار الجملة وتوريد موثوق.',
                                'Supplying workshops, quick-service centers, and corporate fleets with genuine motor oils, OEM filters, and automotive care products at true wholesale rates.'
                            )}
                        </p>
                    </div>

                    <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
                        {pillars.map((p) => {
                            const Icon = p.icon;
                            return (
                                <div key={p.title} className="rounded-xl border border-white/15 bg-white/5 p-5 space-y-2">
                                    <Icon className="h-6 w-6 text-[var(--color-accent)]" />
                                    <h2 className="text-sm font-extrabold">{p.title}</h2>
                                    <p className="text-xs opacity-80 leading-relaxed">{p.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Wholesale Quote Request Form */}
            <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
                <form onSubmit={submit} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 space-y-5">
                    <div className="border-b border-[var(--color-border)] pb-4 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-extrabold text-[var(--color-text)]">
                                {t('نموذج طلب عرض سعر جملة', 'Request a Wholesale Quote')}
                            </h2>
                            <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                {t('أدخل تفاصيل منشأتك والأصناف المطلوبة وسيتواصل معك فريق مبيعات الجملة فوراً.', 'Share your business details and required products — our B2B team will send a tailored quote promptly.')}
                            </p>
                        </div>
                        <PackageCheck className="h-8 w-8 text-[var(--color-primary)] shrink-0" />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('اسم المنشأة / الورشة / الشركة *', 'Company / Workshop Name *')}</label>
                            <input
                                type="text"
                                required
                                value={data.company_name}
                                onChange={(e) => setData('company_name', e.target.value)}
                                placeholder={t('مركز صيانة ... / مؤسسة ...', 'Workshop / Company name')}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.company_name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.company_name}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('نوع النشاط *', 'Business Type *')}</label>
                            <SelectInput
                                options={businessTypes}
                                value={businessTypes.find((o) => o.value === data.business_type) || null}
                                onChange={(opt) => setData('business_type', opt?.value || 'workshop')}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('اسم المسؤول *', 'Contact Person *')}</label>
                            <input
                                type="text"
                                required
                                value={data.contact_name}
                                onChange={(e) => setData('contact_name', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.contact_name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.contact_name}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('رقم الجوال / الواتساب *', 'Phone / WhatsApp *')}</label>
                            <input
                                type="text"
                                required
                                dir="ltr"
                                placeholder="05XXXXXXXX"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.phone && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.phone}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('المدينة *', 'City *')}</label>
                            <input
                                type="text"
                                required
                                placeholder={t('الرياض / الدوادمي / أبها...', 'Riyadh / Dawadmi / Abha...')}
                                value={data.city}
                                onChange={(e) => setData('city', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                            />
                            {errors.city && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.city}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('البريد الإلكتروني (اختياري)', 'Email (Optional)')}</label>
                            <input
                                type="email"
                                dir="ltr"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm text-start focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('السجل التجاري (اختياري)', 'CR Number (Optional)')}</label>
                            <input
                                type="text"
                                dir="ltr"
                                placeholder="1010XXXXXX"
                                value={data.cr_number}
                                onChange={(e) => setData('cr_number', e.target.value)}
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-mono text-start focus:border-[var(--color-primary)] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold mb-1.5">{t('حجم الطلب الشهري المتوقع', 'Estimated Monthly Volume')}</label>
                            <SelectInput
                                options={volumeOptions}
                                value={volumeOptions.find((o) => o.value === data.estimated_monthly_volume) || null}
                                onChange={(opt) => setData('estimated_monthly_volume', opt?.value || '')}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold mb-1.5">{t('الأصناف والكميات المطلوبة *', 'Required Products & Quantities *')}</label>
                        <textarea
                            rows={4}
                            required
                            value={data.products_needed}
                            onChange={(e) => setData('products_needed', e.target.value)}
                            placeholder={t('مثلاً: 20 كرتون زيت 5W-30 تخليقي بالكامل، 15 كرتون 10W-30، 50 فلتر زيت تويوتا...', 'e.g. 20 cartons 5W-30 Full Synthetic, 15 cartons 10W-30, 50 OEM Toyota oil filters...')}
                            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                        />
                        {errors.products_needed && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.products_needed}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                            <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
                            {t('استجابة سريعة وعرض سعر ضريبي معتمد', 'Fast response & VAT-compliant quotation')}
                        </span>
                        <Button type="submit" loading={processing} className="px-8">
                            <Send className="h-4 w-4" />
                            {t('إرسال طلب الجملة', 'Submit Wholesale Request')}
                        </Button>
                    </div>
                </form>
            </section>
        </StorefrontLayout>
    );
}
