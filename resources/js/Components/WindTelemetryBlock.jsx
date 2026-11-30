import React from 'react';
import { Wind, RotateCcw } from 'lucide-react';
import { getWindStyle } from '@/Lib/wind';
import { formatIndonesiaDateTime } from '@/Lib/ispu';
import { cn } from '@/Lib/utils';

export function WindDirectionArrow({ toDeg = 0, className = 'w-4 h-4' }) {
    const safeDeg = Number.isFinite(Number(toDeg)) ? Number(toDeg) : 0;

    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            style={{ transform: `rotate(${safeDeg}deg)` }}
        >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
        </svg>
    );
}

export function WindTelemetryBlock({
    wind = null,
    loading = false,
    error = null,
    onRetry = null,
    theme = 'light',
    compact = false,
}) {
    const isDark = theme === 'dark';

    if (loading) {
        return (
            <div
                className={cn(
                    'rounded-lg border p-3 text-xs flex items-center gap-2.5',
                    isDark
                        ? 'bg-white/5 border-white/10 text-[#D1D5DB]'
                        : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#525866]'
                )}
            >
                <Wind className="w-4 h-4 shrink-0 animate-pulse" aria-hidden="true" />
                <span>Memuat telemetri kecepatan dan arah angin...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div
                role="alert"
                className={cn(
                    'rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2',
                    isDark
                        ? 'bg-[#450A0A] border-[#F87171]/40 text-[#FEE2E2]'
                        : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                )}
            >
                <span>{error}</span>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className={cn(
                            'inline-flex items-center gap-1 min-h-[44px] px-3 rounded-md font-bold text-xs cursor-pointer transition-colors focus-visible:outline-2',
                            isDark
                                ? 'bg-white/15 text-white hover:bg-white/25 focus-visible:outline-white'
                                : 'bg-white text-[#991B1B] border border-[#FCA5A5] hover:bg-[#FEE2E2] focus-visible:outline-[#1E242B]'
                        )}
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ulangi</span>
                    </button>
                )}
            </div>
        );
    }

    if (!wind) {
        return null;
    }

    const style = getWindStyle(wind.level);

    return (
        <div
            className={cn(
                'rounded-lg border text-xs',
                compact ? 'p-2.5' : 'p-3.5',
                isDark
                    ? 'bg-white/5 border-white/15 text-[#E5E7EB]'
                    : 'bg-[#F8F9FA] border-[#D1D5DB] text-[#1E242B]'
            )}
        >
            <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5 font-bold">
                    <Wind
                        className={cn('w-4 h-4 shrink-0', isDark ? 'text-[#93C5FD]' : 'text-[#1D4ED8]')}
                        aria-hidden="true"
                    />
                    <span className={isDark ? 'text-white' : 'text-[#1E242B]'}>
                        Kecepatan &amp; Arah Angin
                    </span>
                </div>
                <span
                    className="px-2 py-0.5 rounded font-bold text-[11px] border"
                    style={{
                        backgroundColor: isDark ? style.darkBg : style.lightBg,
                        color: isDark ? style.darkText : style.lightText,
                        borderColor: isDark ? 'rgba(255,255,255,0.2)' : style.lightBorder,
                    }}
                >
                    {wind.level_label || style.label}
                </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-1.5">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                            backgroundColor: style.pinBg,
                            color: style.pinText,
                        }}
                    >
                        <WindDirectionArrow toDeg={wind.to_deg} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                        <div className={cn('text-sm font-extrabold font-mono leading-tight', isDark ? 'text-white' : 'text-[#1E242B]')}>
                            {Number(wind.speed_kmh).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km/jam
                        </div>
                        <div className={cn('text-[11px] font-semibold truncate', isDark ? 'text-[#D1D5DB]' : 'text-[#374151]')}>
                            {wind.smoke_drift_label}
                        </div>
                    </div>
                </div>

                {wind.gust_kmh != null && (
                    <div className="text-right shrink-0">
                        <span className={cn('text-[11px] block', isDark ? 'text-[#D1D5DB]' : 'text-[#525866]')}>
                            Hembusan Maks
                        </span>
                        <span className={cn('font-mono font-bold text-xs', isDark ? 'text-white' : 'text-[#1E242B]')}>
                            {Number(wind.gust_kmh).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km/jam
                        </span>
                    </div>
                )}
            </div>

            {!compact && wind.smoke_note && (
                <p className={cn('mt-2 pt-2 border-t leading-relaxed text-[11px]', isDark ? 'border-white/10 text-[#D1D5DB]' : 'border-[#E5E7EB] text-[#374151]')}>
                    {wind.smoke_note}
                    {wind.observed_at ? ` (Observasi model: ${formatIndonesiaDateTime(wind.observed_at)}).` : ''}
                </p>
            )}
        </div>
    );
}
