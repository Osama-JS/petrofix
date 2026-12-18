export function storageUrl(path) {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const base = typeof window !== 'undefined' && typeof window.route === 'function'
        ? window.route('home').replace(/\/+$/, '')
        : '';
    return `${base}/storage/${path.replace(/^\/+/, '')}`;
}

export function assetUrl(path) {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const base = typeof window !== 'undefined' && typeof window.route === 'function'
        ? window.route('home').replace(/\/+$/, '')
        : '';
    return `${base}/${path.replace(/^\/+/, '')}`;
}
