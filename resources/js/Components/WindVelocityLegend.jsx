import React, { useEffect, useState } from 'react';
import { Pause, Play, Wind, RotateCcw } from 'lucide-react';
import {
    WIND_GRADIENT_CSS,
    WIND_UNITS,
    convertWindSpeedFromMs,
    formatDmsCoord,
    getCityBadgeColors,
    interpolateWindAtLatLng,
} from '@/Lib/wind';
import { cn } from '@/Lib/utils';

/**
 * Legenda Gradien Kecepatan & Hembusan Angin Bergaya Zoom Earth:
 * - Pemilih Satuan Interaktif (km/jam -> m/s -> knots -> Bft) seperti klik legenda Zoom Earth.
 * - Pemilih Mode: Hembusan Angin (Wind Gusts) vs Kecepatan Angin (Wind Speed).
 * - Tombol Jeda / Putar animasi serta pembacaan koordinat DMS & kecepatan kursor langsung.
 */
export function WindVelocityLegend({
    mapInstance = null,
    isMapReady = false,
    windGrid = null,
    loading = false,
    error = null,
    onRetry = null,
    paused = false,
    onTogglePause = null,
    windUnit = 'kmh',
    onCycleUnit = null,
    windMode = 'gust',
    onChangeWindMode = null,
}) {
    const [hoverInfo, setHoverInfo] = useState(null);

    useEffect(() => {
        if (!mapInstance || !isMapReady || !windGrid) {
            setHoverInfo(null);
            return undefined;
        }

        const handleMove = (e) => {
            if (!e?.latlng) return;
            const sample = interpolateWindAtLatLng(windGrid, e.latlng.lat, e.latlng.lng);
            if (!sample) {
                setHoverInfo(null);
                return;
            }
            setHoverInfo({
                ...sample,
                lat: e.latlng.lat,
                lng: e.latlng.lng,
            });
        };
        const handleOut = () => setHoverInfo(null);

        mapInstance.on('mousemove', handleMove);
        mapInstance.on('mouseout', handleOut);

        return () => {
            mapInstance.off('mousemove', handleMove);
            mapInstance.off('mouseout', handleOut);
        };
    }, [mapInstance, isMapReady, windGrid]);

    if (loading) {
        return (
            <div className="pointer-events-auto inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#121820]/92 border border-white/20 shadow-xl text-xs font-semibold text-white">
                <Wind className="w-4 h-4 text-[#7CE6D8] animate-pulse" aria-hidden="true" />
                <span>Memuat peta hembusan angin Indonesia...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div
                role="alert"
                className="pointer-events-auto inline-flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#450A0A]/95 border border-[#F87171]/50 shadow-xl text-xs text-[#FEE2E2]"
            >
                <span className="font-semibold">{error}</span>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-white text-[#991B1B] font-bold hover:bg-[#FEE2E2] cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ulangi</span>
                    </button>
                )}
            </div>
        );
    }

    if (!windGrid) {
        return null;
    }

    const unitMeta = WIND_UNITS.find((u) => u.key === windUnit) || WIND_UNITS[0];
    const activeMs = hoverInfo
        ? (windMode === 'gust' ? hoverInfo.gustMs : hoverInfo.speedMs)
        : null;
    const activeKmh = hoverInfo
        ? (windMode === 'gust' ? hoverInfo.gustKmh : hoverInfo.speedKmh)
        : null;
    const convertedHover = activeMs !== null ? convertWindSpeedFromMs(activeMs, windUnit) : null;
    const hoverBadge = activeKmh !== null ? getCityBadgeColors(activeKmh) : null;

    return (
        <div
            aria-label="Legenda dan kontrol peta kecepatan angin"
            className="pointer-events-auto w-full sm:w-[460px] max-w-full rounded-xl bg-[#121820]/92 border border-white/15 px-3 py-2.5 shadow-xl text-white"
        >
            {/* Baris Kontrol Atas: Mode Angin (Hembusan vs Rata-rata), Ganti Satuan, dan Jeda/Putar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                <div
                    role="group"
                    aria-label="Mode parameter angin"
                    className="inline-flex items-center bg-black/40 p-0.5 rounded-lg border border-white/15"
                >
                    <button
                        type="button"
                        aria-pressed={windMode === 'gust'}
                        onClick={() => onChangeWindMode?.('gust')}
                        className={cn(
                            'min-h-[44px] px-2.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white',
                            windMode === 'gust'
                                ? 'bg-[#5B46A8] text-white'
                                : 'text-[#E2E8F0] hover:text-white'
                        )}
                    >
                        Hembusan (Gusts)
                    </button>
                    <button
                        type="button"
                        aria-pressed={windMode === 'speed'}
                        onClick={() => onChangeWindMode?.('speed')}
                        className={cn(
                            'min-h-[44px] px-2.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white',
                            windMode === 'speed'
                                ? 'bg-[#5B46A8] text-white'
                                : 'text-[#E2E8F0] hover:text-white'
                        )}
                    >
                        Kecepatan Angin
                    </button>
                </div>

                <div className="flex items-center gap-1.5">
                    {onCycleUnit && (
                        <button
                            type="button"
                            onClick={onCycleUnit}
                            className="inline-flex items-center gap-1 min-h-[44px] px-2.5 rounded-lg bg-[#5B46A8] hover:bg-[#4C3896] border border-white/25 text-white text-[11px] font-extrabold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-white"
                        >
                            <span>Satuan: {unitMeta.label}</span>
                        </button>
                    )}

                    {onTogglePause && (
                        <button
                            type="button"
                            onClick={onTogglePause}
                            className="inline-flex items-center gap-1 min-h-[44px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-white shrink-0"
                        >
                            {paused ? (
                                <>
                                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Putar</span>
                                </>
                            ) : (
                                <>
                                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Jeda</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Pita Gradien 7 Warna Kecepatan Angin Selaras dengan Warna Garis Streamline */}
            <div
                className="flex items-center justify-between rounded-full px-2 h-6 border border-white/25"
                style={{ background: WIND_GRADIENT_CSS }}
            >
                <span className="px-1.5 py-0.5 rounded bg-[#111820]/90 text-white text-[10px] font-extrabold">
                    {unitMeta.short}
                </span>
                {unitMeta.ticksKmh.map((kmh, idx) => {
                    const tickVal = convertWindSpeedFromMs(kmh / 3.6, windUnit).intFormatted;
                    const suffix = idx === unitMeta.ticksKmh.length - 1 ? '+' : '';
                    return (
                        <span
                            key={kmh}
                            className="px-1.5 py-0.5 rounded-full bg-[#111820]/90 text-white text-[10px] font-extrabold leading-none font-mono"
                        >
                            {tickVal}{suffix}
                        </span>
                    );
                })}
            </div>

            {/* Baris Pembacaan Koordinat DMS & Kecepatan Kursor Langsung */}
            <div className="mt-1.5 text-[11px] text-center font-medium text-[#F8FAFC] truncate">
                {hoverInfo && convertedHover && hoverBadge ? (
                    <span className="inline-flex items-center gap-1.5">
                        <span className="font-mono text-[#E2E8F0]">{formatDmsCoord(hoverInfo.lat, hoverInfo.lng)}</span>
                        <span className="text-white/40">|</span>
                        <strong className="font-bold">
                            {windMode === 'gust' ? 'Hembusan:' : 'Kecepatan:'}
                        </strong>
                        <span
                            className="px-1.5 py-0.5 rounded font-mono font-extrabold text-[10.5px]"
                            style={{ backgroundColor: hoverBadge.bg, color: hoverBadge.text }}
                        >
                            {convertedHover.formatted} {convertedHover.unitLabel}
                        </span>
                        <span className="text-[#E2E8F0]">
                            ({hoverInfo.fromShort} ke {hoverInfo.toShort}, {hoverInfo.fromDeg.toFixed(0)}°)
                        </span>
                    </span>
                ) : (
                    <span className="text-[#E2E8F0]">
                        Warna garis mengikuti kecepatan angin: biru pelan, hijau sedang, kuning-merah kencang
                    </span>
                )}
            </div>
        </div>
    );
}
