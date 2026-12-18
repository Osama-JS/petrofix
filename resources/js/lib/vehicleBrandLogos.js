import { storageUrl } from '@/lib/url';

export const BRAND_ICON_SLUGS = {
    toyota: 'toyota/EB0A1E',
    hyundai: 'hyundai/002C5F',
    ford: 'ford/003478',
    nissan: 'nissan/C3002F',
    honda: 'honda/CC0000',
    kia: 'kia/05141F',
    chevrolet: 'chevrolet/D1A03E',
    lexus: 'lexus/18181B',
    mazda: 'mazda/18181B',
    mitsubishi: 'mitsubishi/E60012',
    mercedes: 'mercedes/18181B',
    bmw: 'bmw/0066B1',
    audi: 'audi/18181B',
    volkswagen: 'volkswagen/001E50',
    jeep: 'jeep/18181B',
    dodge: 'dodge/D50000',
    gmc: 'gmc/CC0000',
    cadillac: 'cadillac/18181B',
    infiniti: 'infiniti/18181B',
    subaru: 'subaru/013C74',
    suzuki: 'suzuki/E30613',
    peugeot: 'peugeot/18181B',
    renault: 'renault/18181B',
    porsche: 'porsche/B12B28',
    landrover: 'landrover/005A2B',
    volvo: 'volvo/18181B',
    tesla: 'tesla/CC0000',
    mg: 'mg/C8102E',
    changan: 'changan/004C97',
    geely: 'geely/0033A0',
    isuzu: 'isuzu/CC0000',
    genesis: 'genesis/18181B',
    ram: 'ram/18181B',
    chrysler: 'chrysler/18181B',
    lincoln: 'lincoln/18181B',
    jaguar: 'jaguar/18181B',
    mini: 'mini/18181B',
    fiat: 'fiat/94171C',
    alfaromeo: 'alfaromeo/981E32',
    skoda: 'skoda/4BA82E',
    haval: 'greatwall/18181B',
    chery: 'chery/B22222',
    byd: 'byd/C8102E',
};

/**
 * Resolve brand logo URL: prefers uploaded WebP logo in DB, falls back to official brand icon.
 */
export function resolveMakeLogo(make) {
    if (make?.logo) return storageUrl(make.logo);
    const key = String(make?.slug || make?.name_en || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (BRAND_ICON_SLUGS[key]) {
        return `https://cdn.simpleicons.org/${BRAND_ICON_SLUGS[key]}`;
    }
    return null;
}
