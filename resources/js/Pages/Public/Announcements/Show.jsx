import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    MapPin,
    ExternalLink,
    Share2,
    Copy,
    Check,
    AlertTriangle,
    ShieldAlert,
    Info,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { formatIndonesiaDateTime } from '@/Lib/ispu';
import { cn } from '@/Lib/utils';

const LEVEL_THEME = {
    3: {
        label: 'Siaga Darurat',
        badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
        calloutClass: 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D]',
        Icon: ShieldAlert,
    },
    2: {
        label: 'Waspada',
        badgeClass: 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]',
        calloutClass: 'bg-[#FFFBEB] border-[#FCD34D] text-[#78350F]',
        Icon: AlertTriangle,
    },
    1: {
        label: 'Informasi',
        badgeClass: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
        calloutClass: 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D]',
        Icon: Info,
    },
};

export default function AnnouncementShow({
    announcement,
    recentAnnouncements = [],
    back_label = 'Kembali ke Daftar Peringatan Dini',
}) {
    const [copied, setCopied] = useState(false);

    const handleCopyLink = () => {
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: announcement.title,
                    text: announcement.summary,
                    url: window.location.href,
                });
            } catch {
                // Dibatalkan pengguna
            }
        } else {
            handleCopyLink();
        }
    };

    const paragraphs = announcement.paragraphs || (announcement.body ? announcement.body.split(/\n\s*\n/) : []);
    const theme = LEVEL_THEME[Number(announcement.level)] || LEVEL_THEME[1];
    const LevelIcon = theme.Icon;
    const actionSteps = announcement.action_steps || [];

    return (
        <PublicLayout title={`${announcement.title} - Peringatan Dini FireAware`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-24 sm:pt-28 pb-20">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Navigasi Kembali & Bagikan */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D1D5DB] mb-8">
                        <Link
                            href="/peringatan-dini"
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -ml-2 rounded-lg text-xs font-bold text-[#1E242B] hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                        >
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{back_label}</span>
                        </Link>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-xs font-semibold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                                        <span className="text-[#166534]">Tersalin</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Salin Tautan</span>
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={handleShare}
                                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-xs font-bold text-white bg-[#1B4332] hover:bg-[#143326] rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Bagikan</span>
                            </button>
                            <span role="status" aria-live="polite" className="sr-only">
                                {copied ? 'Tautan peringatan dini telah disalin.' : ''}
                            </span>
                        </div>
                    </div>

                    {/* Konten Utama Kolom Tunggal (Fokus Baca Editorial) */}
                    <article>
                        <header className="mb-6">
                            <div className="flex flex-wrap items-center gap-2.5 text-xs mb-3">
                                <span
                                    className={cn(
                                        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-semibold border',
                                        theme.badgeClass
                                    )}
                                >
                                    <LevelIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>{announcement.level_label || theme.label}</span>
                                </span>

                                <span className="inline-flex items-center gap-1 font-semibold text-[#1E242B]">
                                    <MapPin className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                                    <span>{announcement.province ? announcement.province.name : 'Seluruh Indonesia'}</span>
                                </span>
                            </div>

                            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E242B] tracking-tight leading-tight text-balance break-words mb-4">
                                {announcement.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#525866] pb-5 border-b border-[#D1D5DB]">
                                <span>
                                    Diterbitkan:{' '}
                                    <strong className="text-[#1E242B]">
                                        {announcement.published_at
                                            ? formatIndonesiaDateTime(announcement.published_at)
                                            : `${announcement.published_date_formatted} (${announcement.published_time_formatted})`}
                                    </strong>
                                </span>
                                <span>•</span>
                                <span>
                                    Sumber: <strong className="text-[#1E242B]">{announcement.source_name}</strong>
                                </span>
                                {announcement.source_url && (
                                    <>
                                        <span>•</span>
                                        <a
                                            href={announcement.source_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 min-h-[44px] px-1 font-bold text-[#B93F14] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                        >
                                            <span>Dokumen asli</span>
                                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                        </a>
                                    </>
                                )}
                            </div>
                        </header>

                        {/* Kotak Ringkas Apa yang Harus Dilakukan Warga */}
                        {(announcement.level_description || actionSteps.length > 0) && (
                            <div className={cn('rounded-xl border p-5 mb-7', theme.calloutClass)}>
                                <h2 className="text-sm font-bold mb-1.5">
                                    Apa artinya &amp; langkah yang disarankan
                                </h2>
                                {announcement.level_description && (
                                    <p className="text-xs sm:text-sm leading-relaxed mb-3">
                                        {announcement.level_description}
                                    </p>
                                )}
                                {actionSteps.length > 0 && (
                                    <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
                                        {actionSteps.map((step, idx) => (
                                            <li key={idx}>{step}</li>
                                        ))}
                                    </ul>
                                )}
                                <div className="mt-4 pt-3 border-t border-black/10 flex flex-wrap items-center gap-4 text-xs font-bold">
                                    <Link
                                        href="/panduan"
                                        className="inline-flex items-center min-h-[44px] underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                    >
                                        Buka Panduan Keselamatan Lengkap
                                    </Link>
                                    {announcement.province?.slug && (
                                        <>
                                            <Link
                                                href={`/peta-hotspot?provinsi=${announcement.province.slug}`}
                                                className="inline-flex items-center min-h-[44px] underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                Cek Hotspot {announcement.province.name}
                                            </Link>
                                            <Link
                                                href={`/kualitas-udara?provinsi=${announcement.province.slug}`}
                                                className="inline-flex items-center min-h-[44px] underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                Cek Kualitas Udara
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Isi Rilis Resmi */}
                        <div className="bg-white rounded-xl border border-[#D1D5DB] p-6 sm:p-8 mb-10">
                            {announcement.summary && !announcement.is_summary_duplicate && (
                                <p className="text-base sm:text-lg text-[#1E242B] font-semibold leading-relaxed max-w-prose text-pretty mb-5 pb-5 border-b border-[#E5E7EB]">
                                    {announcement.summary}
                                </p>
                            )}

                            <div className="space-y-4 text-sm sm:text-base text-[#1E242B] leading-[1.7] max-w-prose text-pretty break-words">
                                {paragraphs.map((p, idx) => (
                                    <p key={idx}>{p}</p>
                                ))}
                            </div>
                        </div>
                    </article>

                    {/* Rilis Terkait Lainnya */}
                    {recentAnnouncements && recentAnnouncements.length > 0 && (
                        <section aria-labelledby="recent-heading" className="pt-6 border-t border-[#D1D5DB]">
                            <h2 id="recent-heading" className="text-sm font-bold text-[#1E242B] mb-3">
                                Peringatan Dini Terbaru Lainnya
                            </h2>

                            <ul className="divide-y divide-[#E5E7EB] bg-white rounded-xl border border-[#D1D5DB]">
                                {recentAnnouncements.map((item) => {
                                    const itemTheme = LEVEL_THEME[Number(item.level)] || LEVEL_THEME[1];
                                    return (
                                        <li key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                                    <span className={cn('px-2 py-0.5 rounded border font-semibold', itemTheme.badgeClass)}>
                                                        {item.level_label || itemTheme.label}
                                                    </span>
                                                    <span className="text-[#525866]">
                                                        {item.province ? item.province.name : 'Nasional'} · {item.published_date_formatted}
                                                    </span>
                                                </div>
                                                <Link
                                                    href={`/peringatan-dini/${item.slug}`}
                                                    className="inline-flex items-center min-h-[44px] text-sm font-bold text-[#1E242B] hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                                >
                                                    {item.title}
                                                </Link>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    )}
                </div>
            </div>
        </PublicLayout>
    );
}
