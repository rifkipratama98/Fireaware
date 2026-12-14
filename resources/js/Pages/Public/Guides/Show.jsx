import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    AlertOctagon,
    ArrowLeft,
    ArrowRight,
    Check,
    ChevronDown,
    Copy,
    ExternalLink,
    List,
    PhoneCall,
    PlayCircle,
    Share2,
    ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { ImageWithFallback } from '@/Components/ImageWithFallback';
import { EditorialContent } from '@/Components/EditorialContent';
import { formatIndonesiaDateTime } from '@/Lib/ispu';

export default function GuideShow({
    guide,
    relatedGuides = [],
    back_label = 'Kembali ke Panduan & Edukasi',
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
                    title: guide.title,
                    text: guide.summary,
                    url: window.location.href,
                });
            } catch {
                // User cancelled share sheet
            }
        } else {
            handleCopyLink();
        }
    };

    const paragraphs = guide.paragraphs || (guide.content ? guide.content.split(/\n\s*\n/) : []);
    const headings = Array.isArray(guide.headings) ? guide.headings : [];
    const showSummary = Boolean(guide.summary && !guide.is_summary_duplicate);
    const formattedDateTime = guide.published_at
        ? formatIndonesiaDateTime(guide.published_at)
        : guide.published_date_formatted;

    const isFireReportingCategory =
        guide.category === 'tindakan-ketika-melihat-indikasi-kebakaran' ||
        guide.title.toLowerCase().includes('kebakaran') ||
        guide.title.toLowerCase().includes('titik api');

    return (
        <PublicLayout title={`${guide.title} - Panduan Keselamatan FireAware Indonesia`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20 selection:bg-[#B93F14]/15 selection:text-[#9A3412]">
                {/* 1. TOP BAR NAVIGASI & AKSI */}
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D1D5DB]">
                        <Link
                            href="/panduan"
                            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#D1D5DB] text-xs sm:text-sm font-semibold text-[#1E242B] hover:bg-stone-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                        >
                            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                            <span>{back_label}</span>
                        </Link>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-stone-100 rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                title="Salin tautan panduan"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                                        <span className="text-[#166534]">Tersalin</span>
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
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#B93F14] hover:bg-[#99320F] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                title="Bagikan panduan keselamatan"
                            >
                                <Share2 className="w-4 h-4" aria-hidden="true" />
                                <span>Bagikan</span>
                            </button>
                        </div>
                    </div>
                    <span className="sr-only" aria-live="polite">
                        {copied ? 'Tautan panduan berhasil disalin ke papan klip.' : ''}
                    </span>
                </div>

                {/* 2. WORKSPACE BACA 2 KOLOM (8/4 DESKTOP, TUMPUK RAPI MOBILE) */}
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Kolom Kiri: Video & Protokol Utama */}
                    <article className="lg:col-span-8 space-y-6">
                        <header>
                            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74]">
                                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>{guide.category_label}</span>
                                </span>
                                {guide.video_url && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]">
                                        <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        <span>Video YouTube</span>
                                    </span>
                                )}
                                <span className="text-[#4B5563] font-medium">
                                    {formattedDateTime}
                                </span>
                                {guide.updated_date_formatted && (
                                    <span className="text-[#4B5563] font-medium">
                                        • Diperbarui: {guide.updated_date_formatted}
                                    </span>
                                )}
                                <span className="text-[#4B5563] font-medium">
                                    • {guide.reading_time_minutes} menit baca
                                </span>
                            </div>

                            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E242B] tracking-tight leading-tight mb-4">
                                {guide.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#4B5563] py-3.5 border-y border-[#D1D5DB]">
                                <span>
                                    Sumber Rujukan:{' '}
                                    <strong className="text-[#1E242B] font-semibold">
                                        {guide.source_name}
                                    </strong>
                                    {guide.source_url && (
                                        <>
                                            {' '}
                                            <a
                                                href={guide.source_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 font-semibold text-[#9A3412] underline hover:text-[#7C2D12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                <span>({guide.source_host || 'Kunjungi rujukan'})</span>
                                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                            </a>
                                        </>
                                    )}
                                </span>
                            </div>
                        </header>

                        {/* Peringatan Keamanan Jiwa Khusus */}
                        {isFireReportingCategory && (
                            <div className="p-4 sm:p-5 rounded-2xl bg-[#FEF9C3] border border-[#FDE047] flex items-start gap-3 text-sm text-[#1E242B]">
                                <AlertOctagon className="w-5 h-5 text-[#854D0E] shrink-0 mt-0.5" aria-hidden="true" />
                                <div>
                                    <strong className="block font-bold text-[#854D0E] mb-1">
                                        Peringatan Keselamatan: Dilarang Mendekati Titik Api
                                    </strong>
                                    <p className="leading-relaxed text-[#1E242B] max-w-prose">
                                        Masyarakat dilarang mendekati api atau mencoba memadamkan kebakaran gambut secara mandiri. Tanah gambut dapat runtuh membara di kedalaman. Catat patokan lokasi aman dan segera hubungi <strong>112</strong> atau posko BPBD.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Video Panduan YouTube */}
                        {(guide.youtube_embed_url || guide.video_url) && (
                            <section
                                aria-labelledby="guide-video-heading"
                                className="p-5 sm:p-6 rounded-2xl bg-white border border-[#D1D5DB] border-l-4 border-l-[#991B1B]"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#991B1B]">
                                        <PlayCircle className="w-4 h-4" aria-hidden="true" />
                                        <span>Video Panduan YouTube</span>
                                    </div>
                                    {guide.video_url && (
                                        <a
                                            href={guide.video_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#991B1B] hover:text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <span>Buka di YouTube</span>
                                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                                        </a>
                                    )}
                                </div>

                                <h2 id="guide-video-heading" className="font-display text-base sm:text-lg font-bold text-[#1E242B] mb-3">
                                    {guide.video_title || `Video Panduan: ${guide.title}`}
                                </h2>

                                {guide.youtube_embed_url && (
                                    <div className="aspect-video rounded-xl overflow-hidden bg-stone-900 border border-[#D1D5DB]">
                                        <iframe
                                            src={guide.youtube_embed_url}
                                            title={guide.video_title || `Video Panduan ${guide.title}`}
                                            className="w-full h-full"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                            referrerPolicy="strict-origin-when-cross-origin"
                                            loading="lazy"
                                            allowFullScreen
                                        />
                                    </div>
                                )}

                                {guide.video_url && (
                                    <p className="mt-3 text-xs text-[#4B5563] break-all">
                                        Tautan langsung YouTube:{' '}
                                        <a
                                            href={guide.video_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="font-semibold text-[#991B1B] underline hover:text-[#7F1D1D]"
                                        >
                                            {guide.video_url}
                                        </a>
                                    </p>
                                )}
                            </section>
                        )}

                        {/* Gambar Pendukung Bila Tidak Ada Video */}
                        {!guide.youtube_embed_url && guide.thumbnail_image && (
                            <figure className="rounded-2xl overflow-hidden bg-stone-100 border border-[#D1D5DB]">
                                <div className="aspect-[16/9] max-h-[420px]">
                                    <ImageWithFallback
                                        src={guide.thumbnail_image}
                                        alt={guide.thumbnail_alt || guide.title}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            </figure>
                        )}

                        {/* Daftar Langkah Ringkas untuk Mobile */}
                        {headings.length >= 2 && (
                            <details className="lg:hidden group bg-white rounded-2xl border border-[#D1D5DB] p-4">
                                <summary className="list-none [&::-webkit-details-marker]:hidden min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-[#9A3412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded">
                                    <span className="inline-flex items-center gap-2">
                                        <List className="w-4 h-4" aria-hidden="true" />
                                        <span>Daftar Langkah &amp; Bagian ({headings.length})</span>
                                    </span>
                                    <ChevronDown className="w-4 h-4 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180" aria-hidden="true" />
                                </summary>
                                <nav aria-label="Daftar Bagian Panduan Mobile" className="pt-2 border-t border-[#E5E7EB] mt-2">
                                    <ol className="space-y-1 text-sm">
                                        {headings.map((heading, idx) => (
                                            <li key={heading.id || idx}>
                                                <a
                                                    href={`#${heading.id}`}
                                                    className="min-h-[44px] inline-flex items-center gap-2 text-[#1E242B] hover:text-[#9A3412] hover:underline rounded px-1"
                                                >
                                                    <span className="text-xs font-bold text-[#9A3412] tabular-nums">
                                                        {idx + 1}.
                                                    </span>
                                                    <span>{String(heading.text || '').replace(/^\d+[\.)]\s+/, '')}</span>
                                                </a>
                                            </li>
                                        ))}
                                    </ol>
                                </nav>
                            </details>
                        )}

                        {/* Ringkasan Pembuka (hanya jika tidak duplikat dengan paragraf pertama) */}
                        {showSummary && (
                            <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] border-l-4 border-l-[#B93F14]">
                                <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412] mb-1.5">
                                    Ringkasan Protokol
                                </p>
                                <p className="text-base text-[#1E242B] font-medium leading-relaxed max-w-prose text-pretty break-words">
                                    {guide.summary}
                                </p>
                            </div>
                        )}

                        {/* Isi Panduan Terstruktur */}
                        <div className="bg-white rounded-2xl border border-[#D1D5DB] p-6 sm:p-8">
                            <EditorialContent
                                paragraphs={paragraphs}
                                headingMode="paragraph-index"
                                accentTone="orange"
                            />
                        </div>

                        {/* Panduan Terkait */}
                        {relatedGuides && relatedGuides.length > 0 && (
                            <section aria-labelledby="related-heading" className="pt-6 border-t border-[#D1D5DB]">
                                <h2 id="related-heading" className="font-display text-lg font-bold text-[#1E242B] mb-4">
                                    Panduan Keselamatan Terkait
                                </h2>

                                <div className="space-y-3">
                                    {relatedGuides.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={`/panduan/${item.slug}`}
                                            className="min-h-[44px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-white border border-[#D1D5DB] hover:border-[#B93F14] transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2 text-xs mb-0.5">
                                                    <span className="font-semibold text-[#9A3412]">
                                                        {item.category_label}
                                                    </span>
                                                    <span className="text-[#4B5563]">
                                                        • {item.reading_time_minutes} mnt baca
                                                    </span>
                                                    {item.video_url && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold bg-[#FEE2E2] text-[#991B1B]">
                                                            <PlayCircle className="w-3 h-3" aria-hidden="true" />
                                                            <span>Video YouTube</span>
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-sm font-bold text-[#1E242B] group-hover:underline">
                                                    {item.title}
                                                </span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A3412] shrink-0">
                                                <span>Baca panduan</span>
                                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                    </article>

                    {/* Kolom Kanan: Sidebar Pendamping (Statis mengikuti alur halaman) */}
                    <aside className="lg:col-span-4 space-y-5">
                        {/* Daftar Langkah Desktop */}
                        {headings.length >= 2 && (
                            <nav
                                aria-label="Daftar Bagian Panduan"
                                className="hidden lg:block p-5 rounded-2xl bg-white border border-[#D1D5DB]"
                            >
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9A3412] mb-3 pb-2.5 border-b border-[#E5E7EB]">
                                    <List className="w-4 h-4" aria-hidden="true" />
                                    <span>Daftar Langkah &amp; Bagian</span>
                                </div>
                                <ol className="space-y-1 text-sm">
                                    {headings.map((heading, idx) => (
                                        <li key={heading.id || idx}>
                                            <a
                                                href={`#${heading.id}`}
                                                className="min-h-[44px] flex items-start gap-2.5 py-2 px-2 rounded-lg text-[#1E242B] hover:bg-[#F8F9FA] hover:text-[#9A3412] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                            >
                                                <span className="text-xs font-bold text-[#9A3412] tabular-nums mt-0.5 shrink-0">
                                                    {idx + 1}.
                                                </span>
                                                <span className="leading-snug">{String(heading.text || '').replace(/^\d+[\.)]\s+/, '')}</span>
                                            </a>
                                        </li>
                                    ))}
                                </ol>
                            </nav>
                        )}

                        {/* Kartu Sumber Rujukan Resmi */}
                        <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] border-l-4 border-l-[#B93F14] space-y-3">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-[#9A3412] block mb-1">
                                    Rujukan Standar Operasional Resmi
                                </span>
                                <p className="text-sm sm:text-base font-bold text-[#1E242B] leading-snug">
                                    {guide.source_name}
                                </p>
                                {guide.source_host && (
                                    <p className="text-xs text-[#4B5563] mt-1">
                                        Domain resmi: {guide.source_host}
                                    </p>
                                )}
                                {guide.source_notes && (
                                    <p className="text-xs text-[#374151] mt-2 leading-relaxed">
                                        {guide.source_notes}
                                    </p>
                                )}
                            </div>
                            {guide.source_url && (
                                <a
                                    href={guide.source_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74] hover:bg-[#B93F14] hover:text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <span>Buka Sumber Resmi</span>
                                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                                </a>
                            )}
                        </div>

                        {/* Kartu Kontak Darurat & Aksi Cepat */}
                        <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] space-y-3">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#991B1B]">
                                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                                <span>Bantuan Darurat &amp; Pantauan</span>
                            </div>
                            <p className="text-xs text-[#374151] leading-relaxed">
                                Bila terjadi ancaman kebakaran atau sesak napas darurat, segera hubungi <strong>112</strong> (bebas pulsa), <strong>113</strong> (Damkar), atau posko BPBD setempat.
                            </p>
                            <div className="flex flex-col gap-2">
                                {guide.video_url && (
                                    <a
                                        href={guide.video_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#991B1B] hover:text-white text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <PlayCircle className="w-4 h-4" aria-hidden="true" />
                                        <span>Tonton Video di YouTube</span>
                                    </a>
                                )}
                                <Link
                                    href="/kualitas-udara"
                                    className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] text-xs font-semibold text-[#1E242B] hover:border-[#1B4332] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    Cek Kualitas Udara
                                </Link>
                                <Link
                                    href="/peta-hotspot"
                                    className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] text-xs font-semibold text-[#1E242B] hover:border-[#1B4332] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    Pantau Peta Hotspot
                                </Link>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </PublicLayout>
    );
}
