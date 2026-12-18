export const ORDER_STATUS_META = {
    pending: { label: 'قيد الانتظار', labelEn: 'Pending', variant: 'warning' },
    confirmed: { label: 'مؤكد', labelEn: 'Confirmed', variant: 'primary' },
    processing: { label: 'قيد التجهيز', labelEn: 'Processing', variant: 'primary' },
    out_for_delivery: { label: 'خرج للتوصيل', labelEn: 'Out for Delivery', variant: 'primary' },
    delivered: { label: 'تم التسليم', labelEn: 'Delivered', variant: 'success' },
    cancelled: { label: 'ملغي', labelEn: 'Cancelled', variant: 'danger' },
    returned: { label: 'مسترجع', labelEn: 'Returned', variant: 'neutral' },
};

export const PAYMENT_STATUS_META = {
    pending: { label: 'بانتظار الدفع', labelEn: 'Awaiting Payment', variant: 'warning' },
    authorized: { label: 'مفوّض', labelEn: 'Authorized', variant: 'primary' },
    paid: { label: 'مدفوع', labelEn: 'Paid', variant: 'success' },
    failed: { label: 'فشل الدفع', labelEn: 'Failed', variant: 'danger' },
    refunded: { label: 'مسترد', labelEn: 'Refunded', variant: 'neutral' },
};

export const PAYMENT_METHOD_LABELS = {
    cod: 'الدفع عند الاستلام',
    bank_transfer: 'التحويل البنكي',
    hyperpay: 'هايبر باي (مدى / فيزا / ماستركارد)',
    tamara: 'تمارا (قسّمها على دفعات)',
    tabby: 'تابي (قسّمها على 4 دفعات)',
};

export const PAYMENT_METHOD_LABELS_EN = {
    cod: 'Cash on Delivery',
    bank_transfer: 'Bank Transfer',
    hyperpay: 'HyperPay (Mada / Visa / Mastercard)',
    tamara: 'Tamara (Split in Installments)',
    tabby: 'Tabby (Split in 4 Payments)',
};

export const ORDER_TIMELINE_STEPS = [
    { key: 'pending', label: 'استلام الطلب', labelEn: 'Order Placed' },
    { key: 'confirmed', label: 'تأكيد الطلب', labelEn: 'Confirmed' },
    { key: 'processing', label: 'قيد التجهيز', labelEn: 'Processing' },
    { key: 'out_for_delivery', label: 'خرج للتوصيل', labelEn: 'Out for Delivery' },
    { key: 'delivered', label: 'تم التسليم', labelEn: 'Delivered' },
];

export function getOrderStatusLabel(status, locale = 'ar') {
    const meta = ORDER_STATUS_META[status];
    if (!meta) return status;
    return locale === 'en' ? meta.labelEn : meta.label;
}

export function getPaymentStatusLabel(status, locale = 'ar') {
    const meta = PAYMENT_STATUS_META[status];
    if (!meta) return status;
    return locale === 'en' ? meta.labelEn : meta.label;
}

export function getPaymentMethodLabel(method, locale = 'ar') {
    if (locale === 'en') {
        return PAYMENT_METHOD_LABELS_EN[method] || method;
    }
    return PAYMENT_METHOD_LABELS[method] || method;
}
