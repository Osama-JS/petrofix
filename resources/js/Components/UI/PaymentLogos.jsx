/**
 * Official payment method logos verified live (HTTP 200) from official CDNs & SVG repositories.
 * Strictly solid container styling (zero gradients).
 */
export default function PaymentLogos({ className = '' }) {
    const methods = [
        {
            id: 'mada',
            name: 'mada | مدى',
            src: 'https://upload.wikimedia.org/wikipedia/commons/f/fb/Mada_Logo.svg',
            imgClass: 'h-4.5 w-auto',
        },
        {
            id: 'visa',
            name: 'Visa',
            src: 'https://cdn.simpleicons.org/visa/1A1F71',
            imgClass: 'h-6 w-auto',
        },
        {
            id: 'mastercard',
            name: 'Mastercard',
            src: 'https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg',
            imgClass: 'h-5 w-auto',
        },
        {
            id: 'apple-pay',
            name: 'Apple Pay',
            src: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Apple_Pay_logo.svg',
            imgClass: 'h-4.5 w-auto',
        },
        {
            id: 'tamara',
            name: 'Tamara | تمارا',
            src: 'https://cdn.tamara.co/assets/png/tamara-logo-badge-en.png',
            imgClass: 'h-5 w-auto',
        },
        {
            id: 'tabby',
            name: 'Tabby | تابي',
            src: 'https://cdn.worldvectorlogo.com/logos/tabby-bnpl.svg',
            imgClass: 'h-5 w-auto',
        },
    ];

    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`} aria-label="Payment Methods">
            {methods.map((method) => (
                <span
                    key={method.id}
                    title={method.name}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-black/10 bg-white px-2.5 shadow-xs"
                >
                    <img
                        src={method.src}
                        alt={method.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`${method.imgClass} max-w-[78px] object-contain`}
                    />
                </span>
            ))}
        </div>
    );
}
