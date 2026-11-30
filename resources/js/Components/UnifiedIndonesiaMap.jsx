import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    Wind,
    Flame,
    Radio,
    Building2,
    Home,
    Search,
    Maximize2,
    Minimize2,
    RotateCcw,
    X,
    Navigation,
    Thermometer,
    Droplets,
    Check,
    Plus,
    Minus,
    AlertTriangle,
    Shield,
    Clock,
    MapPin,
    Layers,
} from 'lucide-react';
import {
    INDONESIA_AQI_STATIONS,
    AQI_LEVELS,
    CLEAN_AIR_FACILITIES,
    INDOOR_AIR_SENSORS,
    INDONESIA_HOTSPOTS_DEMO,
    getAqiCategory,
    getIndonesiaWindVector,
} from '@/Data/indonesiaAirQualityStations';
import { cn } from '@/Lib/utils';

// Pilihan Basemap Alami & Satelit (Bebas API Key & Tanpa Watermark)
const BASEMAP_CONFIGS = {
    natgeo: {
        name: 'Alami (NatGeo)',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}',
        labels: null,
        attribution: 'Tiles &copy; National Geographic, Esri, DeLorme, NAVTEQ',
        maxZoom: 16,
    },
    topo: {
        name: 'Topografi & Jalan',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        labels: null,
        attribution: 'Tiles &copy; Esri, DeLorme, NAVTEQ, USGS',
        maxZoom: 18,
    },
    satellite: {
        name: 'Citra Satelit',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS',
        maxZoom: 18,
    },
    dark: {
        name: 'Mode Gelap',
        base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        labels: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
        maxZoom: 16,
    },
};

// Titik Lompat Navigasi Wilayah Utama Indonesia
const QUICK_REGIONS = [
    { name: 'Seluruh Indonesia', center: [-1.5, 117.8], zoom: 5 },
    { name: 'Sumatera (Riau, Sumsel, Jambi)', center: [-0.5, 102.5], zoom: 7 },
    { name: 'Kalimantan (Gambut & Hutan)', center: [-1.2, 113.8], zoom: 7 },
    { name: 'Jawa & Bali', center: [-7.2, 110.8], zoom: 7 },
    { name: 'Sulawesi', center: [-2.5, 121.2], zoom: 7 },
    { name: 'Nusa Tenggara', center: [-8.6, 119.5], zoom: 7 },
    { name: 'Maluku & Papua', center: [-3.5, 134.0], zoom: 6 },
    { name: 'Palangka Raya (Kalteng)', center: [-2.2136, 113.9165], zoom: 10 },
    { name: 'Pontianak (Kalbar)', center: [-0.0263, 109.3425], zoom: 10 },
    { name: 'Pekanbaru (Riau)', center: [0.5071, 101.4478], zoom: 10 },
    { name: 'DKI Jakarta', center: [-6.2088, 106.8456], zoom: 10 },
    { name: 'Surabaya (Jatim)', center: [-7.2891, 112.7388], zoom: 11 },
];

export default function UnifiedIndonesiaMap({
    initialHotspots = null,
    initialStations = null,
    activeProvince = null,
    onSelectHotspot = null,
    onSelectStation = null,
    defaultActiveLayers = {},
    heightClass = 'h-[580px] sm:h-[660px] lg:h-[720px]',
}) {
    const mapWrapperRef = useRef(null);
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const tileGroupRef = useRef(null);
    const LRef = useRef(null);

    // Layer Groups
    const aqiMarkersLayerRef = useRef(null);
    const fireMarkersLayerRef = useRef(null);
    const shelterMarkersLayerRef = useRef(null);
    const indoorMarkersLayerRef = useRef(null);

    // Canvas Layers
    const windCanvasRef = useRef(null);
    const heatmapCanvasRef = useRef(null);
    const windAnimFrameRef = useRef(null);
    const windParticlesRef = useRef([]);

    // Multi-Layer Filter States (Sesuai Konsep IQAir)
    const [layerOutdoorAqi, setLayerOutdoorAqi] = useState(defaultActiveLayers.aqi ?? true);
    const [layerOutdoorFires, setLayerOutdoorFires] = useState(defaultActiveLayers.fires ?? true);
    const [layerOutdoorWind, setLayerOutdoorWind] = useState(defaultActiveLayers.wind ?? true);
    const [layerOutdoorHeatmap, setLayerOutdoorHeatmap] = useState(defaultActiveLayers.heatmap ?? true);
    const [layerIndoorShelters, setLayerIndoorShelters] = useState(defaultActiveLayers.shelters ?? false);
    const [layerIndoorSensors, setLayerIndoorSensors] = useState(defaultActiveLayers.indoor ?? false);

    // UI & Navigation States
    const [basemapType, setBasemapType] = useState('natgeo');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItem, setSelectedItem] = useState(null); // { type: 'aqi' | 'fire' | 'shelter' | 'indoor', data: ... }
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isMapReady, setIsMapReady] = useState(false);

    // Sumber Data Stasiun & Hotspot (Dinormalisasi dengan aman agar tidak ada koordinat undefined)
    const allStations = useMemo(() => {
        const source = initialStations && initialStations.length > 0 ? initialStations : INDONESIA_AQI_STATIONS;
        return source
            .map((st, idx) => {
                const lat = Number(st.lat ?? st.latitude);
                const lng = Number(st.lng ?? st.longitude);
                if (Number.isNaN(lat) || Number.isNaN(lng) || (lat === 0 && lng === 0)) {
                    return null;
                }
                const matched = INDONESIA_AQI_STATIONS.find(
                    (s) => s.slug === st.slug || s.name?.toLowerCase() === st.name?.toLowerCase() || s.city?.toLowerCase() === st.city?.toLowerCase()
                );
                return {
                    ...matched,
                    ...st,
                    id: st.id ?? matched?.id ?? `st-${idx}`,
                    name: st.name ?? matched?.name ?? 'Stasiun Pemantau',
                    city: st.city ?? matched?.city ?? st.province?.name ?? 'Indonesia',
                    province: st.province?.name ?? st.province ?? matched?.province ?? 'Indonesia',
                    lat,
                    lng,
                    aqi: Number(st.aqi ?? st.latest_reading?.value ?? matched?.aqi ?? 45),
                    pm25: Number(st.pm25 ?? st.latest_reading?.value ?? matched?.pm25 ?? 12.5),
                    temp: st.temp ?? matched?.temp ?? 31,
                    humidity: st.humidity ?? matched?.humidity ?? 75,
                    wind_speed: st.wind_speed ?? matched?.wind_speed ?? 12,
                };
            })
            .filter(Boolean);
    }, [initialStations]);

    const allHotspots = useMemo(() => {
        const source = Array.isArray(initialHotspots) ? initialHotspots : INDONESIA_HOTSPOTS_DEMO;
        return source
            .map((spot, idx) => {
                const lat = Number(spot.lat ?? spot.latitude);
                const lng = Number(spot.lng ?? spot.longitude);
                if (Number.isNaN(lat) || Number.isNaN(lng) || (lat === 0 && lng === 0)) {
                    return null;
                }
                return {
                    ...spot,
                    id: spot.id ?? `hs-${idx}`,
                    lat,
                    lng,
                    confidence: Number(spot.confidence) || 80,
                    frp: spot.frp != null ? Number(spot.frp) : 45.0,
                    province: spot.province ?? 'Indonesia',
                };
            })
            .filter(Boolean);
    }, [initialHotspots]);

    // Ganti Tile Basemap secara dinamis
    const applyBasemap = useCallback((type) => {
        if (!mapInstanceRef.current || !LRef.current) return;
        const L = LRef.current;
        const map = mapInstanceRef.current;
        const config = BASEMAP_CONFIGS[type] || BASEMAP_CONFIGS.natgeo;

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

    // 1. Inisialisasi Peta Leaflet Indonesia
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

                // Batas Koordinat Kepulauan Indonesia (Sabang s/d Merauke)
                const indonesiaBounds = L.latLngBounds(
                    L.latLng(-11.5, 94.0),
                    L.latLng(7.0, 142.0)
                );

                const map = L.map(mapContainerRef.current, {
                    center: [-1.5, 117.8],
                    zoom: isMobile ? 4 : 5,
                    minZoom: 4,
                    maxZoom: 14,
                    maxBounds: indonesiaBounds,
                    maxBoundsViscosity: 0.85,
                    zoomControl: false,
                    attributionControl: false,
                });

                mapInstanceRef.current = map;

                // Pasang Basemap Awal (NatGeo Alami)
                applyBasemap('natgeo');

                // Inisialisasi Layer Grup Marker
                aqiMarkersLayerRef.current = L.layerGroup().addTo(map);
                fireMarkersLayerRef.current = L.layerGroup().addTo(map);
                shelterMarkersLayerRef.current = L.layerGroup().addTo(map);
                indoorMarkersLayerRef.current = L.layerGroup().addTo(map);

                setIsMapReady(true);
            } catch (err) {
                console.error('Gagal menginisialisasi Leaflet Map:', err);
            }
        }

        initLeaflet();

        const onFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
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

    // Ganti Basemap
    useEffect(() => {
        if (isMapReady) {
            applyBasemap(basemapType);
        }
    }, [basemapType, isMapReady, applyBasemap]);

    // Sinkronisasi fokus wilayah jika activeProvince berubah
    useEffect(() => {
        if (!mapInstanceRef.current || !isMapReady) return;
        if (activeProvince && activeProvince.center_lat && activeProvince.center_lng) {
            const lat = Number(activeProvince.center_lat);
            const lng = Number(activeProvince.center_lng);
            if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
                mapInstanceRef.current.flyTo([lat, lng], 7, { duration: 1.1 });
            }
        }
    }, [activeProvince, isMapReady]);

    // 2. Render Pin Stasiun Kualitas Udara (Outdoor AQI)
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !aqiMarkersLayerRef.current) return;
        const L = LRef.current;
        const layer = aqiMarkersLayerRef.current;
        layer.clearLayers();

        if (!layerOutdoorAqi) return;

        allStations.forEach((station) => {
            const lat = Number(station.lat ?? station.latitude);
            const lng = Number(station.lng ?? station.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            const category = getAqiCategory(station.aqi || 45);
            const isSelected = selectedItem?.type === 'aqi' && selectedItem?.data?.id === station.id;

            const customIcon = L.divIcon({
                className: 'aqi-pin-marker',
                html: `
                    <div class="aqi-pin-container ${isSelected ? 'selected' : ''}">
                        <div class="aqi-pin-bubble" style="background-color: ${category.color};">
                            <span>${station.aqi || 45}</span>
                        </div>
                    </div>
                `,
                iconSize: [36, 36],
                iconAnchor: [18, 18],
            });

            const marker = L.marker([lat, lng], {
                icon: customIcon,
                title: `${station.name} — Skor AQI: ${station.aqi || 45}`,
                zIndexOffset: isSelected ? 1000 : 500,
            });

            marker.on('click', () => {
                setSelectedItem({ type: 'aqi', data: station });
                if (onSelectStation) onSelectStation(station);
                mapInstanceRef.current?.panTo([lat, lng], { animate: true, duration: 0.5 });
            });

            marker.addTo(layer);
        });
    }, [allStations, layerOutdoorAqi, selectedItem, onSelectStation]);

    // 3. Render Titik Kebakaran / Hotspot (Outdoor Fires)
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !fireMarkersLayerRef.current) return;
        const L = LRef.current;
        const layer = fireMarkersLayerRef.current;
        layer.clearLayers();

        if (!layerOutdoorFires) return;

        allHotspots.forEach((spot) => {
            const lat = Number(spot.lat ?? spot.latitude);
            const lng = Number(spot.lng ?? spot.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            const isSelected = selectedItem?.type === 'fire' && selectedItem?.data?.id === spot.id;

            const fireIcon = L.divIcon({
                className: 'unified-fire-marker',
                html: `
                    <div class="unified-fire-pin-container ${isSelected ? 'selected' : ''}">
                        <div class="unified-fire-bubble">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
                            </svg>
                        </div>
                        <div class="unified-fire-pulse"></div>
                    </div>
                `,
                iconSize: [38, 38],
                iconAnchor: [19, 19],
            });

            const marker = L.marker([lat, lng], {
                icon: fireIcon,
                title: `Titik Api di ${spot.province || 'Indonesia'} (FRP: ${spot.frp || '-'} MW)`,
                zIndexOffset: isSelected ? 1200 : 700,
            });

            marker.on('click', () => {
                setSelectedItem({ type: 'fire', data: spot });
                if (onSelectHotspot) onSelectHotspot(spot);
                mapInstanceRef.current?.panTo([lat, lng], { animate: true, duration: 0.5 });
            });

            marker.addTo(layer);
        });
    }, [allHotspots, layerOutdoorFires, selectedItem, onSelectHotspot]);

    // 4. Render Fasilitas Udara Bersih & Posko Evakuasi (Indoor Shelters)
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !shelterMarkersLayerRef.current) return;
        const L = LRef.current;
        const layer = shelterMarkersLayerRef.current;
        layer.clearLayers();

        if (!layerIndoorShelters) return;

        CLEAN_AIR_FACILITIES.forEach((fac) => {
            const lat = Number(fac.lat ?? fac.latitude);
            const lng = Number(fac.lng ?? fac.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            const isSelected = selectedItem?.type === 'shelter' && selectedItem?.data?.id === fac.id;

            const shelterIcon = L.divIcon({
                className: 'unified-shelter-marker',
                html: `
                    <div class="unified-shelter-bubble ${isSelected ? 'scale-125' : ''}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/>
                            <path d="M9 22v-4h6v4"/>
                            <path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/>
                        </svg>
                    </div>
                `,
                iconSize: [32, 32],
                iconAnchor: [16, 16],
            });

            const marker = L.marker([lat, lng], {
                icon: shelterIcon,
                title: fac.name,
                zIndexOffset: 600,
            });

            marker.on('click', () => {
                setSelectedItem({ type: 'shelter', data: fac });
                mapInstanceRef.current?.panTo([lat, lng], { animate: true, duration: 0.5 });
            });

            marker.addTo(layer);
        });
    }, [layerIndoorShelters, selectedItem]);

    // 5. Render Sensor Udara Dalam Ruangan (Indoor Sensors)
    useEffect(() => {
        if (!mapInstanceRef.current || !LRef.current || !indoorMarkersLayerRef.current) return;
        const L = LRef.current;
        const layer = indoorMarkersLayerRef.current;
        layer.clearLayers();

        if (!layerIndoorSensors) return;

        INDOOR_AIR_SENSORS.forEach((sen) => {
            const lat = Number(sen.lat ?? sen.latitude);
            const lng = Number(sen.lng ?? sen.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            const isSelected = selectedItem?.type === 'indoor' && selectedItem?.data?.id === sen.id;

            const indoorIcon = L.divIcon({
                className: 'unified-indoor-marker',
                html: `
                    <div class="unified-indoor-bubble ${isSelected ? 'scale-125' : ''}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                            <polyline points="9 22 9 12 15 12 15 22"/>
                        </svg>
                    </div>
                `,
                iconSize: [32, 32],
                iconAnchor: [16, 16],
            });

            const marker = L.marker([lat, lng], {
                icon: indoorIcon,
                title: `${sen.name} (Indoor AQI: ${sen.aqi})`,
                zIndexOffset: 650,
            });

            marker.on('click', () => {
                setSelectedItem({ type: 'indoor', data: sen });
                mapInstanceRef.current?.panTo([lat, lng], { animate: true, duration: 0.5 });
            });

            marker.addTo(layer);
        });
    }, [layerIndoorSensors, selectedItem]);

    // 6. Render Lapisan Panas Polutan (Heatmap Overlay)
    const drawHeatmap = useCallback(() => {
        if (!heatmapCanvasRef.current || !mapInstanceRef.current || !LRef.current) return;
        const canvas = heatmapCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const map = mapInstanceRef.current;

        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        if (!layerOutdoorHeatmap) return;

        const zoom = map.getZoom();
        const baseRadius = Math.max(55, Math.round(42 * Math.pow(1.22, zoom - 4)));

        // Gambar sebaran dari stasiun udara
        allStations.forEach((station) => {
            const lat = Number(station.lat ?? station.latitude);
            const lng = Number(station.lng ?? station.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            const pt = map.latLngToContainerPoint([lat, lng]);
            if (pt.x < -baseRadius * 2 || pt.x > width + baseRadius * 2 || pt.y < -baseRadius * 2 || pt.y > height + baseRadius * 2) {
                return;
            }

            const category = getAqiCategory(station.aqi || 45);
            const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, baseRadius);

            grad.addColorStop(0, category.bgColor.replace('0.15', '0.40').replace('0.18', '0.46').replace('0.20', '0.50'));
            grad.addColorStop(0.5, category.bgColor.replace('0.15', '0.20').replace('0.18', '0.24').replace('0.20', '0.26'));
            grad.addColorStop(0.85, category.bgColor.replace('0.15', '0.05').replace('0.18', '0.07').replace('0.20', '0.09'));
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseRadius, 0, Math.PI * 2);
            ctx.fill();
        });

        // Gambar asap merah/oranye di sekitar titik api (hotspot)
        allHotspots.forEach((spot) => {
            const lat = Number(spot.lat ?? spot.latitude);
            const lng = Number(spot.lng ?? spot.longitude);
            if (Number.isNaN(lat) || Number.isNaN(lng)) return;

            const pt = map.latLngToContainerPoint([lat, lng]);
            if (pt.x < -baseRadius * 2 || pt.x > width + baseRadius * 2 || pt.y < -baseRadius * 2 || pt.y > height + baseRadius * 2) {
                return;
            }

            const fireRadius = Math.round(baseRadius * 1.35);
            const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, fireRadius);

            grad.addColorStop(0, 'rgba(239, 68, 68, 0.52)');
            grad.addColorStop(0.45, 'rgba(249, 115, 22, 0.28)');
            grad.addColorStop(0.8, 'rgba(234, 179, 8, 0.10)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, fireRadius, 0, Math.PI * 2);
            ctx.fill();
        });
    }, [allStations, allHotspots, layerOutdoorHeatmap]);

    // 7. Render Animasi Aliran Angin (Wind Streamlines)
    const initWindParticles = useCallback(() => {
        if (!mapInstanceRef.current) return;
        const map = mapInstanceRef.current;
        const bounds = map.getBounds();

        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();

        const particles = [];
        const count = 220;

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

        if (!layerOutdoorWind) {
            ctx.clearRect(0, 0, width, height);
            return;
        }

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

                // Warna partikel angin putih-kebiruan bercahaya
                ctx.strokeStyle = basemapType === 'natgeo' || basemapType === 'topo'
                    ? 'rgba(255, 255, 255, 0.88)'
                    : 'rgba(224, 242, 254, 0.75)';
                ctx.lineWidth = 1.35;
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
    }, [layerOutdoorWind, basemapType]);

    // Sinkronisasi Canvas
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

    useEffect(() => {
        if (!isMapReady || !layerOutdoorWind) {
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
    }, [isMapReady, layerOutdoorWind, animateWind]);

    useEffect(() => {
        if (isMapReady) {
            drawHeatmap();
        }
    }, [isMapReady, layerOutdoorHeatmap, drawHeatmap]);

    // Navigasi Lompat Wilayah
    const handleJumpToRegion = (region) => {
        if (!mapInstanceRef.current) return;
        mapInstanceRef.current.flyTo(region.center, region.zoom, { duration: 1.2 });
    };

    // Zoom Buttons
    const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
    const handleZoomOut = () => mapInstanceRef.current?.zoomOut();

    // Reset View
    const handleResetView = () => {
        if (!mapInstanceRef.current) return;
        const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
        mapInstanceRef.current.flyTo([-1.5, 117.8], isMobile ? 4 : 5, { duration: 1 });
    };

    // Fullscreen API
    const handleToggleFullscreen = () => {
        if (!mapWrapperRef.current) return;
        if (!document.fullscreenElement) {
            mapWrapperRef.current.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    };

    return (
        <div
            ref={mapWrapperRef}
            className={cn(
                'relative w-full rounded-2xl overflow-hidden border border-[#D1D5DB] shadow-lg select-none transition-all duration-300 flex flex-col bg-[#F3F4F6]',
                isFullscreen && 'rounded-none border-none h-screen'
            )}
        >
            {/* ========================================================
               1. HEADER NAVIGASI & PENCARIAN (ATAS PETA)
               ======================================================== */}
            <div className="bg-white px-3 sm:px-4 py-2 sm:py-2.5 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 z-30">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                    {/* Pilih Wilayah Indonesia */}
                    <div className="flex items-center bg-[#F9FAFB] rounded-lg border border-[#D1D5DB] px-2.5 py-1 text-xs text-[#1E242B]">
                        <Navigation className="w-3.5 h-3.5 text-[#E05A2B] mr-1.5 shrink-0" />
                        <select
                            onChange={(e) => {
                                const reg = QUICK_REGIONS.find((r) => r.name === e.target.value);
                                if (reg) handleJumpToRegion(reg);
                            }}
                            className="bg-transparent font-semibold outline-none cursor-pointer pr-3 text-xs"
                            defaultValue="Seluruh Indonesia"
                        >
                            {QUICK_REGIONS.map((r) => (
                                <option key={r.name} value={r.name}>
                                    {r.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Basemap Switcher */}
                    <div className="flex items-center bg-[#F9FAFB] p-0.5 rounded-lg border border-[#D1D5DB] text-[11px]">
                        {Object.entries(BASEMAP_CONFIGS).map(([key, item]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setBasemapType(key)}
                                className={cn(
                                    'px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer',
                                    basemapType === key
                                        ? 'bg-[#1E242B] text-white shadow-sm font-bold'
                                        : 'text-[#4B5563] hover:text-[#1E242B]'
                                )}
                            >
                                {item.name.split(' ')[0]}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={handleResetView}
                        title="Pusatkan Seluruh Indonesia"
                        className="p-1.5 rounded-lg bg-[#F9FAFB] text-[#4B5563] border border-[#D1D5DB] hover:bg-[#E5E7EB] transition-colors cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#6B7280] hidden md:inline">
                        Platform Nasional Indonesia
                    </span>
                    <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                        className="p-1.5 rounded-lg bg-[#1E242B] text-white hover:bg-[#374151] transition-colors cursor-pointer shadow-sm"
                    >
                        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    </button>
                </div>
            </div>

            {/* ========================================================
               2. WADAH KANVAS & PETA INTERAKTIF
               ======================================================== */}
            <div className={cn('relative w-full overflow-hidden bg-[#CFE2F3]', isFullscreen ? 'flex-1 h-full' : heightClass)}>
                {/* Wadah Tile Leaflet */}
                <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-10" />

                {/* Kanvas Heatmap Polutan PM2.5 & Asap */}
                <canvas
                    ref={heatmapCanvasRef}
                    className="absolute inset-0 pointer-events-none z-20"
                    style={{ mixBlendMode: 'multiply', opacity: 0.85 }}
                />

                {/* Kanvas Aliran Partikel Angin */}
                <canvas
                    ref={windCanvasRef}
                    className="absolute inset-0 pointer-events-none z-30"
                    style={{ opacity: 0.95 }}
                />

                {/* ========================================================
                   3. FLOATING FILTER PANEL KANAN (PERSIS SEPERTI GAMBAR IQAIR)
                   ======================================================== */}
                <div className="absolute top-4 right-4 z-40 flex flex-col gap-3 w-48 sm:w-56 pointer-events-auto">
                    {/* Grup Outdoor */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-[11px] font-bold text-[#1E242B] drop-shadow-sm px-1 flex items-center justify-between">
                            <span>Outdoor</span>
                        </span>

                        {/* 1. Stasiun Kualitas Udara */}
                        <button
                            type="button"
                            onClick={() => setLayerOutdoorAqi(!layerOutdoorAqi)}
                            className={cn('iqair-filter-pill', layerOutdoorAqi ? 'active' : 'inactive')}
                        >
                            <div className="flex items-center gap-2 truncate">
                                <Radio className="w-4 h-4 shrink-0" />
                                <span className="truncate">Stasiun kualitas udara</span>
                            </div>
                            {layerOutdoorAqi && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>

                        {/* 2. Kebakaran / Hotspot */}
                        <button
                            type="button"
                            onClick={() => setLayerOutdoorFires(!layerOutdoorFires)}
                            className={cn('iqair-filter-pill', layerOutdoorFires ? 'active' : 'inactive')}
                        >
                            <div className="flex items-center gap-2 truncate">
                                <Flame className="w-4 h-4 shrink-0 text-amber-300" />
                                <span className="truncate">Kebakaran</span>
                            </div>
                            {layerOutdoorFires && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>

                        {/* 3. Angin */}
                        <button
                            type="button"
                            onClick={() => setLayerOutdoorWind(!layerOutdoorWind)}
                            className={cn('iqair-filter-pill', layerOutdoorWind ? 'active' : 'inactive')}
                        >
                            <div className="flex items-center gap-2 truncate">
                                <Wind className="w-4 h-4 shrink-0" />
                                <span className="truncate">Angin</span>
                            </div>
                            {layerOutdoorWind && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                    </div>

                    {/* Grup Indoor */}
                    <div className="flex flex-col gap-1.5 pt-1">
                        <span className="text-[11px] font-bold text-[#1E242B] drop-shadow-sm px-1">
                            Indoor
                        </span>

                        {/* 4. Fasilitas Udara Bersih */}
                        <button
                            type="button"
                            onClick={() => setLayerIndoorShelters(!layerIndoorShelters)}
                            className={cn('iqair-filter-pill', layerIndoorShelters ? 'active' : 'inactive')}
                        >
                            <div className="flex items-center gap-2 truncate">
                                <Building2 className="w-4 h-4 shrink-0" />
                                <span className="truncate">Fasilitas Udara Bersih</span>
                            </div>
                            {layerIndoorShelters && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>

                        {/* 5. Sensor Dalam Ruangan */}
                        <button
                            type="button"
                            onClick={() => setLayerIndoorSensors(!layerIndoorSensors)}
                            className={cn('iqair-filter-pill', layerIndoorSensors ? 'active' : 'inactive')}
                        >
                            <div className="flex items-center gap-2 truncate">
                                <Home className="w-4 h-4 shrink-0" />
                                <span className="truncate">Sensor Dalam Ruangan</span>
                            </div>
                            {layerIndoorSensors && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                    </div>
                </div>

                {/* ========================================================
                   4. KONTROL ZOOM KANAN BAWAH (SESUAI GAMBAR)
                   ======================================================== */}
                <div className="absolute bottom-14 right-4 z-40 flex flex-col rounded-lg bg-white shadow-md border border-[#D1D5DB] overflow-hidden">
                    <button
                        type="button"
                        onClick={handleZoomIn}
                        className="p-2 hover:bg-[#F3F4F6] transition-colors border-b border-[#E5E7EB] text-[#1E242B] cursor-pointer"
                        title="Perbesar"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleZoomOut}
                        className="p-2 hover:bg-[#F3F4F6] transition-colors text-[#1E242B] cursor-pointer"
                        title="Perkecil"
                    >
                        <Minus className="w-4 h-4" />
                    </button>
                </div>

                {/* ========================================================
                   5. DRAWER KARTU INFORMASI SAAT PIN DIKLIK
                   ======================================================== */}
                {selectedItem && (
                    <div className="absolute bottom-14 left-4 right-4 sm:right-auto sm:w-96 z-40 bg-[#1E242B]/95 backdrop-blur-xl border border-white/20 rounded-xl shadow-2xl p-4 text-white animate-in slide-in-from-bottom-3 duration-150">
                        <div className="flex items-start justify-between gap-3 mb-2">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#F4A261] block">
                                    {selectedItem.type === 'aqi'
                                        ? (selectedItem.data.source === 'ispu' ? 'Stasiun Resmi ISPU Net (KLHK)' : 'Stasiun Pemantau Udara')
                                        : selectedItem.type === 'fire'
                                        ? 'Titik Panas Satelit (Hotspot)'
                                        : selectedItem.type === 'shelter'
                                        ? 'Fasilitas Shelter Udara Bersih'
                                        : 'Sensor Indoor Terkalibrasi'}
                                </span>
                                <h3 className="text-sm sm:text-base font-extrabold font-display leading-tight text-white mt-0.5">
                                    {selectedItem.data.name || selectedItem.data.city || 'Titik Terpilih'}
                                </h3>
                                <div className="text-[11px] text-gray-300 mt-0.5">
                                    {selectedItem.data.province || selectedItem.data.city}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="text-gray-400 hover:text-white p-1 rounded hover:bg-white/10 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Rincian Stasiun AQI */}
                        {selectedItem.type === 'aqi' && (
                            <div>
                                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/10 mb-2">
                                    <div className="flex items-center gap-2.5">
                                        <div
                                            className="w-11 h-11 rounded-lg flex items-center justify-center font-extrabold font-display text-2xl text-white shadow-lg shrink-0"
                                            style={{ backgroundColor: getAqiCategory(selectedItem.data.aqi).color }}
                                        >
                                            {selectedItem.data.aqi}
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-semibold">
                                                Skor AQI
                                            </span>
                                            <span
                                                className="text-xs font-bold leading-none mt-0.5 block"
                                                style={{ color: getAqiCategory(selectedItem.data.aqi).color }}
                                            >
                                                {getAqiCategory(selectedItem.data.aqi).label}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] text-gray-400 uppercase tracking-wider block font-semibold">
                                            Kadar PM2.5
                                        </span>
                                        <span className="text-sm font-bold font-mono text-white mt-0.5 block">
                                            {selectedItem.data.pm25} µg/m³
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2 py-1.5 border-t border-b border-white/10 text-xs mb-2 text-gray-300">
                                    <div>{selectedItem.data.temp}°C Suhu</div>
                                    <div>{selectedItem.data.humidity}% Hum</div>
                                    <div className="truncate">{selectedItem.data.wind_speed} km/j</div>
                                </div>

                                <div className="text-[11px] text-gray-300 leading-relaxed bg-white/5 p-2 rounded-lg">
                                    <strong className="text-white block mb-0.5">Saran Aktivitas:</strong>
                                    {getAqiCategory(selectedItem.data.aqi).advice}
                                </div>

                                {onSelectStation && (
                                    <button
                                        type="button"
                                        onClick={() => onSelectStation(selectedItem.data)}
                                        className="w-full mt-2.5 py-2 px-3 rounded-lg text-xs font-semibold bg-[#E05A2B] hover:bg-[#c94d22] text-white transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-sm"
                                    >
                                        <span>Pilih &amp; Analisis Stasiun Ini</span>
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Rincian Titik Api (Hotspot) */}
                        {selectedItem.type === 'fire' && (
                            <div>
                                <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 mb-2 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] uppercase font-bold text-red-300 block">
                                            Tingkat Keyakinan
                                        </span>
                                        <span className="text-lg font-extrabold text-white">
                                            {selectedItem.data.confidence}% (Tinggi)
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] uppercase font-bold text-red-300 block">
                                            Radiasi Termal (FRP)
                                        </span>
                                        <span className="text-lg font-extrabold text-white">
                                            {selectedItem.data.frp || 42.5} MW
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-1 text-xs text-gray-300 divide-y divide-white/10">
                                    <div className="flex justify-between py-1">
                                        <span className="text-gray-400">Sensor Satelit</span>
                                        <span className="font-semibold text-white">{selectedItem.data.sensor || 'VIIRS S-NPP'}</span>
                                    </div>
                                    <div className="flex justify-between py-1">
                                        <span className="text-gray-400">Koordinat</span>
                                        <span className="font-mono text-white">
                                            {Number(selectedItem.data.lat).toFixed(4)}, {Number(selectedItem.data.lng).toFixed(4)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between py-1">
                                        <span className="text-gray-400">Peringatan</span>
                                        <span className="text-red-300 font-semibold">Potensi Karhutla Aktif</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Rincian Fasilitas Udara Bersih */}
                        {selectedItem.type === 'shelter' && (
                            <div className="space-y-2 text-xs">
                                <div className="p-2.5 rounded-lg bg-sky-950/60 border border-sky-500/40">
                                    <div className="font-bold text-white mb-1">Fasilitas Ramah Warga:</div>
                                    <div className="flex flex-wrap gap-1">
                                        {selectedItem.data.facilities?.map((f, i) => (
                                            <span key={i} className="px-2 py-0.5 rounded bg-sky-900/80 text-sky-200 text-[10px]">
                                                {f}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex justify-between text-gray-300">
                                    <span>Kapasitas: {selectedItem.data.capacity}</span>
                                    <span className="text-emerald-400 font-bold">{selectedItem.data.status}</span>
                                </div>
                            </div>
                        )}

                        {/* Rincian Sensor Dalam Ruangan */}
                        {selectedItem.type === 'indoor' && (
                            <div className="space-y-2 text-xs">
                                <div className="p-2.5 rounded-lg bg-indigo-950/60 border border-indigo-500/40 flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] text-indigo-300 block">Kualitas Udara Ruangan</span>
                                        <span className="text-xl font-bold text-emerald-400">
                                            AQI {selectedItem.data.aqi} (Bersih)
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] text-indigo-300 block">PM2.5 Ruangan</span>
                                        <span className="text-base font-bold text-white">
                                            {selectedItem.data.pm25} µg/m³
                                        </span>
                                    </div>
                                </div>
                                <div className="text-gray-300 text-[11px]">
                                    Sistem penyaring HEPA ruangan bekerja secara aktif memproteksi warga dari kabut asap luar ruangan.
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ========================================================
                   6. LEGENDA SKALA INDIKATOR AQI (PERSIS DI GAMBAR IQAIR)
                   ======================================================== */}
                <div className="absolute bottom-2 left-3 right-3 sm:left-4 sm:right-auto z-40 bg-white/95 backdrop-blur-md rounded-lg shadow-md border border-[#D1D5DB] px-2 py-1.5 overflow-x-auto">
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold select-none whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[#99CC33] text-[#1E242B]">Baik</span>
                        <span className="px-2 py-0.5 rounded bg-[#FFDF40] text-[#1E242B]">Sedang</span>
                        <span className="px-2 py-0.5 rounded bg-[#FF9933] text-[#1E242B]">Tidak sehat bagi kelompok sensitif</span>
                        <span className="px-2 py-0.5 rounded bg-[#CC0033] text-white">Tidak sehat</span>
                        <span className="px-2 py-0.5 rounded bg-[#660099] text-white">Sangat tidak sehat</span>
                        <span className="px-2 py-0.5 rounded bg-[#7E0023] text-white">Berbahaya</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
