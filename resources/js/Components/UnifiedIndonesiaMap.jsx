import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    Flame,
    Radio,
    Search,
    Maximize2,
    Minimize2,
    RotateCcw,
    X,
    Navigation,
    Check,
    Plus,
    Minus,
    Layers,
    Activity,
    Wind,
} from 'lucide-react';
import {
    ISPU_LEVELS,
    NO_DATA_STYLE,
    getIspuCategory,
    formatIndonesiaDateTime,
    getConfidenceLevel,
} from '@/Lib/ispu';
import {
    INDONESIA_WIND_CITIES,
    WIND_GRADIENT_CSS,
    WIND_UNITS,
    convertWindSpeedFromMs,
    fetchIndonesiaWindGrid,
    fetchPointWind,
    formatDmsCoord,
    getCityBadgeColors,
    interpolateWindAtLatLng,
} from '@/Lib/wind';
import { WindDirectionArrow, WindTelemetryBlock } from '@/Components/WindTelemetryBlock';
import { WindStreamlineCanvas } from '@/Components/WindStreamlineCanvas';
import { WindVelocityLegend } from '@/Components/WindVelocityLegend';
import { LoadingState } from '@/Components/LoadingState';
import { ErrorState } from '@/Components/ErrorState';
import { cn } from '@/Lib/utils';

const MAX_MAP_ZOOM = 18;
const INDONESIA_CENTER = [-2.2, 118.0];
// Batas ketat Nusantara (Sabang-Merauke, Miangas-Pulau Rote) agar zoom out tidak melebar keluar Indonesia.
const INDONESIA_FIT_BOUNDS = [
    [-11.2, 94.8],
    [6.2, 141.2],
];
const INDONESIA_MAX_BOUNDS = [
    [-11.8, 94.2],
    [6.8, 141.8],
];

function computeIndonesiaMinZoom(map, L) {
    const size = map.getSize();
    const fitBounds = L.latLngBounds(INDONESIA_FIT_BOUNDS[0], INDONESIA_FIT_BOUNDS[1]);
    const fitZoom = map.getBoundsZoom(fitBounds, false, L.point(6, 6));
    const floor = size.x < 640 ? 4.25 : 4.75;
    const clamped = Math.max(fitZoom, floor);
    return Math.min(6, Math.ceil(clamped * 4) / 4);
}

const BASEMAP_CONFIGS = {
    satellite: {
        shortLabel: 'Satelit',
        name: 'Citra Satelit',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri, i-cubed, USDA, USGS',
        maxNativeZoom: 17,
        labelsMaxNativeZoom: 16,
        maxZoom: MAX_MAP_ZOOM,
    },
    topo: {
        shortLabel: 'Topografi',
        name: 'Topografi & Wilayah',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        labels: null,
        attribution: 'Tiles &copy; Esri, DeLorme, NAVTEQ, USGS',
        maxNativeZoom: 16,
        maxZoom: MAX_MAP_ZOOM,
    },
    street: {
        shortLabel: 'Jalan',
        name: 'Peta Jalan Detail (OSM)',
        base: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        labels: null,
        attribution: '&copy; OpenStreetMap contributors',
        maxNativeZoom: 18,
        maxZoom: MAX_MAP_ZOOM,
    },
    dark: {
        shortLabel: 'Gelap',
        name: 'Mode Gelap',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri, DeLorme, NAVTEQ',
        maxNativeZoom: 16,
        labelsMaxNativeZoom: 15,
        maxZoom: MAX_MAP_ZOOM,
    },
};

const QUICK_REGIONS = [
    { name: 'Seluruh Indonesia', center: INDONESIA_CENTER, zoom: null, fitIndonesia: true },
    { name: 'Sumatera', center: [-0.5, 102.5], zoom: 6 },
    { name: 'Kalimantan', center: [-1.2, 113.8], zoom: 6 },
    { name: 'Jawa & Bali', center: [-7.2, 110.8], zoom: 7 },
    { name: 'Sulawesi', center: [-2.5, 121.2], zoom: 6 },
    { name: 'Nusa Tenggara', center: [-8.6, 119.5], zoom: 7 },
    { name: 'Maluku & Papua', center: [-3.5, 134.0], zoom: 6 },
];

export default function UnifiedIndonesiaMap({
    initialHotspots = [],
    initialStations = [],
    activeProvince = null,
    activeStation = null,
    onSelectHotspot = null,
    onSelectStation = null,
    defaultActiveLayers = {},
    hotspotWindowDays = 7,
    heightClass = 'h-[520px] sm:h-[620px] lg:h-[680px]',
}) {
    const mapWrapperRef = useRef(null);
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const tileGroupRef = useRef(null);
    const LRef = useRef(null);
    const minZoomLimitRef = useRef(4.75);

    const ispuClusterLayerRef = useRef(null);
    const fireMarkersLayerRef = useRef(null);
    const cityWindLayerRef = useRef(null);
    const clickTargetLayerRef = useRef(null);
    const heatmapCanvasRef = useRef(null);
    const syncCanvasSizeRef = useRef(() => {});

    const [layerIspu, setLayerIspu] = useState(defaultActiveLayers.ispu ?? defaultActiveLayers.aqi ?? true);
    const [layerFires, setLayerFires] = useState(defaultActiveLayers.fires ?? true);
    const [layerHeatmap, setLayerHeatmap] = useState(defaultActiveLayers.heatmap ?? false);
    const [layerWind, setLayerWind] = useState(defaultActiveLayers.wind ?? true);
    const [layerWindValues, setLayerWindValues] = useState(defaultActiveLayers.windValues ?? true);
    const [windUnit, setWindUnit] = useState('kmh');
    const [windMode, setWindMode] = useState('gust');
    const [isWindPaused, setIsWindPaused] = useState(() =>
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    );
    const [layerPanelOpen, setLayerPanelOpen] = useState(false);

    const handleCycleWindUnit = useCallback(() => {
        setWindUnit((prev) => {
            const idx = WIND_UNITS.findIndex((u) => u.key === prev);
            return WIND_UNITS[(idx + 1) % WIND_UNITS.length].key;
        });
    }, []);

    const [windGrid, setWindGrid] = useState(null);
    const [windGridLoading, setWindGridLoading] = useState(false);
    const [windGridError, setWindGridError] = useState(null);
    const [windGridRetry, setWindGridRetry] = useState(0);

    const [pointWind, setPointWind] = useState(null);
    const [pointWindLoading, setPointWindLoading] = useState(false);
    const [pointWindError, setPointWindError] = useState(null);
    const [pointWindRetry, setPointWindRetry] = useState(0);

    const [basemapType, setBasemapType] = useState('satellite');
    const [quickRegion, setQuickRegion] = useState('Seluruh Indonesia');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchFocused, setSearchFocused] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isMapReady, setIsMapReady] = useState(false);
    const [mapError, setMapError] = useState(null);
    const [retryCounter, setRetryCounter] = useState(0);
    const [zoomState, setZoomState] = useState({ current: 4.75, min: 4.75 });

    // Normalisasi stasiun riil tanpa angka fallback rekaan.
    const allStations = useMemo(() => {
        if (!Array.isArray(initialStations)) return [];
        return initialStations
            .map((st, idx) => {
                const lat = Number(st.lat ?? st.latitude);
                const lng = Number(st.lng ?? st.longitude);
                if (Number.isNaN(lat) || Number.isNaN(lng) || (lat === 0 && lng === 0)) {
                    return null;
                }

                const rawIspu = st.ispu ?? st.aqi ?? null;
                const ispu = rawIspu !== null && rawIspu !== '' && !Number.isNaN(Number(rawIspu))
                    ? Number(rawIspu)
                    : null;

                const rawPm25 = st.pm25 ?? null;
                const pm25 = rawPm25 !== null && rawPm25 !== '' && !Number.isNaN(Number(rawPm25))
                    ? Number(rawPm25)
                    : null;

                return {
                    ...st,
                    id: st.id ?? `st-${idx}`,
                    name: st.name ?? 'Stasiun Pemantau ISPU',
                    slug: st.slug ?? '',
                    province: st.province?.name ?? st.province ?? 'Indonesia',
                    province_slug: st.province_slug ?? st.province?.slug ?? '',
                    lat,
                    lng,
                    ispu,
                    pm25,
                    critical_pollutant: st.critical_pollutant ?? null,
                    has_reading: st.has_reading ?? (ispu !== null || pm25 !== null),
                    measured_at: st.measured_at ?? null,
                };
            })
            .filter(Boolean);
    }, [initialStations]);

    // Normalisasi titik panas riil tanpa fallback demo.
    const allHotspots = useMemo(() => {
        if (!Array.isArray(initialHotspots)) return [];
        return initialHotspots
            .map((spot, idx) => {
                const lat = Number(spot.lat ?? spot.latitude);
                const lng = Number(spot.lng ?? spot.longitude);
                if (Number.isNaN(lat) || Number.isNaN(lng) || (lat === 0 && lng === 0)) {
                    return null;
                }
                const conf = spot.confidence !== null && spot.confidence !== undefined && !Number.isNaN(Number(spot.confidence))
                    ? Number(spot.confidence)
                    : null;
                const frp = spot.frp !== null && spot.frp !== undefined && !Number.isNaN(Number(spot.frp))
                    ? Number(spot.frp)
                    : null;

                return {
                    ...spot,
                    id: spot.id ?? `hs-${idx}`,
                    lat,
                    lng,
                    confidence: conf,
                    frp,
                    province: spot.province ?? 'Indonesia',
                };
            })
            .filter(Boolean);
    }, [initialHotspots]);

    const searchResults = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (q.length < 2) return [];
        return allStations
            .filter(
                (st) =>
                    st.name.toLowerCase().includes(q) ||
                    st.province.toLowerCase().includes(q)
            )
            .slice(0, 6);
    }, [allStations, searchQuery]);

    const applyBasemap = useCallback((type) => {
        if (!mapInstanceRef.current || !LRef.current) return;
        const L = LRef.current;
        const map = mapInstanceRef.current;
        const config = BASEMAP_CONFIGS[type] || BASEMAP_CONFIGS.satellite;

        if (tileGroupRef.current) {
            tileGroupRef.current.clearLayers();
            map.removeLayer(tileGroupRef.current);
        }

        const layers = [
            L.tileLayer(config.base, {
                attribution: config.attribution,
                maxNativeZoom: config.maxNativeZoom,
                maxZoom: config.maxZoom,
                noWrap: true,
            }),
        ];

        if (config.labels) {
            layers.push(
                L.tileLayer(config.labels, {
                    maxNativeZoom: config.labelsMaxNativeZoom ?? config.maxNativeZoom,
                    maxZoom: config.maxZoom,
                    opacity: 0.95,
                    noWrap: true,
                })
            );
        }

        const group = L.layerGroup(layers).addTo(map);
        group.eachLayer((l) => l.bringToBack?.());
        tileGroupRef.current = group;
    }, []);

    // Inisialisasi Leaflet + MarkerCluster.
    useEffect(() => {
        let isMounted = true;
        setMapError(null);

        async function initLeaflet() {
            if (mapInstanceRef.current || !mapContainerRef.current) return;

            try {
                const leafletMod = await import('leaflet');
                const L = leafletMod.default || leafletMod;
                if (typeof window !== 'undefined') {
                    window.L = L;
                }
                await import('leaflet/dist/leaflet.css');
                await import('leaflet.markercluster/dist/MarkerCluster.css');
                await import('leaflet.markercluster/dist/MarkerCluster.Default.css');
                await import('leaflet.markercluster');

                if (!isMounted || !mapContainerRef.current) return;
                LRef.current = L;

                const indonesiaMaxBounds = L.latLngBounds(
                    L.latLng(INDONESIA_MAX_BOUNDS[0][0], INDONESIA_MAX_BOUNDS[0][1]),
                    L.latLng(INDONESIA_MAX_BOUNDS[1][0], INDONESIA_MAX_BOUNDS[1][1])
                );

                const map = L.map(mapContainerRef.current, {
                    center: INDONESIA_CENTER,
                    zoom: 5,
                    minZoom: 4.25,
                    maxZoom: MAX_MAP_ZOOM,
                    zoomSnap: 0.25,
                    zoomDelta: 0.5,
                    wheelPxPerZoomLevel: 90,
                    maxBounds: indonesiaMaxBounds,
                    maxBoundsViscosity: 1.0,
                    bounceAtZoomLimits: false,
                    zoomControl: false,
                    attributionControl: true,
                });

                const syncIndonesiaMinZoom = (resetToMin = false) => {
                    const nextMin = computeIndonesiaMinZoom(map, L);
                    minZoomLimitRef.current = nextMin;
                    map.setMinZoom(nextMin);
                    if (resetToMin || map.getZoom() < nextMin) {
                        map.setView(INDONESIA_CENTER, nextMin, { animate: false });
                    }
                    setZoomState({ current: map.getZoom(), min: nextMin });
                };

                syncIndonesiaMinZoom(true);

                map.on('zoomend', () => {
                    setZoomState((prev) => ({ ...prev, current: map.getZoom() }));
                });
                map.on('resize', () => {
                    syncIndonesiaMinZoom(false);
                });

                mapInstanceRef.current = map;
                applyBasemap('satellite');

                if (typeof L.markerClusterGroup === 'function') {
                    ispuClusterLayerRef.current = L.markerClusterGroup({
                        showCoverageOnHover: false,
                        maxClusterRadius: 42,
                        disableClusteringAtZoom: 15,
                        spiderfyOnMaxZoom: true,
                        iconCreateFunction: (cluster) => {
                            const markers = cluster.getAllChildMarkers();
                            const count = markers.length;
                            let maxIspu = -1;
                            markers.forEach((m) => {
                                const val = m.options?.ispuValue;
                                if (typeof val === 'number' && val > maxIspu) {
                                    maxIspu = val;
                                }
                            });
                            const cat = maxIspu >= 0 ? getIspuCategory(maxIspu) : NO_DATA_STYLE;
                            const bg = cat?.pinBg || NO_DATA_STYLE.pinBg;
                            const text = cat?.pinText || NO_DATA_STYLE.pinText;
                            const size = count >= 25 ? 42 : count >= 10 ? 38 : 34;

                            return L.divIcon({
                                html: `<div class="ispu-cluster-bubble" style="background-color:${bg};color:${text};width:${size}px;height:${size}px;"><span>${count}</span></div>`,
                                className: 'ispu-cluster-marker',
                                iconSize: L.point(size, size),
                            });
                        },
                    }).addTo(map);
                } else {
                    ispuClusterLayerRef.current = L.layerGroup().addTo(map);
                }

                fireMarkersLayerRef.current = L.layerGroup().addTo(map);
                cityWindLayerRef.current = L.layerGroup().addTo(map);
                clickTargetLayerRef.current = L.layerGroup().addTo(map);

                setIsMapReady(true);
            } catch (err) {
                console.error('Gagal menginisialisasi peta Leaflet:', err);
                if (isMounted) {
                    setMapError('Peta interaktif gagal dimuat. Periksa koneksi internet Anda lalu coba muat ulang.');
                }
            }
        }

        initLeaflet();

        const onFullscreenChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement));
            setTimeout(() => {
                mapInstanceRef.current?.invalidateSize();
                syncCanvasSizeRef.current();
            }, 200);
        };
        document.addEventListener('fullscreenchange', onFullscreenChange);

        return () => {
            isMounted = false;
            document.removeEventListener('fullscreenchange', onFullscreenChange);
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
            setIsMapReady(false);
        };
    }, [applyBasemap, retryCounter]);

    // Ikuti perubahan preferensi gerakan sistem pengguna (prefers-reduced-motion).
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = (e) => setIsWindPaused(e.matches);
        mq.addEventListener?.('change', onChange);
        return () => mq.removeEventListener?.('change', onChange);
    }, []);

    // Bersihkan detail titik jika penanda ikut terhapus oleh filter aktif.
    useEffect(() => {
        if (!selectedItem) return;
        if (selectedItem.type === 'fire') {
            const stillExists = allHotspots.some((s) => s.id === selectedItem.data?.id);
            if (!stillExists) setSelectedItem(null);
        } else if (selectedItem.type === 'ispu') {
            const stillExists = allStations.some((s) => s.id === selectedItem.data?.id);
            if (!stillExists) setSelectedItem(null);
        }
    }, [allHotspots, allStations, selectedItem]);

    // Tutup drawer detail dengan tombol Escape.
    useEffect(() => {
        if (!selectedItem) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setSelectedItem(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedItem]);

    useEffect(() => {
        if (isMapReady) {
            applyBasemap(basemapType);
        }
    }, [basemapType, isMapReady, applyBasemap]);

    // Sinkronkan kamera peta saat activeStation atau activeProvince berubah dari filter halaman.
    useEffect(() => {
        if (!mapInstanceRef.current || !isMapReady) return;
        const map = mapInstanceRef.current;

        const targetLat = activeStation?.latitude ?? activeStation?.lat;
        const targetLng = activeStation?.longitude ?? activeStation?.lng;

        if (targetLat != null && targetLng != null && !Number.isNaN(Number(targetLat)) && !Number.isNaN(Number(targetLng))) {
            map.flyTo([Number(targetLat), Number(targetLng)], 10, { duration: 0.9 });
            return;
        }

        if (activeProvince?.center_lat != null && activeProvince?.center_lng != null) {
            const lat = Number(activeProvince.center_lat);
            const lng = Number(activeProvince.center_lng);
            if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
                map.flyTo([lat, lng], 7, { duration: 0.9 });
                return;
            }
        }

        if (!activeProvince && !activeStation) {
            map.flyTo(INDONESIA_CENTER, minZoomLimitRef.current, { duration: 0.8 });
        }
    }, [activeProvince, activeStation, isMapReady]);

    // Render pin stasiun ISPU (5 kategori resmi Permen LHK 14/2020).
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !ispuClusterLayerRef.current) return;
        const L = LRef.current;
        const layer = ispuClusterLayerRef.current;
        layer.clearLayers();

        if (!layerIspu) return;

        const markers = [];

        allStations.forEach((station) => {
            const cat = station.ispu !== null ? getIspuCategory(station.ispu) : NO_DATA_STYLE;
            const style = cat || NO_DATA_STYLE;
            const isSelected =
                (selectedItem?.type === 'ispu' && selectedItem?.data?.slug === station.slug) ||
                (activeStation?.slug && activeStation.slug === station.slug);

            const displayText = station.ispu !== null ? String(station.ispu) : '-';

            const customIcon = L.divIcon({
                className: 'aqi-pin-marker',
                html: `
                    <div class="aqi-pin-container ${isSelected ? 'selected' : ''}">
                        <div class="aqi-pin-bubble" style="background-color: ${style.pinBg}; color: ${style.pinText};">
                            <span>${displayText}</span>
                        </div>
                    </div>
                `,
                iconSize: [36, 36],
                iconAnchor: [18, 18],
            });

            const marker = L.marker([station.lat, station.lng], {
                icon: customIcon,
                title: station.ispu !== null
                    ? `${station.name} (ISPU: ${station.ispu}, ${style.label})`
                    : `${station.name} (Belum ada data ISPU)`,
                zIndexOffset: isSelected ? 1000 : 500,
                ispuValue: station.ispu,
            });

            marker.on('click', () => {
                setSelectedItem({ type: 'ispu', data: station });
                mapInstanceRef.current?.panTo([station.lat, station.lng], { animate: true, duration: 0.45 });
            });

            markers.push(marker);
        });

        if (typeof layer.addLayers === 'function') {
            layer.addLayers(markers);
        } else {
            markers.forEach((m) => m.addTo(layer));
        }
    }, [allStations, layerIspu, selectedItem, activeStation, isMapReady]);

    // Render titik panas aktif (tanpa animasi denyut tak terbatas).
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !fireMarkersLayerRef.current) return;
        const L = LRef.current;
        const layer = fireMarkersLayerRef.current;
        layer.clearLayers();

        if (!layerFires) return;

        allHotspots.forEach((spot) => {
            const isSelected = selectedItem?.type === 'fire' && selectedItem?.data?.id === spot.id;

            const fireIcon = L.divIcon({
                className: 'unified-fire-marker',
                html: `
                    <div class="unified-fire-pin-container ${isSelected ? 'selected' : ''}">
                        <div class="unified-fire-bubble">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
                            </svg>
                        </div>
                    </div>
                `,
                iconSize: [34, 34],
                iconAnchor: [17, 17],
            });

            const marker = L.marker([spot.lat, spot.lng], {
                icon: fireIcon,
                title: `Titik Panas di ${spot.province}${spot.frp !== null ? ` (FRP: ${spot.frp} MW)` : ''}`,
                zIndexOffset: isSelected ? 1200 : 700,
            });

            marker.on('click', () => {
                setSelectedItem({ type: 'fire', data: spot });
                if (onSelectHotspot) onSelectHotspot(spot);
                mapInstanceRef.current?.panTo([spot.lat, spot.lng], { animate: true, duration: 0.45 });
            });

            marker.addTo(layer);
        });
    }, [allHotspots, layerFires, selectedItem, onSelectHotspot, isMapReady]);

    // Render lencana angka kecepatan + arah angin 18 kota utama Indonesia bergaya Zoom Earth Values.
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !cityWindLayerRef.current) return;
        const L = LRef.current;
        const layer = cityWindLayerRef.current;
        layer.clearLayers();

        if (!layerWind || !layerWindValues || !windGrid) return;

        INDONESIA_WIND_CITIES.forEach((city) => {
            const sample = interpolateWindAtLatLng(windGrid, city.lat, city.lng);
            if (!sample) return;

            const activeMs = windMode === 'gust' ? sample.gustMs : sample.speedMs;
            const activeKmh = windMode === 'gust' ? sample.gustKmh : sample.speedKmh;
            const conv = convertWindSpeedFromMs(activeMs, windUnit);
            const badge = getCityBadgeColors(activeKmh);

            const cityIcon = L.divIcon({
                className: 'zoom-earth-city-wind-marker',
                html: `
                    <div class="ze-city-wind-wrap">
                        <span class="ze-city-name">${city.name}</span>
                        <span class="ze-city-pill" style="background-color:${badge.bg};color:${badge.text};">
                            <span>${conv.intFormatted}</span>
                            <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${Math.round(sample.toDeg)}deg)">
                                <path d="M12 19V5"/>
                                <path d="m5 12 7-7 7 7"/>
                            </svg>
                        </span>
                    </div>
                `,
                iconSize: [86, 38],
                iconAnchor: [43, 19],
            });

            const marker = L.marker([city.lat, city.lng], {
                icon: cityIcon,
                title: `${city.name}: ${conv.formatted} ${conv.unitLabel} (Hembusan ${Math.round(sample.gustKmh)} km/jam, arah dari ${sample.fromCompass})`,
                zIndexOffset: 380,
            });

            marker.on('click', (e) => {
                if (e?.originalEvent) {
                    L.DomEvent.stopPropagation(e.originalEvent);
                }
                setSelectedItem({
                    type: 'wind',
                    data: {
                        id: `city-${city.slug}`,
                        name: city.name,
                        province: `Titik Cuaca Kota (${formatDmsCoord(city.lat, city.lng)})`,
                        lat: city.lat,
                        lng: city.lng,
                        ...sample,
                    },
                });
            });

            marker.addTo(layer);
        });
    }, [windGrid, layerWind, layerWindValues, windUnit, windMode, isMapReady]);

    // Render cincin target Zoom Earth (◎) dan tangkap klik titik bebas di peta untuk inspeksi kecepatan angin.
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !clickTargetLayerRef.current) return undefined;
        const L = LRef.current;
        const map = mapInstanceRef.current;
        const targetLayer = clickTargetLayerRef.current;
        targetLayer.clearLayers();

        if (selectedItem?.type === 'wind' && selectedItem?.data?.lat != null && selectedItem?.data?.lng != null) {
            const targetIcon = L.divIcon({
                className: 'zoom-earth-click-target-marker',
                html: '<div class="ze-click-target-ring"><div class="ze-click-target-dot"></div></div>',
                iconSize: [22, 22],
                iconAnchor: [11, 11],
            });
            L.marker([selectedItem.data.lat, selectedItem.data.lng], {
                icon: targetIcon,
                interactive: false,
                zIndexOffset: 1400,
            }).addTo(targetLayer);
        }

        const handleMapClick = (e) => {
            if (!layerWind || !windGrid || !e?.latlng) return;
            const { lat, lng } = e.latlng;
            const sample = interpolateWindAtLatLng(windGrid, lat, lng);
            if (!sample) return;

            setSelectedItem({
                type: 'wind',
                data: {
                    id: `coord-${lat.toFixed(3)}-${lng.toFixed(3)}`,
                    name: formatDmsCoord(lat, lng),
                    province: 'Titik Koordinat Peta Indonesia',
                    lat,
                    lng,
                    ...sample,
                },
            });
        };

        map.on('click', handleMapClick);
        return () => {
            map.off('click', handleMapClick);
        };
    }, [isMapReady, layerWind, windGrid, selectedItem]);

    // Render heatmap sebaran ISPU dari RGB resmi semua 5 kategori.
    const clearHeatmap = useCallback(() => {
        if (!heatmapCanvasRef.current) return;
        const canvas = heatmapCanvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }, []);

    const drawHeatmap = useCallback(() => {
        if (!heatmapCanvasRef.current || !mapInstanceRef.current) return;
        const canvas = heatmapCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const map = mapInstanceRef.current;

        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        if (!layerHeatmap) return;

        const zoom = map.getZoom();
        const baseRadius = Math.max(50, Math.round(40 * Math.pow(1.2, zoom - 4)));

        allStations.forEach((station) => {
            if (station.ispu === null) return;
            const pt = map.latLngToContainerPoint([station.lat, station.lng]);
            if (pt.x < -baseRadius * 2 || pt.x > width + baseRadius * 2 || pt.y < -baseRadius * 2 || pt.y > height + baseRadius * 2) {
                return;
            }

            const cat = getIspuCategory(station.ispu) || NO_DATA_STYLE;
            const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, baseRadius);
            grad.addColorStop(0, `rgba(${cat.rgb}, 0.42)`);
            grad.addColorStop(0.5, `rgba(${cat.rgb}, 0.20)`);
            grad.addColorStop(0.85, `rgba(${cat.rgb}, 0.06)`);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseRadius, 0, Math.PI * 2);
            ctx.fill();
        });
    }, [allStations, layerHeatmap]);

    const syncCanvasSize = useCallback(() => {
        if (!mapContainerRef.current || !heatmapCanvasRef.current) return;
        const rect = mapContainerRef.current.getBoundingClientRect();
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (w === 0 || h === 0) return;

        heatmapCanvasRef.current.width = w;
        heatmapCanvasRef.current.height = h;
        drawHeatmap();
    }, [drawHeatmap]);

    useEffect(() => {
        syncCanvasSizeRef.current = syncCanvasSize;
    }, [syncCanvasSize]);

    useEffect(() => {
        if (!mapInstanceRef.current || !isMapReady) return;
        const map = mapInstanceRef.current;

        syncCanvasSize();

        map.on('movestart', clearHeatmap);
        map.on('zoomstart', clearHeatmap);
        map.on('moveend', drawHeatmap);
        map.on('zoomend', drawHeatmap);
        map.on('resize', syncCanvasSize);

        return () => {
            map.off('movestart', clearHeatmap);
            map.off('zoomstart', clearHeatmap);
            map.off('moveend', drawHeatmap);
            map.off('zoomend', drawHeatmap);
            map.off('resize', syncCanvasSize);
        };
    }, [isMapReady, syncCanvasSize, clearHeatmap, drawHeatmap]);

    useEffect(() => {
        if (isMapReady) {
            drawHeatmap();
        }
    }, [isMapReady, layerHeatmap, drawHeatmap]);

    // Muat medan vektor kecepatan dan arah angin reguler (U, V dalam m/s) untuk animasi streamline.
    useEffect(() => {
        if (!layerWind) {
            setWindGridLoading(false);
            setWindGridError(null);
            return undefined;
        }

        const controller = new AbortController();
        setWindGridLoading(true);
        setWindGridError(null);

        fetchIndonesiaWindGrid(controller.signal, windGridRetry > 0)
            .then((payload) => {
                setWindGrid(payload.grid || null);
                setWindGridLoading(false);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') return;
                setWindGridError(err?.message || 'Gagal memuat medan kecepatan angin Indonesia.');
                setWindGridLoading(false);
            });

        return () => controller.abort();
    }, [layerWind, windGridRetry]);

    // Muat telemetri angin spesifik untuk stasiun ISPU atau titik panas yang sedang dipilih di peta.
    useEffect(() => {
        if (!selectedItem) {
            setPointWind(null);
            setPointWindLoading(false);
            setPointWindError(null);
            return;
        }

        const lat = selectedItem.data?.lat ?? selectedItem.data?.latitude;
        const lng = selectedItem.data?.lng ?? selectedItem.data?.longitude;
        if (lat == null || lng == null) {
            setPointWind(null);
            return;
        }

        const controller = new AbortController();
        setPointWindLoading(true);
        setPointWindError(null);

        fetchPointWind(
            lat,
            lng,
            selectedItem.data?.name || selectedItem.data?.province || '',
            controller.signal,
            pointWindRetry > 0
        )
            .then((data) => {
                setPointWind(data);
                setPointWindLoading(false);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') return;
                setPointWindError(err?.message || 'Data angin titik ini sementara tidak tersedia.');
                setPointWindLoading(false);
            });

        return () => controller.abort();
    }, [selectedItem, pointWindRetry]);

    const handleJumpToRegion = (regionName) => {
        setQuickRegion(regionName);
        const reg = QUICK_REGIONS.find((r) => r.name === regionName);
        if (reg && mapInstanceRef.current) {
            const targetZoom = reg.fitIndonesia ? minZoomLimitRef.current : Math.max(reg.zoom, minZoomLimitRef.current);
            mapInstanceRef.current.flyTo(reg.center, targetZoom, { duration: 1 });
        }
    };

    const handleSelectSearchResult = (station) => {
        setSearchQuery(station.name);
        setSearchFocused(false);
        setSelectedItem({ type: 'ispu', data: station });
        if (mapInstanceRef.current) {
            mapInstanceRef.current.flyTo([station.lat, station.lng], 11, { duration: 0.9 });
        }
    };

    const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
    const handleZoomOut = () => mapInstanceRef.current?.zoomOut();

    const handleResetView = () => {
        setQuickRegion('Seluruh Indonesia');
        setSelectedItem(null);
        if (!mapInstanceRef.current) return;
        mapInstanceRef.current.flyTo(INDONESIA_CENTER, minZoomLimitRef.current, { duration: 0.9 });
    };

    const handleToggleFullscreen = () => {
        if (!mapWrapperRef.current) return;
        if (!document.fullscreenElement) {
            mapWrapperRef.current.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    };

    const activeLayerCount = [layerIspu, layerFires, layerWind, layerWindValues, layerHeatmap].filter(Boolean).length;

    return (
        <div
            ref={mapWrapperRef}
            className={cn(
                'relative w-full rounded-xl overflow-hidden border border-[#D1D5DB] shadow-md transition-all duration-200 flex flex-col bg-[#F3F4F6]',
                isFullscreen && 'rounded-none border-none h-screen'
            )}
        >
            {/* Toolbar Navigasi, Pencarian Stasiun & Basemap */}
            <div className="bg-white px-3 sm:px-4 py-2.5 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2.5 z-30">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                    {/* Lompat Wilayah */}
                    <div className="flex items-center bg-[#F9FAFB] rounded-lg border border-[#D1D5DB] px-2.5 min-h-[44px] sm:min-h-[38px] text-xs text-[#1E242B] focus-within:ring-2 focus-within:ring-[#1E242B]">
                        <Navigation className="w-3.5 h-3.5 text-[#B93F14] mr-1.5 shrink-0" aria-hidden="true" />
                        <label htmlFor="map-quick-region" className="sr-only">Fokus Wilayah Peta</label>
                        <select
                            id="map-quick-region"
                            value={quickRegion}
                            onChange={(e) => handleJumpToRegion(e.target.value)}
                            className="bg-transparent font-semibold cursor-pointer pr-2 text-xs text-[#1E242B] focus:outline-none"
                        >
                            {QUICK_REGIONS.map((r) => (
                                <option key={r.name} value={r.name}>
                                    {r.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Pencarian Stasiun / Provinsi */}
                    <div className="relative flex-1 min-w-[180px] max-w-xs">
                        <label htmlFor="map-station-search" className="sr-only">Cari stasiun atau provinsi di peta</label>
                        <div className="flex items-center bg-[#F9FAFB] rounded-lg border border-[#D1D5DB] px-2.5 min-h-[44px] sm:min-h-[38px] focus-within:ring-2 focus-within:ring-[#1E242B]">
                            <Search className="w-3.5 h-3.5 text-[#525866] mr-1.5 shrink-0" aria-hidden="true" />
                            <input
                                id="map-station-search"
                                type="search"
                                value={searchQuery}
                                onFocus={() => setSearchFocused(true)}
                                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari stasiun atau provinsi..."
                                className="w-full bg-transparent text-xs text-[#1E242B] placeholder-[#525866] focus:outline-none"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Hapus pencarian stasiun"
                                    className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center text-[#525866] hover:text-[#1E242B] rounded cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        {searchFocused && searchQuery.trim().length >= 2 && (
                            <div
                                role="listbox"
                                aria-label="Hasil pencarian stasiun"
                                className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#D1D5DB] rounded-lg shadow-xl z-50 max-h-64 overflow-y-auto"
                            >
                                {searchResults.length > 0 ? (
                                    searchResults.map((st) => {
                                        const cat = st.ispu !== null ? getIspuCategory(st.ispu) : NO_DATA_STYLE;
                                        return (
                                            <button
                                                key={st.id}
                                                type="button"
                                                role="option"
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => handleSelectSearchResult(st)}
                                                className="w-full text-left px-3 py-2.5 text-xs hover:bg-[#F3F4F6] flex items-center justify-between gap-2 border-b border-[#F3F4F6] last:border-b-0 cursor-pointer"
                                            >
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-[#1E242B] truncate">{st.name}</div>
                                                    <div className="text-[11px] text-[#525866] truncate">{st.province}</div>
                                                </div>
                                                <span
                                                    className="px-2 py-0.5 rounded font-mono font-bold text-[11px] shrink-0"
                                                    style={{ backgroundColor: cat.pinBg, color: cat.pinText }}
                                                >
                                                    {st.ispu !== null ? st.ispu : '-'}
                                                </span>
                                            </button>
                                        );
                                    })
                                ) : (
                                    <div className="px-3 py-3 text-xs text-[#525866]">
                                        Tidak ada stasiun yang cocok dengan "{searchQuery}".
                                    </div>
                                )}
                            </div>
                        )}
                        <span className="sr-only" aria-live="polite">
                            {searchQuery.trim().length >= 2 ? `${searchResults.length} stasiun ditemukan` : ''}
                        </span>
                    </div>

                    {/* Basemap Switcher */}
                    <div
                        role="group"
                        aria-label="Pilihan peta dasar"
                        className="flex items-center bg-[#F9FAFB] p-0.5 rounded-lg border border-[#D1D5DB]"
                    >
                        {Object.entries(BASEMAP_CONFIGS).map(([key, item]) => (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={basemapType === key}
                                onClick={() => setBasemapType(key)}
                                className={cn(
                                    'px-2.5 min-h-[44px] sm:min-h-[36px] rounded-md text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]',
                                    basemapType === key
                                        ? 'bg-[#1E242B] text-white'
                                        : 'text-[#374151] hover:text-[#1E242B] hover:bg-[#E5E7EB]/60'
                                )}
                            >
                                {item.shortLabel}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tombol Reset & Layar Penuh */}
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={handleResetView}
                        aria-label="Pusatkan peta ke seluruh Indonesia"
                        title="Pusatkan ke seluruh Indonesia"
                        className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] inline-flex items-center justify-center rounded-lg bg-[#F9FAFB] text-[#1E242B] border border-[#D1D5DB] hover:bg-[#E5E7EB] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                    >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        aria-label={isFullscreen ? 'Keluar layar penuh' : 'Tampilkan peta layar penuh'}
                        title={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
                        className="min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] inline-flex items-center justify-center rounded-lg bg-[#1E242B] text-white hover:bg-[#374151] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                    >
                        {isFullscreen
                            ? <Minimize2 className="w-4 h-4" aria-hidden="true" />
                            : <Maximize2 className="w-4 h-4" aria-hidden="true" />}
                    </button>
                </div>
            </div>

            {/* Viewport Peta Leaflet */}
            <div className={cn('relative w-full overflow-hidden bg-[#CFE2F3]', isFullscreen ? 'flex-1 h-full' : heightClass)}>
                <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-10" />

                <canvas
                    ref={heatmapCanvasRef}
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none z-20"
                    style={{ mixBlendMode: 'multiply', opacity: 0.85 }}
                />

                <WindStreamlineCanvas
                    mapInstance={mapInstanceRef.current}
                    isMapReady={isMapReady}
                    windGrid={windGrid}
                    active={layerWind}
                    paused={isWindPaused}
                    isDarkBasemap={basemapType === 'satellite' || basemapType === 'dark'}
                    windMode={windMode}
                />

                {/* Loading State saat Leaflet inisialisasi */}
                {!isMapReady && !mapError && (
                    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#F8F9FA]/90 p-4">
                        <LoadingState message="Memuat peta pemantauan ISPU Indonesia..." size="sm" />
                    </div>
                )}

                {/* Error State saat peta gagal dimuat */}
                {mapError && (
                    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#F8F9FA]/95 p-4">
                        <ErrorState
                            title="Peta Tidak Dapat Dimuat"
                            description={mapError}
                            onRetry={() => setRetryCounter((c) => c + 1)}
                            className="max-w-md"
                        />
                    </div>
                )}

                {/* Kontrol Lapisan Data (Dapat Dilipat pada Layar Mobile) */}
                <div className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2">
                    <button
                        type="button"
                        onClick={() => setLayerPanelOpen((open) => !open)}
                        aria-expanded={layerPanelOpen}
                        aria-controls="map-layer-controls"
                        className="sm:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg bg-[#1E242B] text-white text-xs font-semibold shadow-md border border-white/15 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                        <Layers className="w-4 h-4" aria-hidden="true" />
                        <span>Lapisan ({activeLayerCount}/5)</span>
                    </button>

                    <div
                        id="map-layer-controls"
                        className={cn(
                            'flex-col gap-1.5 w-60 bg-white/95 p-2 rounded-xl border border-[#D1D5DB] shadow-md',
                            layerPanelOpen ? 'flex' : 'hidden sm:flex'
                        )}
                    >
                        <span className="text-[11px] font-bold text-[#1E242B] px-1">
                            Lapisan Peta
                        </span>

                        <button
                            type="button"
                            aria-pressed={layerIspu}
                            onClick={() => setLayerIspu((v) => !v)}
                            className={cn('iqair-filter-pill', layerIspu ? 'active' : 'inactive')}
                        >
                            <span className="flex items-center gap-2 truncate">
                                <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">Stasiun ISPU ({allStations.length})</span>
                            </span>
                            {layerIspu && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>

                        <button
                            type="button"
                            aria-pressed={layerFires}
                            onClick={() => setLayerFires((v) => !v)}
                            className={cn('iqair-filter-pill', layerFires ? 'active' : 'inactive')}
                        >
                            <span className="flex items-center gap-2 truncate">
                                <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">Titik Panas ({allHotspots.length})</span>
                            </span>
                            {layerFires && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>

                        <button
                            type="button"
                            aria-pressed={layerWind}
                            onClick={() => setLayerWind((v) => !v)}
                            className={cn('iqair-filter-pill', layerWind ? 'active' : 'inactive')}
                        >
                            <span className="flex items-center gap-2 truncate">
                                <Wind className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">Hembusan &amp; Vektor Angin</span>
                            </span>
                            {layerWind && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>

                        <button
                            type="button"
                            aria-pressed={layerWindValues}
                            onClick={() => setLayerWindValues((v) => !v)}
                            className={cn('iqair-filter-pill', layerWindValues ? 'active' : 'inactive')}
                        >
                            <span className="flex items-center gap-2 truncate">
                                <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">Angka Kecepatan Kota</span>
                            </span>
                            {layerWindValues && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>

                        <button
                            type="button"
                            aria-pressed={layerHeatmap}
                            onClick={() => setLayerHeatmap((v) => !v)}
                            className={cn('iqair-filter-pill', layerHeatmap ? 'active' : 'inactive')}
                        >
                            <span className="flex items-center gap-2 truncate">
                                <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">Sebaran Warna ISPU</span>
                            </span>
                            {layerHeatmap && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>
                    </div>
                </div>

                {/* Kontrol Zoom (Tersembunyi di Mobile saat Drawer Terbuka agar Tidak Bertabrakan) */}
                <div
                    className={cn(
                        'absolute bottom-28 right-3 z-30 flex flex-col rounded-lg bg-white shadow-md border border-[#D1D5DB] overflow-hidden',
                        selectedItem && 'hidden sm:flex'
                    )}
                >
                    <button
                        type="button"
                        onClick={handleZoomIn}
                        disabled={zoomState.current >= MAX_MAP_ZOOM - 0.01}
                        aria-label="Perbesar peta"
                        title="Perbesar"
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center hover:bg-[#F3F4F6] transition-colors border-b border-[#E5E7EB] text-[#1E242B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1E242B]"
                    >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={handleZoomOut}
                        disabled={zoomState.current <= zoomState.min + 0.01}
                        aria-label="Perkecil peta"
                        title={
                            zoomState.current <= zoomState.min + 0.01
                                ? 'Batas maksimal zoom keluar wilayah Indonesia'
                                : 'Perkecil'
                        }
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center hover:bg-[#F3F4F6] transition-colors text-[#1E242B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1E242B]"
                    >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                </div>

                {/* Kartu Detail Titik Terpilih */}
                {selectedItem && (
                    <div
                        role="region"
                        aria-label="Detail titik terpilih di peta"
                        className="absolute bottom-6 left-3 right-3 sm:right-auto sm:top-3 sm:bottom-auto sm:w-96 max-h-[75%] overflow-y-auto z-40 bg-[#1E242B]/95 backdrop-blur-md border border-white/20 rounded-xl shadow-2xl p-4 text-white select-text"
                    >
                        <div className="flex items-start justify-between gap-3 mb-2.5">
                            <div className="min-w-0">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#F4A261] block">
                                    {selectedItem.type === 'ispu'
                                        ? 'Stasiun Resmi ISPU Net KLHK'
                                        : selectedItem.type === 'wind'
                                            ? 'Inspeksi Kecepatan & Hembusan Angin'
                                            : `Titik Panas Satelit (${hotspotWindowDays} Hari Terakhir)`}
                                </span>
                                <h3 className="text-sm sm:text-base font-extrabold font-display leading-tight text-white mt-0.5">
                                    {selectedItem.data.name || selectedItem.data.city || 'Titik Terpilih'}
                                </h3>
                                <div className="text-xs text-[#D1D5DB] mt-0.5">
                                    {selectedItem.data.province}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                aria-label="Tutup panel detail titik"
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#D1D5DB] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-white"
                            >
                                <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                        </div>

                        {selectedItem.type === 'ispu' && (() => {
                            const st = selectedItem.data;
                            const cat = st.ispu !== null ? getIspuCategory(st.ispu) : NO_DATA_STYLE;
                            return (
                                <div>
                                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/10 mb-2.5 gap-3">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div
                                                className="w-12 h-12 rounded-lg flex items-center justify-center font-extrabold font-display text-xl shrink-0"
                                                style={{ backgroundColor: cat.pinBg, color: cat.pinText }}
                                            >
                                                {st.ispu !== null ? st.ispu : '-'}
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-[11px] text-[#D1D5DB] uppercase tracking-wider block font-semibold">
                                                    Skor ISPU
                                                </span>
                                                <span className="text-sm font-bold text-white block truncate">
                                                    {cat.label}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="text-[11px] text-[#D1D5DB] uppercase tracking-wider block font-semibold">
                                                PM2.5
                                            </span>
                                            <span className="text-sm font-bold font-mono text-white block">
                                                {st.pm25 !== null ? `${st.pm25.toFixed(1)} µg/m³` : '-'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-1 text-xs text-[#D1D5DB] mb-2.5 border-t border-b border-white/10 py-2">
                                        {st.critical_pollutant && (
                                            <div className="flex justify-between gap-2">
                                                <span>Parameter Kritis</span>
                                                <span className="font-semibold text-white">{st.critical_pollutant}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between gap-2">
                                            <span>Waktu Observasi</span>
                                            <span className="font-medium text-white">
                                                {formatIndonesiaDateTime(st.measured_at)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <span>Koordinat</span>
                                            <span className="font-mono text-white">
                                                {st.lat.toFixed(4)}, {st.lng.toFixed(4)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mb-2.5">
                                        <WindTelemetryBlock
                                            wind={pointWind}
                                            loading={pointWindLoading}
                                            error={pointWindError}
                                            onRetry={() => setPointWindRetry((c) => c + 1)}
                                            theme="dark"
                                            compact
                                        />
                                    </div>

                                    <p className="text-xs text-[#E5E7EB] leading-relaxed bg-white/5 p-2.5 rounded-lg">
                                        {cat.advice}
                                    </p>

                                    {onSelectStation && (
                                        <button
                                            type="button"
                                            onClick={() => onSelectStation(st)}
                                            className="w-full mt-2.5 min-h-[44px] px-3 rounded-lg text-xs font-bold bg-[#C2410C] hover:bg-[#9A3412] text-white transition-colors cursor-pointer text-center flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                                        >
                                            Lihat Analisis Lengkap Stasiun
                                        </button>
                                    )}
                                </div>
                            );
                        })()}

                        {selectedItem.type === 'fire' && (() => {
                            const spot = selectedItem.data;
                            const confInfo = getConfidenceLevel(spot.confidence);
                            return (
                                <div>
                                    <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-500/40 mb-2.5 flex items-center justify-between gap-2">
                                        <div>
                                            <span className="text-[11px] uppercase font-bold text-red-200 block">
                                                Keyakinan Satelit
                                            </span>
                                            <span className="text-base font-extrabold text-white">
                                                {spot.confidence !== null ? `${spot.confidence}% (${confInfo.label})` : confInfo.label}
                                            </span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[11px] uppercase font-bold text-red-200 block">
                                                Radiasi Termal (FRP)
                                            </span>
                                            <span className="text-base font-extrabold text-white">
                                                {spot.frp !== null ? `${spot.frp} MW` : '-'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-1 text-xs text-[#D1D5DB] divide-y divide-white/10">
                                        <div className="flex justify-between py-1">
                                            <span>Sensor Satelit</span>
                                            <span className="font-semibold text-white">{spot.sensor || spot.source || '-'}</span>
                                        </div>
                                        <div className="flex justify-between py-1">
                                            <span>Waktu Deteksi</span>
                                            <span className="font-semibold text-white">{formatIndonesiaDateTime(spot.detected_at)}</span>
                                        </div>
                                        <div className="flex justify-between py-1">
                                            <span>Koordinat</span>
                                            <span className="font-mono text-white">
                                                {spot.lat.toFixed(4)}, {spot.lng.toFixed(4)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-2.5">
                                        <WindTelemetryBlock
                                            wind={pointWind}
                                            loading={pointWindLoading}
                                            error={pointWindError}
                                            onRetry={() => setPointWindRetry((c) => c + 1)}
                                            theme="dark"
                                            compact
                                        />
                                    </div>
                                </div>
                            );
                        })()}

                        {selectedItem.type === 'wind' && (() => {
                            const w = selectedItem.data;
                            const baseConv = convertWindSpeedFromMs(w.speedMs ?? 0, windUnit);
                            const gustConv = convertWindSpeedFromMs(w.gustMs ?? w.speedMs ?? 0, windUnit);
                            const baseBadge = getCityBadgeColors(w.speedKmh ?? 0);
                            const gustBadge = getCityBadgeColors(w.gustKmh ?? w.speedKmh ?? 0);
                            return (
                                <div>
                                    {/* Bar Rentang Kecepatan Rata-rata -> Hembusan (Gusts) Bergaya Zoom Earth */}
                                    <div className="p-3 rounded-xl bg-black/45 border border-white/15 mb-2.5">
                                        <div className="flex items-center justify-between text-[11px] font-bold text-[#CBD5E1] mb-1.5">
                                            <span>Kecepatan Rata-rata</span>
                                            <span>Hembusan (Gusts)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span
                                                className="px-2 py-1 rounded-md font-mono font-extrabold text-xs shrink-0"
                                                style={{ backgroundColor: baseBadge.bg, color: baseBadge.text }}
                                            >
                                                {baseConv.formatted}
                                            </span>
                                            <div
                                                className="flex-1 h-2.5 rounded-full border border-white/20"
                                                style={{ background: WIND_GRADIENT_CSS }}
                                            />
                                            <span
                                                className="px-2 py-1 rounded-md font-mono font-extrabold text-xs shrink-0"
                                                style={{ backgroundColor: gustBadge.bg, color: gustBadge.text }}
                                            >
                                                {gustConv.formatted} {gustConv.unitLabel}
                                            </span>
                                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/15 text-white shrink-0">
                                                <WindDirectionArrow toDeg={w.toDeg} size={15} />
                                            </span>
                                        </div>
                                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#E2E8F0]">
                                            <span>
                                                Arah dari <strong className="text-white">{w.fromCompass} ({w.fromShort}, {Math.round(w.fromDeg ?? 0)}°)</strong>
                                            </span>
                                            <span className="font-mono text-[#7CE6D8]">
                                                {w.lat.toFixed(3)}, {w.lng.toFixed(3)}
                                            </span>
                                        </div>
                                    </div>

                                    <WindTelemetryBlock
                                        wind={pointWind}
                                        loading={pointWindLoading}
                                        error={pointWindError}
                                        onRetry={() => setPointWindRetry((c) => c + 1)}
                                        theme="dark"
                                        compact
                                    />
                                </div>
                            );
                        })()}
                    </div>
                )}

                {/* Baris Bawah: Legenda Kecepatan Angin (Kiri) & Legenda Kategori ISPU (Kanan) sesuai tata letak ISPU KLH */}
                <div
                    className={cn(
                        'absolute bottom-6 left-3 right-3 z-30 flex flex-col xl:flex-row xl:items-end xl:justify-between gap-2 pointer-events-none',
                        selectedItem && 'hidden sm:flex'
                    )}
                >
                    <div>
                        {layerWind && (
                            <WindVelocityLegend
                                mapInstance={mapInstanceRef.current}
                                isMapReady={isMapReady}
                                windGrid={windGrid}
                                loading={windGridLoading}
                                error={windGridError}
                                onRetry={() => setWindGridRetry((c) => c + 1)}
                                paused={isWindPaused}
                                onTogglePause={() => setIsWindPaused((prev) => !prev)}
                                windUnit={windUnit}
                                onCycleUnit={handleCycleWindUnit}
                                windMode={windMode}
                                onChangeWindMode={setWindMode}
                            />
                        )}
                    </div>

                    <div
                        aria-label="Legenda skala resmi ISPU"
                        className="pointer-events-auto self-start xl:self-end max-w-full rounded-xl bg-[#121820]/90 border border-white/15 px-3.5 py-2.5 shadow-xl overflow-x-auto text-white"
                    >
                        <div className="text-[11px] font-bold text-center text-white mb-1.5 whitespace-nowrap">
                            Kategori Indeks Standar Pencemar Udara (ISPU)
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold whitespace-nowrap">
                            {ISPU_LEVELS.map((lvl) => (
                                <div key={lvl.key} className="flex flex-col items-center gap-0.5">
                                    <span
                                        className="px-2.5 py-0.5 rounded-full border border-white/25 font-extrabold"
                                        style={{ backgroundColor: lvl.pinBg, color: lvl.pinText }}
                                    >
                                        {lvl.ispuRange}
                                    </span>
                                    <span className="text-[10px] font-semibold text-[#F8FAFC]">
                                        {lvl.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
