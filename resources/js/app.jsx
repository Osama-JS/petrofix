import './bootstrap';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { applyStoreThemeVariables } from './lib/themeMode';
import PageTransitionLoader from './Components/UI/PageTransitionLoader';

const appName = import.meta.env.VITE_APP_NAME || 'Store-S';

function syncDocumentAppearance(pageProps) {
    const locale = pageProps?.locale === 'en' ? 'en' : 'ar';
    const dir = locale === 'en' ? 'ltr' : 'rtl';
    if (document.documentElement.lang !== locale) {
        document.documentElement.lang = locale;
    }
    if (document.documentElement.dir !== dir) {
        document.documentElement.dir = dir;
    }

    applyStoreThemeVariables(pageProps?.storeSettings?.theme || null);
}

router.on('navigate', (event) => {
    syncDocumentAppearance(event.detail?.page?.props);
});

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx')
        ),
    setup({ el, App, props }) {
        syncDocumentAppearance(props.initialPage?.props);
        const root = createRoot(el);
        root.render(
            <>
                <PageTransitionLoader initialProps={props.initialPage?.props} />
                <App {...props} />
            </>
        );
    },
    progress: false,
});
