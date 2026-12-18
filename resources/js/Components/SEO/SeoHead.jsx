import { Head, usePage } from '@inertiajs/react';
import { storageUrl } from '@/lib/url';

/**
 * Dynamic client-side SEO Head synchronizer (works seamlessly with server-rendered head-key tags in app.blade.php).
 */
export default function SeoHead({
    title,
    description,
    keywords,
    image,
    type = 'website',
    canonical,
    noIndex = false,
}) {
    const { storeSettings } = usePage().props;
    const storeName = storeSettings?.store_name || 'بتروفكس | Petrofix';
    const fullTitle = title ? `${title} | ${storeName}` : (storeSettings?.seo?.title || storeName);
    const metaDesc = (description || storeSettings?.seo?.description || storeSettings?.store_description || '').slice(0, 160);
    const metaKeywords = keywords || storeSettings?.seo?.keywords || '';
    const resolvedImage = image
        ? (image.startsWith('http') ? image : storageUrl(image))
        : (storeSettings?.seo?.og_image ? storageUrl(storeSettings.seo.og_image) : (storeSettings?.store_logo ? storageUrl(storeSettings.store_logo) : null));
    const resolvedCanonical = canonical || (typeof window !== 'undefined' ? window.location.href.split('#')[0] : null);
    const robots = noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    return (
        <Head title={title || storeName}>
            {metaDesc && <meta head-key="description" name="description" content={metaDesc} />}
            {metaKeywords && <meta head-key="keywords" name="keywords" content={metaKeywords} />}
            <meta head-key="robots" name="robots" content={robots} />
            {resolvedCanonical && <link head-key="canonical" rel="canonical" href={resolvedCanonical} />}
            <meta head-key="og:type" property="og:type" content={type} />
            <meta head-key="og:title" property="og:title" content={fullTitle} />
            {metaDesc && <meta head-key="og:description" property="og:description" content={metaDesc} />}
            {resolvedCanonical && <meta head-key="og:url" property="og:url" content={resolvedCanonical} />}
            {resolvedImage && <meta head-key="og:image" property="og:image" content={resolvedImage} />}
            <meta head-key="twitter:title" name="twitter:title" content={fullTitle} />
            {metaDesc && <meta head-key="twitter:description" name="twitter:description" content={metaDesc} />}
            {resolvedImage && <meta head-key="twitter:image" name="twitter:image" content={resolvedImage} />}
        </Head>
    );
}
