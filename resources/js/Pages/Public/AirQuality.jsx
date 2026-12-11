import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Wind,
    Activity,
    ShieldCheck,
    MapPin,
    RotateCcw,
    ChevronRight,
    ExternalLink,
    ShieldAlert,
    HeartPulse,
    Trees,
    Radio,
    Flame,
    Building2,
    SlidersHorizontal,
    HelpCircle,
    AlertTriangle,
    Search,
    Info,
    ArrowUpDown,
    LocateFixed,
    Map as MapIcon,
    Loader2,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { EmptyState } from '@/Components/EmptyState';
import {
    ISPU_LEVELS,
    NO_DATA_STYLE,
    getIspuCategory,
    getIspuCategoryByLabel,
    formatIndonesiaDateTime,
} from '@/Lib/ispu';
import { fetchPointWind, seedPointWindCache } from '@/Lib/wind';
import { fetchPointAirQuality } from '@/Lib/airQuality';
import { WindTelemetryBlock } from '@/Components/WindTelemetryBlock';
import { cn } from '@/Lib/utils';
import ChartJS from 'chart.js/auto';

const GPS_STORAGE_KEY = 'fireaware_aq_gps_v2';

// Hitung jarak permukaan bumi antar dua titik koordinat (km) menggunakan rumus Haversine.
function haversineDistanceKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
}

function formatDistanceKm(km) {
    if (km === null || km === undefined || Number.isNaN(Number(km))) return '-';
    const val = Number(km);
    if (val < 1) {
        return `${Math.max(50, Math.round(val * 1000))} m`;
    }
    if (val < 100) {
        return `${val.toFixed(1).replace('.', ',')} km`;
    }
    return `${Math.round(val).toLocaleString('id-ID')} km`;
}

function findNearestStation(stationsList, userLat, userLng) {
    if (!Array.isArray(stationsList) || stationsList.length === 0) return null;

    const candidates = stationsList
        .map((st) => {
            const lat = Number(st.lat ?? st.latitude);
            const lng = Number(st.lng ?? st.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
                return null;
            }
            return {
                ...st,
                lat,
                lng,
                distanceKm: haversineDistanceKm(userLat, userLng, lat, lng),
            };
        })
        .filter(Boolean)
        .sort((a, b) => a.distanceKm - b.distanceKm);

    if (candidates.length === 0) return null;

    const nearestAny = candidates[0];
    const nearestWithData = candidates.find(
        (st) => st.has_reading || st.ispu !== null || st.pm25 !== null
    );

    // Prioritaskan stasiun aktif yang memiliki data terbaca bila jaraknya masih wajar dari titik terdekat.
    if (nearestWithData && nearestWithData.distanceKm <= nearestAny.distanceKm + 150) {
        return nearestWithData;
    }

    return nearestAny;
}

function readStoredGpsState() {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(GPS_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (
            parsed &&
            typeof parsed.userLat === 'number' &&
            Number.isFinite(parsed.userLat) &&
            typeof parsed.userLng === 'number' &&
            Number.isFinite(parsed.userLng)
        ) {
            return { status: 'located', ...parsed };
        }
    } catch {
        return null;
    }
    return null;
}

/**
 * Pengukur Setengah Lingkaran ISPU (Skala Resmi 0 - 500 Permen LHK No. 14/2020).
 * Lima segmen busur dipetakan proporsional terhadap batas skor ISPU (0-50, 51-100, 101-200, 201-300, 301-500).
 */
function IspuSemiCircularGauge({ ispuValue, categoryLabel }) {
    const numericIspu = ispuValue !== null && ispuValue !== undefined && !Number.isNaN(Number(ispuValue))
        ? Math.max(0, Math.min(500, Number(ispuValue)))
        : null;

    const cat = numericIspu !== null ? getIspuCategory(numericIspu) : NO_DATA_STYLE;

    // Geometri busur setengah lingkaran: pusat (120, 118), radius 90, sudut 180 deg (kiri) -> 0 deg (kanan).
    const cx = 120;
    const cy = 118;
    const r = 90;

    const polarToCartesian = (value) => {
        const ratio = Math.max(0, Math.min(1, value / 500));
        const angleRad = Math.PI * (1 - ratio);
        return {
            x: cx + r * Math.cos(angleRad),
            y: cy - r * Math.sin(angleRad),
        };
    };

    const describeArc = (startVal, endVal) => {
        const start = polarToCartesian(startVal);
        const end = polarToCartesian(endVal);
        return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    };

    const segments = [
        { key: 'good', start: 0, end: 50, color: '#15803D' },
        { key: 'moderate', start: 50, end: 100, color: '#1D4ED8' },
        { key: 'unhealthy', start: 100, end: 200, color: '#EAB308' },
        { key: 'very_unhealthy', start: 200, end: 300, color: '#B91C1C' },
        { key: 'hazardous', start: 300, end: 500, color: '#1E242B' },
    ];

    const indicatorPoint = numericIspu !== null ? polarToCartesian(numericIspu) : null;

    return (
        <div className="relative flex flex-col items-center justify-center py-2">
            <svg
                role="img"
                viewBox="0 0 240 136"
                className="w-60 sm:w-72 h-auto overflow-visible"
                aria-label={
                    numericIspu !== null
                        ? `Skor ISPU ${numericIspu}, kategori ${categoryLabel || cat.label}`
                        : 'Data skor ISPU belum tersedia'
                }
            >
                {/* Latar 5 segmen resmi ISPU */}
                {segments.map((seg) => (
                    <path
                        key={seg.key}
                        d={describeArc(seg.start, seg.end)}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeLinecap="butt"
                        opacity={numericIspu !== null ? 0.25 : 0.16}
                    />
                ))}

                {/* Progres aktif dari 0 hingga nilai ISPU */}
                {numericIspu !== null && numericIspu > 0 && (
                    <path
                        d={describeArc(0, numericIspu)}
                        fill="none"
                        stroke={cat.pinBg}
                        strokeWidth="14"
                        strokeLinecap="round"
                    />
                )}

                {/* Penanda posisi akurat di busur */}
                {indicatorPoint && (
                    <g>
                        <circle
                            cx={indicatorPoint.x}
                            cy={indicatorPoint.y}
                            r="9"
                            fill="#FFFFFF"
                            stroke={cat.pinBg}
                            strokeWidth="4"
                        />
                    </g>
                )}

                {/* Label angka skala akurat di sepanjang busur */}
                <text x="14" y="132" fontSize="10" fontWeight="600" fill="#525866">0</text>
                <text x="48" y="42" fontSize="10" fontWeight="600" fill="#525866">100</text>
                <text x="111" y="20" fontSize="10" fontWeight="600" fill="#525866">250</text>
                <text x="210" y="132" fontSize="10" fontWeight="600" fill="#525866">500</text>
            </svg>

            <div className="absolute top-14 sm:top-16 flex flex-col items-center text-center">
                <span className="text-4xl sm:text-5xl font-extrabold font-display tracking-tight text-[#1E242B]">
                    {numericIspu !== null ? numericIspu : '-'}
                </span>
                <span className="text-xs font-bold text-[#525866] uppercase tracking-wider mt-1">
                    Skor ISPU (0 - 500)
                </span>
            </div>
        </div>
    );
}

export default function AirQuality({
    provinces = [],
    activeProvince = null,
    initialWind = null,
    stations = [],
    mapStations = [],
    activeStation = null,
    stationNotFound = false,
    requestedStationSlug = null,
    latest = null,
    history = { available: false, points: [], window_label: '7 Hari Terakhir', is_archived_window: false, message: null },
    historyStats = null,
    category = null,
    allCategories = [],
    regionalSummary = [],
    isConfigured = false,
    syncHealth = null,
    dataSourceName = 'ISPU Net KLHK',
    dataSourceUrl = 'https://ispu.kemenlh.go.id/app/#/peta',
    lastSyncedAt = null,
}) {
    const [selectedProvSlug, setSelectedProvSlug] = useState(activeProvince?.slug || '');
    const [selectedStationSlug, setSelectedStationSlug] = useState(activeStation?.slug || '');
    const [stationFilterQuery, setStationFilterQuery] = useState('');
    const [isNavigating, setIsNavigating] = useState(false);

    // Status deteksi lokasi GPS pengguna (disimpan di sessionStorage browser, tidak ke database).
    const [gpsState, setGpsState] = useState(() => readStoredGpsState() || { status: 'idle', message: null });
    const [viewMode, setViewMode] = useState(() => {
        if (typeof window === 'undefined') return 'station';
        const params = new URLSearchParams(window.location.search);
        const hasManualQuery = params.has('stasiun') || params.has('provinsi');
        const stored = readStoredGpsState();
        return !hasManualQuery && stored?.status === 'located' ? 'real_location' : 'station';
    });

    const [pointAqData, setPointAqData] = useState(null);
    const [pointAqLoading, setPointAqLoading] = useState(false);
    const [pointAqError, setPointAqError] = useState(null);
    const [pointAqRetry, setPointAqRetry] = useState(0);

    // Filter & sort tabel ringkasan provinsi
    const [summarySearch, setSummarySearch] = useState('');
    const [summaryCategoryFilter, setSummaryCategoryFilter] = useState('all');
    const [summarySort, setSummarySort] = useState('ispu_desc');

    const [stationWind, setStationWind] = useState(initialWind);
    const [stationWindLoading, setStationWindLoading] = useState(false);
    const [stationWindError, setStationWindError] = useState(null);
    const [stationWindRetry, setStationWindRetry] = useState(0);

    const chartRef = useRef(null);
    const chartInstanceRef = useRef(null);
    const analysisSectionRef = useRef(null);
    const realTabRef = useRef(null);
    const stationTabRef = useRef(null);
    const autoGpsTriggeredRef = useRef(false);
    const activeStationSlugRef = useRef(activeStation?.slug || '');

    const isRealLocationView = Boolean(
        viewMode === 'real_location' &&
        gpsState.status === 'located' &&
        gpsState.userLat != null &&
        gpsState.userLng != null
    );

    useEffect(() => {
        activeStationSlugRef.current = activeStation?.slug || '';
        setSelectedProvSlug(activeProvince?.slug || '');
        setSelectedStationSlug(activeStation?.slug || '');
    }, [activeProvince, activeStation]);

    // Muat kualitas udara pada koordinat GPS riil pengguna saat mode lokasi aktif.
    useEffect(() => {
        if (!isRealLocationView) {
            return;
        }

        const controller = new AbortController();
        setPointAqLoading(true);
        setPointAqError(null);

        fetchPointAirQuality(
            gpsState.userLat,
            gpsState.userLng,
            controller.signal,
            pointAqRetry > 0
        )
            .then((data) => {
                setPointAqData(data);
                setPointAqLoading(false);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') return;
                setPointAqData(null);
                setPointAqError(err?.message || 'Data kualitas udara di lokasi Anda sementara tidak tersedia.');
                setPointAqLoading(false);
            });

        return () => controller.abort();
    }, [isRealLocationView, gpsState.userLat, gpsState.userLng, pointAqRetry]);

    // Muat telemetri angin aktual (koordinat GPS riil saat mode lokasi aktif, atau koordinat stasiun terpilih).
    useEffect(() => {
        const useRealWind = isRealLocationView;
        const targetLat = useRealWind ? gpsState.userLat : activeStation?.latitude;
        const targetLng = useRealWind ? gpsState.userLng : activeStation?.longitude;
        const targetLabel = useRealWind ? 'Lokasi GPS Anda' : activeStation?.name;

        if (targetLat == null || targetLng == null) {
            setStationWind(null);
            setStationWindLoading(false);
            setStationWindError(null);
            return;
        }

        if (!useRealWind && initialWind && stationWindRetry === 0) {
            seedPointWindCache(targetLat, targetLng, initialWind);
            setStationWind(initialWind);
            setStationWindLoading(false);
            setStationWindError(null);
            return;
        }

        const controller = new AbortController();
        setStationWindLoading(true);
        setStationWindError(null);

        fetchPointWind(
            targetLat,
            targetLng,
            targetLabel,
            controller.signal,
            stationWindRetry > 0
        )
            .then((data) => {
                setStationWind(data);
                setStationWindLoading(false);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') return;
                setStationWind(null);
                setStationWindError(err?.message || 'Data angin untuk titik ini sementara tidak tersedia.');
                setStationWindLoading(false);
            });

        return () => controller.abort();
    }, [
        isRealLocationView,
        gpsState.userLat,
        gpsState.userLng,
        activeStation?.id,
        activeStation?.latitude,
        activeStation?.longitude,
        activeStation?.name,
        initialWind,
        stationWindRetry,
    ]);

    const filteredStationsDropdown = useMemo(() => {
        const q = stationFilterQuery.trim().toLowerCase();
        if (!q) return stations;
        return stations.filter(
            (s) =>
                s.name.toLowerCase().includes(q) ||
                (s.province?.name || '').toLowerCase().includes(q)
        );
    }, [stations, stationFilterQuery]);

    const navigateAirQuality = useCallback((params, shouldScrollToAnalysis = false, options = {}) => {
        setIsNavigating(true);
        router.get('/kualitas-udara', params, {
            preserveState: true,
            preserveScroll: true,
            replace: Boolean(options.replace),
            onFinish: () => {
                setIsNavigating(false);
                if (shouldScrollToAnalysis && analysisSectionRef.current) {
                    analysisSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            },
        });
    }, []);

    const detectNearestStationByGps = useCallback(({ isAuto = false } = {}) => {
        if (typeof window === 'undefined' || !navigator?.geolocation) {
            setGpsState({
                status: 'unavailable',
                message: 'Browser atau perangkat Anda tidak mendukung deteksi GPS. Silakan pilih provinsi dan stasiun secara manual.',
            });
            return;
        }

        if (window.isSecureContext === false) {
            setGpsState({
                status: 'unavailable',
                message: 'Deteksi lokasi GPS memerlukan koneksi aman (HTTPS) atau localhost. Silakan pilih stasiun secara manual.',
            });
            return;
        }

        setGpsState((prev) => ({
            ...prev,
            status: 'locating',
            message: 'Mendeteksi koordinat lokasi GPS Anda...',
        }));

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                const nearest = findNearestStation(mapStations, latitude, longitude);

                const locatedInfo = {
                    userLat: latitude,
                    userLng: longitude,
                    stationSlug: nearest?.slug || '',
                    stationName: nearest?.name || '',
                    provinceSlug: nearest?.province_slug || '',
                    provinceName: nearest?.province || 'Indonesia',
                    distanceKm: nearest?.distanceKm ?? null,
                    detectedAt: new Date().toISOString(),
                };

                try {
                    window.sessionStorage.setItem(GPS_STORAGE_KEY, JSON.stringify(locatedInfo));
                } catch {
                    // Abaikan bila sessionStorage dibatasi browser privat.
                }

                setGpsState({ status: 'located', ...locatedInfo });
                setViewMode('real_location');
                setPointAqRetry((c) => c + 1);

                if (!isAuto && analysisSectionRef.current) {
                    analysisSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            },
            (err) => {
                let message = 'Lokasi GPS tidak dapat dideteksi saat ini. Menampilkan stasiun bawaan; Anda tetap dapat memilih daerah secara manual.';
                if (err?.code === 1) {
                    message = 'Izin akses lokasi GPS ditolak browser. Menampilkan stasiun bawaan; silakan pilih provinsi dan stasiun secara manual atau aktifkan izin lokasi.';
                } else if (err?.code === 2) {
                    message = 'Sinyal lokasi GPS perangkat sedang tidak tersedia. Silakan pilih provinsi dan stasiun secara manual.';
                } else if (err?.code === 3) {
                    message = 'Permintaan lokasi GPS melebihi batas waktu. Coba deteksi ulang atau pilih stasiun secara manual.';
                }
                setGpsState({
                    status: err?.code === 1 ? 'denied' : 'error',
                    message,
                });
                setViewMode('station');
            },
            {
                enableHighAccuracy: false,
                timeout: 10000,
                maximumAge: 300000,
            }
        );
    }, [mapStations]);

    // Otomatis deteksi lokasi GPS saat membuka /kualitas-udara tanpa parameter provinsi/stasiun di URL.
    useEffect(() => {
        if (autoGpsTriggeredRef.current || typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const hasManualQuery = params.has('stasiun') || params.has('provinsi');
        if (!hasManualQuery) {
            autoGpsTriggeredRef.current = true;
            detectNearestStationByGps({ isAuto: true });
        }
    }, [detectNearestStationByGps]);

    const handleSwitchToRealLocation = () => {
        if (gpsState.status !== 'located' || gpsState.userLat == null || gpsState.userLng == null) {
            detectNearestStationByGps({ isAuto: false });
            return;
        }
        setViewMode('real_location');
        if (analysisSectionRef.current) {
            analysisSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleJumpToDetectedGpsStation = () => {
        if (gpsState.status !== 'located' || !gpsState.stationSlug) {
            detectNearestStationByGps({ isAuto: false });
            return;
        }
        setViewMode('station');
        if (gpsState.stationSlug === activeStationSlugRef.current && !stationNotFound) {
            if (analysisSectionRef.current) {
                analysisSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            return;
        }
        const params = { stasiun: gpsState.stationSlug };
        if (gpsState.provinceSlug) {
            params.provinsi = gpsState.provinceSlug;
            setSelectedProvSlug(gpsState.provinceSlug);
        } else {
            setSelectedProvSlug('');
        }
        setSelectedStationSlug(gpsState.stationSlug);
        setStationFilterQuery('');
        navigateAirQuality(params, true);
    };

    const handleProvinceChange = (e) => {
        const slug = e.target.value;
        setViewMode('station');
        setSelectedProvSlug(slug);
        setSelectedStationSlug('');
        setStationFilterQuery('');
        navigateAirQuality(slug ? { provinsi: slug } : {});
    };

    const handleStationChange = (e) => {
        const slug = e.target.value;
        setViewMode('station');
        setSelectedStationSlug(slug);
        const params = {};
        if (selectedProvSlug) params.provinsi = selectedProvSlug;
        if (slug) params.stasiun = slug;
        navigateAirQuality(params);
    };

    const handleResetFilter = () => {
        setViewMode('station');
        setSelectedProvSlug('');
        setSelectedStationSlug('');
        setStationFilterQuery('');
        navigateAirQuality({});
    };

    const handleSelectProvinceSummary = (row) => {
        if (!row?.province_slug) return;
        setViewMode('station');
        const params = { provinsi: row.province_slug };
        if (row.station_slug) {
            params.stasiun = row.station_slug;
            setSelectedStationSlug(row.station_slug);
        } else {
            setSelectedStationSlug('');
        }
        setSelectedProvSlug(row.province_slug);
        navigateAirQuality(params, true);
    };

    // Filter dan urutkan tabel ringkasan seluruh provinsi Indonesia
    const filteredSummary = useMemo(() => {
        const q = summarySearch.trim().toLowerCase();
        const filtered = regionalSummary.filter((row) => {
            if (q && !row.province_name.toLowerCase().includes(q) && !(row.station_name || '').toLowerCase().includes(q)) {
                return false;
            }
            if (summaryCategoryFilter !== 'all') {
                if (summaryCategoryFilter === 'no_data') {
                    return !row.has_data;
                }
                return row.category_key === summaryCategoryFilter;
            }
            return true;
        });

        return [...filtered].sort((a, b) => {
            if (summarySort === 'name_asc') {
                return a.province_name.localeCompare(b.province_name, 'id');
            }
            if (summarySort === 'ispu_asc') {
                const va = a.ispu ?? Number.POSITIVE_INFINITY;
                const vb = b.ispu ?? Number.POSITIVE_INFINITY;
                return va !== vb ? va - vb : a.province_name.localeCompare(b.province_name, 'id');
            }
            // Default: ispu_desc (waspada tertinggi tampil di atas)
            const va = a.ispu ?? -1;
            const vb = b.ispu ?? -1;
            return vb !== va ? vb - va : a.province_name.localeCompare(b.province_name, 'id');
        });
    }, [regionalSummary, summarySearch, summaryCategoryFilter, summarySort]);

    const displayedLatest = useMemo(
        () => (isRealLocationView ? (pointAqData?.latest ?? null) : latest),
        [isRealLocationView, pointAqData, latest]
    );

    const displayedCategory = useMemo(
        () => (isRealLocationView ? (pointAqData?.category ?? null) : category),
        [isRealLocationView, pointAqData, category]
    );

    const displayedHistory = useMemo(
        () => (isRealLocationView
            ? (pointAqData?.history ?? { available: false, points: [], window_label: '7 Hari Terakhir (Estimasi Model)', is_archived_window: false, message: null })
            : history),
        [isRealLocationView, pointAqData, history]
    );

    const displayedHistoryStats = useMemo(
        () => (isRealLocationView ? (pointAqData?.historyStats ?? null) : historyStats),
        [isRealLocationView, pointAqData, historyStats]
    );

    // Render grafik tren 7 hari (menggunakan skor ISPU dari lokasi GPS riil atau stasiun terpilih)
    useEffect(() => {
        if (!chartRef.current) return;

        if (chartInstanceRef.current) {
            chartInstanceRef.current.destroy();
            chartInstanceRef.current = null;
        }

        if (!displayedHistory?.available || !Array.isArray(displayedHistory.points) || displayedHistory.points.length < 3) {
            return;
        }

        const ctx = chartRef.current.getContext('2d');
        if (!ctx) return;

        const prefersReducedMotion =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const gradient = ctx.createLinearGradient(0, 0, 0, 220);
        gradient.addColorStop(0, 'rgba(185, 63, 20, 0.22)');
        gradient.addColorStop(1, 'rgba(185, 63, 20, 0.0)');

        const labels = displayedHistory.points.map((pt) => {
            if (!pt.t) return '-';
            try {
                const d = new Date(pt.t);
                return d.toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                });
            } catch {
                return '-';
            }
        });

        const useIspuSeries = displayedHistory.points.some((pt) => pt.ispu !== null && pt.ispu !== undefined);
        const dataValues = displayedHistory.points.map((pt) =>
            useIspuSeries ? (pt.ispu ?? 0) : (Number(pt.v) || 0)
        );

        const thresholdPlugin = {
            id: 'ispuThresholds',
            afterDraw(chart) {
                if (!useIspuSeries) return;
                const { ctx: c, chartArea, scales } = chart;
                if (!chartArea || !scales.y) return;
                const yMax = scales.y.max;
                const lines = [
                    { val: 50, color: '#15803D', label: 'Batas Baik (50)' },
                    { val: 100, color: '#1D4ED8', label: 'Batas Sedang (100)' },
                    { val: 200, color: '#B91C1C', label: 'Batas Tidak Sehat (200)' },
                ];
                c.save();
                lines.forEach((line) => {
                    if (line.val > yMax) return;
                    const yPos = scales.y.getPixelForValue(line.val);
                    c.beginPath();
                    c.setLineDash([4, 4]);
                    c.strokeStyle = line.color;
                    c.lineWidth = 1;
                    c.moveTo(chartArea.left, yPos);
                    c.lineTo(chartArea.right, yPos);
                    c.stroke();
                });
                c.restore();
            },
        };

        const newChart = new ChartJS(ctx, {
            type: 'line',
            plugins: [thresholdPlugin],
            data: {
                labels,
                datasets: [
                    {
                        label: useIspuSeries ? 'Skor ISPU' : 'PM2.5 (µg/m³)',
                        data: dataValues,
                        borderColor: '#B93F14',
                        backgroundColor: gradient,
                        borderWidth: 2.2,
                        fill: true,
                        tension: 0.28,
                        pointBackgroundColor: '#FFFFFF',
                        pointBorderColor: '#B93F14',
                        pointBorderWidth: 2,
                        pointRadius: 3.5,
                        pointHoverRadius: 5,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: prefersReducedMotion ? false : { duration: 450 },
                interaction: { intersect: false, mode: 'index' },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1E242B',
                        titleColor: '#FFFFFF',
                        bodyColor: '#E5E7EB',
                        padding: 10,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: (item) => {
                                const pt = displayedHistory.points[item.dataIndex];
                                const parts = [];
                                if (pt?.ispu !== null && pt?.ispu !== undefined) {
                                    const c = getIspuCategory(pt.ispu);
                                    parts.push(`Skor ISPU: ${pt.ispu} (${c?.label || '-'})`);
                                }
                                if (pt?.v !== null && pt?.v !== undefined) {
                                    parts.push(`PM2.5: ${Number(pt.v).toFixed(1)} µg/m³`);
                                }
                                return parts.length > 0 ? parts : `${item.raw}`;
                            },
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: '#525866',
                            font: { size: 11 },
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: 6,
                        },
                    },
                    y: {
                        beginAtZero: true,
                        suggestedMax: useIspuSeries ? 120 : 60,
                        title: {
                            display: true,
                            text: useIspuSeries ? 'Skor ISPU' : 'µg/m³',
                            color: '#525866',
                            font: { size: 11, weight: 'bold' },
                        },
                        grid: { color: '#E5E7EB' },
                        ticks: {
                            color: '#525866',
                            font: { size: 11 },
                        },
                    },
                },
            },
        });

        chartInstanceRef.current = newChart;

        return () => {
            if (chartInstanceRef.current) {
                chartInstanceRef.current.destroy();
                chartInstanceRef.current = null;
            }
        };
    }, [displayedHistory]);

    const activeCategoryStyle = useMemo(() => {
        if (!displayedCategory?.label) return NO_DATA_STYLE;
        return getIspuCategoryByLabel(displayedCategory.label) || NO_DATA_STYLE;
    }, [displayedCategory]);

    const hasPm25Discrepancy = Boolean(
        displayedLatest &&
        displayedLatest.value !== null &&
        displayedLatest.pm25_category_label &&
        displayedCategory?.label &&
        displayedLatest.pm25_category_label !== displayedCategory.label
    );

    const statusToneClass = useMemo(() => {
        const st = syncHealth?.status;
        if (st === 'fresh') return 'text-[#166534]';
        if (st === 'failed') return 'text-[#991B1B]';
        return 'text-[#92400E]';
    }, [syncHealth]);

    const isViewingGpsStation = Boolean(
        !isRealLocationView &&
        gpsState.status === 'located' &&
        gpsState.stationSlug &&
        activeStation?.slug &&
        gpsState.stationSlug === activeStation.slug
    );

    const activeTabId = isRealLocationView ? 'aq-mode-tab-real' : 'aq-mode-tab-station';

    const handleTabListKeyDown = (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') {
            return;
        }
        const tabs = [realTabRef.current, stationTabRef.current].filter(Boolean);
        if (tabs.length < 2) return;
        e.preventDefault();
        const currentIndex = tabs.indexOf(document.activeElement);
        let nextIndex = 0;
        if (e.key === 'ArrowRight') {
            nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % tabs.length;
        } else if (e.key === 'ArrowLeft') {
            nextIndex = currentIndex <= 0 ? tabs.length - 1 : currentIndex - 1;
        } else if (e.key === 'End') {
            nextIndex = tabs.length - 1;
        }
        tabs[nextIndex]?.focus();
    };

    return (
        <PublicLayout title="Kualitas Udara Indonesia">
            <div className="bg-[#F8F9FA] text-[#1E242B] min-h-screen pt-24 sm:pt-28 pb-20">
                {/* 1. Header Halaman */}
                <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
                    <nav className="flex items-center gap-1.5 text-xs text-[#525866] mb-3 font-medium" aria-label="Breadcrumb">
                        <Link
                            href="/"
                            className="inline-flex items-center min-h-[36px] px-1 -ml-1 hover:text-[#1E242B] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                        >
                            Beranda
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                        <span className="text-[#1E242B] font-semibold" aria-current="page">Kualitas Udara</span>
                    </nav>

                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#D1D5DB]">
                        <div className="max-w-3xl">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#B93F14] block mb-2">
                                Pemantauan Indeks Standar Pencemar Udara (ISPU)
                            </span>
                            <h1 id="main-heading" tabIndex={-1} className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-[#1E242B] focus:outline-none">
                                Kualitas Udara Indonesia
                            </h1>
                            <p className="mt-3 text-sm sm:text-base text-[#374151] leading-relaxed">
                                Pantau kebersihan udara di sekitar lokasi Anda atau pilih stasiun pemantau resmi <strong>{dataSourceName}</strong> di seluruh Indonesia berdasarkan standar <strong>Permen LHK No. 14 Tahun 2020</strong>.
                            </p>
                        </div>

                        <div className="flex flex-col sm:items-end gap-3 shrink-0">
                            <Link
                                href="/peta-hotspot"
                                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-white border border-[#9CA3AF] text-xs font-bold text-[#1E242B] hover:bg-[#F3F4F6] transition-colors self-start sm:self-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                <MapIcon className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                <span>Buka Peta Sebaran ISPU &amp; Angin</span>
                            </Link>

                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#525866]">
                                <div>
                                    Wilayah: <span className="font-semibold text-[#1E242B]">{provinces.length} Provinsi</span>
                                </div>
                                <div>
                                    Acuan: <span className="font-semibold text-[#1E242B]">ISPU Resmi KLHK</span>
                                </div>
                                <div>
                                    Status Data:{' '}
                                    <span className={cn('font-bold', statusToneClass)}>
                                        {syncHealth?.label || (isConfigured ? 'Terhubung' : 'Belum Dikonfigurasi')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Peringatan transparan bila data usang atau sinkronisasi terakhir terkendala */}
                    {syncHealth?.is_stale && (
                        <div
                            role="status"
                            className="mt-4 p-3.5 sm:p-4 rounded-lg bg-[#FEF9C3] border border-[#FDE047] text-[#854D0E] flex items-start gap-3 text-xs sm:text-sm"
                        >
                            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#854D0E]" aria-hidden="true" />
                            <div className="leading-relaxed">
                                <strong className="font-bold block text-[#713F12]">
                                    {syncHealth.label}
                                </strong>
                                <span>
                                    {syncHealth.description}
                                    {syncHealth.last_observation_at && (
                                        <> Observasi terakhir di sistem: <strong>{formatIndonesiaDateTime(syncHealth.last_observation_at)}</strong>.</>
                                    )}
                                </span>
                            </div>
                        </div>
                    )}
                </header>

                {/* 2. Deteksi Lokasi GPS & Filter Manual Provinsi / Stasiun Pemantau */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6" aria-labelledby="filter-section-title">
                    <div className="bg-white p-4 sm:p-5 rounded-xl border border-[#D1D5DB] space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#E5E7EB]">
                            <div className="flex items-center gap-2 text-sm font-bold text-[#1E242B]">
                                <SlidersHorizontal className="w-4 h-4 text-[#B93F14] shrink-0" aria-hidden="true" />
                                <h2 id="filter-section-title">Lokasi GPS &amp; Pilihan Stasiun Pemantau</h2>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => detectNearestStationByGps({ isAuto: false })}
                                    disabled={gpsState.status === 'locating' || isNavigating}
                                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    {gpsState.status === 'locating' ? (
                                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <LocateFixed className="w-4 h-4" aria-hidden="true" />
                                    )}
                                    <span>
                                        {gpsState.status === 'locating'
                                            ? 'Mendeteksi Lokasi GPS...'
                                            : gpsState.status === 'located'
                                                ? 'Perbarui Lokasi GPS'
                                                : 'Gunakan Lokasi GPS Saya'}
                                    </span>
                                </button>

                                {gpsState.status === 'located' && !isRealLocationView && (
                                    <button
                                        type="button"
                                        onClick={handleSwitchToRealLocation}
                                        disabled={isNavigating}
                                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#166534] border border-[#86EFAC] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <LocateFixed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        <span>Kembali ke Lokasi GPS Saya</span>
                                    </button>
                                )}

                                {gpsState.status === 'located' && gpsState.stationSlug && (isRealLocationView || !isViewingGpsStation) && (
                                    <button
                                        type="button"
                                        onClick={handleJumpToDetectedGpsStation}
                                        disabled={isNavigating}
                                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#1E242B] border border-[#D1D5DB] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <MapPin className="w-3.5 h-3.5 shrink-0 text-[#B93F14]" aria-hidden="true" />
                                        <span>
                                            Ke Stasiun Terdekat: {gpsState.stationName} (~{formatDistanceKm(gpsState.distanceKm)})
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Status Umpan Balik GPS yang Transparan */}
                        {gpsState.status === 'locating' && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] font-medium"
                            >
                                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                                <span>{gpsState.message}</span>
                            </div>
                        )}

                        {(gpsState.status === 'denied' || gpsState.status === 'error' || gpsState.status === 'unavailable') && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#FEF3C7] border border-[#FCD34D] text-xs text-[#78350F]"
                            >
                                <div className="flex items-start gap-2 leading-relaxed">
                                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#92400E]" aria-hidden="true" />
                                    <span>{gpsState.message}</span>
                                </div>
                                {gpsState.status !== 'unavailable' && (
                                    <button
                                        type="button"
                                        onClick={() => detectNearestStationByGps({ isAuto: false })}
                                        className="min-h-[44px] px-3.5 rounded-md bg-white border border-[#D97706] text-[#78350F] font-bold hover:bg-[#FFFBEB] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                    >
                                        Coba Lagi
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Pemilih Manual Provinsi & Stasiun (Cadangan & Eksplorasi Wilayah Lain) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-end gap-3">
                            <div className="sm:min-w-[200px] lg:flex-1">
                                <label htmlFor="aq-province" className="block text-xs font-semibold text-[#374151] mb-1">
                                    Provinsi
                                </label>
                                <select
                                    id="aq-province"
                                    value={selectedProvSlug}
                                    onChange={handleProvinceChange}
                                    disabled={isNavigating}
                                    className="w-full min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg border border-[#9CA3AF] bg-white text-[#1E242B] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    <option value="">Semua Provinsi di Indonesia</option>
                                    {provinces.map((p) => (
                                        <option key={p.id} value={p.slug}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="sm:min-w-[180px] lg:flex-1">
                                <label htmlFor="aq-station-filter" className="block text-xs font-semibold text-[#374151] mb-1">
                                    Filter Nama Stasiun
                                </label>
                                <input
                                    id="aq-station-filter"
                                    type="search"
                                    value={stationFilterQuery}
                                    onChange={(e) => setStationFilterQuery(e.target.value)}
                                    placeholder="Ketik nama kota/stasiun..."
                                    className="w-full min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg border border-[#9CA3AF] bg-white text-[#1E242B] placeholder-[#525866] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                                />
                            </div>

                            <div className="sm:min-w-[250px] sm:col-span-2 lg:col-span-1 lg:flex-[1.3]">
                                <label htmlFor="aq-station" className="block text-xs font-semibold text-[#374151] mb-1">
                                    Stasiun Pemantau ({filteredStationsDropdown.length})
                                </label>
                                <select
                                    id="aq-station"
                                    value={selectedStationSlug}
                                    onChange={handleStationChange}
                                    disabled={filteredStationsDropdown.length === 0 || isNavigating}
                                    className="w-full min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg border border-[#9CA3AF] bg-white text-[#1E242B] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B] disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
                                >
                                    {filteredStationsDropdown.length > 0 ? (
                                        filteredStationsDropdown.map((s) => (
                                            <option key={s.id} value={s.slug}>
                                                {s.name} ({s.province?.name || 'Indonesia'})
                                            </option>
                                        ))
                                    ) : (
                                        <option value="">Tidak ada stasiun yang cocok</option>
                                    )}
                                </select>
                            </div>

                            {(selectedProvSlug || selectedStationSlug || stationFilterQuery) && (
                                <button
                                    type="button"
                                    onClick={handleResetFilter}
                                    disabled={isNavigating}
                                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-xs font-bold text-[#1E242B] bg-[#E5E7EB] hover:bg-[#D1D5DB] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Reset Pilihan</span>
                                </button>
                            )}
                        </div>
                    </div>
                </section>

                {/* 3. Hasil Pengukuran Utama & Grafik Tren 7 Hari */}
                <section
                    id="station-analysis"
                    ref={analysisSectionRef}
                    className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 scroll-mt-24"
                    aria-labelledby="analysis-station-title"
                >
                    <div
                        className={cn(
                            'bg-white rounded-xl border border-[#D1D5DB] overflow-hidden transition-opacity',
                            (isNavigating || (isRealLocationView && pointAqLoading)) && 'opacity-85'
                        )}
                        aria-busy={isNavigating || (isRealLocationView && pointAqLoading)}
                    >
                        {gpsState.status === 'located' && (
                            <div
                                role="tablist"
                                aria-label="Pilih sumber pembacaan lokasi kualitas udara"
                                onKeyDown={handleTabListKeyDown}
                                className="flex flex-nowrap overflow-x-auto bg-[#F8F9FA] border-b border-[#E5E7EB] px-2 sm:px-4 gap-1"
                            >
                                <button
                                    ref={realTabRef}
                                    id="aq-mode-tab-real"
                                    type="button"
                                    role="tab"
                                    aria-selected={isRealLocationView}
                                    tabIndex={isRealLocationView ? 0 : -1}
                                    onClick={handleSwitchToRealLocation}
                                    className={cn(
                                        'inline-flex items-center gap-2 min-h-[44px] px-4 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1E242B]',
                                        isRealLocationView
                                            ? 'border-[#1B4332] bg-white text-[#1B4332]'
                                            : 'border-transparent text-[#374151] hover:bg-white/70 hover:text-[#1E242B]'
                                    )}
                                >
                                    <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>Lokasi GPS Anda (Riil)</span>
                                </button>

                                {(gpsState.stationSlug || activeStation) && (
                                    <button
                                        ref={stationTabRef}
                                        id="aq-mode-tab-station"
                                        type="button"
                                        role="tab"
                                        aria-selected={!isRealLocationView}
                                        tabIndex={!isRealLocationView ? 0 : -1}
                                        onClick={() => {
                                            if (gpsState.stationSlug && (isRealLocationView || activeStation?.slug !== gpsState.stationSlug)) {
                                                handleJumpToDetectedGpsStation();
                                            } else {
                                                setViewMode('station');
                                            }
                                        }}
                                        className={cn(
                                            'inline-flex items-center gap-2 min-h-[44px] px-4 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border-b-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1E242B]',
                                            !isRealLocationView
                                                ? 'border-[#B93F14] bg-white text-[#1E242B]'
                                                : 'border-transparent text-[#374151] hover:bg-white/70 hover:text-[#1E242B]'
                                        )}
                                    >
                                        <MapPin className="w-4 h-4 shrink-0 text-[#B93F14]" aria-hidden="true" />
                                        <span>
                                            {!isRealLocationView && activeStation?.slug && activeStation.slug !== gpsState.stationSlug
                                                ? `Stasiun KLHK: ${activeStation.name}`
                                                : gpsState.stationSlug
                                                    ? `Stasiun Terdekat KLHK (~${formatDistanceKm(gpsState.distanceKm)})`
                                                    : 'Stasiun Resmi KLHK'}
                                        </span>
                                    </button>
                                )}
                            </div>
                        )}

                        {stationNotFound && !isRealLocationView ? (
                            <div className="p-6 sm:p-10">
                                <EmptyState
                                    icon={MapPin}
                                    title="Stasiun Tidak Ditemukan"
                                    description={`Stasiun "${requestedStationSlug}" tidak ditemukan pada pilihan wilayah saat ini. Pilih stasiun lain atau tampilkan semua stasiun Indonesia.`}
                                    action={
                                        <button
                                            type="button"
                                            onClick={handleResetFilter}
                                            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg text-xs font-bold bg-[#1E242B] text-white hover:bg-[#374151] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            Tampilkan Semua Stasiun Indonesia
                                        </button>
                                    }
                                />
                            </div>
                        ) : (
                            <div
                                role={gpsState.status === 'located' ? 'tabpanel' : undefined}
                                aria-labelledby={gpsState.status === 'located' ? activeTabId : undefined}
                                className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]"
                            >
                                {/* Sisi Kiri: Skor ISPU & Saran Tindakan (7 Kolom) */}
                                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                                    <div>
                                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 pb-5 border-b border-[#E5E7EB]">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                                    <span className="text-xs font-bold text-[#B93F14] uppercase tracking-wider">
                                                        {isRealLocationView
                                                            ? 'Kualitas Udara Lokasi GPS Anda'
                                                            : isViewingGpsStation
                                                                ? 'Stasiun Terdekat Lokasi Anda'
                                                                : 'Stasiun Pemantau Terpilih'}
                                                    </span>

                                                    {isRealLocationView && (
                                                        <>
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] text-[11px] font-bold">
                                                                <LocateFixed className="w-3 h-3" aria-hidden="true" />
                                                                <span>
                                                                    GPS: {Number(gpsState.userLat).toFixed(3)}, {Number(gpsState.userLng).toFixed(3)}
                                                                </span>
                                                            </span>
                                                            {displayedLatest?.provenance?.badge_label && (
                                                                <span
                                                                    className={cn(
                                                                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold',
                                                                        displayedLatest.provenance.type === 'idw_stations'
                                                                            ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
                                                                            : 'bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]'
                                                                    )}
                                                                >
                                                                    <Radio className="w-3 h-3" aria-hidden="true" />
                                                                    <span>{displayedLatest.provenance.badge_label}</span>
                                                                </span>
                                                            )}
                                                        </>
                                                    )}

                                                    {isViewingGpsStation && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] text-[11px] font-bold">
                                                            <LocateFixed className="w-3 h-3" aria-hidden="true" />
                                                            <span>GPS (~{formatDistanceKm(gpsState.distanceKm)})</span>
                                                        </span>
                                                    )}
                                                </div>

                                                <h2 id="analysis-station-title" className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                                                    {isRealLocationView
                                                        ? (pointAqLoading
                                                            ? 'Lokasi GPS Anda (Mencari Daerah...)'
                                                            : (displayedLatest?.locality_name || pointAqData?.location?.locality?.short_name)
                                                                ? `Lokasi GPS Anda (${displayedLatest?.locality_name || pointAqData?.location?.locality?.short_name})`
                                                                : (displayedLatest?.province_name
                                                                    ? `Lokasi GPS Anda (${displayedLatest.province_name})`
                                                                    : 'Lokasi GPS Anda'))
                                                        : (activeStation ? activeStation.name : 'Belum Ada Stasiun Aktif')}
                                                </h2>

                                                {isRealLocationView ? (
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525866] mt-1.5">
                                                        <span className="flex items-center gap-1">
                                                            <MapPin className="w-3.5 h-3.5 text-[#B93F14]" aria-hidden="true" />
                                                            <span>
                                                                {(displayedLatest?.locality_name || pointAqData?.location?.locality?.short_name)
                                                                    ? (pointAqData?.location?.locality?.province || displayedLatest?.province_name || 'Indonesia')
                                                                    : pointAqData?.location?.nearest_province?.name
                                                                        ? `Wilayah terdekat: ${pointAqData.location.nearest_province.name}`
                                                                        : (displayedLatest?.province_name || 'Indonesia')}
                                                            </span>
                                                        </span>
                                                        {displayedLatest?.averaging_period && (
                                                            <span className="text-[#166534] font-semibold">
                                                                {displayedLatest.averaging_period}
                                                            </span>
                                                        )}
                                                        {gpsState.stationName && (
                                                            <span>
                                                                Stasiun KLHK terdekat: <strong>{gpsState.stationName}</strong> (~{formatDistanceKm(gpsState.distanceKm)})
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    activeStation && (
                                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525866] mt-1.5">
                                                            <span className="flex items-center gap-1">
                                                                <MapPin className="w-3.5 h-3.5 text-[#B93F14]" aria-hidden="true" />
                                                                <span>{activeStation.province?.name || 'Indonesia'}</span>
                                                            </span>
                                                            <span>Sumber: {dataSourceName}</span>
                                                            {latest?.averaging_period && (
                                                                <span className="text-[#166534] font-semibold">
                                                                    {latest.averaging_period}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )
                                                )}
                                            </div>

                                            {displayedLatest && displayedCategory ? (
                                                <div className="flex flex-col sm:items-end gap-1 shrink-0">
                                                    <span
                                                        className="px-3 py-1.5 rounded-md text-xs font-bold border self-start sm:self-auto"
                                                        style={{
                                                            backgroundColor: activeCategoryStyle.bgHex,
                                                            color: activeCategoryStyle.textHex,
                                                            borderColor: activeCategoryStyle.borderHex,
                                                        }}
                                                    >
                                                        Kategori: {displayedCategory.label}
                                                    </span>
                                                    <span className="text-[11px] text-[#525866]">
                                                        Warna Resmi ISPU: {displayedCategory.official_color || activeCategoryStyle.officialColor}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#F3F4F6] text-[#374151] border border-[#D1D5DB] self-start sm:self-auto">
                                                    {isRealLocationView && pointAqLoading ? 'Memuat Data...' : 'Belum Ada Data'}
                                                </span>
                                            )}
                                        </div>

                                        {isRealLocationView && pointAqLoading ? (
                                            <div
                                                role="status"
                                                aria-live="polite"
                                                className="my-6 py-12 px-4 text-center flex flex-col items-center justify-center bg-[#F8F9FA] rounded-lg border border-[#E5E7EB]"
                                            >
                                                <Loader2 className="w-8 h-8 text-[#1B4332] animate-spin mb-3" aria-hidden="true" />
                                                <h3 className="text-sm font-bold text-[#1E242B] mb-1">
                                                    Mengambil Data Kualitas Udara di Koordinat Anda
                                                </h3>
                                                <p className="text-xs text-[#525866] max-w-sm leading-relaxed">
                                                    Menghitung skor ISPU dan riwayat 7 hari dari polutan di lokasi GPS Anda.
                                                </p>
                                            </div>
                                        ) : isRealLocationView && pointAqError && !displayedLatest ? (
                                            <div
                                                role="alert"
                                                className="my-6 py-8 px-5 text-center flex flex-col items-center justify-center bg-[#FEF2F2] rounded-lg border border-[#FECACA]"
                                            >
                                                <AlertTriangle className="w-8 h-8 text-[#991B1B] mb-2" aria-hidden="true" />
                                                <h3 className="text-sm font-bold text-[#7F1D1D] mb-1">
                                                    Data Kualitas Udara Koordinat Tidak Tersedia
                                                </h3>
                                                <p className="text-xs text-[#991B1B] max-w-md leading-relaxed mb-4">
                                                    {pointAqError}
                                                </p>
                                                <div className="flex flex-wrap items-center justify-center gap-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPointAqRetry((c) => c + 1)}
                                                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-xs font-bold bg-[#991B1B] text-white hover:bg-[#7F1D1D] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                                    >
                                                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                                        <span>Coba Muat Ulang</span>
                                                    </button>
                                                    {gpsState.stationSlug && (
                                                        <button
                                                            type="button"
                                                            onClick={handleJumpToDetectedGpsStation}
                                                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-xs font-bold bg-white text-[#1E242B] border border-[#D1D5DB] hover:bg-[#F3F4F6] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                                        >
                                                            <MapPin className="w-3.5 h-3.5 text-[#B93F14]" aria-hidden="true" />
                                                            <span>Lihat Stasiun Terdekat ({gpsState.stationName})</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ) : displayedLatest ? (
                                            <div className="my-4 flex flex-col items-center">
                                                <IspuSemiCircularGauge
                                                    ispuValue={displayedLatest.aqi_value}
                                                    categoryLabel={displayedCategory?.label}
                                                />

                                                <div className="mt-3 text-center max-w-lg">
                                                    <p className="text-xs sm:text-sm font-semibold text-[#1E242B] mb-1">
                                                        {displayedCategory?.simple_desc}
                                                    </p>
                                                    <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                                                        {displayedCategory?.advice || activeCategoryStyle.advice}
                                                    </p>
                                                </div>

                                                {hasPm25Discrepancy && (
                                                    <div className="mt-4 w-full p-3 rounded-lg bg-[#F3F4F6] border border-[#D1D5DB] text-xs text-[#374151] flex items-start gap-2.5 text-left">
                                                        <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                                                        <p className="leading-relaxed">
                                                            <strong>Catatan Parameter Kritis:</strong> Kategori <strong>{displayedCategory.label}</strong> (ISPU {displayedLatest.aqi_value}) ditentukan oleh parameter pencemar tertinggi pada lokasi ini
                                                            {displayedLatest.critical_pollutant ? ` (${displayedLatest.critical_pollutant})` : ' (seperti PM10, O3, SO2, CO, atau NO2)'}, sementara konsentrasi PM2.5 berada pada {Number(displayedLatest.value).toFixed(2)} µg/m³ ({displayedLatest.pm25_category_label}).
                                                        </p>
                                                    </div>
                                                )}

                                                {isRealLocationView && Array.isArray(displayedLatest.pollutants) && displayedLatest.pollutants.length > 0 && (
                                                    <div className="mt-4 w-full">
                                                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#525866] mb-2">
                                                            Rincian Polutan Model di Koordinat Anda (µg/m³)
                                                        </div>
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                                            {displayedLatest.pollutants.map((pol) => (
                                                                <div
                                                                    key={pol.code}
                                                                    className="px-3 py-2 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-between gap-2 text-xs"
                                                                >
                                                                    <div>
                                                                        <span className="font-bold text-[#1E242B] block">{pol.code}</span>
                                                                        <span className="font-mono text-[#374151]">
                                                                            {Number(pol.value).toFixed(1)} {pol.unit}
                                                                        </span>
                                                                    </div>
                                                                    {pol.sub_ispu != null && (
                                                                        <span className="px-1.5 py-0.5 rounded bg-white border border-[#D1D5DB] font-mono text-[11px] font-bold text-[#1E242B]">
                                                                            ISPU {pol.sub_ispu}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {isRealLocationView && displayedLatest.provenance?.disclaimer && (
                                                    <div
                                                        role="note"
                                                        className="mt-4 w-full p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E3A8A] flex items-start gap-2.5 text-left"
                                                    >
                                                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" aria-hidden="true" />
                                                        <p className="leading-relaxed">
                                                            <strong>Keterangan Sumber Data Lokasi Riil:</strong> {displayedLatest.provenance.disclaimer}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="my-6 py-10 px-4 text-center flex flex-col items-center justify-center bg-[#F8F9FA] rounded-lg border border-[#E5E7EB]">
                                                <Wind className="w-8 h-8 text-[#525866] mb-2" aria-hidden="true" />
                                                <h3 className="text-sm font-bold text-[#1E242B] mb-1">
                                                    Belum Ada Data Observasi untuk Stasiun Ini
                                                </h3>
                                                <p className="text-xs text-[#525866] max-w-sm leading-relaxed mb-4">
                                                    Stasiun belum mengirimkan pembacaan terbaru ke sistem. Pilih stasiun lain atau reset filter untuk melihat seluruh stasiun di Indonesia.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={handleResetFilter}
                                                    className="min-h-[44px] px-4 rounded-lg text-xs font-bold text-[#B93F14] bg-[#B93F14]/10 hover:bg-[#B93F14]/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                                >
                                                    Tampilkan Seluruh Indonesia
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* 4 Angka Kunci */}
                                    <div className="mt-6 pt-5 border-t border-[#E5E7EB] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                                        <div>
                                            <span className="text-[11px] text-[#525866] font-semibold uppercase block">Skor ISPU</span>
                                            <span className="font-bold text-[#1E242B] text-base mt-0.5 block font-mono">
                                                {displayedLatest?.aqi_value != null ? displayedLatest.aqi_value : '-'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-[#525866] font-semibold uppercase block">Kadar PM2.5</span>
                                            <span className="font-bold text-[#1E242B] text-base mt-0.5 block font-mono">
                                                {displayedLatest && displayedLatest.value !== null ? `${Number(displayedLatest.value).toFixed(1)} µg/m³` : '-'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-[#525866] font-semibold uppercase block">Parameter Kritis</span>
                                            <span className="font-bold text-[#1E242B] text-sm mt-0.5 block">
                                                {displayedLatest ? (displayedLatest.critical_pollutant || 'ISPU Gabungan') : '-'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[11px] text-[#525866] font-semibold uppercase block">Waktu Observasi</span>
                                            <span className="font-bold text-[#1E242B] text-xs mt-1 block leading-snug">
                                                {displayedLatest?.measured_at ? formatIndonesiaDateTime(displayedLatest.measured_at) : '-'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Sisi Kanan: Grafik Tren & Info Sumber Data (5 Kolom) */}
                                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                                    <div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                            <div className="flex items-center gap-2">
                                                <Activity className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                                <h3 className="text-sm font-bold text-[#1E242B]">
                                                    Tren ISPU ({displayedHistory?.window_label || '7 Hari Terakhir'})
                                                </h3>
                                            </div>
                                            {displayedHistory?.is_archived_window && (
                                                <span className="px-2 py-0.5 rounded bg-[#FEF9C3] text-[#854D0E] text-[11px] font-bold">
                                                    Data Arsip
                                                </span>
                                            )}
                                        </div>

                                        {displayedHistoryStats && displayedHistory?.available && (
                                            <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                                                <div className="p-2 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                                                    <span className="text-[11px] text-[#525866] block">Minimum</span>
                                                    <strong className="text-xs font-mono text-[#1E242B]">
                                                        {displayedHistoryStats.ispu_min ?? displayedHistoryStats.min ?? '-'}
                                                    </strong>
                                                </div>
                                                <div className="p-2 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                                                    <span className="text-[11px] text-[#525866] block">Rata-rata</span>
                                                    <strong className="text-xs font-mono text-[#1E242B]">
                                                        {displayedHistoryStats.ispu_avg ?? displayedHistoryStats.avg ?? '-'}
                                                    </strong>
                                                </div>
                                                <div className="p-2 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                                                    <span className="text-[11px] text-[#525866] block">Maksimum</span>
                                                    <strong className="text-xs font-mono text-[#1E242B]">
                                                        {displayedHistoryStats.ispu_max ?? displayedHistoryStats.max ?? '-'}
                                                    </strong>
                                                </div>
                                            </div>
                                        )}

                                        {displayedHistory?.available && displayedHistory.points?.length >= 3 ? (
                                            <figure>
                                                <div className="h-48 w-full relative">
                                                    <canvas
                                                        ref={chartRef}
                                                        id="aqTrendChart"
                                                        aria-label={isRealLocationView ? 'Grafik tren ISPU di lokasi GPS Anda' : `Grafik tren ISPU ${activeStation?.name || ''}`}
                                                    />
                                                </div>
                                                <figcaption className="mt-2 text-[11px] text-[#525866]">
                                                    {isRealLocationView
                                                        ? `Berdasarkan ${displayedHistoryStats?.count || displayedHistory.points.length} titik model atmosfer berkala di sekitar koordinat GPS Anda.`
                                                        : `Berdasarkan ${displayedHistoryStats?.count || displayedHistory.points.length} titik observasi berkala pada stasiun terpilih.`}
                                                </figcaption>
                                            </figure>
                                        ) : (
                                            <div className="h-48 flex flex-col items-center justify-center p-5 text-center bg-[#F8F9FA] rounded-lg border border-[#E5E7EB] text-xs text-[#374151]">
                                                <Activity className="w-6 h-6 text-[#525866] mb-2" aria-hidden="true" />
                                                <p className="font-semibold text-[#1E242B] mb-1">
                                                    {isRealLocationView && pointAqLoading ? 'Memuat Grafik Tren 7 Hari...' : 'Grafik Tren Belum Tersedia'}
                                                </p>
                                                <p className="text-[#525866] max-w-xs leading-relaxed">
                                                    {displayedHistory?.message || 'Diperlukan minimal 3 pembacaan berkala untuk membentuk grafik tren.'}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Telemetri Kecepatan & Arah Angin (Titik GPS Riil atau Stasiun Aktif) */}
                                    {((isRealLocationView && gpsState.userLat != null && gpsState.userLng != null) ||
                                        (activeStation && activeStation.latitude != null && activeStation.longitude != null)) && (
                                        <div>
                                            <WindTelemetryBlock
                                                wind={stationWind}
                                                loading={stationWindLoading}
                                                error={stationWindError}
                                                onRetry={() => setStationWindRetry((c) => c + 1)}
                                                theme="light"
                                            />
                                        </div>
                                    )}

                                    {/* Metadata Sumber & Kesehatan Sinkronisasi */}
                                    <div className="pt-5 border-t border-[#E5E7EB]">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Radio className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                                            <h3 className="text-xs font-bold text-[#1E242B] uppercase tracking-wider">
                                                Tentang Sumber Data Ini
                                            </h3>
                                        </div>

                                        <dl className="space-y-2 text-xs divide-y divide-[#F3F4F6]">
                                            <div className="flex items-center justify-between pb-1.5 gap-2">
                                                <dt className="text-[#525866]">
                                                    {isRealLocationView ? 'Penyedia Model / Sumber' : 'Penyedia Jaringan'}
                                                </dt>
                                                <dd className="text-right">
                                                    <a
                                                        href={isRealLocationView
                                                            ? (displayedLatest?.provenance?.source_url || dataSourceUrl)
                                                            : dataSourceUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="font-bold text-[#B93F14] hover:underline inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                                    >
                                                        <span>
                                                            {isRealLocationView
                                                                ? (displayedLatest?.provenance?.source_name || 'Open-Meteo Air Quality')
                                                                : dataSourceName}
                                                        </span>
                                                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                                    </a>
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between py-1.5 gap-2">
                                                <dt className="text-[#525866]">
                                                    {isRealLocationView ? 'Metode Perhitungan' : 'Status Sinkronisasi'}
                                                </dt>
                                                <dd className={cn(
                                                    'font-bold text-right',
                                                    isRealLocationView
                                                        ? (displayedLatest?.provenance?.type === 'idw_stations' ? 'text-[#92400E]' : 'text-[#166534]')
                                                        : statusToneClass
                                                )}>
                                                    {isRealLocationView
                                                        ? (displayedLatest?.provenance?.type === 'idw_stations'
                                                            ? 'Interpolasi IDW (Cadangan)'
                                                            : (pointAqLoading ? 'Memuat...' : 'Model Atmosfer Real-Time'))
                                                        : (syncHealth?.connection_label || (isConfigured ? 'Terhubung' : 'Belum Dikonfigurasi'))}
                                                </dd>
                                            </div>
                                            <div className="flex items-center justify-between pt-1.5 gap-2">
                                                <dt className="text-[#525866]">
                                                    {isRealLocationView ? 'Pembaruan Titik' : 'Pembaruan Sistem'}
                                                </dt>
                                                <dd className="font-semibold text-[#1E242B] text-right">
                                                    {isRealLocationView
                                                        ? (displayedLatest?.measured_at ? formatIndonesiaDateTime(displayedLatest.measured_at) : '-')
                                                        : (lastSyncedAt ? formatIndonesiaDateTime(lastSyncedAt) : '-')}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {/* 5. Ringkasan Kualitas Udara Seluruh Provinsi Indonesia (Tabel Responsif) */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-labelledby="regional-summary-heading">
                    <div className="bg-white rounded-xl border border-[#D1D5DB] p-5 sm:p-7">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
                            <div>
                                <span className="text-xs font-bold text-[#116A5F] uppercase tracking-wider block mb-1">
                                    Ringkasan Nasional
                                </span>
                                <h2 id="regional-summary-heading" className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                                    Ringkasan ISPU Seluruh Provinsi Indonesia
                                </h2>
                                <p className="text-xs sm:text-sm text-[#374151] mt-1">
                                    Menampilkan skor ISPU tertinggi pada masing-masing provinsi agar wilayah dengan kewaspadaan lebih tinggi cepat dikenali.
                                </p>
                            </div>

                            {/* Kontrol Filter & Urutkan Tabel */}
                            <div className="flex flex-wrap items-center gap-2.5">
                                <div className="relative flex-1 sm:flex-initial sm:w-52">
                                    <label htmlFor="summary-search" className="sr-only">Cari provinsi atau stasiun</label>
                                    <Search className="w-3.5 h-3.5 text-[#525866] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                    <input
                                        id="summary-search"
                                        type="search"
                                        value={summarySearch}
                                        onChange={(e) => setSummarySearch(e.target.value)}
                                        placeholder="Cari provinsi/stasiun..."
                                        className="w-full min-h-[44px] pl-8 pr-3 text-xs rounded-lg border border-[#9CA3AF] bg-white text-[#1E242B] placeholder-[#525866] focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="summary-cat-filter" className="sr-only">Filter kategori ISPU</label>
                                    <select
                                        id="summary-cat-filter"
                                        value={summaryCategoryFilter}
                                        onChange={(e) => setSummaryCategoryFilter(e.target.value)}
                                        className="min-h-[44px] px-3 text-xs font-medium rounded-lg border border-[#9CA3AF] bg-white text-[#1E242B] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <option value="all">Semua Kategori</option>
                                        {ISPU_LEVELS.map((lvl) => (
                                            <option key={lvl.key} value={lvl.key}>{lvl.label}</option>
                                        ))}
                                        <option value="no_data">Belum Ada Data</option>
                                    </select>
                                </div>

                                <div className="flex items-center">
                                    <label htmlFor="summary-sort" className="sr-only">Urutkan provinsi</label>
                                    <div className="relative">
                                        <ArrowUpDown className="w-3.5 h-3.5 text-[#525866] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                        <select
                                            id="summary-sort"
                                            value={summarySort}
                                            onChange={(e) => setSummarySort(e.target.value)}
                                            className="min-h-[44px] pl-8 pr-3 text-xs font-medium rounded-lg border border-[#9CA3AF] bg-white text-[#1E242B] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <option value="ispu_desc">ISPU Tertinggi</option>
                                            <option value="ispu_asc">ISPU Terendah</option>
                                            <option value="name_asc">Provinsi A-Z</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <p className="text-xs text-[#525866] mb-3" aria-live="polite">
                            Menampilkan <strong>{filteredSummary.length}</strong> dari <strong>{regionalSummary.length}</strong> provinsi terdaftar.
                        </p>

                        {filteredSummary.length > 0 ? (
                            <div
                                tabIndex={0}
                                role="region"
                                aria-labelledby="regional-summary-heading"
                                className="regional-table-wrapper rounded-lg border border-[#E5E7EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                <table className="regional-ispu-table w-full text-left border-separate border-spacing-0 text-xs">
                                    <caption className="sr-only">
                                        Ringkasan skor ISPU tertinggi dan konsentrasi PM2.5 per provinsi di Indonesia
                                    </caption>
                                    <thead>
                                        <tr className="bg-[#F3F4F6] text-[#1E242B]">
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB]">Provinsi</th>
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB]">Stasiun Acuan</th>
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB]">Skor ISPU</th>
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB]">Kategori</th>
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB]">PM2.5</th>
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB]">Observasi</th>
                                            <th scope="col" className="py-3 px-4 font-bold border-b border-[#D1D5DB] text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#E5E7EB]">
                                        {filteredSummary.map((row) => {
                                            const cat = row.ispu !== null ? getIspuCategory(row.ispu) : NO_DATA_STYLE;
                                            const isActiveRow = activeProvince?.slug === row.province_slug;

                                            return (
                                                <tr
                                                    key={row.province_id}
                                                    className={cn(
                                                        'transition-colors hover:bg-[#F9FAFB]',
                                                        isActiveRow && 'bg-[#FEF9C3]/35'
                                                    )}
                                                >
                                                    <th scope="row" className="py-3 px-4 font-bold text-[#1E242B] bg-white">
                                                        <div>{row.province_name}</div>
                                                        <div className="text-[11px] font-normal text-[#525866]">
                                                            {row.station_count} stasiun aktif
                                                        </div>
                                                    </th>
                                                    <td className="py-3 px-4 text-[#374151]">
                                                        {row.station_name || 'Belum ada stasiun'}
                                                    </td>
                                                    <td className="py-3 px-4 font-mono font-bold text-[#1E242B]">
                                                        {row.ispu !== null ? row.ispu : '-'}
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <span
                                                            className="inline-flex items-center px-2.5 py-0.5 rounded font-bold border text-[11px]"
                                                            style={{
                                                                backgroundColor: cat.bgHex,
                                                                color: cat.textHex,
                                                                borderColor: cat.borderHex,
                                                            }}
                                                        >
                                                            {cat.label}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-4 font-mono text-[#374151]">
                                                        {row.pm25 !== null ? `${Number(row.pm25).toFixed(1)} µg/m³` : '-'}
                                                    </td>
                                                    <td className="py-3 px-4 text-[#525866] whitespace-nowrap">
                                                        {row.measured_at ? formatIndonesiaDateTime(row.measured_at) : '-'}
                                                    </td>
                                                    <td className="py-3 px-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSelectProvinceSummary(row)}
                                                            disabled={!row.has_station}
                                                            className="inline-flex items-center justify-center min-h-[36px] px-3 rounded-lg text-xs font-bold text-[#B93F14] bg-[#B93F14]/10 hover:bg-[#B93F14]/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                                        >
                                                            Lihat Detail
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <EmptyState
                                icon={Search}
                                title="Tidak Ada Provinsi yang Cocok"
                                description="Ubah kata kunci pencarian atau filter kategori untuk melihat ringkasan provinsi lainnya."
                                action={
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSummarySearch('');
                                            setSummaryCategoryFilter('all');
                                        }}
                                        className="min-h-[44px] px-4 rounded-lg text-xs font-bold bg-[#1E242B] text-white hover:bg-[#374151] cursor-pointer"
                                    >
                                        Reset Filter Ringkasan
                                    </button>
                                }
                            />
                        )}
                    </div>
                </section>

                {/* 6. Arti Warna & Tingkatan Resmi ISPU */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-labelledby="ispu-guide-heading">
                    <div className="bg-white p-6 sm:p-8 rounded-xl border border-[#D1D5DB]">
                        <div className="max-w-3xl mb-6">
                            <span className="text-xs font-bold text-[#116A5F] uppercase tracking-wider block mb-1">
                                Panduan Standar Resmi
                            </span>
                            <h2 id="ispu-guide-heading" className="text-xl sm:text-2xl font-bold font-display text-[#1E242B] mb-2">
                                Arti Warna dan Tingkatan Kualitas Udara (ISPU)
                            </h2>
                            <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                                Berdasarkan Peraturan Menteri LHK Nomor 14 Tahun 2020, mutu udara di Indonesia diklasifikasikan ke dalam 5 tingkatan warna resmi:
                            </p>
                        </div>

                        {/* Garis Warna Berurutan sesuai Permen LHK 14/2020 */}
                        <div className="w-full h-3 rounded-full overflow-hidden flex mb-6" role="presentation">
                            {allCategories.map((cat) => {
                                const style = getIspuCategoryByLabel(cat.label) || NO_DATA_STYLE;
                                return (
                                    <div
                                        key={cat.key}
                                        className="flex-1"
                                        style={{ backgroundColor: cat.hex || style.pinBg }}
                                        title={`${cat.official_color}: ${cat.label} (${cat.ispu_range})`}
                                    />
                                );
                            })}
                        </div>

                        {/* Daftar 5 Kategori Resmi (sumber tunggal dari AirQualityCategory.php) */}
                        <div className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
                            {allCategories.map((cat) => {
                                const style = getIspuCategoryByLabel(cat.label) || NO_DATA_STYLE;
                                const isCurrent = displayedCategory?.label === cat.label;

                                return (
                                    <div
                                        key={cat.key}
                                        className={cn(
                                            'py-4 flex flex-col md:flex-row md:items-center justify-between gap-4',
                                            isCurrent && 'bg-[#F8F9FA] px-3 rounded-lg border-l-4',
                                        )}
                                        style={isCurrent ? { borderLeftColor: cat.hex || style.pinBg } : undefined}
                                    >
                                        <div className="md:w-1/4">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span
                                                    className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                                                    style={{ backgroundColor: cat.hex || style.pinBg }}
                                                    aria-hidden="true"
                                                />
                                                <h3 className="text-sm font-bold text-[#1E242B]">
                                                    {cat.label}
                                                </h3>
                                            </div>
                                            <span className="text-xs text-[#525866]">
                                                Warna resmi: {cat.official_color}
                                            </span>
                                        </div>

                                        <div className="md:w-1/4 text-xs">
                                            <div className="font-mono font-bold text-[#1E242B]">
                                                Skor ISPU: {cat.ispu_range}
                                            </div>
                                            <span className="text-[#525866] font-mono">
                                                PM2.5: {cat.pm25_range}
                                            </span>
                                        </div>

                                        <div className="md:w-2/4 text-xs text-[#374151] leading-relaxed">
                                            <span className="font-semibold text-[#1E242B] block mb-0.5">
                                                {cat.simple_desc}
                                            </span>
                                            <span>{cat.advice}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Penjelasan Istilah ISPU & PM2.5 */}
                        <div className="mt-6 p-4 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-xs text-[#374151] leading-relaxed">
                            <div className="flex items-center gap-1.5 text-[#1E242B] font-bold mb-2">
                                <HelpCircle className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                <span>Istilah Penting dalam Pemantauan Udara</span>
                            </div>
                            <div className="space-y-2">
                                <p>
                                    <strong>ISPU (Indeks Standar Pencemar Udara):</strong> Skala angka resmi pemerintah Indonesia (0 sampai 500) yang menghitung tingkat pencemaran udara berdasarkan 7 parameter (PM2.5, PM10, SO2, CO, O3, NO2, HC). Skor akhir diambil dari parameter tertinggi (parameter kritis).
                                </p>
                                <p>
                                    <strong>PM2.5 (Partikulat Halus):</strong> Partikel asap dan debu berukuran sangat halus (kurang dari 2,5 mikrometer) yang dominan dihasilkan kebakaran hutan dan lahan gambut serta dapat menembus saluran pernapasan bagian dalam.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 7. Tips Melindungi Diri dari Kabut Asap */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-labelledby="tips-heading">
                    <div className="mb-4">
                        <span className="text-xs font-bold text-[#B93F14] uppercase tracking-wider block mb-1">
                            Langkah Keselamatan
                        </span>
                        <h2 id="tips-heading" className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                            Cara Melindungi Diri &amp; Keluarga dari Asap
                        </h2>
                    </div>

                    <div className="bg-white rounded-xl border border-[#D1D5DB] divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 overflow-hidden">
                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <ShieldAlert className="w-5 h-5 text-[#B93F14] mb-3" aria-hidden="true" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Gunakan Masker Respirator (N95/KN95)
                                </h3>
                                <p className="text-xs text-[#374151] leading-relaxed">
                                    Masker kain biasa tidak menyaring partikel halus PM2.5. Gunakan masker respirator N95, KN95, atau KF94 saat harus beraktivitas di luar ruangan.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#E5E7EB] text-xs font-bold text-[#B93F14]">
                                Masker kain tidak menyaring debu asap
                            </div>
                        </div>

                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <HeartPulse className="w-5 h-5 text-[#1B4332] mb-3" aria-hidden="true" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Lindungi Anak, Lansia, dan Ibu Hamil
                                </h3>
                                <p className="text-xs text-[#374151] leading-relaxed">
                                    Kelompok rentan lebih cepat terdampak kabut asap. Batasi aktivitas luar ruangan saat kategori ISPU mencapai Tidak Sehat atau lebih tinggi.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#E5E7EB] text-xs font-bold text-[#1B4332]">
                                Siapkan obat pelega napas bagi penderita asma
                            </div>
                        </div>

                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <Building2 className="w-5 h-5 text-[#116A5F] mb-3" aria-hidden="true" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Tutup Rapat Pintu dan Jendela
                                </h3>
                                <p className="text-xs text-[#374151] leading-relaxed">
                                    Tutup ventilasi rumah saat asap pekat melintas. Bersihkan lantai dengan kain pel basah agar abu tidak kembali beterbangan di dalam ruangan.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#E5E7EB] text-xs font-bold text-[#116A5F]">
                                Gunakan penyaring udara bila tersedia
                            </div>
                        </div>

                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <Radio className="w-5 h-5 text-[#92400E] mb-3" aria-hidden="true" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Cukupi Cairan &amp; Periksa ke Tenaga Medis
                                </h3>
                                <p className="text-xs text-[#374151] leading-relaxed">
                                    Minum air putih yang cukup untuk meredakan iritasi tenggorokan. Segera kunjungi puskesmas atau fasilitas kesehatan bila mengalami sesak napas.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#E5E7EB] text-xs font-bold text-[#92400E]">
                                Segera berobat bila muncul sesak napas akut
                            </div>
                        </div>
                    </div>
                </section>

                {/* 8. Edukasi Asap Lahan Gambut */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-labelledby="peatland-heading">
                    <div className="bg-white rounded-xl border border-[#D1D5DB] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#1E242B]">
                            <img
                                src="/images/smoke-haze.jpg"
                                alt="Kabut asap kebakaran lahan gambut di Indonesia"
                                width={800}
                                height={533}
                                className="w-full h-full object-cover"
                                loading="lazy"
                            />
                        </div>

                        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                            <span className="text-xs font-bold text-[#B93F14] uppercase tracking-wider block mb-1">
                                Edukasi Lingkungan
                            </span>
                            <h2 id="peatland-heading" className="text-xl sm:text-2xl font-bold font-display text-[#1E242B] mb-3">
                                Mengapa Asap Kebakaran Gambut Lebih Berbahaya?
                            </h2>

                            <div className="space-y-3 text-xs sm:text-sm text-[#374151] leading-relaxed">
                                <p>
                                    Berbeda dengan kebakaran permukaan biasa, lahan gambut terbakar di bawah tanah tanpa nyala api besar. Bara membara perlahan di lapisan organik yang dalam.
                                </p>
                                <p>
                                    Pembakaran tidak sempurna di bawah tanah menghasilkan asap pekat yang kaya partikel halus <strong>PM2.5</strong>. Partikel ringan ini dapat terbawa angin ratusan kilometer melintasi berbagai kota dan provinsi di Indonesia.
                                </p>
                            </div>

                            <div className="mt-5 pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center gap-6 text-xs">
                                <span className="flex items-center gap-1.5 font-bold text-[#1B4332]">
                                    <Trees className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                                    <span>Konservasi Lahan Gambut</span>
                                </span>
                                <span className="flex items-center gap-1.5 font-bold text-[#B93F14]">
                                    <Flame className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                    <span>Pencegahan Api Bawah Tanah</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 9. Transparansi & Sumber Data */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="transparency-heading">
                    <div className="p-6 rounded-xl bg-[#1E242B] text-white text-xs sm:text-sm leading-relaxed">
                        <div className="flex items-center gap-2 mb-2 text-white font-bold text-sm">
                            <ShieldCheck className="w-4 h-4 text-[#52B788]" aria-hidden="true" />
                            <h2 id="transparency-heading">Transparansi &amp; Sumber Data FireAware Indonesia</h2>
                        </div>
                        <p className="mb-2 text-[#E5E7EB] leading-relaxed">
                            Data stasiun pemantau pada halaman ini bersumber dari jaringan sensor darat resmi <strong>{dataSourceName}</strong> (rata-rata 24 jam) yang diklasifikasikan menggunakan standar <strong>Indeks Standar Pencemar Udara (ISPU)</strong> Permen LHK Nomor 14 Tahun 2020.
                        </p>
                        <p className="mb-2 text-[#E5E7EB] leading-relaxed">
                            Saat Anda menggunakan mode <strong>Lokasi GPS Anda (Riil)</strong>, sistem mengambil estimasi konsentrasi polutan per jam untuk koordinat GPS Anda dari <strong>Open-Meteo Air Quality API</strong> (atau melakukan interpolasi spasial IDW dari stasiun KLHK terdekat dalam radius 150 km jika model sedang tidak terjangkau), lalu mengonversinya ke skala ISPU.
                        </p>
                        <p className="text-[#D1D5DB] text-xs leading-relaxed">
                            Koordinat GPS hanya diproses sementara di browser Anda dan tidak pernah disimpan ke basis data. FireAware selalu membedakan label estimasi koordinat dari pengukuran sensor darat KLHK tanpa angka rekaan.
                        </p>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
