import { useEffect, useState } from 'react';

export const THEME_STORAGE_KEY = 'store_s_theme_mode';
const THEME_EVENT = 'store-s-theme-change';

export const THEME_VAR_MAP = {
    primary: '--color-primary',
    primary_hover: '--color-primary-hover',
    primary_foreground: '--color-primary-foreground',
    secondary: '--color-secondary',
    secondary_foreground: '--color-secondary-foreground',
    accent: '--color-accent',
    bg: '--color-bg',
    surface: '--color-surface',
    border: '--color-border',
    text: '--color-text',
    text_muted: '--color-text-muted',
    success: '--color-success',
    warning: '--color-warning',
    danger: '--color-danger',
};

export const DARK_SURFACE_OVERRIDES = {
    '--color-bg': '#0B1120',
    '--color-surface': '#111827',
    '--color-border': '#1F2937',
    '--color-text': '#F1F5F9',
    '--color-text-muted': '#94A3B8',
    '--color-secondary': '#0F172A',
    '--color-secondary-foreground': '#F8FAFC',
};

let latestStoreTheme = {};

export function getStoredThemeMode() {
    if (typeof window === 'undefined') return 'light';
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'dark' || stored === 'light') return stored;
    } catch {
        // Ignore storage errors in restricted contexts
    }
    return 'light';
}

export function applyStoreThemeVariables(storeTheme = null, modeOverride = null) {
    if (typeof document === 'undefined') return;
    if (storeTheme && typeof storeTheme === 'object') {
        latestStoreTheme = { ...latestStoreTheme, ...storeTheme };
    }

    const mode = modeOverride || getStoredThemeMode();
    const root = document.documentElement;

    root.setAttribute('data-theme', mode);
    root.classList.toggle('dark', mode === 'dark');
    root.style.colorScheme = mode === 'dark' ? 'dark' : 'light';

    // First apply admin-configured theme colors
    Object.entries(THEME_VAR_MAP).forEach(([key, cssVar]) => {
        if (latestStoreTheme[key]) {
            root.style.setProperty(cssVar, latestStoreTheme[key]);
        }
    });

    // When dark mode is active, override surface/bg/border/text tokens while keeping brand primary/accent intact
    if (mode === 'dark') {
        Object.entries(DARK_SURFACE_OVERRIDES).forEach(([cssVar, val]) => {
            root.style.setProperty(cssVar, val);
        });
    }
}

export function setThemeMode(nextMode) {
    const mode = nextMode === 'dark' ? 'dark' : 'light';
    if (typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, mode);
        } catch {
            // Ignore storage errors
        }
        applyStoreThemeVariables(null, mode);
        window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { mode } }));
    }
}

export function toggleThemeMode() {
    const current = getStoredThemeMode();
    setThemeMode(current === 'dark' ? 'light' : 'dark');
}

export function useThemeMode() {
    const [mode, setMode] = useState(() => getStoredThemeMode());

    useEffect(() => {
        const sync = (e) => {
            const next = e?.detail?.mode || getStoredThemeMode();
            setMode(next);
        };
        const onStorage = (e) => {
            if (e.key === THEME_STORAGE_KEY) {
                const next = getStoredThemeMode();
                applyStoreThemeVariables(null, next);
                setMode(next);
            }
        };

        window.addEventListener(THEME_EVENT, sync);
        window.addEventListener('storage', onStorage);
        return () => {
            window.removeEventListener(THEME_EVENT, sync);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    return {
        mode,
        isDark: mode === 'dark',
        setTheme: setThemeMode,
        toggleTheme: toggleThemeMode,
    };
}
