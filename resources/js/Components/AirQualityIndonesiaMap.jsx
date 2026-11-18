import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    Wind,
    Layers,
    Activity,
    Radio,
    Search,
    Maximize2,
    Minimize2,
    RotateCcw,
    X,
    Navigation,
    Thermometer,
    Droplets,
    SlidersHorizontal,
    Globe2,
} from 'lucide-react';
import {
    INDONESIA_AQI_STATIONS,
    AQI_LEVELS,
    getAqiCategory,
    getIndonesiaWindVector,
} from '@/Data/indonesiaAirQualityStations';
import { cn } from '@/Lib/utils';

// Pilihan Tile Peta (100% Bebas API Key & Tanpa Watermark)
const BASEMAP_TILES = {
    dark: {
        name: 'Peta Gelap (High Contrast)',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
        maxZoom: 16,
    },
    satellite: {
        name: 'Citra Satelit',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS',
        maxZoom: 18,
    },
    street: {
        name: 'Peta Jalan',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        labels: null,
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS',
        maxZoom: 18,
    },
};

// Titik Lompat Cepat ke Kota & Wilayah di Indonesia
const QUICK_CITIES = [
    { name: 'Seluruh Indonesia', center: [-1.2, 117.5], zoom: 5 },
    { name: 'Palangka Raya (Kalteng)', center: [-2.2136, 113.9165], zoom: 10 },
    { name: 'Pontianak (Kalbar)', center: [-0.0263, 109.3425], zoom: 10 },
    { name: 'Banjarmasin (Kalsel)', center: [-3.3194, 114.5908], zoom: 10 },
    { name: 'Balikpapan & Samarinda', center: [-1.0, 117.0], zoom: 9 },
    { name: 'DKI Jakarta & Sekitarnya', center: [-6.2088, 106.8456], zoom: 10 },
    { name: 'Surabaya (Jatim)', center: [-7.2891, 112.7388], zoom: 11 },
    { name: 'Bandung (Jabar)', center: [-6.9175, 107.6191], zoom: 11 },
    { name: 'Pekanbaru & Riau', center: [0.5071, 101.4478], zoom: 9 },
    { name: 'Palembang (Sumsel)', center: [-2.9909, 104.7565], zoom: 10 },
    { name: 'Makassar (Sulsel)', center: [-5.1477, 119.4327], zoom: 10 },
    { name: 'Denpasar (Bali)', center: [-8.6705, 115.2126], zoom: 10 },
    { name: 'Jayapura (Papua)', center: [-2.5916, 140.6690], zoom: 9 },
];

export default function AirQualityIndonesiaMap({ onSelectStation = null }) {
    const mapWrapperRef = useRef(null);
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const tileGroupRef = useRef(null);
    const markersLayerRef = useRef(null);
    const LRef = useRef(null);

    // Canvas Refs untuk Aliran Angin dan Heatmap
    const windCanvasRef = useRef(null);
    const heatmapCanvasRef = useRef(null);
    const windAnimFrameRef = useRef(null);
    const windParticlesRef = useRef([]);

    // State Kontrol Lapisan & Tampilan
    const [showStations, setShowStations] = useState(true);
    const [showWind, setShowWind] = useState(true);
    const [showHeatmap, setShowHeatmap] = useState(true);
    const [stationFilter, setStationFilter] = useState('all'); // 'all' | 'official' | 'community'
    const [basemapType, setBasemapType] = useState('dark');
    const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);
    const [selectedStation, setSelectedStation] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isMapReady, setIsMapReady] = useState(false);

    // Filter daftar stasiun berdasarkan kategori dan pencarian
    const filteredStations = useMemo(() => {
        return INDONESIA_AQI_STATIONS.filter((st) => {
            if (stationFilter === 'official') {
                if (st.source_type !== 'government_official' && st.source_type !== 'us_embassy') {
                    return false;
                }
            } else if (stationFilter === 'community') {
                if (st.source_type !== 'community') {
                    return false;
                }
            }

            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    st.name.toLowerCase().includes(q) ||
                    st.city.toLowerCase().includes(q) ||
                    st.province.toLowerCase().includes(q) ||
                    st.island.toLowerCase().includes(q)
                );
            }

            return true;
        });
    }, [stationFilter, searchQuery]);

    // Ganti Tile Basemap secara aman tanpa reload peta
    const applyBasemap = useCallback((type) => {
        if (!mapInstanceRef.current || !LRef.current) return;
        const L = LRef.current;
        const map = mapInstanceRef.current;
        const config = BASEMAP_TILES[type] || BASEMAP_TILES.dark;

        if (tileGroupRef.current) {
            tileGroupRef.current.clearLayers();
            map.removeLayer(tileGroupRef.current);
        }

        const layers = [
            L.tileLayer(config.base, {
                attribution: config.attribution,
                maxZoom: config.maxZoom,
            }),
        ];

        if (config.labels) {
            layers.push(
                L.tileLayer(config.labels, {
                    maxZoom: config.maxZoom,
                    opacity: 0.95,
                })
            );
        }

        const group = L.layerGroup(layers).addTo(map);
        group.eachLayer((l) => l.bringToBack?.());
        tileGroupRef.current = group;
    }, []);

    // 1. Inisialisasi Peta Leaflet (Khusus Indonesia)
    useEffect(() => {
        let isMounted = true;

        async function initLeaflet() {
            if (mapInstanceRef.current || !mapContainerRef.current) return;

            try {
                const L = await import('leaflet');
                await import('leaflet/dist/leaflet.css');
                if (!isMounted || !mapContainerRef.current) return;
                LRef.current = L;

                const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

                // Batas Koordinat Kepulauan Indonesia
                const indonesiaBounds = L.latLngBounds(
                    L.latLng(-11.5, 94.0),
                    L.latLng(7.0, 142.0)
                );

                const map = L.map(mapContainerRef.current, {
                    center: [-1.2, 117.5],
                    zoom: isMobile ? 4 : 5,
                    minZoom: 4,
                    maxZoom: 13,
                    maxBounds: indonesiaBounds,
                    maxBoundsViscosity: 0.85,
                    zoomControl: false,
                    attributionControl: true,
                });

                // Pasang Kontrol Zoom di Pojok Kanan Atas Viewport
                L.control.zoom({ position: 'topright' }).addTo(map);

                mapInstanceRef.current = map;

                // Pasang Tile Layer Awal (Esri Dark Gray - Bebas Watermark)
                applyBasemap('dark');

                // Layer Grup Marker Pin Stasiun
                const markersGroup = L.layerGroup().addTo(map);
                markersLayerRef.current = markersGroup;

                setIsMapReady(true);

                // Auto-pilih stasiun pertama untuk preview info
                const defaultSt =
                    INDONESIA_AQI_STATIONS.find((s) => s.id === 'st-kalteng-plk-bmkg') ||
                    INDONESIA_AQI_STATIONS[0];
                setSelectedStation(defaultSt);
            } catch (err) {
                console.error('Gagal menginisialisasi Leaflet Map Kualitas Udara:', err);
            }
        }

        initLeaflet();

        // Listener Fullscreen API Asli Browser
        const onFullscreenChange = () => {
            const isFull = !!document.fullscreenElement;
            setIsFullscreen(isFull);
            setTimeout(() => {
                mapInstanceRef.current?.invalidateSize();
                syncCanvasSize();
            }, 200);
        };
        document.addEventListener('fullscreenchange', onFullscreenChange);

        return () => {
            isMounted = false;
            document.removeEventListener('fullscreenchange', onFullscreenChange);
            if (windAnimFrameRef.current) {
                cancelAnimationFrame(windAnimFrameRef.current);
            }
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [applyBasemap]);

    // Ganti Basemap saat state berubah
    useEffect(() => {
        if (isMapReady) {
            applyBasemap(basemapType);
        }
    }, [basemapType, isMapReady, applyBasemap]);

    // 2. Render Marker Pin Stasiun (IQAir Pin Style)
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !markersLayerRef.current) return;
        const L = LRef.current;
        const layer = markersLayerRef.current;
        layer.clearLayers();

        if (!showStations) return;

        filteredStations.forEach((station) => {
            const category = getAqiCategory(station.aqi);
            const isSelected = selectedStation?.id === station.id;
            const isHighHazard = station.aqi >= 150;

            const badgeIcon =
                station.source_type === 'us_embassy'
                    ? '🇺🇸'
                    : station.source_type === 'government_official'
                    ? '🏛️'
                    : '📡';

            const customIcon = L.divIcon({
                className: 'aqi-pin-marker',
                html: `
                    <div class="aqi-pin-container ${isSelected ? 'selected' : ''} ${isHighHazard ? 'high-hazard' : ''}">
                        <div class="aqi-pin-bubble" style="background-color: ${category.color};">
                            <span>${station.aqi}</span>
                            <div class="aqi-pin-badge" title="${station.source_name}">
                                <span>${badgeIcon}</span>
                            </div>
                        </div>
                        <div class="aqi-pin-pulse" style="border-color: ${category.color};"></div>
                    </div>
                `,
                iconSize: [38, 38],
                iconAnchor: [19, 19],
            });

            const marker = L.marker([station.lat, station.lng], {
                icon: customIcon,
                title: `${station.name} — Skor AQI: ${station.aqi}`,
                zIndexOffset: isSelected ? 1000 : station.aqi,
            });

            marker.on('click', () => {
                setSelectedStation(station);
                if (onSelectStation) {
                    onSelectStation(station);
                }
                mapInstanceRef.current?.panTo([station.lat, station.lng], {
                    animate: true,
                    duration: 0.6,
                });
            });

            marker.addTo(layer);
        });
    }, [filteredStations, showStations, selectedStation, onSelectStation]);

    // 3. Render Lapisan Panas Polutan (PM2.5 Heatmap Overlay)
    const drawHeatmap = useCallback(() => {
        if (!heatmapCanvasRef.current || !mapInstanceRef.current || !LRef.current) return;
        const canvas = heatmapCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const map = mapInstanceRef.current;

        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        if (!showHeatmap) return;

        const zoom = map.getZoom();
        const radius = Math.max(50, Math.round(38 * Math.pow(1.22, zoom - 4)));

        INDONESIA_AQI_STATIONS.forEach((station) => {
            const pt = map.latLngToContainerPoint([station.lat, station.lng]);

            if (
                pt.x < -radius * 2 ||
                pt.x > width + radius * 2 ||
                pt.y < -radius * 2 ||
                pt.y > height + radius * 2
            ) {
                return;
            }

            const category = getAqiCategory(station.aqi);
            const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);

            // Gradasi warna transparan lembut
            grad.addColorStop(0, category.bgColor.replace('0.15', '0.42').replace('0.18', '0.48').replace('0.20', '0.52'));
            grad.addColorStop(0.5, category.bgColor.replace('0.15', '0.22').replace('0.18', '0.25').replace('0.20', '0.28'));
            grad.addColorStop(0.85, category.bgColor.replace('0.15', '0.06').replace('0.18', '0.08').replace('0.20', '0.10'));
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
            ctx.fill();
        });
    }, [showHeatmap]);

    // 4. Render Animasi Aliran Angin Real-Time (Wind Vector Streamlines)
    const initWindParticles = useCallback(() => {
        if (!mapInstanceRef.current) return;
        const map = mapInstanceRef.current;
        const bounds = map.getBounds();

        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();

        const particles = [];
        const count = 200;

        for (let i = 0; i < count; i++) {
            const lat = southWest.lat + Math.random() * (northEast.lat - southWest.lat);
            const lng = southWest.lng + Math.random() * (northEast.lng - southWest.lng);
            particles.push({
                lat,
                lng,
                age: Math.floor(Math.random() * 80),
                maxAge: 70 + Math.floor(Math.random() * 60),
                speedMultiplier: 0.85 + Math.random() * 0.4,
            });
        }

        windParticlesRef.current = particles;
    }, []);

    const animateWind = useCallback(() => {
        if (!windCanvasRef.current || !mapInstanceRef.current) return;
        const canvas = windCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const map = mapInstanceRef.current;

        const width = canvas.width;
        const height = canvas.height;

        if (!showWind) {
            ctx.clearRect(0, 0, width, height);
            return;
        }

        // Pudar halus pada jejak partikel
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.085)';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';

        const bounds = map.getBounds();
        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();

        const particles = windParticlesRef.current;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const p0 = map.latLngToContainerPoint([p.lat, p.lng]);

            const wind = getIndonesiaWindVector(p.lat, p.lng);

            const dt = 0.0028 * p.speedMultiplier;
            p.lat += wind.v * dt;
            p.lng += wind.u * dt;
            p.age++;

            const p1 = map.latLngToContainerPoint([p.lat, p.lng]);

            if (
                p0.x >= 0 &&
                p0.x <= width &&
                p0.y >= 0 &&
                p0.y <= height &&
                p1.x >= 0 &&
                p1.x <= width &&
                p1.y >= 0 &&
                p1.y <= height
            ) {
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);

                ctx.strokeStyle =
                    basemapType === 'street'
                        ? 'rgba(30, 41, 59, 0.45)'
                        : 'rgba(224, 242, 254, 0.72)';
                ctx.lineWidth = 1.25;
                ctx.lineCap = 'round';
                ctx.stroke();
            }

            if (
                p.age >= p.maxAge ||
                p.lat < southWest.lat ||
                p.lat > northEast.lat ||
                p.lng < southWest.lng ||
                p.lng > northEast.lng
            ) {
                p.lat = southWest.lat + Math.random() * (northEast.lat - southWest.lat);
                p.lng = southWest.lng + Math.random() * (northEast.lng - southWest.lng);
                p.age = 0;
            }
        }

        windAnimFrameRef.current = requestAnimationFrame(animateWind);
    }, [showWind, basemapType]);

    // Sinkronisasi Ukuran Canvas dengan Dimensi Peta
    const syncCanvasSize = useCallback(() => {
        if (!mapContainerRef.current) return;
        const rect = mapContainerRef.current.getBoundingClientRect();
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);

        if (w === 0 || h === 0) return;

        if (windCanvasRef.current) {
            windCanvasRef.current.width = w;
            windCanvasRef.current.height = h;
        }
        if (heatmapCanvasRef.current) {
            heatmapCanvasRef.current.width = w;
            heatmapCanvasRef.current.height = h;
        }

        initWindParticles();
        drawHeatmap();
    }, [initWindParticles, drawHeatmap]);

    // Dengarkan event pergerakan peta
    useEffect(() => {
        if (!mapInstanceRef.current || !isMapReady) return;
        const map = mapInstanceRef.current;

        syncCanvasSize();

        const onMapChange = () => {
            initWindParticles();
            drawHeatmap();
        };

        map.on('moveend', onMapChange);
        map.on('zoomend', onMapChange);
        map.on('resize', syncCanvasSize);

        return () => {
            map.off('moveend', onMapChange);
            map.off('zoomend', onMapChange);
            map.off('resize', syncCanvasSize);
        };
    }, [isMapReady, syncCanvasSize, initWindParticles, drawHeatmap]);

    // Loop animasi angin
    useEffect(() => {
        if (!isMapReady || !showWind) {
            if (windAnimFrameRef.current) {
                cancelAnimationFrame(windAnimFrameRef.current);
            }
            if (windCanvasRef.current) {
                const ctx = windCanvasRef.current.getContext('2d');
                ctx?.clearRect(0, 0, windCanvasRef.current.width, windCanvasRef.current.height);
            }
            return;
        }

        windAnimFrameRef.current = requestAnimationFrame(animateWind);

        return () => {
            if (windAnimFrameRef.current) {
                cancelAnimationFrame(windAnimFrameRef.current);
            }
        };
    }, [isMapReady, showWind, animateWind]);

    // Redraw heatmap saat toggle berubah
    useEffect(() => {
        if (isMapReady) {
            drawHeatmap();
        }
    }, [isMapReady, showHeatmap, drawHeatmap]);

    // Navigasi Cepat ke Kota
    const handleJumpToCity = (city) => {
        if (!mapInstanceRef.current) return;
        mapInstanceRef.current.flyTo(city.center, city.zoom, {
            duration: 1.2,
        });
    };

    // Reset ke Seluruh Indonesia
    const handleResetView = () => {
        if (!mapInstanceRef.current) return;
        const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
        mapInstanceRef.current.flyTo([-1.2, 117.5], isMobile ? 4 : 5, { duration: 1 });
    };

    // Toggle Mode Fullscreen (HTML5 Native Fullscreen API)
    const handleToggleFullscreen = () => {
        if (!mapWrapperRef.current) return;
        if (!document.fullscreenElement) {
            mapWrapperRef.current.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    };

    const activeStationCategory = selectedStation ? getAqiCategory(selectedStation.aqi) : null;

    return (
        <div
            ref={mapWrapperRef}
            className={cn(
                'relative w-full bg-[#1E242B] rounded-xl overflow-hidden border border-[#374151] select-none transition-all duration-300 shadow-xl flex flex-col',
                isFullscreen && 'rounded-none border-none h-screen'
            )}
        >
            {/* ========================================================
               1. TOOLBAR KONTROL ATAS (TIDAK TERTUTUP NAVBAR STICKY)
               ======================================================== */}
            <div className="bg-[#242A33] px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 z-30">
                {/* Sisi Kiri: Navigasi Wilayah, Pencarian, & Lapisan Data */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 flex-1 min-w-[280px]">
                    {/* Lompat Cepat Kota */}
                    <div className="relative">
                        <div className="flex items-center bg-[#1E242B] text-white rounded-lg border border-white/15 px-2.5 py-1.5 text-xs">
                            <Navigation className="w-3.5 h-3.5 text-[#E05A2B] mr-1.5 shrink-0" />
                            <select
                                onChange={(e) => {
                                    const city = QUICK_CITIES.find((c) => c.name === e.target.value);
                                    if (city) handleJumpToCity(city);
                                }}
                                className="bg-transparent text-white font-medium outline-none cursor-pointer pr-3 text-xs"
                                defaultValue="Seluruh Indonesia"
                            >
                                {QUICK_CITIES.map((c) => (
                                    <option key={c.name} value={c.name} className="bg-[#1E242B] text-white">
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Pencarian Stasiun */}
                    <div className="relative">
                        <div className="flex items-center bg-[#1E242B] text-white rounded-lg border border-white/15 px-2.5 py-1.5 text-xs">
                            <Search className="w-3.5 h-3.5 text-gray-400 mr-1.5 shrink-0" />
                            <input
                                type="text"
                                placeholder="Cari stasiun atau kota..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-transparent text-white placeholder-gray-400 outline-none w-32 sm:w-44 text-xs font-sans"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="text-gray-400 hover:text-white ml-1 cursor-pointer"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Tombol Menu Lapisan Data */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setIsLayerMenuOpen(!isLayerMenuOpen)}
                            className={cn(
                                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer',
                                isLayerMenuOpen
                                    ? 'bg-[#E05A2B] text-white border-[#E05A2B]'
                                    : 'bg-[#1E242B] text-white border-white/15 hover:bg-[#2E3642]'
                            )}
                        >
                            <Layers className="w-3.5 h-3.5 text-[#F4A261]" />
                            <span>Lapisan ({[showStations, showWind, showHeatmap].filter(Boolean).length}/3)</span>
                        </button>

                        {/* Panel Dropdown Lapisan Data */}
                        {isLayerMenuOpen && (
                            <div className="absolute top-full left-0 mt-2 w-72 bg-[#1E242B] border border-white/20 rounded-xl shadow-2xl p-4 text-white z-50 animate-in fade-in zoom-in-95 duration-150">
                                <div className="flex items-center justify-between pb-2 mb-3 border-b border-white/10">
                                    <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
                                        Pengaturan Lapisan Peta
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setIsLayerMenuOpen(false)}
                                        className="text-gray-400 hover:text-white cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="space-y-2.5 text-xs">
                                    <label className="flex items-center justify-between cursor-pointer p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                                        <div className="flex items-center gap-2">
                                            <Radio className="w-4 h-4 text-emerald-400" />
                                            <div>
                                                <div className="font-semibold text-white">Stasiun Pemantau</div>
                                                <div className="text-[10px] text-gray-400">Pin warna angka skor AQI</div>
                                            </div>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={showStations}
                                            onChange={(e) => setShowStations(e.target.checked)}
                                            className="w-4 h-4 accent-[#E05A2B] rounded cursor-pointer"
                                        />
                                    </label>

                                    <label className="flex items-center justify-between cursor-pointer p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                                        <div className="flex items-center gap-2">
                                            <Wind className="w-4 h-4 text-cyan-300" />
                                            <div>
                                                <div className="font-semibold text-white">Aliran Angin (Streamlines)</div>
                                                <div className="text-[10px] text-gray-400">Arah angin muson pembawa asap</div>
                                            </div>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={showWind}
                                            onChange={(e) => setShowWind(e.target.checked)}
                                            className="w-4 h-4 accent-[#E05A2B] rounded cursor-pointer"
                                        />
                                    </label>

                                    <label className="flex items-center justify-between cursor-pointer p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                                        <div className="flex items-center gap-2">
                                            <Activity className="w-4 h-4 text-amber-400" />
                                            <div>
                                                <div className="font-semibold text-white">Sebaran Polutan (Heatmap)</div>
                                                <div className="text-[10px] text-gray-400">Gradasi partikel debu PM2.5</div>
                                            </div>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={showHeatmap}
                                            onChange={(e) => setShowHeatmap(e.target.checked)}
                                            className="w-4 h-4 accent-[#E05A2B] rounded cursor-pointer"
                                        />
                                    </label>
                                </div>

                                {/* Filter Sumber Stasiun */}
                                <div className="mt-3.5 pt-3 border-t border-white/10">
                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-2">
                                        Filter Sumber Stasiun:
                                    </span>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setStationFilter('all')}
                                            className={cn(
                                                'px-1.5 py-1.5 rounded text-[10px] font-bold border transition-colors cursor-pointer',
                                                stationFilter === 'all'
                                                    ? 'bg-[#E05A2B] text-white border-[#E05A2B]'
                                                    : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
                                            )}
                                        >
                                            Semua
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setStationFilter('official')}
                                            className={cn(
                                                'px-1.5 py-1.5 rounded text-[10px] font-bold border transition-colors cursor-pointer',
                                                stationFilter === 'official'
                                                    ? 'bg-[#10B981] text-white border-[#10B981]'
                                                    : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
                                            )}
                                        >
                                            Pemerintah
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setStationFilter('community')}
                                            className={cn(
                                                'px-1.5 py-1.5 rounded text-[10px] font-bold border transition-colors cursor-pointer',
                                                stationFilter === 'community'
                                                    ? 'bg-[#EAB308] text-black border-[#EAB308]'
                                                    : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
                                            )}
                                        >
                                            Komunitas
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Sisi Kanan: Pilihan Gaya Basemap, Reset Zoom, & Layar Penuh */}
                <div className="flex items-center gap-2">
                    {/* Basemap Switcher */}
                    <div className="flex items-center bg-[#1E242B] p-0.5 rounded-lg border border-white/15 text-[11px]">
                        {Object.entries(BASEMAP_TILES).map(([key, item]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setBasemapType(key)}
                                className={cn(
                                    'px-2 py-1 rounded text-[10px] font-semibold transition-colors cursor-pointer capitalize',
                                    basemapType === key
                                        ? 'bg-white text-[#1E242B] font-bold'
                                        : 'text-gray-400 hover:text-white'
                                )}
                            >
                                {key === 'dark' ? 'Gelap' : key === 'satellite' ? 'Satelit' : 'Jalan'}
                            </button>
                        ))}
                    </div>

                    {/* Reset Zoom Indonesia */}
                    <button
                        type="button"
                        onClick={handleResetView}
                        title="Pusatkan ke Seluruh Indonesia"
                        className="p-1.5 rounded-lg bg-[#1E242B] text-white border border-white/15 hover:bg-[#2E3642] transition-colors cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>

                    {/* Fullscreen Button */}
                    <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                        className="p-1.5 rounded-lg bg-[#1E242B] text-white border border-white/15 hover:bg-[#2E3642] transition-colors cursor-pointer"
                    >
                        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    </button>
                </div>
            </div>

            {/* ========================================================
               2. VIEWPORT PETA LEAFLET DENGAN OVERLAY CANVAS
               ======================================================== */}
            <div className={cn(
                'relative w-full overflow-hidden bg-[#15191E]',
                isFullscreen ? 'flex-1 h-full' : 'h-[500px] sm:h-[580px]'
            )}>
                {/* Wadah Peta Leaflet */}
                <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-10" />

                {/* Kanvas Heatmap PM2.5 (Di atas tile peta) */}
                <canvas
                    ref={heatmapCanvasRef}
                    className="absolute inset-0 pointer-events-none z-20"
                    style={{ mixBlendMode: 'screen', opacity: 0.9 }}
                />

                {/* Kanvas Aliran Angin Real-Time (Di atas heatmap) */}
                <canvas
                    ref={windCanvasRef}
                    className="absolute inset-0 pointer-events-none z-30"
                    style={{ opacity: basemapType === 'street' ? 0.75 : 0.95 }}
                />

                {/* ========================================================
                   3. PANEL DETAIL STASIUN (IQAir Style Floating Card)
                   ======================================================== */}
                {selectedStation && (
                    <div className="absolute bottom-16 sm:bottom-12 left-4 right-4 sm:right-auto sm:w-96 z-40 bg-[#1E242B]/95 backdrop-blur-xl border border-white/20 rounded-xl shadow-2xl p-4 text-white animate-in slide-in-from-bottom-3 duration-150">
                        <div className="flex items-start justify-between gap-3 mb-2.5">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E05A2B] block">
                                    {selectedStation.province} • {selectedStation.island}
                                </span>
                                <h3 className="text-sm sm:text-base font-extrabold font-display leading-tight text-white mt-0.5">
                                    {selectedStation.name}
                                </h3>
                                <div className="flex items-center gap-1.5 mt-1">
                                    <span className={cn(
                                        'inline-block px-2 py-0.5 rounded text-[9px] font-bold border',
                                        selectedStation.source_type === 'us_embassy'
                                            ? 'bg-blue-900/60 text-blue-200 border-blue-500'
                                            : selectedStation.source_type === 'government_official'
                                            ? 'bg-emerald-900/60 text-emerald-200 border-emerald-500'
                                            : 'bg-amber-900/60 text-amber-200 border-amber-500'
                                    )}>
                                        {selectedStation.source_badge}
                                    </span>
                                    <span className="text-[10px] text-gray-400">
                                        {selectedStation.updated_at}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedStation(null)}
                                className="text-gray-400 hover:text-white p-1 rounded hover:bg-white/10 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Skor AQI & PM2.5 */}
                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/10 mb-2.5">
                            <div className="flex items-center gap-2.5">
                                <div
                                    className="w-11 h-11 rounded-lg flex items-center justify-center font-extrabold font-display text-2xl text-white shadow-lg shrink-0"
                                    style={{ backgroundColor: activeStationCategory?.color || '#10B981' }}
                                >
                                    {selectedStation.aqi}
                                </div>
                                <div>
                                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                                        Skor AQI (Indeks)
                                    </span>
                                    <span
                                        className="text-xs font-bold leading-none mt-0.5 block"
                                        style={{ color: activeStationCategory?.color || '#FFFFFF' }}
                                    >
                                        {activeStationCategory?.label}
                                    </span>
                                </div>
                            </div>

                            <div className="text-right">
                                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                                    Kadar PM2.5
                                </span>
                                <span className="text-sm font-bold font-mono text-white mt-0.5 block">
                                    {selectedStation.pm25} µg/m³
                                </span>
                            </div>
                        </div>

                        {/* Telemetri Cuaca & Arah Angin */}
                        <div className="grid grid-cols-3 gap-2 py-2 border-t border-b border-white/10 text-xs mb-2.5">
                            <div className="flex items-center gap-1 text-gray-300">
                                <Thermometer className="w-3.5 h-3.5 text-[#E05A2B] shrink-0" />
                                <span>{selectedStation.temp}°C</span>
                            </div>
                            <div className="flex items-center gap-1 text-gray-300">
                                <Droplets className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                <span>{selectedStation.humidity}% Hum</span>
                            </div>
                            <div className="flex items-center gap-1 text-gray-300">
                                <Wind className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                                <span className="truncate">{selectedStation.wind_speed} km/j ({selectedStation.wind_dir})</span>
                            </div>
                        </div>

                        {/* Rekomendasi Kesehatan Praktis */}
                        <div className="text-[11px] text-gray-300 leading-relaxed bg-white/5 p-2 rounded-lg border border-white/5">
                            <strong className="text-white block mb-0.5">Saran Aktivitas:</strong>
                            {activeStationCategory?.advice}
                        </div>
                    </div>
                )}

                {/* ========================================================
                   4. LEGENDA SKALA WARNA AQI (Di Pojok Kanan/Bawah Peta)
                   ======================================================== */}
                <div className="absolute bottom-3 left-4 right-4 sm:right-auto sm:left-4 z-40 bg-[#1E242B]/90 backdrop-blur-md border border-white/15 rounded-lg p-2.5 shadow-xl text-white">
                    <div className="flex flex-wrap items-center justify-between sm:justify-start gap-x-4 gap-y-1 text-[10px]">
                        <span className="font-bold uppercase tracking-wider text-gray-400 shrink-0 mr-1">
                            Skala AQI:
                        </span>
                        {AQI_LEVELS.map((lvl) => (
                            <div key={lvl.key} className="flex items-center gap-1.5">
                                <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                                    style={{ backgroundColor: lvl.color }}
                                />
                                <span className="text-gray-200 font-medium">
                                    {lvl.label}{' '}
                                    <span className="text-gray-400 font-mono">({lvl.min}-{lvl.max})</span>
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
