import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, router } from '@inertiajs/react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { Button } from '@/Components/Button';
import UnifiedIndonesiaMap from '@/Components/UnifiedIndonesiaMap';
import { ErrorState } from '@/Components/ErrorState';
import { WindTelemetryBlock } from '@/Components/WindTelemetryBlock';
import { formatIndonesiaDateTime } from '@/Lib/ispu';
import { fetchPointWind } from '@/Lib/wind';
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
    RefreshCw,
    Crosshair,
    AlertTriangle,
    Info,
} from 'lucide-react';

function toLocalIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getConfidenceStyle(conf) {
    const val = Number(conf);
    if (conf === null || conf === undefined || Number.isNaN(val)) {
        return {
            label: 'Tidak diketahui',
            bg: '#E5E7EB',
            text: '#1E242B',
            level: 'unknown',
        };
    }
    if (val >= 80) {
        return {
            label: 'Tinggi (>=80%)',
            bg: '#B91C1C',
            text: '#FFFFFF',
            level: 'high',
        };
    }
    if (val >= 60) {
        return {
            label: 'Sedang (60-79%)',
            bg: '#FEF9C3',
            text: '#854D0E',
            level: 'nominal',
        };
    }
    return {
        label: 'Rendah (<60%)',
        bg: '#DCFCE7',
        text: '#166534',
        level: 'low',
    };
}

function formatSourceLabel(src) {
    if (!src) return 'Tidak tercatat';
    const s = String(src).toLowerCase();
    if (s === 'demo') return 'Data Demo / Simulasi';
    if (s.includes('firms')) return 'NASA FIRMS NRT (Satelit)';
    if (s.includes('bmkg')) return 'BMKG Stasiun Meteorologi';
    if (s.includes('klhk')) return 'KLHK SiPongi Karhutla';
    return src;
}

function formatCoord(val) {
    if (val == null || Number.isNaN(Number(val))) return '-';
    return Number(val).toFixed(4);
}

function HotspotFilterFields({
    idPrefix,
    provinces,
    selectedProvince,
    onProvinceChange,
    datePreset,
    handlePresetClick,
    fromDate,
    toDate,
    onDateChange,
    selectedConfidence,
    onConfidenceChange,
    dateRangeInvalid,
    loading,
    onReset,
    showResetButton = false,
}) {
    const errorId = `${idPrefix}-date-error`;

    return (
        <div className="space-y-4">
            <div>
                <label
                    htmlFor={`${idPrefix}-province`}
                    className="block text-xs font-bold text-[#1E242B] mb-1.5"
                >
                    Wilayah Pemantauan
                </label>
                <select
                    id={`${idPrefix}-province`}
                    name="provinsi"
                    value={selectedProvince}
                    onChange={(e) => onProvinceChange(e.target.value)}
                    className="w-full min-h-[44px] text-base lg:text-xs font-medium text-[#1E242B] bg-white border border-[#767676] rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B] cursor-pointer"
                >
                    <option value="">Seluruh Indonesia (Semua Provinsi)</option>
                    {provinces.map((p) => (
                        <option key={p.id} value={p.slug}>
                            {p.name}
                        </option>
                    ))}
                </select>
            </div>

            <fieldset>
                <legend className="block text-xs font-bold text-[#1E242B] mb-1.5">
                    Preset Rentang Waktu Deteksi
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                        { label: 'Hari Ini', days: 0 },
                        { label: '3 Hari', days: 3 },
                        { label: '7 Hari', days: 7 },
                        { label: '14 Hari', days: 14 },
                    ].map((preset) => (
                        <button
                            key={preset.days}
                            type="button"
                            aria-pressed={datePreset === preset.days}
                            onClick={() => handlePresetClick(preset.days)}
                            className={cn(
                                'min-h-[44px] px-2 text-xs font-semibold rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]',
                                datePreset === preset.days
                                    ? 'bg-[#1E242B] text-white border-[#1E242B]'
                                    : 'bg-[#F8F9FA] text-[#1E242B] border-[#9CA3AF] hover:bg-[#E5E7EB]'
                            )}
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </fieldset>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                    <label
                        htmlFor={`${idPrefix}-from-date`}
                        className="block text-xs font-semibold text-[#374151] mb-1"
                    >
                        Dari Tanggal
                    </label>
                    <input
                        id={`${idPrefix}-from-date`}
                        name="dari"
                        type="date"
                        value={fromDate}
                        aria-invalid={dateRangeInvalid ? 'true' : undefined}
                        aria-describedby={dateRangeInvalid ? errorId : undefined}
                        onChange={(e) => onDateChange('dari', e.target.value)}
                        className="w-full min-h-[44px] text-base lg:text-xs text-[#1E242B] bg-white border border-[#767676] rounded-lg px-2.5 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                    />
                </div>
                <div>
                    <label
                        htmlFor={`${idPrefix}-to-date`}
                        className="block text-xs font-semibold text-[#374151] mb-1"
                    >
                        Sampai Tanggal
                    </label>
                    <input
                        id={`${idPrefix}-to-date`}
                        name="sampai"
                        type="date"
                        value={toDate}
                        aria-invalid={dateRangeInvalid ? 'true' : undefined}
                        aria-describedby={dateRangeInvalid ? errorId : undefined}
                        onChange={(e) => onDateChange('sampai', e.target.value)}
                        className="w-full min-h-[44px] text-base lg:text-xs text-[#1E242B] bg-white border border-[#767676] rounded-lg px-2.5 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                    />
                </div>
            </div>

            {dateRangeInvalid && (
                <p id={errorId} role="alert" className="text-xs font-semibold text-[#991B1B]">
                    Tanggal "Dari" tidak boleh lebih akhir dari tanggal "Sampai".
                </p>
            )}

            <div>
                <label
                    htmlFor={`${idPrefix}-confidence`}
                    className="block text-xs font-bold text-[#1E242B] mb-1.5"
                >
                    Tingkat Keyakinan Satelit
                </label>
                <select
                    id={`${idPrefix}-confidence`}
                    name="confidence"
                    value={selectedConfidence}
                    onChange={(e) => onConfidenceChange(e.target.value)}
                    className="w-full min-h-[44px] text-base lg:text-xs font-medium text-[#1E242B] bg-white border border-[#767676] rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B] cursor-pointer"
                >
                    <option value="all">Semua Ambang Batas (0-100%)</option>
                    <option value="high">Tinggi (&gt;= 80%)</option>
                    <option value="nominal">Sedang (60-79%)</option>
                    <option value="low">Rendah (&lt; 60%)</option>
                </select>
            </div>

            <div className="flex flex-col gap-2 pt-1">
                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={loading}
                    className="w-full min-h-[44px] justify-center font-bold text-xs bg-[#C2410C] hover:bg-[#9A3412] from-[#C2410C] via-[#C2410C] to-[#9A3412]"
                >
                    {loading ? (
                        <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                        <MapPin className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>Terapkan Filter</span>
                </Button>
                {showResetButton && (
                    <Button
                        type="button"
                        onClick={onReset}
                        variant="outline"
                        size="md"
                        className="w-full min-h-[44px] text-xs font-bold"
                    >
                        Reset Default
                    </Button>
                )}
            </div>
        </div>
    );
}

function HotspotDetailContent({
    hotspot,
    copied,
    onCopyCoord,
    wind = null,
    windLoading = false,
    windError = null,
    onRetryWind = null,
}) {
    const confStyle = getConfidenceStyle(hotspot.confidence);

    return (
        <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#D1D5DB]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] uppercase font-bold text-[#525866] tracking-wider">
                        ID #{hotspot.id}
                    </span>
                    <span
                        className="px-2 py-0.5 rounded text-[11px] font-bold"
                        style={{ backgroundColor: confStyle.bg, color: confStyle.text }}
                    >
                        {confStyle.label}
                    </span>
                </div>
                <h3 className="text-sm font-bold text-[#1E242B] font-display">
                    {hotspot.province || 'Indonesia'}
                </h3>
                {hotspot.city && (
                    <div className="text-xs text-[#525866] mt-0.5">{hotspot.city}</div>
                )}
            </div>

            <dl className="space-y-2 divide-y divide-[#E5E7EB]">
                <div className="pt-2 flex items-center justify-between gap-2">
                    <dt className="text-[#525866] font-medium">Koordinat WGS84</dt>
                    <dd className="flex items-center gap-1.5 font-mono font-semibold text-[#1E242B]">
                        <span>
                            {formatCoord(hotspot.lat)}, {formatCoord(hotspot.lng)}
                        </span>
                        <button
                            type="button"
                            onClick={() => onCopyCoord(hotspot.lat, hotspot.lng)}
                            aria-label="Salin koordinat titik panas"
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] transition-colors cursor-pointer text-[#1E242B] focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                        >
                            {copied ? (
                                <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                            ) : (
                                <Copy className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                            )}
                        </button>
                    </dd>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                    <dt className="text-[#525866] font-medium">Waktu Deteksi</dt>
                    <dd className="text-[#1E242B] font-semibold text-right">
                        {formatIndonesiaDateTime(hotspot.detected_at)}
                    </dd>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                    <dt className="text-[#525866] font-medium">Sensor Satelit</dt>
                    <dd className="text-[#1E242B] font-semibold">
                        {hotspot.sensor || '-'}
                    </dd>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                    <dt className="text-[#525866] font-medium">Radiasi Termal (FRP)</dt>
                    <dd className="text-[#B93F14] font-bold font-mono">
                        {hotspot.frp != null ? `${Number(hotspot.frp).toLocaleString('id-ID')} MW` : '-'}
                    </dd>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                    <dt className="text-[#525866] font-medium">Sumber Data</dt>
                    <dd className="text-[#1E242B] font-semibold text-right">
                        {formatSourceLabel(hotspot.source)}
                    </dd>
                </div>
            </dl>

            <div className="pt-1">
                <WindTelemetryBlock
                    wind={wind}
                    loading={windLoading}
                    error={windError}
                    onRetry={onRetryWind}
                    theme="light"
                />
            </div>
        </div>
    );
}

export default function HotspotMap({
    provinces = [],
    filter = {},
    activeProvince = null,
    mapStations = [],
    initialHotspots = [],
    confidenceCounts: initialConfidenceCounts = null,
    lastUpdatedAt = null,
    syncStatus = {
        code: 'unavailable',
        label: 'Belum ada data titik panas',
        description: 'Belum ada rekaman titik panas satelit tersimpan.',
        lastSyncAt: null,
        lastObservationAt: null,
    },
    isFirmsConfigured = false,
    hasDemoHotspots = false,
    apiEndpoint = '/api/hotspot-map/data',
}) {
    const computeFallbackCounts = useCallback((points) => {
        const list = Array.isArray(points) ? points : [];
        let high = 0;
        let nominal = 0;
        let low = 0;

        for (let i = 0; i < list.length; i++) {
            const c = Number(list[i].confidence) || 0;
            if (c >= 80) high++;
            else if (c >= 60) nominal++;
            else low++;
        }

        return { total: list.length, high, nominal, low };
    }, []);

    const [selectedProvince, setSelectedProvince] = useState(filter.provinsi || '');
    const [appliedProvince, setAppliedProvince] = useState(filter.provinsi || '');
    const [fromDate, setFromDate] = useState(filter.dari || '');
    const [toDate, setToDate] = useState(filter.sampai || '');
    const [selectedConfidence, setSelectedConfidence] = useState(filter.confidence || 'all');
    const [datePreset, setDatePreset] = useState(null);

    const [hotspots, setHotspots] = useState(initialHotspots);
    const [stations, setStations] = useState(mapStations);
    const [confidenceCounts, setConfidenceCounts] = useState(
        () => initialConfidenceCounts || computeFallbackCounts(initialHotspots)
    );
    const [meta, setMeta] = useState({
        total: initialHotspots.length,
        updated_at: lastUpdatedAt,
        source: hasDemoHotspots ? 'demo' : (isFirmsConfigured ? 'nasa_firms' : 'unconfigured'),
        is_demo: hasDemoHotspots,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedHotspot, setSelectedHotspot] = useState(null);
    const [hotspotWind, setHotspotWind] = useState(null);
    const [hotspotWindLoading, setHotspotWindLoading] = useState(false);
    const [hotspotWindError, setHotspotWindError] = useState(null);
    const [hotspotWindRetry, setHotspotWindRetry] = useState(0);
    const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
    const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const abortControllerRef = useRef(null);
    const filterDialogRef = useRef(null);
    const detailDialogRef = useRef(null);

    const dateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

    const selectedProvinceObj = useMemo(
        () => provinces.find((p) => p.slug === appliedProvince) || (appliedProvince ? activeProvince : null),
        [provinces, appliedProvince, activeProvince]
    );

    // Kelola native <dialog> untuk filter & detail mobile.
    useEffect(() => {
        const dialog = filterDialogRef.current;
        if (!dialog) return;
        if (mobileFilterOpen) {
            if (!dialog.open) dialog.showModal();
        } else if (dialog.open) {
            dialog.close();
        }
    }, [mobileFilterOpen]);

    useEffect(() => {
        const dialog = detailDialogRef.current;
        if (!dialog) return;
        if (mobileDetailOpen && selectedHotspot) {
            if (!dialog.open) dialog.showModal();
        } else if (dialog.open) {
            dialog.close();
        }
    }, [mobileDetailOpen, selectedHotspot]);

    // Muat kecepatan dan arah angin pada titik koordinat hotspot terpilih.
    useEffect(() => {
        if (!selectedHotspot || selectedHotspot.lat == null || selectedHotspot.lng == null) {
            setHotspotWind(null);
            setHotspotWindLoading(false);
            setHotspotWindError(null);
            return;
        }

        const controller = new AbortController();
        setHotspotWindLoading(true);
        setHotspotWindError(null);

        fetchPointWind(
            selectedHotspot.lat,
            selectedHotspot.lng,
            selectedHotspot.province || 'Titik Panas',
            controller.signal,
            hotspotWindRetry > 0
        )
            .then((data) => {
                setHotspotWind(data);
                setHotspotWindLoading(false);
            })
            .catch((err) => {
                if (err?.name === 'AbortError') return;
                setHotspotWind(null);
                setHotspotWindError(err?.message || 'Data angin titik panas ini sementara tidak tersedia.');
                setHotspotWindLoading(false);
            });

        return () => controller.abort();
    }, [selectedHotspot, hotspotWindRetry]);

    const fetchData = useCallback(
        async (params) => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            abortControllerRef.current = new AbortController();
            setLoading(true);
            setError(null);
            setAppliedProvince(params.provinsi || '');

            const q = new URLSearchParams();
            if (params.provinsi) q.set('provinsi', params.provinsi);
            if (params.dari) q.set('dari', params.dari);
            if (params.sampai) q.set('sampai', params.sampai);
            if (params.confidence && params.confidence !== 'all') {
                q.set('confidence', params.confidence);
            }

            try {
                const queryStr = q.toString();
                const requestUrl = queryStr ? `${apiEndpoint}?${queryStr}` : apiEndpoint;
                const res = await fetch(requestUrl, {
                    signal: abortControllerRef.current.signal,
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    cache: 'no-store',
                });

                if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.error || `Gagal memuat data (HTTP ${res.status}).`);
                }

                const json = await res.json();
                const rawPoints = Array.isArray(json.data) ? json.data : [];
                setHotspots(rawPoints);
                if (Array.isArray(json.stations)) {
                    setStations(json.stations);
                } else {
                    setStations(
                        params.provinsi
                            ? mapStations.filter((st) => st.province_slug === params.provinsi)
                            : mapStations
                    );
                }
                setMeta(json.meta || {});
                if (json.meta?.confidence_counts) {
                    setConfidenceCounts(json.meta.confidence_counts);
                } else if (!params.confidence || params.confidence === 'all') {
                    setConfidenceCounts(computeFallbackCounts(rawPoints));
                }
                setSelectedHotspot((prev) =>
                    prev && rawPoints.some((pt) => pt.id === prev.id) ? prev : null
                );
                setLoading(false);

                const url = new URL(window.location.href);
                if (params.provinsi) url.searchParams.set('provinsi', params.provinsi);
                else url.searchParams.delete('provinsi');
                if (params.dari) url.searchParams.set('dari', params.dari);
                else url.searchParams.delete('dari');
                if (params.sampai) url.searchParams.set('sampai', params.sampai);
                else url.searchParams.delete('sampai');
                if (params.confidence && params.confidence !== 'all') {
                    url.searchParams.set('confidence', params.confidence);
                } else {
                    url.searchParams.delete('confidence');
                }
                window.history.replaceState({}, '', url.toString());
            } catch (err) {
                if (err.name === 'AbortError') return;
                setError(err.message || 'Terjadi gangguan saat mengambil data titik panas.');
                setLoading(false);
            }
        },
        [apiEndpoint, computeFallbackCounts, mapStations]
    );

    const handlePresetClick = (days) => {
        setDatePreset(days);
        const today = new Date();
        const start = new Date();
        let nextFrom = '';
        let nextTo = '';

        if (days === 0) {
            const str = toLocalIsoDate(today);
            nextFrom = str;
            nextTo = str;
        } else {
            start.setDate(today.getDate() - days);
            nextFrom = toLocalIsoDate(start);
            nextTo = toLocalIsoDate(today);
        }

        setFromDate(nextFrom);
        setToDate(nextTo);
        fetchData({
            provinsi: selectedProvince,
            dari: nextFrom,
            sampai: nextTo,
            confidence: selectedConfidence,
        });
    };

    const handleProvinceChange = (newProvince) => {
        setSelectedProvince(newProvince);
        setSelectedHotspot(null);
        if (!dateRangeInvalid) {
            fetchData({
                provinsi: newProvince,
                dari: fromDate,
                sampai: toDate,
                confidence: selectedConfidence,
            });
        }
    };

    const handleDateChange = (field, value) => {
        setDatePreset(null);
        const nextFrom = field === 'dari' ? value : fromDate;
        const nextTo = field === 'sampai' ? value : toDate;

        if (field === 'dari') {
            setFromDate(value);
        } else {
            setToDate(value);
        }

        const isInvalid = Boolean(nextFrom && nextTo && nextFrom > nextTo);
        if (!isInvalid) {
            fetchData({
                provinsi: selectedProvince,
                dari: nextFrom,
                sampai: nextTo,
                confidence: selectedConfidence,
            });
        }
    };

    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    const handleApplyFilter = (e) => {
        if (e) e.preventDefault();
        if (dateRangeInvalid) {
            e?.currentTarget?.querySelector?.('[aria-invalid="true"]')?.focus();
            return;
        }
        setMobileFilterOpen(false);

        fetchData({
            provinsi: selectedProvince,
            dari: fromDate,
            sampai: toDate,
            confidence: selectedConfidence,
        });
    };

    const handleResetFilter = () => {
        setSelectedProvince('');
        setFromDate('');
        setToDate('');
        setSelectedConfidence('all');
        setDatePreset(null);
        setSelectedHotspot(null);
        setMobileFilterOpen(false);
        setError(null);

        fetchData({
            provinsi: '',
            dari: '',
            sampai: '',
            confidence: 'all',
        });
    };

    const handleConfidenceChange = (newConf) => {
        setSelectedConfidence(newConf);
        setSelectedHotspot(null);
        if (!dateRangeInvalid) {
            fetchData({
                provinsi: selectedProvince,
                dari: fromDate,
                sampai: toDate,
                confidence: newConf,
            });
        }
    };

    const stats = confidenceCounts;

    const statusBadgeClass = useMemo(() => {
        if (syncStatus.code === 'latest') return 'text-[#166534]';
        if (syncStatus.code === 'failed') return 'text-[#991B1B]';
        return 'text-[#854D0E]';
    }, [syncStatus.code]);

    const showStatusNotice = ['not_configured', 'demo', 'failed', 'outdated'].includes(syncStatus.code) || meta.is_demo;

    return (
        <PublicLayout title="Peta Titik Panas & Kualitas Udara">
            <div className="min-h-screen bg-[#F6F5F2] pt-24 sm:pt-28 pb-16">
                {/* 1. Header Halaman */}
                <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#D1D5DB]">
                        <div>
                            <nav className="flex items-center gap-1.5 text-xs text-[#525866] mb-2 font-medium" aria-label="Breadcrumb">
                                <Link
                                    href="/"
                                    className="inline-flex items-center min-h-[44px] px-1 -ml-1 hover:text-[#1E242B] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                >
                                    Beranda
                                </Link>
                                <ChevronRight className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                                <span className="font-semibold text-[#1E242B]" aria-current="page">
                                    Peta Hotspot &amp; ISPU
                                </span>
                            </nav>

                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-[#1E242B]">
                                Peta Titik Panas &amp; Kualitas Udara Indonesia
                            </h1>

                            <p className="mt-1.5 text-xs sm:text-sm text-[#374151] max-w-3xl leading-relaxed">
                                Pemantauan spasial terpadu anomali termal satelit NASA FIRMS (VIIRS/MODIS) dan jaringan stasiun resmi ISPU Net KLHK di seluruh wilayah Indonesia.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
                            <div
                                className="inline-flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-white border border-[#D1D5DB] text-xs text-[#374151] font-medium"
                                title={syncStatus.description}
                            >
                                <Clock className="w-3.5 h-3.5 text-[#B93F14]" aria-hidden="true" />
                                <span>
                                    Observasi Hotspot:{' '}
                                    <strong className="text-[#1E242B]">
                                        {formatIndonesiaDateTime(meta.updated_at || lastUpdatedAt)}
                                    </strong>
                                </span>
                                <span className="text-[#D1D5DB]" aria-hidden="true">|</span>
                                <span className={cn('font-bold', statusBadgeClass)}>
                                    {syncStatus.label}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setMobileFilterOpen(true)}
                                aria-expanded={mobileFilterOpen}
                                aria-controls="mobile-hotspot-filter-dialog"
                                className="lg:hidden inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C2410C] text-white font-bold text-xs hover:bg-[#9A3412] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                <Sliders className="w-4 h-4" aria-hidden="true" />
                                <span>Filter Parameter</span>
                            </button>
                        </div>
                    </div>

                    {/* Banner Status Kejujuran Data (Demo / Belum Dikonfigurasi / Terkendala / Usang) */}
                    {showStatusNotice && (
                        <div
                            role="status"
                            className={cn(
                                'mt-4 p-3.5 sm:p-4 rounded-lg border flex items-start gap-3 text-xs sm:text-sm',
                                syncStatus.code === 'failed'
                                    ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                                    : 'bg-[#FEF9C3] border-[#FDE047] text-[#854D0E]'
                            )}
                        >
                            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                            <div className="leading-relaxed">
                                <strong className="font-bold block">
                                    {meta.is_demo ? 'Mode Data Demo / Simulasi Aktif' : syncStatus.label}
                                </strong>
                                <span>{syncStatus.description}</span>
                            </div>
                        </div>
                    )}

                    {/* Error State saat fetch filter gagal */}
                    {error && (
                        <div role="alert" className="mt-4">
                            <ErrorState
                                title="Gagal Memuat Data Titik Panas"
                                description={error}
                                onRetry={() => handleApplyFilter()}
                            />
                        </div>
                    )}
                </header>

                {/* 2. Filter Cepat Keyakinan Satelit */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4" aria-label="Statistik dan filter keyakinan satelit">
                    <div className="bg-white border border-[#D1D5DB] rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto py-0.5">
                            <button
                                type="button"
                                aria-pressed={selectedConfidence === 'all'}
                                onClick={() => handleConfidenceChange('all')}
                                className={cn(
                                    'inline-flex items-center gap-2 min-h-[44px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]',
                                    selectedConfidence === 'all'
                                        ? 'bg-[#1E242B] text-white'
                                        : 'text-[#374151] hover:text-[#1E242B] hover:bg-[#F3F4F6]'
                                )}
                            >
                                <span>Semua Titik</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'all' ? 'bg-white/20 text-white' : 'bg-[#E5E7EB] text-[#1E242B]'
                                )}>
                                    {loading ? '...' : stats.total.toLocaleString('id-ID')}
                                </span>
                            </button>

                            <button
                                type="button"
                                aria-pressed={selectedConfidence === 'high'}
                                onClick={() => handleConfidenceChange(selectedConfidence === 'high' ? 'all' : 'high')}
                                className={cn(
                                    'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]',
                                    selectedConfidence === 'high'
                                        ? 'bg-[#B91C1C] text-white'
                                        : 'text-[#374151] hover:text-[#991B1B] hover:bg-[#FEE2E2]/50'
                                )}
                            >
                                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Tinggi (&gt;=80%)</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'high' ? 'bg-white/20 text-white' : 'bg-[#FEE2E2] text-[#991B1B]'
                                )}>
                                    {loading ? '...' : stats.high.toLocaleString('id-ID')}
                                </span>
                            </button>

                            <button
                                type="button"
                                aria-pressed={selectedConfidence === 'nominal'}
                                onClick={() => handleConfidenceChange(selectedConfidence === 'nominal' ? 'all' : 'nominal')}
                                className={cn(
                                    'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]',
                                    selectedConfidence === 'nominal'
                                        ? 'bg-[#EAB308] text-[#1E242B]'
                                        : 'text-[#374151] hover:text-[#854D0E] hover:bg-[#FEF9C3]/60'
                                )}
                            >
                                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Sedang (60-79%)</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'nominal' ? 'bg-[#1E242B]/15 text-[#1E242B]' : 'bg-[#FEF9C3] text-[#854D0E]'
                                )}>
                                    {loading ? '...' : stats.nominal.toLocaleString('id-ID')}
                                </span>
                            </button>

                            <button
                                type="button"
                                aria-pressed={selectedConfidence === 'low'}
                                onClick={() => handleConfidenceChange(selectedConfidence === 'low' ? 'all' : 'low')}
                                className={cn(
                                    'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]',
                                    selectedConfidence === 'low'
                                        ? 'bg-[#1B4332] text-white'
                                        : 'text-[#374151] hover:text-[#166534] hover:bg-[#DCFCE7]/60'
                                )}
                            >
                                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Rendah (&lt;60%)</span>
                                <span className={cn(
                                    'px-1.5 py-0.5 rounded text-[11px] font-mono font-bold',
                                    selectedConfidence === 'low' ? 'bg-white/20 text-white' : 'bg-[#DCFCE7] text-[#166534]'
                                )}>
                                    {loading ? '...' : stats.low.toLocaleString('id-ID')}
                                </span>
                            </button>
                        </div>

                        <div className="hidden lg:flex items-center gap-2 text-xs text-[#525866] px-2 font-medium" aria-live="polite">
                            <span>Menampilkan {hotspots.length.toLocaleString('id-ID')} titik panas &amp; {stations.length} stasiun ISPU</span>
                        </div>
                    </div>
                </section>

                {/* 3. Area Kerja Peta & Sidebar (tanpa <main> ganda karena PublicLayout sudah punya <main>) */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Kiri: Peta Terpadu Indonesia */}
                        <div className="lg:col-span-8 xl:col-span-9 order-1">
                            <UnifiedIndonesiaMap
                                initialHotspots={hotspots}
                                initialStations={stations}
                                activeProvince={selectedProvinceObj}
                                onSelectHotspot={(spot) => {
                                    setSelectedHotspot(spot);
                                    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                                        setMobileDetailOpen(true);
                                    }
                                }}
                                onSelectStation={(station) => {
                                    if (station?.slug) {
                                        const params = new URLSearchParams({ stasiun: station.slug });
                                        if (station.province_slug) {
                                            params.set('provinsi', station.province_slug);
                                        }
                                        router.visit(`/kualitas-udara?${params.toString()}`);
                                    }
                                }}
                                defaultActiveLayers={{
                                    fires: true,
                                    ispu: true,
                                    heatmap: false,
                                }}
                                heightClass="h-[540px] sm:h-[620px] lg:h-[700px]"
                            />

                            <div className="flex flex-wrap items-center justify-between gap-3 mt-2.5 px-1 text-xs text-[#525866]">
                                <div className="flex items-center gap-1.5">
                                    <Shield className="w-3.5 h-3.5 text-[#116A5F]" aria-hidden="true" />
                                    <span>
                                        {meta.attribution || 'Telemetri NASA FIRMS NRT & ISPU Net KLHK diproyeksikan dengan datum WGS 84 (EPSG:4326).'}
                                    </span>
                                </div>
                                <span className="font-mono text-[11px] text-[#525866]">Peta Nasional Indonesia</span>
                            </div>
                        </div>

                        {/* Kanan: Sidebar Filter & Detail Telemetri */}
                        <aside className="lg:col-span-4 xl:col-span-3 order-2 space-y-4">
                            <search className="hidden lg:block p-5 rounded-xl bg-white border border-[#D1D5DB]">
                                <form
                                    action="/peta-hotspot"
                                    method="GET"
                                    onSubmit={handleApplyFilter}
                                    aria-labelledby="desktop-filter-heading"
                                >
                                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E7EB]">
                                        <div className="flex items-center gap-2">
                                            <Sliders className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                            <h2 id="desktop-filter-heading" className="text-sm font-bold text-[#1E242B] font-display">
                                                Filter Wilayah &amp; Waktu
                                            </h2>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleResetFilter}
                                            className="min-h-[44px] px-2 rounded text-xs text-[#525866] hover:text-[#B93F14] inline-flex items-center gap-1 font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Reset</span>
                                        </button>
                                    </div>

                                    <HotspotFilterFields
                                        idPrefix="desktop"
                                        provinces={provinces}
                                        selectedProvince={selectedProvince}
                                        onProvinceChange={handleProvinceChange}
                                        datePreset={datePreset}
                                        handlePresetClick={handlePresetClick}
                                        fromDate={fromDate}
                                        toDate={toDate}
                                        onDateChange={handleDateChange}
                                        selectedConfidence={selectedConfidence}
                                        onConfidenceChange={handleConfidenceChange}
                                        dateRangeInvalid={dateRangeInvalid}
                                        loading={loading}
                                        onReset={handleResetFilter}
                                    />
                                </form>
                            </search>

                            {/* Panel Detail Titik Panas */}
                            <div className="p-5 rounded-xl bg-white border border-[#D1D5DB]">
                                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E7EB]">
                                    <div className="flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                        <h2 className="text-sm font-bold text-[#1E242B] font-display">
                                            Telemetri Titik Panas
                                        </h2>
                                    </div>
                                    {selectedHotspot && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedHotspot(null)}
                                            aria-label="Tutup detail titik panas"
                                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#525866] hover:text-[#1E242B] hover:bg-[#F3F4F6] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <X className="w-4 h-4" aria-hidden="true" />
                                        </button>
                                    )}
                                </div>

                                {selectedHotspot ? (
                                    <HotspotDetailContent
                                        hotspot={selectedHotspot}
                                        copied={copied}
                                        onCopyCoord={handleCopyCoord}
                                        wind={hotspotWind}
                                        windLoading={hotspotWindLoading}
                                        windError={hotspotWindError}
                                        onRetryWind={() => setHotspotWindRetry((c) => c + 1)}
                                    />
                                ) : (
                                    <div className="py-6 text-center text-[#525866] flex flex-col items-center justify-center">
                                        {hotspots.length === 0 ? (
                                            <>
                                                <Info className="w-7 h-7 text-[#525866] mb-2" aria-hidden="true" />
                                                <p className="text-xs font-semibold text-[#1E242B] mb-1">
                                                    Tidak Ada Titik Panas Ditampilkan
                                                </p>
                                                <p className="text-xs text-[#525866] leading-relaxed">
                                                    {isFirmsConfigured
                                                        ? 'Tidak ada deteksi hotspot pada rentang filter saat ini.'
                                                        : 'Integrasi NASA FIRMS belum diaktifkan. Stasiun ISPU KLHK tetap dapat dipantau pada peta.'}
                                                </p>
                                            </>
                                        ) : (
                                            <>
                                                <Crosshair className="w-7 h-7 text-[#525866] mb-2" aria-hidden="true" />
                                                <p className="text-xs font-medium max-w-[220px] leading-relaxed">
                                                    Pilih salah satu penanda titik panas pada peta untuk membaca koordinat, sensor, dan daya termal (FRP).
                                                </p>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </aside>
                    </div>
                </div>
            </div>

            {/* 4. Native <dialog> Filter Mobile */}
            <dialog
                ref={filterDialogRef}
                id="mobile-hotspot-filter-dialog"
                aria-labelledby="mobile-filter-heading"
                onCancel={(e) => {
                    e.preventDefault();
                    setMobileFilterOpen(false);
                }}
                onClick={(e) => {
                    if (e.target === filterDialogRef.current) {
                        setMobileFilterOpen(false);
                    }
                }}
                className="mobile-nav-dialog lg:hidden"
            >
                <div className="mobile-nav-sheet bg-white text-[#1E242B] shadow-2xl p-5 flex flex-col justify-between">
                    <search>
                        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E7EB]">
                            <div className="flex items-center gap-2">
                                <Sliders className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                <h2 id="mobile-filter-heading" className="font-bold text-base font-display text-[#1E242B]">
                                    Filter Parameter Wilayah
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setMobileFilterOpen(false)}
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#525866] hover:text-[#1E242B] hover:bg-[#F3F4F6] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                aria-label="Tutup panel filter"
                            >
                                <X className="w-5 h-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form
                            action="/peta-hotspot"
                            method="GET"
                            onSubmit={handleApplyFilter}
                            aria-labelledby="mobile-filter-heading"
                        >
                            <HotspotFilterFields
                                idPrefix="mobile"
                                provinces={provinces}
                                selectedProvince={selectedProvince}
                                onProvinceChange={handleProvinceChange}
                                datePreset={datePreset}
                                handlePresetClick={handlePresetClick}
                                fromDate={fromDate}
                                toDate={toDate}
                                onDateChange={handleDateChange}
                                selectedConfidence={selectedConfidence}
                                onConfidenceChange={handleConfidenceChange}
                                dateRangeInvalid={dateRangeInvalid}
                                loading={loading}
                                onReset={handleResetFilter}
                                showResetButton
                            />
                        </form>
                    </search>
                </div>
            </dialog>

            {/* 5. Native <dialog> Detail Titik Panas Mobile */}
            <dialog
                ref={detailDialogRef}
                id="mobile-hotspot-detail-dialog"
                aria-labelledby="mobile-detail-heading"
                onCancel={(e) => {
                    e.preventDefault();
                    setMobileDetailOpen(false);
                }}
                onClick={(e) => {
                    if (e.target === detailDialogRef.current) {
                        setMobileDetailOpen(false);
                    }
                }}
                className="mobile-nav-dialog lg:hidden"
            >
                {selectedHotspot && (
                    <div className="w-full self-end max-h-[85svh] bg-white text-[#1E242B] rounded-t-2xl shadow-2xl p-5 overflow-y-auto">
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E7EB]">
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                <h2 id="mobile-detail-heading" className="font-bold text-base font-display text-[#1E242B]">
                                    Telemetri Titik Panas
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setMobileDetailOpen(false)}
                                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#525866] hover:text-[#1E242B] hover:bg-[#F3F4F6] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                                aria-label="Tutup detail titik panas"
                            >
                                <X className="w-5 h-5" aria-hidden="true" />
                            </button>
                        </div>

                        <HotspotDetailContent
                            hotspot={selectedHotspot}
                            copied={copied}
                            onCopyCoord={handleCopyCoord}
                            wind={hotspotWind}
                            windLoading={hotspotWindLoading}
                            windError={hotspotWindError}
                            onRetryWind={() => setHotspotWindRetry((c) => c + 1)}
                        />
                    </div>
                )}
            </dialog>
        </PublicLayout>
    );
}
