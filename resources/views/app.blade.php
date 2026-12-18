@php
    $appLocale = app()->getLocale() === 'en' ? 'en' : 'ar';
    $appDir = $appLocale === 'en' ? 'ltr' : 'rtl';
    $storeProps = $page['props']['storeSettings'] ?? [];
    $theme = $storeProps['theme'] ?? [];
    $favicon = $storeProps['store_favicon'] ?? $storeProps['store_logo'] ?? null;
    $seo = app(\App\Services\Seo\SeoService::class)->buildForRequest(request(), $page['props'] ?? []);
@endphp
<!DOCTYPE html>
<html lang="{{ $appLocale }}" dir="{{ $appDir }}">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title inertia>{{ $seo['title'] ?? config('app.name', 'بتروفكس | Petrofix') }}</title>

        {{-- Primary SEO Meta Tags (Server-Rendered for Instant Search Engine Indexing) --}}
        <meta name="description" content="{{ $seo['description'] }}" head-key="description" />
        @if (!empty($seo['keywords']))
            <meta name="keywords" content="{{ $seo['keywords'] }}" head-key="keywords" />
        @endif
        <meta name="robots" content="{{ $seo['robots'] }}" head-key="robots" />
        <meta name="theme-color" content="{{ $theme['primary'] ?? '#AC2424' }}" />
        <link rel="canonical" href="{{ $seo['canonical'] }}" head-key="canonical" />
        @if (!empty($seo['google_verification']))
            <meta name="google-site-verification" content="{{ $seo['google_verification'] }}" />
        @endif
        @if (!empty($seo['bing_verification']))
            <meta name="msvalidate.01" content="{{ $seo['bing_verification'] }}" />
        @endif

        {{-- Open Graph / Facebook / WhatsApp Rich Previews --}}
        <meta property="og:type" content="{{ $seo['og_type'] }}" head-key="og:type" />
        <meta property="og:site_name" content="{{ $seo['site_name'] }}" />
        <meta property="og:locale" content="{{ $seo['locale'] }}" />
        <meta property="og:title" content="{{ $seo['title'] }}" head-key="og:title" />
        <meta property="og:description" content="{{ $seo['description'] }}" head-key="og:description" />
        <meta property="og:url" content="{{ $seo['canonical'] }}" head-key="og:url" />
        @if (!empty($seo['og_image']))
            <meta property="og:image" content="{{ $seo['og_image'] }}" head-key="og:image" />
            <meta property="og:image:alt" content="{{ $seo['title'] }}" />
        @endif

        {{-- Twitter / X Cards --}}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="{{ $seo['title'] }}" head-key="twitter:title" />
        <meta name="twitter:description" content="{{ $seo['description'] }}" head-key="twitter:description" />
        @if (!empty($seo['og_image']))
            <meta name="twitter:image" content="{{ $seo['og_image'] }}" head-key="twitter:image" />
        @endif

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
        <link
            href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Tajawal:wght@300;400;500;700;800&display=swap"
            rel="stylesheet"
        />

        @if ($favicon)
            <link rel="icon" type="image/png" href="{{ asset('storage/' . ltrim($favicon, '/')) }}" />
            <link rel="apple-touch-icon" href="{{ asset('storage/' . ltrim($favicon, '/')) }}" />
        @endif

        {{-- Schema.org JSON-LD Rich Structured Data --}}
        @foreach (($seo['json_ld'] ?? []) as $schema)
            <script type="application/ld+json">{!! json_encode($schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) !!}</script>
        @endforeach

        {{-- Google Analytics 4 (Managed from Admin Settings -> SEO) --}}
        @if (!empty($seo['ga_measurement_id']))
            <script async src="https://www.googletagmanager.com/gtag/js?id={{ urlencode($seo['ga_measurement_id']) }}"></script>
            <script>
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', @json($seo['ga_measurement_id']));
            </script>
        @endif

        {{-- Meta Pixel (Managed from Admin Settings -> SEO) --}}
        @if (!empty($seo['meta_pixel_id']))
            <script>
                !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
                n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
                document,'script','https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', @json($seo['meta_pixel_id']));
                fbq('track', 'PageView');
            </script>
        @endif

        <style>
            :root {
                --color-primary: {{ $theme['primary'] ?? '#AC2424' }};
                --color-primary-hover: {{ $theme['primary_hover'] ?? '#8E1C1C' }};
                --color-primary-foreground: {{ $theme['primary_foreground'] ?? '#FFFFFF' }};
                --color-secondary: {{ $theme['secondary'] ?? '#18181B' }};
                --color-secondary-foreground: {{ $theme['secondary_foreground'] ?? '#FFFFFF' }};
                --color-accent: {{ $theme['accent'] ?? '#DC9C10' }};
                --color-bg: {{ $theme['bg'] ?? '#FAF9F6' }};
                --color-surface: {{ $theme['surface'] ?? '#FFFFFF' }};
                --color-border: {{ $theme['border'] ?? '#E5E7EB' }};
                --color-text: {{ $theme['text'] ?? '#111827' }};
                --color-text-muted: {{ $theme['text_muted'] ?? '#64748B' }};
                --color-success: {{ $theme['success'] ?? '#15803D' }};
                --color-warning: {{ $theme['warning'] ?? '#DC9C10' }};
                --color-danger: {{ $theme['danger'] ?? '#AC2424' }};
            }
        </style>
        <script>
            (function () {
                try {
                    var mode = localStorage.getItem('store_s_theme_mode');
                    if (mode === 'dark') {
                        var r = document.documentElement;
                        r.setAttribute('data-theme', 'dark');
                        r.classList.add('dark');
                        r.style.colorScheme = 'dark';
                        r.style.setProperty('--color-bg', '#0B1120');
                        r.style.setProperty('--color-surface', '#111827');
                        r.style.setProperty('--color-border', '#1F2937');
                        r.style.setProperty('--color-text', '#F1F5F9');
                        r.style.setProperty('--color-text-muted', '#94A3B8');
                        r.style.setProperty('--color-secondary', '#0F172A');
                        r.style.setProperty('--color-secondary-foreground', '#F8FAFC');
                    }
                } catch (e) {}
            })();
        </script>

        @routes
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.jsx'])
        @inertiaHead
    </head>
    <body class="bg-[var(--color-bg)] text-[var(--color-text)] font-sans antialiased">
        @inertia
    </body>
</html>
