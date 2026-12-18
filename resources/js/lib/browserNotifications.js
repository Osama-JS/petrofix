/**
 * Browser Web Notification API + Web Audio API Chime Sound helper.
 */
let sharedAudioCtx = null;

function getAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

// Unlock AudioContext on first user interaction so notification chimes play reliably
if (typeof window !== 'undefined') {
    const unlockAudio = () => {
        getAudioContext();
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
}

/**
 * Plays a distinctive, pleasant multi-tone crystal chime via Web Audio API (zero external audio files).
 */
export function playNotificationSound(category = 'system') {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        // Distinct pleasant notes per category
        const notes =
            category === 'alert'
                ? [880, 659.25, 880] // Crisp attention triad
                : category === 'offer'
                    ? [587.33, 739.99, 880, 1174.66] // Bright celebratory arpeggio
                    : [659.25, 880, 1046.5]; // Warm modern E5 -> A5 -> C6 chime

        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.11);

            gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
            gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.11 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.42);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + idx * 0.11);
            osc.stop(now + idx * 0.11 + 0.45);
        });
    } catch {
        // Ignore autoplay restrictions gracefully
    }
}

export function isBrowserNotificationSupported() {
    return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission() {
    if (!isBrowserNotificationSupported()) return 'unsupported';
    return window.Notification.permission; // 'default' | 'granted' | 'denied'
}

export async function requestBrowserNotificationPermission() {
    if (!isBrowserNotificationSupported()) return 'unsupported';
    if (window.Notification.permission === 'granted') return 'granted';
    if (window.Notification.permission === 'denied') return 'denied';
    try {
        return await window.Notification.requestPermission();
    } catch {
        return window.Notification.permission;
    }
}

export function showBrowserNotification({ title, body, actionUrl = null, dir = 'rtl', lang = 'ar', tag = undefined }) {
    if (!isBrowserNotificationSupported()) return null;
    if (window.Notification.permission !== 'granted') return null;

    try {
        const notif = new window.Notification(title, {
            body,
            dir,
            lang,
            tag,
        });

        notif.onclick = () => {
            window.focus();
            if (actionUrl) {
                window.location.href = actionUrl;
            }
            notif.close();
        };

        return notif;
    } catch {
        return null;
    }
}
