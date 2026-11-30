import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, router } from '@inertiajs/react';
import { motion, AnimatePresence } from 'motion/react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { Button } from '@/Components/Button';
import UnifiedIndonesiaMap from '@/Components/UnifiedIndonesiaMap';
import { cn } from '@/Lib/utils';
import {
    Flame,
    MapPin,
    RotateCcw,
    Clock,
    Shield,
    Copy,
    Check,
    X,
    Sliders,
    ChevronRight,
    ArrowUpRight,
    RefreshCw,
    Crosshair,
} from 'lucide-react';

export default function HotspotMap({
    provinces = [],
    filter = {},
    activeProvince = null,
    mapStations = [],
    initialHotspots = [],
    lastUpdatedAt = null,
    syncStatus = {
        code: 'latest',
        label: 'Data terbaru',
        description: 'Telemetri satelit termutakhir.',
        lastSyncAt: null,
        lastObservationAt: null,
    },
    apiEndpoint = '/api/hotspot-map/data',
}) {
    // Filter State
    const [selectedProvince, setSelectedProvince] = useState(filter.provinsi || '');
    const [fromDate, setFromDate] = useState(filter.dari || '');
    const [toDate, setToDate] = useState(filter.sampai || '');
    const [selectedConfidence, setSelectedConfidence] = useState('all'); // all | high | nominal | low
    const [datePreset, setDatePreset] = useState(null);

    // Data & UI State
    const [hotspots, setHotspots] = useState(initialHotspots);
    const [rawPointsCache, setRawPointsCache] = useState(initialHotspots);
    const [meta, setMeta] = useState({ total: initialHotspots.length, updated_at: lastUpdatedAt, source: 'NASA FIRMS' });
    const [loading, setLoading] = useState(initialHotspots.length === 0);
    const [error, setError] = useState(null);
    const [selectedHotspot, setSelectedHotspot] = useState(null);
    const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
    const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const abortControllerRef = useRef(null);

    const selectedProvinceObj = useMemo(
        () => provinces.find((p) => p.slug === selectedProvince) || (selectedProvince ? activeProvince : null),
        [provinces, selectedProvince, activeProvince]
    );

    // Date & Number Format Helpers
    const formatDateTime = useCallback((isoString) => {
        if (!isoString) return '-';
        try {
            const d = new Date(isoString);
            if (Number.isNaN(d.getTime())) return '-';
            return (
                d.toLocaleString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                }) + ' WIB'
            );
        } catch {
            return '-';
        }
    }, []);

    const formatDateOnly = useCallback((isoString) => {
        if (!isoString) return '-';
        try {
            const d = new Date(isoString);
            if (Number.isNaN(d.getTime())) return '-';
            return d.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
            });
        } catch {
            return '-';
        }
    }, []);

    const formatTimeOnly = useCallback((isoString) => {
        if (!isoString) return '-';
        try {
            const d = new Date(isoString);
            if (Number.isNaN(d.getTime())) return '-';
            return (
                d.toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                }) + ' WIB'
            );
        } catch {
            return '-';
        }
    }, []);

    const formatCoord = (val) => {
        if (val == null || Number.isNaN(val)) return '-';
        return Number(val).toFixed(4);
    };

    // Filter points by confidence level
    const filterPointsByConfidence = useCallback((points, confLevel) => {
        if (!points || !Array.isArray(points)) return [];
        if (confLevel === 'all') return points;

        return points.filter((p) => {
            const c = Number(p.confidence) || 0;
            if (confLevel === 'high') return c >= 80;
            if (confLevel === 'nominal') return c >= 60 && c < 80;
            if (confLevel === 'low') return c < 60;
            return true;
        });
    }, []);

    // Helper: Categorize confidence value
    const getConfidenceCategory = useCallback((conf) => {
        const val = Number(conf) || 0;
        if (val >= 80) {
            return {
                label: 'High (Tinggi)',
                color: '#E05A2B',
                bg: '#E05A2B',
                level: 'high',
            };
        }
        if (val >= 60) {
            return {
                label: 'Nominal (Sedang)',
                color: '#F4A261',
                bg: '#F4A261',
                level: 'nominal',
            };
        }
        return {
            label: 'Low (Rendah)',
            color: '#52B788',
            bg: '#1B4332',
            level: 'low',
        };
    }, []);

    // Source Label Helper
    const sourceLabel = (src) => {
        if (!src) return 'NASA FIRMS';
        const s = String(src).toLowerCase();
        if (s.includes('firms')) return 'NASA FIRMS NRT (Satelit)';
        if (s.includes('bmkg')) return 'BMKG Stasiun Meteorologi';
        if (s.includes('klhk')) return 'KLHK SiPongi Karhutla';
        return src;
    };

    // Quick Date Presets Helper
    const handlePresetClick = (days) => {
        setDatePreset(days);
        const today = new Date();
        const start = new Date();

        if (days === 0) {
            // Hari ini saja
            const str = today.toISOString().split('T')[0];
            setFromDate(str);
            setToDate(str);
        } else {
            start.setDate(today.getDate() - days);
            setFromDate(start.toISOString().split('T')[0]);
            setToDate(today.toISOString().split('T')[0]);
        }
    };

    // Copy Coordinates to Clipboard
    const handleCopyCoord = (lat, lng) => {
        const text = `${lat}, ${lng}`;
        navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    // Fetch Data from Backend API
    const fetchData = useCallback(
        async (params) => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            abortControllerRef.current = new AbortController();
            setLoading(true);
            setError(null);

            const q = new URLSearchParams();
            if (params.provinsi) q.set('provinsi', params.provinsi);
            if (params.dari) q.set('dari', params.dari);
            if (params.sampai) q.set('sampai', params.sampai);

            try {
                const res = await fetch(`${apiEndpoint}?${q.toString()}`, {
                    signal: abortControllerRef.current.signal,
                    headers: { Accept: 'application/json' },
                });

                if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.error || `HTTP ${res.status}`);
                }

                const json = await res.json();
                const rawPoints = json.data || [];
                setRawPointsCache(rawPoints);

                // Filter points by confidence level
                const filtered = filterPointsByConfidence(rawPoints, params.confidence);

                setHotspots(filtered);
                setMeta(json.meta || {});
                setLoading(false);

                // Update URL search params cleanly without reload
                const url = new URL(window.location.href);
                if (params.provinsi) url.searchParams.set('provinsi', params.provinsi);
                else url.searchParams.delete('provinsi');
                if (params.dari) url.searchParams.set('dari', params.dari);
                else url.searchParams.delete('dari');
                if (params.sampai) url.searchParams.set('sampai', params.sampai);
                else url.searchParams.delete('sampai');
                window.history.replaceState({}, '', url.toString());
            } catch (err) {
                if (err.name === 'AbortError') return;
                console.error('Error fetching hotspot map data:', err);
                setError(err.message || 'Terjadi gangguan saat mengambil data titik panas.');
                setLoading(false);
            }
        },
        [apiEndpoint, filterPointsByConfidence]
    );

    // Initial Fetch on Mount (skip if initialHotspots already preloaded from server without date filters)
    useEffect(() => {
        if (initialHotspots && initialHotspots.length > 0 && !fromDate && !toDate) {
            return;
        }

        fetchData({
            provinsi: selectedProvince,
            dari: fromDate,
            sampai: toDate,
            confidence: selectedConfidence,
        });

        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Apply Filter form submission
    const handleApplyFilter = (e) => {
        if (e) e.preventDefault();
        setMobileFilterOpen(false);

        fetchData({
            provinsi: selectedProvince,
            dari: fromDate,
            sampai: toDate,
            confidence: selectedConfidence,
        });
    };

    // Reset Filter completely
    const handleResetFilter = () => {
        setSelectedProvince('');
        setFromDate('');
        setToDate('');
        setSelectedConfidence('all');
        setDatePreset(null);
        setSelectedHotspot(null);
        setMobileFilterOpen(false);

        fetchData({
            provinsi: '',
            dari: '',
            sampai: '',
            confidence: 'all',
        });
    };

    // Direct Confidence Filter Click on Stat Cards
    const handleConfidenceChange = (newConf) => {
        setSelectedConfidence(newConf);
        const filtered = filterPointsByConfidence(rawPointsCache, newConf);
        setHotspots(filtered);
    };

    // Precomputed Statistics for Quick Metrics Strip
    const stats = useMemo(() => {
        const total = rawPointsCache.length;
        let high = 0;
        let nominal = 0;
        let low = 0;

        for (let i = 0; i < total; i++) {
            const c = Number(rawPointsCache[i].confidence) || 0;
            if (c >= 80) high++;
            else if (c >= 60) nominal++;
            else low++;
        }

        return { total, high, nominal, low };
    }, [rawPointsCache]);

    return (
        <PublicLayout title="Peta Sebaran Titik Panas & Kualitas Udara | FireAware Indonesia">
            <div className="min-h-screen bg-[#F6F5F2] pt-24 sm:pt-28 pb-16 selection:bg-[#E05A2B]/20 selection:text-[#E05A2B]">
                {/* 1. CLEAN GEOSPATIAL HEADER */}
                <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-black/10">
                        <div>
                            <nav className="flex items-center gap-1.5 text-xs text-[#1E242B]/60 mb-2" aria-label="Breadcrumb">
                                <Link href="/" className="hover:text-[#E05A2B] transition-colors">
                                    Beranda
                                </Link>
                                <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                                <span className="font-semibold text-[#1E242B]">Peta Hotspot & Kualitas Udara</span>
                            </nav>

                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-[#1E242B]">
                                Peta Titik Panas &amp; Kualitas Udara Indonesia
                            </h1>

                            <p className="mt-1 text-xs sm:text-sm text-[#1E242B]/70 max-w-3xl leading-relaxed">
                                Pemantauan spasial terpadu anomali termal satelit polar NASA FIRMS (VIIRS dan MODIS), stasiun indeks kualitas udara (AQI/ISPU), dan pergerakan aliran angin real-time di seluruh kepulauan Indonesia.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
                            {/* Observation Timestamp & Sync Status */}
                            <div
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-black/10 shadow-2xs text-xs text-[#1E242B]/80 font-medium"
                                title={syncStatus.description}
                            >
                                <Clock className="w-3.5 h-3.5 text-[#F4A261]" />
                                <span>
                                    Observasi: <strong className="text-[#1E242B]">{formatDateTime(meta.updated_at || lastUpdatedAt)}</strong>
                                </span>
                                <span className="text-black/20">|</span>
                                <span className="text-[11px] font-semibold text-[#1B4332]">{syncStatus.label}</span>
                            </div>

                            {/* Mobile Filter Toggle Button */}
                            <button
                                type="button"
                                onClick={() => setMobileFilterOpen(true)}
                                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E05A2B] text-white font-semibold text-xs shadow-2xs hover:bg-[#c94e24] transition-all cursor-pointer"
                            >
                                <Sliders className="w-3.5 h-3.5" />
                                <span>Filter Parameter</span>
                            </button>
                        </div>
                    </div>
                </header>

                {/* 2. COMPACT TELEMETRY METRIC STRIP (Segmented Filter & Quick Stat) */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4" aria-label="Statistik dan Filter Keyakinan">
                    <div className="bg-white border border-black/10 rounded-xl p-1.5 shadow-2xs flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto scrollbar-none py-0.5">
                            {/* Semua */}
                            <button
                                type="button"
                                onClick={() => handleConfidenceChange('all')}
                                className={cn(
                                    'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0',
                                    selectedConfidence === 'all'
                                        ? 'bg-[#1E242B] text-white shadow-2xs'
                                        : 'text-[#1E242B]/70 hover:text-[#1E242B] hover:bg-black/5'
                                )}
                            >
                                <span>Semua Titik</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'all' ? 'bg-white/20 text-white' : 'bg-black/5 text-[#1E242B]'
                                )}>
                                    {loading ? '…' : stats.total.toLocaleString('id-ID')}
                                </span>
                            </button>

                            {/* High Confidence */}
                            <button
                                type="button"
                                onClick={() => handleConfidenceChange(selectedConfidence === 'high' ? 'all' : 'high')}
                                className={cn(
                                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0',
                                    selectedConfidence === 'high'
                                        ? 'bg-[#E05A2B] text-white shadow-2xs'
                                        : 'text-[#1E242B]/70 hover:text-[#E05A2B] hover:bg-black/5'
                                )}
                            >
                                <Flame className="w-3.5 h-3.5 text-[#E05A2B]" />
                                <span>Tinggi (≥80%)</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'high' ? 'bg-white/25 text-white' : 'bg-[#E05A2B]/10 text-[#E05A2B]'
                                )}>
                                    {loading ? '…' : stats.high.toLocaleString('id-ID')}
                                </span>
                            </button>

                            {/* Nominal Confidence */}
                            <button
                                type="button"
                                onClick={() => handleConfidenceChange(selectedConfidence === 'nominal' ? 'all' : 'nominal')}
                                className={cn(
                                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0',
                                    selectedConfidence === 'nominal'
                                        ? 'bg-[#F4A261] text-[#1E242B] shadow-2xs'
                                        : 'text-[#1E242B]/70 hover:text-[#a85817] hover:bg-black/5'
                                )}
                            >
                                <Flame className="w-3.5 h-3.5 text-[#F4A261]" />
                                <span>Sedang (60-79%)</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'nominal' ? 'bg-[#1E242B]/15 text-[#1E242B]' : 'bg-[#F4A261]/20 text-[#a85817]'
                                )}>
                                    {loading ? '…' : stats.nominal.toLocaleString('id-ID')}
                                </span>
                            </button>

                            {/* Low Confidence */}
                            <button
                                type="button"
                                onClick={() => handleConfidenceChange(selectedConfidence === 'low' ? 'all' : 'low')}
                                className={cn(
                                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0',
                                    selectedConfidence === 'low'
                                        ? 'bg-[#1B4332] text-white shadow-2xs'
                                        : 'text-[#1E242B]/70 hover:text-[#1B4332] hover:bg-black/5'
                                )}
                            >
                                <Flame className="w-3.5 h-3.5 text-[#52B788]" />
                                <span>Rendah (&lt;60%)</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'low' ? 'bg-white/20 text-white' : 'bg-[#52B788]/15 text-[#1B4332]'
                                )}>
                                    {loading ? '…' : stats.low.toLocaleString('id-ID')}
                                </span>
                            </button>
                        </div>

                        <div className="hidden lg:flex items-center gap-2 text-[11px] text-[#1E242B]/60 px-2 font-medium">
                            <span>Pilih layer di kanan peta untuk mengaktifkan Stasiun, Kebakaran, atau Angin</span>
                        </div>
                    </div>
                </section>

                {/* 3. MAIN GEOSPATIAL MAP WORKSPACE */}
                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* LEFT: UNIFIED INDONESIA MAP VIEWPORT (Expansive 8/9 cols) */}
                        <div className="lg:col-span-8 xl:col-span-9 order-1">
                            <UnifiedIndonesiaMap
                                initialHotspots={hotspots}
                                initialStations={mapStations}
                                activeProvince={selectedProvinceObj}
                                onSelectHotspot={(spot) => {
                                    setSelectedHotspot(spot);
                                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                        setMobileDetailOpen(true);
                                    }
                                }}
                                onSelectStation={(station) => {
                                    if (station?.slug) {
                                        router.visit(`/kualitas-udara?stasiun=${station.slug}`);
                                    }
                                }}
                                defaultActiveLayers={{
                                    fires: true,
                                    aqi: true,
                                    wind: true,
                                    heatmap: true,
                                    shelters: false,
                                    indoor: false,
                                }}
                                heightClass="h-[580px] sm:h-[660px] lg:h-[730px]"
                            />

                            {/* Scientific Disclaimer & Projection Note */}
                            <div className="flex flex-wrap items-center justify-between gap-3 mt-2.5 px-1 text-xs text-[#1E242B]/60">
                                <div className="flex items-center gap-1.5">
                                    <Shield className="w-3.5 h-3.5 text-[#2A9D8F]" />
                                    <span>Telemetri NASA FIRMS NRT, ISPU Net KLHK &amp; BMKG diproyeksikan dengan datum WGS 84 (EPSG:4326).</span>
                                </div>
                                <span className="font-mono text-[11px] text-[#1E242B]/50">Peta Nasional Indonesia</span>
                            </div>
                        </div>

                        {/* RIGHT: DESKTOP CONTROL SIDEBAR (Filter & Detail Panels) */}
                        <aside className="lg:col-span-4 xl:col-span-3 order-2 space-y-4">
                            {/* 1. FILTER PANEL */}
                            <div className="p-4 sm:p-5 rounded-xl bg-white border border-black/10 shadow-2xs">
                                <form onSubmit={handleApplyFilter} aria-label="Filter Parameter Spasial">
                                    <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-black/5">
                                        <div className="flex items-center gap-2">
                                            <Sliders className="w-4 h-4 text-[#E05A2B]" />
                                            <h2 className="text-sm font-bold text-[#1E242B] font-display">
                                                Filter Wilayah &amp; Waktu
                                            </h2>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleResetFilter}
                                            className="text-xs text-[#1E242B]/50 hover:text-[#E05A2B] inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                                        >
                                            <RotateCcw className="w-3 h-3" />
                                            <span>Reset</span>
                                        </button>
                                    </div>

                                    {/* Province Selection */}
                                    <div className="mb-3.5">
                                        <label htmlFor="filterProvince" className="block text-xs font-semibold text-[#1E242B]/80 mb-1">
                                            Wilayah Pemantauan
                                        </label>
                                        <select
                                            id="filterProvince"
                                            value={selectedProvince}
                                            onChange={(e) => setSelectedProvince(e.target.value)}
                                            className="w-full text-xs font-semibold text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-[#E05A2B] cursor-pointer"
                                        >
                                            <option value="">Seluruh Indonesia (Semua Provinsi)</option>
                                            {provinces.map((p) => (
                                                <option key={p.id} value={p.slug}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Quick Date Presets */}
                                    <div className="mb-3.5">
                                        <label className="block text-xs font-semibold text-[#1E242B]/80 mb-1">
                                            Preset Waktu Deteksi
                                        </label>
                                        <div className="grid grid-cols-4 gap-1">
                                            {[
                                                { label: 'Hari Ini', days: 0 },
                                                { label: '3 Hari', days: 3 },
                                                { label: '7 Hari', days: 7 },
                                                { label: '14 Hari', days: 14 },
                                            ].map((preset) => (
                                                <button
                                                    key={preset.days}
                                                    type="button"
                                                    onClick={() => handlePresetClick(preset.days)}
                                                    className={cn(
                                                        'py-1 text-[11px] font-semibold rounded-md border text-center transition-colors cursor-pointer',
                                                        datePreset === preset.days
                                                            ? 'bg-[#1E242B] text-white border-[#1E242B]'
                                                            : 'bg-[#F6F5F2] text-[#1E242B]/70 border-black/5 hover:bg-black/5'
                                                    )}
                                                >
                                                    {preset.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Custom Date Range */}
                                    <div className="grid grid-cols-2 gap-2 mb-3.5">
                                        <div>
                                            <label htmlFor="fromDate" className="block text-[11px] font-medium text-[#1E242B]/70 mb-1">
                                                Dari Tanggal
                                            </label>
                                            <input
                                                id="fromDate"
                                                type="date"
                                                value={fromDate}
                                                onChange={(e) => {
                                                    setFromDate(e.target.value);
                                                    setDatePreset(null);
                                                }}
                                                className="w-full text-xs text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-[#E05A2B]"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="toDate" className="block text-[11px] font-medium text-[#1E242B]/70 mb-1">
                                                Sampai Tanggal
                                            </label>
                                            <input
                                                id="toDate"
                                                type="date"
                                                value={toDate}
                                                onChange={(e) => {
                                                    setToDate(e.target.value);
                                                    setDatePreset(null);
                                                }}
                                                className="w-full text-xs text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-[#E05A2B]"
                                            />
                                        </div>
                                    </div>

                                    {/* Confidence Level Select */}
                                    <div className="mb-4">
                                        <label htmlFor="filterConfidence" className="block text-xs font-semibold text-[#1E242B]/80 mb-1">
                                            Ambang Batas Keyakinan
                                        </label>
                                        <select
                                            id="filterConfidence"
                                            value={selectedConfidence}
                                            onChange={(e) => setSelectedConfidence(e.target.value)}
                                            className="w-full text-xs font-semibold text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-[#E05A2B] cursor-pointer"
                                        >
                                            <option value="all">Semua Ambang Batas (0-100%)</option>
                                            <option value="high">High Confidence (≥ 80%)</option>
                                            <option value="nominal">Nominal Confidence (60-79%)</option>
                                            <option value="low">Low Confidence (&lt; 60%)</option>
                                        </select>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-col gap-2">
                                        <Button
                                            type="submit"
                                            variant="primary"
                                            size="sm"
                                            disabled={loading}
                                            className="w-full justify-center font-bold text-xs"
                                        >
                                            {loading ? (
                                                <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                                            ) : (
                                                <MapPin className="w-3.5 h-3.5 mr-1.5" />
                                            )}
                                            <span>Terapkan Parameter</span>
                                        </Button>
                                    </div>
                                </form>
                            </div>

                            {/* 2. HOTSPOT DETAIL PANEL */}
                            <div className="p-4 sm:p-5 rounded-xl bg-white border border-black/10 shadow-2xs">
                                <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/5">
                                    <div className="flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-[#E05A2B]" />
                                        <h2 className="text-sm font-bold text-[#1E242B] font-display">
                                            Telemetri Sensor Terperinci
                                        </h2>
                                    </div>
                                    {selectedHotspot && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedHotspot(null)}
                                            className="text-xs text-[#1E242B]/50 hover:text-[#1E242B] transition-colors cursor-pointer"
                                            title="Tutup rincian"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>

                                {selectedHotspot ? (
                                    <div className="space-y-3 text-xs">
                                        {/* Header Info */}
                                        <div className="p-3 rounded-lg bg-[#F6F5F2] border border-black/5">
                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                <span className="text-[10px] uppercase font-bold text-[#1E242B]/50 tracking-wider">
                                                    ID #{selectedHotspot.id}
                                                </span>
                                                <span
                                                    className="px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase tracking-wider"
                                                    style={{ backgroundColor: getConfidenceCategory(selectedHotspot.confidence).color }}
                                                >
                                                    {getConfidenceCategory(selectedHotspot.confidence).label}
                                                </span>
                                            </div>
                                            <h3 className="text-sm font-bold text-[#1E242B] font-display">
                                                {selectedHotspot.province || 'Wilayah Terdeteksi'}
                                            </h3>
                                            {selectedHotspot.regency && (
                                                <div className="text-[11px] text-[#1E242B]/70">{selectedHotspot.regency}</div>
                                            )}
                                        </div>

                                        {/* Telemetry Metrics */}
                                        <div className="space-y-1.5 divide-y divide-black/5">
                                            {/* Koordinat */}
                                            <div className="pt-1.5 flex items-center justify-between">
                                                <span className="text-[#1E242B]/60 font-medium">Koordinat WGS84</span>
                                                <div className="flex items-center gap-1 font-mono font-semibold text-[#1E242B]">
                                                    <span>
                                                        {formatCoord(Number(selectedHotspot.lat))}, {formatCoord(Number(selectedHotspot.lng))}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyCoord(Number(selectedHotspot.lat), Number(selectedHotspot.lng))}
                                                        className="p-1 rounded bg-[#F6F5F2] hover:bg-black/5 transition-colors cursor-pointer text-[#1E242B]"
                                                        title="Salin koordinat"
                                                    >
                                                        {copied ? <Check className="w-3 h-3 text-[#2A9D8F]" /> : <Copy className="w-3 h-3 text-[#E05A2B]" />}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Tanggal & Waktu */}
                                            <div className="pt-1.5 flex items-center justify-between">
                                                <span className="text-[#1E242B]/60 font-medium">Waktu Deteksi</span>
                                                <span className="text-[#1E242B] font-semibold text-right">
                                                    {formatDateOnly(selectedHotspot.detected_at)}, {formatTimeOnly(selectedHotspot.detected_at)}
                                                </span>
                                            </div>

                                            {/* Sensor Satelit */}
                                            <div className="pt-1.5 flex items-center justify-between">
                                                <span className="text-[#1E242B]/60 font-medium">Sensor Satelit</span>
                                                <span className="text-[#1E242B] font-semibold">
                                                    {selectedHotspot.sensor || 'VIIRS / MODIS'}
                                                </span>
                                            </div>

                                            {/* FRP Daya Panas */}
                                            <div className="pt-1.5 flex items-center justify-between">
                                                <span className="text-[#1E242B]/60 font-medium">Radiasi Termal (FRP)</span>
                                                <span className="text-[#E05A2B] font-bold">
                                                    {selectedHotspot.frp != null ? `${Number(selectedHotspot.frp).toLocaleString('id-ID')} MW` : '-'}
                                                </span>
                                            </div>

                                            {/* Suhu Kecerahan jika ada */}
                                            {selectedHotspot.brightness != null && (
                                                <div className="pt-1.5 flex items-center justify-between">
                                                    <span className="text-[#1E242B]/60 font-medium">Suhu Sensor (Brightness)</span>
                                                    <span className="text-[#1E242B] font-semibold">
                                                        {Number(selectedHotspot.brightness).toFixed(1)} K
                                                    </span>
                                                </div>
                                            )}

                                            {/* Sumber Data */}
                                            <div className="pt-1.5 flex items-center justify-between">
                                                <span className="text-[#1E242B]/60 font-medium">Sumber Data</span>
                                                <span className="text-[#1E242B]/80 font-medium truncate max-w-[150px]" title={sourceLabel(selectedHotspot.source)}>
                                                    {sourceLabel(selectedHotspot.source)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="py-8 text-center text-[#1E242B]/60 flex flex-col items-center justify-center">
                                        <Crosshair className="w-7 h-7 text-[#1E242B]/30 mb-2 stroke-[1.5]" />
                                        <p className="text-xs font-medium max-w-[200px] leading-relaxed">
                                            Klik salah satu titik api (🔥) pada peta untuk membaca rincian telemetri sensor satelit secara mendalam.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </aside>
                    </div>
                </main>
            </div>

            {/* 4. MOBILE OFFCANVAS FILTER DRAWER */}
            <AnimatePresence>
                {mobileFilterOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setMobileFilterOpen(false)}
                            className="fixed inset-0 bg-[#1E242B]/75 backdrop-blur-xs"
                            aria-hidden="true"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                            className="fixed inset-y-0 right-0 w-full max-w-sm bg-white shadow-2xl p-5 flex flex-col justify-between overflow-y-auto"
                        >
                            <div>
                                <div className="flex items-center justify-between pb-3 mb-4 border-b border-black/10">
                                    <div className="flex items-center gap-2">
                                        <Sliders className="w-4 h-4 text-[#E05A2B]" />
                                        <h3 className="font-bold text-base font-display text-[#1E242B]">
                                            Filter Parameter Wilayah
                                        </h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setMobileFilterOpen(false)}
                                        className="p-1.5 rounded-lg text-[#1E242B]/60 hover:text-[#1E242B] hover:bg-black/5 cursor-pointer"
                                        aria-label="Tutup filter"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <form onSubmit={handleApplyFilter} className="space-y-3.5">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#1E242B]/80 mb-1">
                                            Wilayah Pemantauan
                                        </label>
                                        <select
                                            value={selectedProvince}
                                            onChange={(e) => setSelectedProvince(e.target.value)}
                                            className="w-full text-xs font-semibold text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg px-2.5 py-2"
                                        >
                                            <option value="">Seluruh Indonesia (Semua Provinsi)</option>
                                            {provinces.map((p) => (
                                                <option key={p.id} value={p.slug}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#1E242B]/80 mb-1">
                                            Preset Waktu Deteksi
                                        </label>
                                        <div className="grid grid-cols-4 gap-1">
                                            {[
                                                { label: 'Hari Ini', days: 0 },
                                                { label: '3 Hari', days: 3 },
                                                { label: '7 Hari', days: 7 },
                                                { label: '14 Hari', days: 14 },
                                            ].map((preset) => (
                                                <button
                                                    key={preset.days}
                                                    type="button"
                                                    onClick={() => handlePresetClick(preset.days)}
                                                    className={cn(
                                                        'py-1 text-[11px] font-semibold rounded-md border text-center cursor-pointer',
                                                        datePreset === preset.days
                                                            ? 'bg-[#1E242B] text-white border-[#1E242B]'
                                                            : 'bg-[#F6F5F2] text-[#1E242B]/70 border-black/5'
                                                    )}
                                                >
                                                    {preset.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-[11px] font-medium text-[#1E242B]/70 mb-1">Dari Tanggal</label>
                                            <input
                                                type="date"
                                                value={fromDate}
                                                onChange={(e) => setFromDate(e.target.value)}
                                                className="w-full text-xs text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg p-2"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-medium text-[#1E242B]/70 mb-1">Sampai</label>
                                            <input
                                                type="date"
                                                value={toDate}
                                                onChange={(e) => setToDate(e.target.value)}
                                                className="w-full text-xs text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg p-2"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-[#1E242B]/80 mb-1">
                                            Tingkat Keyakinan (Confidence)
                                        </label>
                                        <select
                                            value={selectedConfidence}
                                            onChange={(e) => setSelectedConfidence(e.target.value)}
                                            className="w-full text-xs font-semibold text-[#1E242B] bg-[#F6F5F2] border border-black/10 rounded-lg p-2"
                                        >
                                            <option value="all">Semua Ambang Batas (0-100%)</option>
                                            <option value="high">High Confidence (≥ 80%)</option>
                                            <option value="nominal">Nominal Confidence (60-79%)</option>
                                            <option value="low">Low Confidence (&lt; 60%)</option>
                                        </select>
                                    </div>

                                    <div className="pt-3 flex flex-col gap-2">
                                        <Button type="submit" variant="primary" size="md" className="w-full font-bold shadow-none">
                                            <span>Terapkan Parameter</span>
                                        </Button>
                                        <Button type="button" onClick={handleResetFilter} variant="outline" size="md" className="w-full">
                                            <span>Reset Default</span>
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* 5. MOBILE DETAIL BOTTOM SHEET */}
            <AnimatePresence>
                {mobileDetailOpen && selectedHotspot && (
                    <div className="fixed inset-0 z-50 lg:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setMobileDetailOpen(false)}
                            className="fixed inset-0 bg-[#1E242B]/60 backdrop-blur-xs"
                            aria-hidden="true"
                        />
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                            className="fixed inset-x-0 bottom-0 max-h-[85vh] bg-white rounded-t-2xl shadow-2xl p-5 overflow-y-auto"
                        >
                            <div className="w-10 h-1 bg-black/15 rounded-full mx-auto mb-3" />
                            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/10">
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-[#E05A2B]" />
                                    <h3 className="font-bold text-base font-display text-[#1E242B]">
                                        Telemetri Titik Panas
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMobileDetailOpen(false)}
                                    className="p-1 rounded-lg text-[#1E242B]/60 hover:text-[#1E242B]"
                                    aria-label="Tutup detail"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-3 text-xs">
                                <div className="p-3 rounded-lg bg-[#F6F5F2] border border-black/5">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] uppercase font-bold text-[#1E242B]/50">
                                            ID #{selectedHotspot.id}
                                        </span>
                                        <span
                                            className="px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase"
                                            style={{ backgroundColor: getConfidenceCategory(selectedHotspot.confidence).color }}
                                        >
                                            {getConfidenceCategory(selectedHotspot.confidence).label}
                                        </span>
                                    </div>
                                    <h4 className="text-sm font-bold text-[#1E242B]">
                                        {selectedHotspot.province || 'Wilayah Terdeteksi'}
                                    </h4>
                                    {selectedHotspot.regency && (
                                        <div className="text-[11px] text-[#1E242B]/70">{selectedHotspot.regency}</div>
                                    )}
                                </div>

                                <div className="space-y-2 divide-y divide-black/5">
                                    <div className="pt-2 flex items-center justify-between">
                                        <span className="text-[#1E242B]/60">Koordinat</span>
                                        <div className="flex items-center gap-1 font-mono font-semibold">
                                            <span>
                                                {formatCoord(Number(selectedHotspot.lat))}, {formatCoord(Number(selectedHotspot.lng))}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleCopyCoord(Number(selectedHotspot.lat), Number(selectedHotspot.lng))}
                                                className="p-1 rounded bg-[#F6F5F2]"
                                            >
                                                {copied ? <Check className="w-3 h-3 text-[#2A9D8F]" /> : <Copy className="w-3 h-3 text-[#E05A2B]" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="pt-2 flex items-center justify-between">
                                        <span className="text-[#1E242B]/60">Waktu Deteksi</span>
                                        <span className="font-semibold">
                                            {formatDateOnly(selectedHotspot.detected_at)}, {formatTimeOnly(selectedHotspot.detected_at)}
                                        </span>
                                    </div>

                                    <div className="pt-2 flex items-center justify-between">
                                        <span className="text-[#1E242B]/60">Sensor Satelit</span>
                                        <span className="font-semibold">{selectedHotspot.sensor || 'VIIRS / MODIS'}</span>
                                    </div>

                                    <div className="pt-2 flex items-center justify-between">
                                        <span className="text-[#1E242B]/60">Radiasi Termal (FRP)</span>
                                        <span className="font-bold text-[#E05A2B]">
                                            {selectedHotspot.frp != null ? `${Number(selectedHotspot.frp).toLocaleString('id-ID')} MW` : '-'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </PublicLayout>
    );
}
