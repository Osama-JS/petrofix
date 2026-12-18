import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, CreditCard, MapPin, Truck } from 'lucide-react';
import StorefrontLayout from '@/Layouts/StorefrontLayout';
import Button from '@/Components/UI/Button';
import { Price } from '@/Components/UI/CurrencySymbol';
import { useI18n } from '@/lib/i18n';

export default function Checkout({
    cart,
    addresses = [],
    availablePaymentMethods = ['mada', 'visa_master', 'tamara', 'tabby', 'bank_transfer', 'cod'],
    bankTransferInfo = {},
}) {
    const { storeSettings, auth } = usePage().props;
    const { t, currency } = useI18n();
    const cur = currency(storeSettings);
    const defaultAddress = addresses.find((a) => a.is_default) || addresses[0] || null;

    const allPaymentOptions = [
        {
            value: 'mada',
            badge: 'MADA',
            title: t('بطاقة مدى (Mada)', 'Mada Card'),
            desc: t('الدفع الفوري والآمن عبر بطاقة مدى البنكية', 'Instant and secure payment with your Mada debit card'),
        },
        {
            value: 'visa_master',
            badge: 'VISA / MC',
            title: t('بطاقة ائتمانية (فيزا / ماستركارد)', 'Credit Card (Visa / Mastercard)'),
            desc: t('ادفع بأمان ببطاقات Visa أو Mastercard مع حماية 3D Secure', 'Pay securely via Visa or Mastercard with 3D Secure'),
        },
        {
            value: 'apple_pay',
            badge: 'Apple Pay',
            title: t('Apple Pay', 'Apple Pay'),
            desc: t('دفع سريع بلمسة واحدة عبر أجهزة Apple', 'Fast one-tap payment using Apple Pay'),
        },
        {
            value: 'tamara',
            badge: 'Tamara',
            title: t('تمارا (Tamara)', 'Tamara'),
            desc: t('اشترِ الآن وقسّم فاتورتك على 3 دفعات بدون فوائد', 'Buy now and split into 3 interest-free installments'),
        },
        {
            value: 'tabby',
            badge: 'Tabby',
            title: t('تابي (Tabby)', 'Tabby'),
            desc: t('قسّمها على 4 دفعات شهرية بدون رسوم', 'Split into 4 monthly payments with zero fees'),
        },
        {
            value: 'bank_transfer',
            badge: t('حوالة بنكية', 'Bank'),
            title: t('التحويل البنكي', 'Bank Transfer'),
            desc: t('حوّل المبلغ لحساب المتجر البنكي وارفع صورة الإيصال لاعتماد الطلب', 'Transfer to our bank account and upload the receipt for verification'),
        },
        {
            value: 'cod',
            badge: t('نقدي', 'COD'),
            title: t('الدفع عند الاستلام', 'Cash on Delivery'),
            desc: t('ادفع نقداً أو بالبطاقة عند استلام طلبك', 'Pay by cash or card when your order arrives'),
        },
    ];

    const paymentOptions = allPaymentOptions.filter((opt) => availablePaymentMethods.includes(opt.value));
    const defaultPaymentMethod = paymentOptions[0]?.value || 'cod';

    const { data, setData, post, processing, errors } = useForm({
        address_id: defaultAddress?.id || '',
        recipient_name: auth?.user?.name || '',
        phone: auth?.user?.phone || '',
        city: '',
        district: '',
        street: '',
        building: '',
        postal_code: '',
        save_address: true,
        payment_method: defaultPaymentMethod,
        customer_notes: '',
        bank_sender_name: auth?.user?.name || '',
        bank_name: '',
        bank_reference_number: '',
        bank_transfer_amount: cart?.total || '',
        bank_receipt_file: null,
        bank_notes: '',
    });

    const useNewAddress = !data.address_id;

    const submit = (e) => {
        e.preventDefault();
        post(route('checkout.store'), { forceFormData: true });
    };

    return (
        <StorefrontLayout>
            <Head title={t('إتمام الطلب', 'Checkout')} />
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <h1 className="text-2xl font-bold mb-6">{t('إتمام الطلب', 'Checkout')}</h1>

                <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-8 space-y-6">
                        {/* Shipping Address */}
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-5">
                            <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                                <MapPin className="h-5 w-5 text-[var(--color-primary)]" />
                                <h2 className="text-base font-bold">{t('عنوان التوصيل', 'Shipping Address')}</h2>
                            </div>

                            {addresses.length > 0 && (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {addresses.map((addr) => {
                                        const selected = String(data.address_id) === String(addr.id);
                                        return (
                                            <button
                                                key={addr.id}
                                                type="button"
                                                onClick={() => setData('address_id', addr.id)}
                                                className={`rounded-xl border p-4 text-start transition-colors cursor-pointer ${
                                                    selected
                                                        ? 'border-[var(--color-primary)] bg-[var(--color-bg)]'
                                                        : 'border-[var(--color-border)] hover:border-[var(--color-primary)]'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="font-bold text-sm">{addr.label}</span>
                                                    {selected && <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)]" />}
                                                </div>
                                                <p className="text-xs text-[var(--color-text)]">{addr.recipient_name} — <span dir="ltr">{addr.phone}</span></p>
                                                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                                    {addr.city}{addr.district ? t(`، ${addr.district}`, `, ${addr.district}`) : ''} — {addr.street}
                                                </p>
                                            </button>
                                        );
                                    })}
                                    <button
                                        type="button"
                                        onClick={() => setData('address_id', '')}
                                        className={`rounded-xl border border-dashed p-4 text-center text-xs font-bold cursor-pointer ${
                                            useNewAddress
                                                ? 'border-[var(--color-primary)] text-[var(--color-primary)] bg-[var(--color-bg)]'
                                                : 'border-[var(--color-border)] text-[var(--color-text-muted)]'
                                        }`}
                                    >
                                        {t('+ استخدام عنوان جديد', '+ Use a New Address')}
                                    </button>
                                </div>
                            )}

                            {useNewAddress && (
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
                                    <div>
                                        <label className="block text-xs font-semibold mb-1">{t('اسم المستلم *', 'Recipient Name *')}</label>
                                        <input type="text" required value={data.recipient_name} onChange={(e) => setData('recipient_name', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                        {errors.recipient_name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.recipient_name}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-1">{t('رقم الجوال *', 'Mobile Number *')}</label>
                                        <input type="tel" dir="ltr" required value={data.phone} onChange={(e) => setData('phone', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-start" />
                                        {errors.phone && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.phone}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-1">{t('المدينة *', 'City *')}</label>
                                        <input type="text" required value={data.city} onChange={(e) => setData('city', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                        {errors.city && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.city}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-1">{t('الحي', 'District')}</label>
                                        <input type="text" value={data.district} onChange={(e) => setData('district', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold mb-1">{t('الشارع والعنوان التفصيلي *', 'Street & Detailed Address *')}</label>
                                        <input type="text" required value={data.street} onChange={(e) => setData('street', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm" />
                                        {errors.street && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.street}</p>}
                                    </div>
                                    <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium cursor-pointer">
                                        <input type="checkbox" checked={data.save_address} onChange={(e) => setData('save_address', e.target.checked)} className="accent-[var(--color-primary)]" />
                                        {t('حفظ هذا العنوان في دفتر عناويني للطلبات القادمة', 'Save this address to my address book for future orders')}
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* Payment Method */}
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4">
                            <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                                <CreditCard className="h-5 w-5 text-[var(--color-primary)]" />
                                <h2 className="text-base font-bold">{t('طريقة الدفع', 'Payment Method')}</h2>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {paymentOptions.map((opt) => {
                                    const active = data.payment_method === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setData('payment_method', opt.value)}
                                            className={`rounded-xl border p-4 text-start transition-colors cursor-pointer ${
                                                active
                                                    ? 'border-[var(--color-primary)] bg-[var(--color-bg)]'
                                                    : 'border-[var(--color-border)] hover:border-[var(--color-primary)]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="shrink-0 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-primary)]">
                                                        {opt.badge}
                                                    </span>
                                                    <span className="font-bold text-sm truncate">{opt.title}</span>
                                                </div>
                                                {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />}
                                            </div>
                                            <p className="mt-1 text-xs text-[var(--color-text-muted)]">{opt.desc}</p>
                                        </button>
                                    );
                                })}
                            </div>

                            {data.payment_method === 'bank_transfer' && (
                                <div className="rounded-xl border-2 border-[var(--color-primary)] bg-[var(--color-bg)] p-5 space-y-4">
                                    <div className="border-b border-[var(--color-border)] pb-3 space-y-1">
                                        <p className="text-sm font-extrabold text-[var(--color-primary)]">
                                            {t('بيانات الحساب البنكي للتحويل', 'Store Bank Account Details')}
                                        </p>
                                        {bankTransferInfo.instructions && (
                                            <p className="text-xs text-[var(--color-text-muted)]">{bankTransferInfo.instructions}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 text-xs">
                                        <div>
                                            <span className="text-[var(--color-text-muted)]">{t('اسم البنك:', 'Bank Name:')}</span>{' '}
                                            <strong className="text-[var(--color-text)]">{bankTransferInfo.bank_name || '—'}</strong>
                                        </div>
                                        <div>
                                            <span className="text-[var(--color-text-muted)]">{t('اسم المستفيد:', 'Account Holder:')}</span>{' '}
                                            <strong className="text-[var(--color-text)]">{bankTransferInfo.account_name || '—'}</strong>
                                        </div>
                                        <div className="sm:col-span-2">
                                            <span className="text-[var(--color-text-muted)]">{t('رقم الآيبان (IBAN):', 'IBAN:')}</span>{' '}
                                            <strong className="font-mono text-[var(--color-primary)]" dir="ltr">{bankTransferInfo.iban || '—'}</strong>
                                        </div>
                                        {bankTransferInfo.account_number && (
                                            <div className="sm:col-span-2">
                                                <span className="text-[var(--color-text-muted)]">{t('رقم الحساب:', 'Account #:')}</span>{' '}
                                                <strong className="font-mono" dir="ltr">{bankTransferInfo.account_number}</strong>
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('اسم المحوّل *', 'Sender Full Name *')}</label>
                                            <input type="text" required value={data.bank_sender_name} onChange={(e) => setData('bank_sender_name', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs" />
                                            {errors.bank_sender_name && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.bank_sender_name}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('البنك المحوّل منه', 'Sender Bank')}</label>
                                            <input type="text" value={data.bank_name} onChange={(e) => setData('bank_name', e.target.value)} placeholder={t('مثال: الراجحي / الأهلي', 'e.g. Al Rajhi / SNB')} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('رقم الحوالة / المرجع *', 'Transfer Reference # *')}</label>
                                            <input type="text" required dir="ltr" value={data.bank_reference_number} onChange={(e) => setData('bank_reference_number', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-mono text-start" />
                                            {errors.bank_reference_number && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.bank_reference_number}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold mb-1">{t('المبلغ المحوّل *', 'Transferred Amount *')}</label>
                                            <input type="number" step="0.01" required dir="ltr" value={data.bank_transfer_amount} onChange={(e) => setData('bank_transfer_amount', e.target.value)} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-start" />
                                            {errors.bank_transfer_amount && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.bank_transfer_amount}</p>}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label className="block text-xs font-bold mb-1">{t('صورة أو ملف إيصال الحوالة (JPG / PNG / WebP / PDF) *', 'Transfer Receipt Image or PDF *')}</label>
                                            <input
                                                type="file"
                                                required
                                                accept="image/*,application/pdf"
                                                onChange={(e) => setData('bank_receipt_file', e.target.files?.[0] || null)}
                                                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs"
                                            />
                                            {errors.bank_receipt_file && <p className="mt-1 text-xs text-[var(--color-danger)]">{errors.bank_receipt_file}</p>}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold mb-1">{t('ملاحظات إضافية للطلب (اختياري)', 'Additional Order Notes (Optional)')}</label>
                                <textarea
                                    rows={2}
                                    value={data.customer_notes}
                                    onChange={(e) => setData('customer_notes', e.target.value)}
                                    placeholder={t('أي تعليمات خاصة بالتوصيل...', 'Any special delivery instructions...')}
                                    className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="lg:col-span-4">
                        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4 sticky top-20">
                            <h2 className="text-base font-bold border-b border-[var(--color-border)] pb-3">
                                {t(`ملخص السلة (${cart.items_count})`, `Cart Summary (${cart.items_count})`)}
                            </h2>

                            <div className="divide-y divide-[var(--color-border)] max-h-60 overflow-y-auto">
                                {cart.items.map((item) => (
                                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                                        <div className="min-w-0">
                                            <p className="font-semibold truncate">{item.product?.name}</p>
                                            <p className="text-[var(--color-text-muted)]">
                                                {t(`الكمية: ${item.quantity}`, `Qty: ${item.quantity}`)}
                                            </p>
                                        </div>
                                        <span className="font-bold shrink-0">
                                            <Price amount={(Number(item.unit_price) * item.quantity).toFixed(2)} />
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <dl className="space-y-2 border-t border-[var(--color-border)] pt-3 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-[var(--color-text-muted)]">{t('المجموع الفرعي', 'Subtotal')}</dt>
                                    <dd className="font-semibold"><Price amount={cart.subtotal} /></dd>
                                </div>
                                {cart.discount > 0 && (
                                    <div className="flex justify-between text-[var(--color-success)]">
                                        <dt>{t(`الخصم (${cart.coupon_code})`, `Discount (${cart.coupon_code})`)}</dt>
                                        <dd className="font-semibold">- <Price amount={cart.discount} /></dd>
                                    </div>
                                )}
                                {cart.tax_enabled && (
                                    <div className="flex justify-between">
                                        <dt className="text-[var(--color-text-muted)]">
                                            {cart.tax_included_in_price
                                                ? t(`ضريبة القيمة المضافة (${cart.vat_rate}% مشمولة)`, `VAT (${cart.vat_rate}% included)`)
                                                : t(`الضريبة (${cart.vat_rate}%)`, `VAT (${cart.vat_rate}%)`)}
                                        </dt>
                                        <dd className="font-semibold"><Price amount={cart.tax_amount} /></dd>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <dt className="text-[var(--color-text-muted)]">{t('الشحن', 'Shipping')}</dt>
                                    <dd className="font-semibold">
                                        {cart.shipping_cost === 0 ? t('مجاني', 'Free') : <Price amount={cart.shipping_cost} />}
                                    </dd>
                                </div>
                                <div className="flex justify-between border-t border-[var(--color-border)] pt-3 text-base font-extrabold">
                                    <dt>{t('الإجمالي النهائي', 'Total')}</dt>
                                    <dd className="text-[var(--color-primary)]"><Price amount={cart.total} /></dd>
                                </div>
                            </dl>

                            <Button type="submit" loading={processing} className="w-full py-3">
                                <Truck className="h-4 w-4" />
                                {t('تأكيد وإرسال الطلب', 'Place Order')}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </StorefrontLayout>
    );
}
