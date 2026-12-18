/**
 * Subtle scattered automotive & motor-oil vector motifs for the Home page background.
 * Solid-stroke / solid-fill SVGs only, pointer-events-none, low opacity for Light & Dark modes.
 */
export default function AutomotiveBackgroundShapes() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
        >
            {/* 1. Precision Engine Gear (Top End) */}
            <svg
                viewBox="0 0 200 200"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                className="absolute top-12 -end-16 h-64 w-64 text-[var(--color-primary)] opacity-[0.06]"
            >
                <circle cx="100" cy="100" r="34" />
                <circle cx="100" cy="100" r="58" strokeDasharray="10 8" />
                <path d="M90 16h20l5 22a66 66 0 0 1 17 7l19-12 14 14-12 19a66 66 0 0 1 7 17l22 5v20l-22 5a66 66 0 0 1-7 17l12 19-14 14-19-12a66 66 0 0 1-17 7l-5 22H90l-5-22a66 66 0 0 1-17-7l-19 12-14-14 12-19a66 66 0 0 1-7-17l-22-5V90l22-5a66 66 0 0 1 7-17L35 49l14-14 19 12a66 66 0 0 1 17-7l5-22Z" />
            </svg>

            {/* 2. Golden Oil Droplet + Synthetic Molecular Hexagons (Upper Start) */}
            <svg
                viewBox="0 0 220 220"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="absolute top-[420px] -start-12 h-60 w-60 text-[var(--color-accent)] opacity-[0.07]"
            >
                <path d="M110 24C110 24 62 88 62 128a48 48 0 0 0 96 0c0-40-48-104-48-104Z" />
                <path d="M88 134a22 22 0 0 0 22 22" strokeLinecap="round" />
                <polygon points="175,45 198,58 198,84 175,97 152,84 152,58" />
                <polygon points="40,160 58,170 58,190 40,200 22,190 22,170" />
            </svg>

            {/* 3. Classic Automotive Oil Can Silhouette (Mid End) */}
            <svg
                viewBox="0 0 240 160"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute top-[980px] -end-10 h-52 w-72 text-[var(--color-text)] opacity-[0.05] -rotate-6"
            >
                <path d="M48 76h104l28-24 26 8-48 56H48V76Z" />
                <path d="M48 82H28a12 12 0 0 0-12 12v14a12 12 0 0 0 12 12h20" />
                <path d="M84 76V58h36v18" />
                <path d="M92 58h20" />
                <path d="M214 78c0 12-9 22-9 22s-9-10-9-22a9 9 0 0 1 18 0Z" />
            </svg>

            {/* 4. Engine Piston & Connecting Rod (Mid Start) */}
            <svg
                viewBox="0 0 180 240"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute top-[1620px] -start-10 h-64 w-52 text-[var(--color-primary)] opacity-[0.06] rotate-12"
            >
                <rect x="44" y="24" width="92" height="68" rx="10" />
                <line x1="44" y1="42" x2="136" y2="42" />
                <line x1="44" y1="54" x2="136" y2="54" />
                <circle cx="90" cy="74" r="10" />
                <path d="M80 84L74 176h32L100 84" />
                <circle cx="90" cy="196" r="24" />
                <circle cx="90" cy="196" r="12" />
            </svg>

            {/* 5. Automotive Tachometer / RPM Gauge Dial (Lower End) */}
            <svg
                viewBox="0 0 220 220"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="absolute top-[2280px] -end-14 h-64 w-64 text-[var(--color-accent)] opacity-[0.06]"
            >
                <path d="M36 164a86 86 0 1 1 148 0" />
                <path d="M54 152a68 68 0 1 1 112 0" strokeDasharray="6 10" />
                <circle cx="110" cy="126" r="10" />
                <line x1="110" y1="126" x2="160" y2="82" strokeWidth="5" />
                <line x1="60" y1="176" x2="160" y2="176" />
            </svg>

            {/* 6. Dual Interlocking Gears + Oil Drop (Bottom Start) */}
            <svg
                viewBox="0 0 240 200"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="absolute bottom-28 -start-14 h-56 w-64 text-[var(--color-text)] opacity-[0.05]"
            >
                <circle cx="78" cy="112" r="46" strokeDasharray="12 8" />
                <circle cx="78" cy="112" r="20" />
                <circle cx="164" cy="68" r="32" strokeDasharray="9 7" />
                <circle cx="164" cy="68" r="13" />
                <path d="M174 128c0 16-14 30-14 30s-14-14-14-30a14 14 0 0 1 28 0Z" />
            </svg>
        </div>
    );
}
