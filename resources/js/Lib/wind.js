const pointWindCache = new Map();
let indonesiaGridCache = null;

/**
 * 7 Tingkatan Warna Kecepatan / Hembusan Angin (km/jam) yang dikalibrasi untuk angin tropis Indonesia:
 * Sumber tunggal untuk warna garis animasi streamline, heatmap latar, lencana kota, dan legenda.
 */
export const WIND_SPEED_BUCKETS = [
    {
        maxKmh: 8,
        label: 'Tenang',
        darkStroke: '#60A5FA',
        lightStroke: '#2563EB',
        lineWidth: 1.5,
        badgeBg: '#93C5FD',
        badgeText: '#111820',
        rgb: [78, 126, 208],
    },
    {
        maxKmh: 15,
        label: 'Pelan',
        darkStroke: '#22D3EE',
        lightStroke: '#0891B2',
        lineWidth: 1.65,
        badgeBg: '#67E8F9',
        badgeText: '#111820',
        rgb: [34, 211, 238],
    },
    {
        maxKmh: 24,
        label: 'Sedang',
        darkStroke: '#34D399',
        lightStroke: '#059669',
        lineWidth: 1.8,
        badgeBg: '#6EE7B7',
        badgeText: '#111820',
        rgb: [52, 211, 153],
    },
    {
        maxKmh: 35,
        label: 'Cukup Kencang',
        darkStroke: '#BEF264',
        lightStroke: '#65A30D',
        lineWidth: 1.95,
        badgeBg: '#D9F99D',
        badgeText: '#111820',
        rgb: [190, 242, 100],
    },
    {
        maxKmh: 48,
        label: 'Kencang',
        darkStroke: '#FACC15',
        lightStroke: '#CA8A04',
        lineWidth: 2.1,
        badgeBg: '#FDE047',
        badgeText: '#111820',
        rgb: [250, 204, 21],
    },
    {
        maxKmh: 60,
        label: 'Sangat Kencang',
        darkStroke: '#FB923C',
        lightStroke: '#EA580C',
        lineWidth: 2.25,
        badgeBg: '#FDBA74',
        badgeText: '#111820',
        rgb: [251, 146, 60],
    },
    {
        maxKmh: Infinity,
        label: 'Ekstrem',
        darkStroke: '#F87171',
        lightStroke: '#DC2626',
        lineWidth: 2.45,
        badgeBg: '#FCA5A5',
        badgeText: '#111820',
        rgb: [239, 68, 68],
    },
];

export const WIND_GRADIENT_CSS =
    'linear-gradient(90deg, #4E7ED0 0%, #22D3EE 17%, #34D399 34%, #BEF264 52%, #FACC15 69%, #FB923C 85%, #EF4444 100%)';

/**
 * Titik warna heatmap & skala legenda angin (km/jam) selaras dengan WIND_SPEED_BUCKETS.
 */
export const ZOOM_EARTH_COLOR_STOPS = [
    { kmh: 0, r: 78, g: 126, b: 208 },   // Biru Tenang
    { kmh: 8, r: 34, g: 211, b: 238 },   // Sian Pelan
    { kmh: 15, r: 52, g: 211, b: 153 },  // Hijau Zamrud Sedang
    { kmh: 24, r: 190, g: 242, b: 100 }, // Limau Cukup Kencang
    { kmh: 35, r: 250, g: 204, b: 21 },  // Kuning Emas Kencang
    { kmh: 48, r: 251, g: 146, b: 60 },  // Oranye Sangat Kencang
    { kmh: 60, r: 239, g: 68, b: 68 },   // Merah Ekstrem
    { kmh: 85, r: 192, g: 38, b: 211 },  // Magenta Badai
];

export function getWindSpeedBucketIndex(speedKmh) {
    const val = Math.max(0, Number(speedKmh) || 0);
    for (let i = 0; i < WIND_SPEED_BUCKETS.length; i++) {
        if (val < WIND_SPEED_BUCKETS[i].maxKmh) {
            return i;
        }
    }
    return WIND_SPEED_BUCKETS.length - 1;
}

export function getWindSpeedBucket(speedKmh) {
    return WIND_SPEED_BUCKETS[getWindSpeedBucketIndex(speedKmh)];
}

/**
 * 18 Kota Utama Nusantara yang tersebar merata untuk menampilkan badge angka kecepatan & arah angin
 * di atas peta seperti fitur "Values" pada Zoom Earth (tanpa saling bertumpukan).
 */
export const INDONESIA_WIND_CITIES = [
    { slug: 'banda-aceh', name: 'Banda Aceh', lat: 5.5483, lng: 95.3238 },
    { slug: 'medan', name: 'Medan', lat: 3.5952, lng: 98.6722 },
    { slug: 'padang', name: 'Padang', lat: -0.9471, lng: 100.4172 },
    { slug: 'pekanbaru', name: 'Pekanbaru', lat: 0.5071, lng: 101.4478 },
    { slug: 'palembang', name: 'Palembang', lat: -2.9761, lng: 104.7754 },
    { slug: 'jakarta', name: 'Jakarta', lat: -6.2088, lng: 106.8456 },
    { slug: 'surabaya', name: 'Surabaya', lat: -7.2575, lng: 112.7521 },
    { slug: 'denpasar', name: 'Denpasar', lat: -8.6705, lng: 115.2126 },
    { slug: 'kupang', name: 'Kupang', lat: -10.1772, lng: 123.6070 },
    { slug: 'pontianak', name: 'Pontianak', lat: -0.0263, lng: 109.3425 },
    { slug: 'palangka-raya', name: 'Palangka Raya', lat: -2.2136, lng: 113.9108 },
    { slug: 'banjarmasin', name: 'Banjarmasin', lat: -3.3186, lng: 114.5944 },
    { slug: 'samarinda', name: 'Samarinda', lat: -0.5022, lng: 117.1536 },
    { slug: 'makassar', name: 'Makassar', lat: -5.1477, lng: 119.4327 },
    { slug: 'manado', name: 'Manado', lat: 1.4748, lng: 124.8421 },
    { slug: 'ambon', name: 'Ambon', lat: -3.6954, lng: 128.1814 },
    { slug: 'sorong', name: 'Sorong', lat: -0.8762, lng: 131.2558 },
    { slug: 'jayapura', name: 'Jayapura', lat: -2.5337, lng: 140.7181 },
];

export const WIND_UNITS = [
    { key: 'kmh', label: 'km/jam', short: 'km/j', ticksKmh: [0, 8, 15, 24, 35, 48, 60] },
    { key: 'ms', label: 'm/s', short: 'm/s', ticksKmh: [0, 8, 15, 24, 35, 48, 60] },
    { key: 'kt', label: 'knots', short: 'kt', ticksKmh: [0, 8, 15, 24, 35, 48, 60] },
    { key: 'bft', label: 'Bft', short: 'Bft', ticksKmh: [0, 8, 15, 24, 35, 48, 60] },
];

export function convertWindSpeedFromMs(speedMs, unitKey = 'kmh') {
    const ms = Math.max(0, Number(speedMs) || 0);
    const kmh = ms * 3.6;

    if (unitKey === 'ms') {
        return { value: ms, formatted: ms.toFixed(1), intFormatted: String(Math.round(ms)), unitLabel: 'm/s' };
    }
    if (unitKey === 'kt') {
        const kt = ms * 1.94384;
        return { value: kt, formatted: kt.toFixed(1), intFormatted: String(Math.round(kt)), unitLabel: 'knots' };
    }
    if (unitKey === 'bft') {
        const thresholds = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
        let bft = 0;
        for (let i = 0; i < thresholds.length; i++) {
            if (kmh >= thresholds[i]) bft = i + 1;
        }
        return { value: bft, formatted: String(bft), intFormatted: String(bft), unitLabel: 'Bft' };
    }

    return { value: kmh, formatted: kmh.toFixed(1), intFormatted: String(Math.round(kmh)), unitLabel: 'km/jam' };
}

/**
 * Interpolasi RGB kontinu untuk heatmap kanvas berdasarkan kecepatan (km/jam) mengikuti palet Zoom Earth.
 */
export function sampleZoomEarthRgb(speedKmh) {
    const val = Math.max(0, Number(speedKmh) || 0);
    const stops = ZOOM_EARTH_COLOR_STOPS;

    if (val <= stops[0].kmh) {
        return [stops[0].r, stops[0].g, stops[0].b];
    }

    for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        if (val <= b.kmh) {
            const t = (val - a.kmh) / Math.max(1, b.kmh - a.kmh);
            return [
                Math.round(a.r + (b.r - a.r) * t),
                Math.round(a.g + (b.g - a.g) * t),
                Math.round(a.b + (b.b - a.b) * t),
            ];
        }
    }

    const last = stops[stops.length - 1];
    return [last.r, last.g, last.b];
}

/**
 * Warna kapsul angka kota ("Values" badge) berkontras tinggi WCAG AA (#111820 di atas warna kecepatan angin).
 */
export function getCityBadgeColors(speedKmh) {
    const bucket = getWindSpeedBucket(speedKmh);
    return { bg: bucket.badgeBg, text: bucket.badgeText };
}

const COMPASS_FULL = [
    { label: 'Utara', short: 'U' },
    { label: 'Timur Laut', short: 'TL' },
    { label: 'Timur', short: 'T' },
    { label: 'Tenggara', short: 'TG' },
    { label: 'Selatan', short: 'S' },
    { label: 'Barat Daya', short: 'BD' },
    { label: 'Barat', short: 'B' },
    { label: 'Barat Laut', short: 'BL' },
];

export function degToCompassInfo(deg) {
    const norm = ((Math.round(deg) % 360) + 360) % 360;
    return COMPASS_FULL[Math.round(norm / 45) % 8];
}

export function degToShortCompass(deg) {
    return degToCompassInfo(deg).short;
}

/**
 * Format koordinat desimal ke format derajat-menit (DMS) seperti Zoom Earth (mis. 0° 07' LU, 112° 03' BT).
 */
export function formatDmsCoord(lat, lng) {
    const toDms = (val, posLabel, negLabel) => {
        const abs = Math.abs(Number(val) || 0);
        const deg = Math.floor(abs);
        const min = Math.round((abs - deg) * 60);
        const adjDeg = min === 60 ? deg + 1 : deg;
        const adjMin = min === 60 ? 0 : min;
        const dir = Number(val) >= 0 ? posLabel : negLabel;
        return `${adjDeg}° ${String(adjMin).padStart(2, '0')}′ ${dir}`;
    };

    return `${toDms(lat, 'LU', 'LS')}, ${toDms(lng, 'BT', 'BB')}`;
}

/**
 * Interpolasi bilinear komponen (U, V, Gust) dalam m/s pada koordinat geografis (lat, lng).
 */
export function interpolateWindAtLatLng(grid, lat, lng) {
    if (!grid || !Array.isArray(grid.u) || !Array.isArray(grid.v)) {
        return null;
    }

    const { la1, lo1, dx, dy, nx, ny, u, v, g } = grid;
    const fi = (lng - lo1) / dx;
    const fj = (la1 - lat) / dy;

    if (fi < -0.5 || fi > nx - 0.5 || fj < -0.5 || fj > ny - 0.5) {
        return null;
    }

    const i0 = Math.max(0, Math.min(nx - 2, Math.floor(fi)));
    const j0 = Math.max(0, Math.min(ny - 2, Math.floor(fj)));
    const fx = Math.max(0, Math.min(1, fi - i0));
    const fy = Math.max(0, Math.min(1, fj - j0));

    const idx00 = j0 * nx + i0;
    const idx10 = idx00 + 1;
    const idx01 = idx00 + nx;
    const idx11 = idx01 + 1;

    const u0 = u[idx00] + (u[idx10] - u[idx00]) * fx;
    const u1 = u[idx01] + (u[idx11] - u[idx01]) * fx;
    const uVal = u0 + (u1 - u0) * fy;

    const v0 = v[idx00] + (v[idx10] - v[idx00]) * fx;
    const v1 = v[idx01] + (v[idx11] - v[idx01]) * fx;
    const vVal = v0 + (v1 - v0) * fy;

    const speedMs = Math.hypot(uVal, vVal);
    let gustMs = speedMs * 1.35;
    if (Array.isArray(g) && g.length >= (j0 + 1) * nx + i0 + 2) {
        const g0 = g[idx00] + (g[idx10] - g[idx00]) * fx;
        const g1 = g[idx01] + (g[idx11] - g[idx01]) * fx;
        gustMs = Math.max(speedMs, g0 + (g1 - g0) * fy);
    }

    const fromDeg = ((Math.atan2(-uVal, -vVal) * 180) / Math.PI + 360) % 360;
    const toDeg = (fromDeg + 180) % 360;
    const fromInfo = degToCompassInfo(fromDeg);
    const toInfo = degToCompassInfo(toDeg);

    const speedKmh = speedMs * 3.6;
    const gustKmh = gustMs * 3.6;
    const level = speedKmh >= 29 ? 'strong' : speedKmh >= 12 ? 'moderate' : 'calm';
    const levelLabel = speedKmh >= 29 ? 'Angin Kencang' : speedKmh >= 12 ? 'Angin Sedang' : 'Angin Pelan';

    return {
        u: uVal,
        v: vVal,
        speedMs,
        speedKmh,
        gustMs,
        gustKmh,
        fromDeg,
        toDeg,
        fromShort: fromInfo.short,
        toShort: toInfo.short,
        fromCompass: fromInfo.label,
        toCompass: toInfo.label,
        smoke_drift_label: `Dari ${fromInfo.label} ke ${toInfo.label}`,
        level,
        level_label: levelLabel,
    };
}

export const WIND_LEVEL_STYLES = {
    calm: {
        label: 'Angin Pelan',
        lightBg: '#F1F5F9',
        lightText: '#1E242B',
        lightBorder: '#CBD5E1',
        darkBg: '#334155',
        darkText: '#FFFFFF',
        pinBg: '#1E242B',
        pinText: '#FFFFFF',
    },
    moderate: {
        label: 'Angin Sedang',
        lightBg: '#DBEAFE',
        lightText: '#1E3A8A',
        lightBorder: '#93C5FD',
        darkBg: '#1D4ED8',
        darkText: '#FFFFFF',
        pinBg: '#1D4ED8',
        pinText: '#FFFFFF',
    },
    strong: {
        label: 'Angin Kencang',
        lightBg: '#FFEDD5',
        lightText: '#9A3412',
        lightBorder: '#FDBA74',
        darkBg: '#C2410C',
        darkText: '#FFFFFF',
        pinBg: '#C2410C',
        pinText: '#FFFFFF',
    },
};

export function getWindStyle(level) {
    return WIND_LEVEL_STYLES[level] || WIND_LEVEL_STYLES.calm;
}

export function getPointCacheKey(lat, lng) {
    return `${Number(lat).toFixed(2)},${Number(lng).toFixed(2)}`;
}

export function seedPointWindCache(lat, lng, windData) {
    if (lat == null || lng == null || !windData) return;
    const key = getPointCacheKey(lat, lng);
    pointWindCache.set(key, { data: windData, ts: Date.now() });
}

export async function fetchPointWind(lat, lng, label = '', signal = undefined, force = false) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (Number.isNaN(numLat) || Number.isNaN(numLng)) {
        throw new Error('Koordinat titik tidak valid untuk memuat data angin.');
    }

    const key = getPointCacheKey(numLat, numLng);
    const cached = pointWindCache.get(key);
    if (!force && cached && Date.now() - cached.ts < 600_000) {
        return cached.data;
    }

    const params = new URLSearchParams({
        lat: numLat.toFixed(4),
        lng: numLng.toFixed(4),
    });
    if (label) {
        params.set('label', label);
    }

    const res = await fetch(`/api/wind/point?${params.toString()}`, {
        signal,
        headers: { Accept: 'application/json' },
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.data) {
        throw new Error(json?.meta?.error || 'Data angin untuk titik ini sementara tidak tersedia.');
    }

    pointWindCache.set(key, { data: json.data, ts: Date.now() });
    return json.data;
}

export async function fetchIndonesiaWindGrid(signal = undefined, force = false) {
    if (!force && indonesiaGridCache && Date.now() - indonesiaGridCache.ts < 600_000) {
        return indonesiaGridCache.payload;
    }

    const res = await fetch('/api/wind/indonesia', {
        signal,
        headers: { Accept: 'application/json' },
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.grid || !Array.isArray(json.grid.u)) {
        throw new Error(json?.meta?.error || 'Medan kecepatan angin Indonesia sementara tidak tersedia.');
    }

    const payload = {
        grid: json.grid,
        meta: json.meta || {},
    };
    indonesiaGridCache = { payload, ts: Date.now() };
    return payload;
}
