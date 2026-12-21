import React, { useState, useRef, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    MapPin,
    ExternalLink,
    Share2,
    Copy,
    Check,
    AlertTriangle,
    ChevronRight,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import {
    AlertStatusTag,
    AlertDemoTag,
    AlertDemoNotice,
    getAlertLevelStyle,
} from '@/Components/AlertStatusBadge';
import { formatIndonesiaDateTime } from '@/Lib/ispu';
import { cn } from '@/Lib/utils';

function legacyCopyText(text) {
    if (typeof document === 'undefined') return false;
    const previousFocus = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        field.remove();
        previousFocus?.focus?.({ preventScroll: true });
    }
}

export default function AnnouncementShow({
    announcement,
    recentAnnouncements = [],
    back_label = 'Kembali ke Daftar Peringatan Dini',
}) {
    const [copyState, setCopyState] = useState('idle');
    const [statusAnnouncement, setStatusAnnouncement] = useState('');
    const copyTimerRef = useRef(null);
    const lastAnnouncementRef = useRef('');

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const announceCopyOutcome = (ok) => {
        if (copyTimerRef.current) {
            window.clearTimeout(copyTimerRef.current);
        }

        setCopyState(ok ? 'copied' : 'failed');
        let message = ok
            ? 'Tautan peringatan dini telah disalin.'
            : 'Gagal menyalin tautan. Salin alamat halaman dari bilah peramban.';

        if (message === lastAnnouncementRef.current) {
            message += '\u00A0';
        }
        lastAnnouncementRef.current = message;

        setStatusAnnouncement('');
        window.requestAnimationFrame(() => {
            setStatusAnnouncement(message);
        });

        copyTimerRef.current = window.setTimeout(() => {
            setCopyState('idle');
            setStatusAnnouncement('');
        }, 2500);
    };

    const handleCopyLink = async () => {
        const url = window.location.href;
        if (!url) return;

        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(url);
                announceCopyOutcome(true);
                return;
            }
            const fallbackOk = legacyCopyText(url);
            announceCopyOutcome(fallbackOk);
        } catch {
            const fallbackOk = legacyCopyText(url);
            announceCopyOutcome(fallbackOk);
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
            await handleCopyLink();
        }
    };

    const paragraphs = announcement.paragraphs || (announcement.body ? announcement.body.split(/\n\s*\n/) : []);
    const theme = getAlertLevelStyle(announcement.level);
    const actionSteps = announcement.action_steps || [];

    return (
        <PublicLayout title={`${announcement.title} - Peringatan Dini FireAware`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Navigasi Kembali & Bagikan */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D1D5DB] mb-8">
                        <Link
                            href="/peringatan-dini"
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -ml-2 rounded-xl text-xs sm:text-sm font-bold text-[#1E242B] hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                        >
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{back_label}</span>
                        </Link>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-xs sm:text-sm font-semibold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-[#F3F4F6] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                {copyState === 'copied' ? (
                                    <>
                                        <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                                        <span className="text-[#166534]">Tersalin</span>
                                    </>
                                ) : copyState === 'failed' ? (
                                    <>
                                        <AlertTriangle className="w-4 h-4 text-[#991B1B]" aria-hidden="true" />
                                        <span className="text-[#991B1B]">Gagal salin</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-4 h-4" aria-hidden="true" />
                                        <span>Salin Tautan</span>
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={handleShare}
                                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 text-xs sm:text-sm font-bold text-white bg-[#1B4332] hover:bg-[#143326] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                <Share2 className="w-4 h-4" aria-hidden="true" />
                                <span>Bagikan</span>
                            </button>
                            <span role="status" className="visually-hidden">
                                {statusAnnouncement}
                            </span>
                        </div>
                    </div>

                    {/* Konten Utama Kolom Tunggal (Fokus Baca Editorial) */}
                    <article>
                        <header className="mb-6">
                            <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
                                <AlertStatusTag level={announcement.level} label={announcement.level_label} />

                                {announcement.is_demo && <AlertDemoTag />}

                                <span className="inline-flex items-center gap-1 font-semibold text-[#1E242B]">
                                    <MapPin className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                                    <span>{announcement.province ? announcement.province.name : 'Seluruh Indonesia'}</span>
                                </span>
                            </div>

                            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E242B] tracking-tight leading-tight text-balance break-words mb-4">
                                {announcement.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#525866] pb-5 border-b border-[#D1D5DB]">
                                <span>
                                    Diterbitkan:{' '}
                                    <strong className="text-[#1E242B]">
                                        {announcement.published_at
                                            ? formatIndonesiaDateTime(announcement.published_at)
                                            : `${announcement.published_date_formatted} (${announcement.published_time_formatted})`}
                                    </strong>
                                </span>
                                <span className="hidden sm:inline" aria-hidden="true">·</span>
                                <span>
                                    Sumber: <strong className="text-[#1E242B]">{announcement.source_name}</strong>
                                </span>
                                {announcement.source_url && (
                                    <>
                                        <span className="hidden sm:inline" aria-hidden="true">·</span>
                                        <a
                                            href={announcement.source_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 min-h-[44px] px-1 font-bold text-[#B93F14] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                        >
                                            <span>
                                                Dokumen asli
                                                {announcement.source_host ? ` (${announcement.source_host})` : ''}
                                            </span>
                                            <span className="visually-hidden"> (buka di tab baru)</span>
                                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        </a>
                                    </>
                                )}
                            </div>
                        </header>

                        {announcement.is_demo && <AlertDemoNotice scope="detail" />}

                        {/* Kotak Ringkas Apa yang Harus Dilakukan Warga */}
                        {(announcement.level_description || actionSteps.length > 0) && (
                            <div className={cn('rounded-2xl border p-5 sm:p-6 mb-7', theme.calloutClass)}>
                                <h2 className="text-sm sm:text-base font-bold mb-1.5">
                                    Arti Status &amp; Langkah yang Disarankan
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
                                <div className="mt-4 pt-3 border-t border-black/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold">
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

                        {/* Isi Peringatan Resmi */}
                        <div className="bg-white rounded-2xl border border-[#D1D5DB] p-6 sm:p-8 mb-10">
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

                    {/* Peringatan Terkait Lainnya */}
                    {recentAnnouncements && recentAnnouncements.length > 0 && (
                        <section aria-labelledby="recent-heading" className="pt-6 border-t border-[#D1D5DB]">
                            <h2 id="recent-heading" className="text-sm sm:text-base font-bold text-[#1E242B] mb-3 font-display">
                                Peringatan Dini Lainnya
                            </h2>

                            <ul className="divide-y divide-[#E5E7EB] bg-white rounded-2xl border border-[#D1D5DB] overflow-hidden">
                                {recentAnnouncements.map((item) => (
                                    <li key={item.id}>
                                        <article className="relative group p-4 sm:p-5 flex items-center justify-between gap-3 transition-colors hover:bg-[#F6F5F2]/80 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#1E242B]">
                                            <div className="space-y-1.5 min-w-0">
                                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                                    <AlertStatusTag level={item.level} label={item.level_label} />
                                                    {item.is_demo && <AlertDemoTag />}
                                                    <span className="text-[#525866]">
                                                        {item.province ? item.province.name : 'Seluruh Indonesia'} · {item.published_date_formatted}
                                                    </span>
                                                </div>
                                                <h3 className="text-sm sm:text-base font-bold text-[#1E242B] leading-snug">
                                                    <Link
                                                        href={`/peringatan-dini/${item.slug}`}
                                                        className="after:absolute after:inset-0 group-hover:text-[#1B4332] group-hover:underline focus-visible:outline-none"
                                                    >
                                                        {item.title}
                                                    </Link>
                                                </h3>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-[#525866] group-hover:text-[#1B4332] shrink-0" aria-hidden="true" />
                                        </article>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>
        </PublicLayout>
    );
}
