import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

let echoInstance = null;

/**
 * Lazily initialize Laravel Echo (Reverb) only when a real-time feature
 * (such as OrderChatWindow) actually subscribes to a channel.
 * Prevents unnecessary WebSocket connection attempts on public storefront pages.
 */
export function getEcho() {
    if (typeof window === 'undefined') return null;
    if (echoInstance) return echoInstance;

    const appKey = import.meta.env.VITE_REVERB_APP_KEY;
    if (!appKey) return null;

    window.Pusher = Pusher;

    const base = typeof window.route === 'function'
        ? window.route('home').replace(/\/+$/, '')
        : '';

    echoInstance = new Echo({
        broadcaster: 'reverb',
        key: appKey,
        wsHost: import.meta.env.VITE_REVERB_HOST ?? window.location.hostname,
        wsPort: import.meta.env.VITE_REVERB_PORT ?? 8080,
        wssPort: import.meta.env.VITE_REVERB_PORT ?? 443,
        forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
        enabledTransports: ['ws', 'wss'],
        authEndpoint: `${base}/broadcasting/auth`,
    });

    window.Echo = echoInstance;
    return echoInstance;
}
