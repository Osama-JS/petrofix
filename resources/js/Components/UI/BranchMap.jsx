import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { storageUrl } from '@/lib/url';

const DEFAULT_CENTER = [24.7136, 46.6753]; // Riyadh

const escapeHtml = (str) =>
    String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

export default function BranchMap({
    markers = [],
    pickMode = false,
    pickedPosition = null,
    onPick = null,
    heightClass = 'h-96',
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const layerRef = useRef(null);
    const tileLayerRef = useRef(null);
    const [mapStyle, setMapStyle] = useState('roadmap'); // 'roadmap' | 'hybrid'

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const initialCenter = pickedPosition
            ? [pickedPosition.lat, pickedPosition.lng]
            : markers[0]?.latitude && markers[0]?.longitude
                ? [markers[0].latitude, markers[0].longitude]
                : DEFAULT_CENTER;

        const map = L.map(containerRef.current, {
            zoomControl: true,
            scrollWheelZoom: true,
        }).setView(initialCenter, pickedPosition ? 13 : 6);

        const googleLayer = L.tileLayer(
            'https://mt{s}.google.com/vt/lyrs=m&hl=ar&x={x}&y={y}&z={z}',
            {
                subdomains: ['0', '1', '2', '3'],
                maxZoom: 20,
                attribution: '&copy; Google Maps',
            }
        ).addTo(map);

        tileLayerRef.current = googleLayer;
        layerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        if (pickMode && onPick) {
            map.on('click', (e) => {
                onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
            });
        }

        // Ensure map tiles always calculate container size properly (including inside modals/tabs)
        const timers = [
            setTimeout(() => map.invalidateSize(), 100),
            setTimeout(() => map.invalidateSize(), 400),
        ];

        let resizeObserver = null;
        if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
            resizeObserver = new ResizeObserver(() => {
                map.invalidateSize();
            });
            resizeObserver.observe(containerRef.current);
        }

        return () => {
            timers.forEach(clearTimeout);
            if (resizeObserver) resizeObserver.disconnect();
            map.remove();
            mapRef.current = null;
            tileLayerRef.current = null;
        };
    }, []);

    // Switch between Google Roadmap and Google Satellite Hybrid
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (tileLayerRef.current) {
            map.removeLayer(tileLayerRef.current);
        }

        const lyrs = mapStyle === 'hybrid' ? 'y' : 'm';
        tileLayerRef.current = L.tileLayer(
            `https://mt{s}.google.com/vt/lyrs=${lyrs}&hl=ar&x={x}&y={y}&z={z}`,
            {
                subdomains: ['0', '1', '2', '3'],
                maxZoom: 20,
                attribution: '&copy; Google Maps',
            }
        ).addTo(map);
    }, [mapStyle]);

    // Render Markers (Custom Photo + Name Pins on Storefront, Clean Pin in Pick Mode)
    useEffect(() => {
        const map = mapRef.current;
        const layer = layerRef.current;
        if (!map || !layer) return;

        layer.clearLayers();

        if (pickMode) {
            if (pickedPosition?.lat && pickedPosition?.lng) {
                const pickIcon = L.divIcon({
                    className: 'store-map-pin',
                    html: '<div style="width:22px;height:22px;border-radius:9999px;background:var(--color-primary);border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.4);"></div>',
                    iconSize: [22, 22],
                    iconAnchor: [11, 11],
                });
                L.marker([pickedPosition.lat, pickedPosition.lng], { icon: pickIcon }).addTo(layer);
                map.setView([pickedPosition.lat, pickedPosition.lng], Math.max(map.getZoom(), 13));
            }
            return;
        }

        const validMarkers = markers.filter((m) => m.latitude && m.longitude);

        validMarkers.forEach((b) => {
            const imgUrl = b.image ? storageUrl(b.image) : null;
            const safeName = escapeHtml(b.name);
            const safeCity = escapeHtml(b.city);
            const safeAddress = escapeHtml(b.address);
            const safePhone = escapeHtml(b.phone);
            const safeHours = escapeHtml(b.working_hours || '');
            const gmapsHref = b.google_maps_url || `https://www.google.com/maps/search/?api=1&query=${b.latitude},${b.longitude}`;

            // Rich Custom Marker showing Branch Photo + Branch Name directly on the Google Map
            const avatarHtml = imgUrl
                ? `<img src="${escapeHtml(imgUrl)}" alt="${safeName}" style="width:36px;height:36px;border-radius:9999px;object-fit:cover;border:2px solid #ffffff;flex-shrink:0;background:#ffffff;" />`
                : `<span style="width:30px;height:30px;border-radius:9999px;background:var(--color-primary);color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;border:2px solid #ffffff;flex-shrink:0;">P</span>`;

            const branchIcon = L.divIcon({
                className: 'petrofix-branch-marker',
                html: `
                    <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:auto;">
                        <div style="display:flex;align-items:center;gap:6px;background:#18181B;color:#FFFFFF;padding:4px 10px 4px 4px;border-radius:9999px;border:2px solid var(--color-primary);box-shadow:0 6px 16px rgba(0,0,0,0.35);white-space:nowrap;font-family:'Tajawal',sans-serif;direction:rtl;">
                            ${avatarHtml}
                            <span style="font-size:11px;font-weight:800;max-width:140px;overflow:hidden;text-overflow:ellipsis;">${safeName}</span>
                        </div>
                        <div style="width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:9px solid var(--color-primary);margin-top:-1px;"></div>
                    </div>
                `,
                iconSize: [0, 0],
                iconAnchor: [0, 0],
                popupAnchor: [0, -52],
            });

            const popupImgHtml = imgUrl
                ? `<img src="${escapeHtml(imgUrl)}" alt="${safeName}" style="width:100%;height:115px;object-fit:cover;border-radius:8px;margin-bottom:8px;display:block;" />`
                : '';

            const m = L.marker([Number(b.latitude), Number(b.longitude)], { icon: branchIcon }).addTo(layer);
            m.bindPopup(
                `<div style="font-family:'Tajawal',sans-serif;direction:rtl;text-align:right;width:230px;">
                    ${popupImgHtml}
                    <div style="font-weight:800;font-size:13px;color:#111827;margin-bottom:2px;">${safeName}</div>
                    <div style="font-size:11px;color:#64748B;margin-bottom:4px;">${safeCity} — ${safeAddress}</div>
                    ${safeHours ? `<div style="font-size:11px;color:#475569;margin-bottom:4px;">🕒 ${safeHours}</div>` : ''}
                    <div style="font-size:12px;font-weight:700;color:#111827;direction:ltr;text-align:right;margin-bottom:8px;">${safePhone}</div>
                    <a href="${escapeHtml(gmapsHref)}" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;background:var(--color-primary);color:#ffffff;padding:6px 10px;border-radius:8px;font-size:11px;font-weight:800;text-decoration:none;">
                        الاتجاهات عبر خرائط جوجل ↗
                    </a>
                </div>`,
                { maxWidth: 260 }
            );
        });

        if (validMarkers.length > 1) {
            const bounds = L.latLngBounds(validMarkers.map((b) => [Number(b.latitude), Number(b.longitude)]));
            map.fitBounds(bounds, { padding: [65, 65] });
        } else if (validMarkers.length === 1) {
            map.setView([Number(validMarkers[0].latitude), Number(validMarkers[0].longitude)], 14);
        }

        setTimeout(() => map.invalidateSize(), 150);
    }, [markers, pickMode, pickedPosition]);

    return (
        <div className="relative w-full">
            {/* Solid Google Map Layer Switcher (Map / Satellite) */}
            <div className="absolute top-3 end-3 z-[400] flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-md">
                <button
                    type="button"
                    onClick={() => setMapStyle('roadmap')}
                    className={`rounded-lg px-3 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                        mapStyle === 'roadmap'
                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                            : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                    }`}
                >
                    خريطة جوجل
                </button>
                <button
                    type="button"
                    onClick={() => setMapStyle('hybrid')}
                    className={`rounded-lg px-3 py-1 text-[11px] font-extrabold transition-colors cursor-pointer ${
                        mapStyle === 'hybrid'
                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                            : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                    }`}
                >
                    قمر صناعي
                </button>
            </div>

            <div
                ref={containerRef}
                style={{ minHeight: pickMode ? '224px' : '400px' }}
                className={`w-full ${heightClass} rounded-2xl border border-[var(--color-border)] overflow-hidden z-10 bg-[var(--color-bg)]`}
            />
        </div>
    );
}
