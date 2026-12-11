const pointAirQualityCache = new Map();
const CACHE_TTL_MS = 900_000;

export function getPointAirQualityCacheKey(lat, lng) {
    return `${Number(lat).toFixed(2)},${Number(lng).toFixed(2)}`;
}

export async function fetchPointAirQuality(lat, lng, signal = undefined, force = false) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
        throw new Error('Koordinat GPS tidak valid untuk memuat kualitas udara.');
    }

    const key = getPointAirQualityCacheKey(numLat, numLng);
    const cached = pointAirQualityCache.get(key);
    if (!force && cached && Date.now() - cached.ts < CACHE_TTL_MS) {
        return cached.data;
    }

    const params = new URLSearchParams({
        lat: numLat.toFixed(4),
        lng: numLng.toFixed(4),
    });

    const res = await fetch(`/api/air-quality/point?${params.toString()}`, {
        signal,
        headers: { Accept: 'application/json' },
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.available || !json?.latest) {
        throw new Error(json?.meta?.error || 'Data kualitas udara di lokasi Anda sementara tidak tersedia.');
    }

    pointAirQualityCache.set(key, { data: json, ts: Date.now() });
    return json;
}
