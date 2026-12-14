import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    Check,
    ChevronDown,
    Copy,
    ExternalLink,
    List,
    Share2,
    ShieldCheck,
    User,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { ImageWithFallback } from '@/Components/ImageWithFallback';
import { EditorialContent } from '@/Components/EditorialContent';
import { formatIndonesiaDateTime } from '@/Lib/ispu';

export default function EducationShow({
    article,
    relatedArticles = [],
    back_label = 'Kembali ke Edukasi & Panduan',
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
                    title: article.title,
                    text: article.summary,
                    url: window.location.href,
                });
            } catch {
                // User cancelled share sheet
            }
        } else {
            handleCopyLink();
        }
    };

    const paragraphs = article.paragraphs || (article.content ? article.content.split(/\n\s*\n/) : []);
    const headings = Array.isArray(article.headings) ? article.headings : [];
    const showSummary = Boolean(article.summary && !article.is_summary_duplicate);
    const formattedDateTime = article.published_at
        ? formatIndonesiaDateTime(article.published_at)
        : article.published_date_formatted;

    return (
        <PublicLayout title={`${article.title} - Edukasi FireAware Indonesia`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20 selection:bg-[#1B4332]/15 selection:text-[#1B4332]">
                {/* 1. TOP BAR NAVIGASI & AKSI */}
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D1D5DB]">
                        <Link
                            href="/edukasi"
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
                                title="Salin tautan artikel"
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
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1B4332] hover:bg-[#143326] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                title="Bagikan artikel edukasi"
                            >
                                <Share2 className="w-4 h-4" aria-hidden="true" />
                                <span>Bagikan</span>
                            </button>
                        </div>
                    </div>
                    <span className="sr-only" aria-live="polite">
                        {copied ? 'Tautan artikel berhasil disalin ke papan klip.' : ''}
                    </span>
                </div>

                {/* 2. WORKSPACE BACA 2 KOLOM (8/4 DESKTOP, TUMPUK RAPI MOBILE) */}
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Kolom Kiri: Artikel Utama */}
                    <article className="lg:col-span-8 space-y-6">
                        <header>
                            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                                    <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>{article.category_label}</span>
                                </span>
                                <span className="text-[#4B5563] font-medium">
                                    {formattedDateTime}
                                </span>
                                <span className="text-[#4B5563] font-medium">
                                    • {article.reading_time_minutes} menit baca
                                </span>
                            </div>

                            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E242B] tracking-tight leading-tight mb-4">
                                {article.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#4B5563] py-3.5 border-y border-[#D1D5DB]">
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#1E242B]">
                                    <User className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                                    <span>Ditulis oleh {article.author}</span>
                                </span>
                                {(article.source_name || article.source_url) && (
                                    <span className="inline-flex flex-wrap items-center gap-1.5">
                                        <span>Sumber Terpercaya:</span>
                                        <strong className="text-[#1E242B] font-semibold">
                                            {article.source_name || 'Instansi / Rujukan Resmi'}
                                        </strong>
                                        {article.source_url && (
                                            <a
                                                href={article.source_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 font-semibold text-[#1B4332] underline hover:text-[#143326] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                <span>({article.source_host || 'Buka tautan'})</span>
                                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                            </a>
                                        )}
                                    </span>
                                )}
                            </div>
                        </header>

                        {/* Gambar Pendukung */}
                        {article.image_url && (
                            <figure className="rounded-2xl overflow-hidden bg-stone-100 border border-[#D1D5DB]">
                                <div className="aspect-[16/9] max-h-[420px]">
                                    <ImageWithFallback
                                        src={article.image_url}
                                        alt={article.title}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                {article.image_caption && (
                                    <figcaption className="px-4 py-2.5 text-xs text-[#4B5563] bg-white border-t border-[#E5E7EB]">
                                        {article.image_caption}
                                    </figcaption>
                                )}
                            </figure>
                        )}

                        {/* Daftar Pembahasan Ringkas untuk Mobile */}
                        {headings.length >= 2 && (
                            <details className="lg:hidden group bg-white rounded-2xl border border-[#D1D5DB] p-4">
                                <summary className="list-none [&::-webkit-details-marker]:hidden min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider text-[#1B4332] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded">
                                    <span className="inline-flex items-center gap-2">
                                        <List className="w-4 h-4" aria-hidden="true" />
                                        <span>Daftar Pembahasan ({headings.length} Bagian)</span>
                                    </span>
                                    <ChevronDown className="w-4 h-4 transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180" aria-hidden="true" />
                                </summary>
                                <nav aria-label="Daftar Pembahasan Mobile" className="pt-2 border-t border-[#E5E7EB] mt-2">
                                    <ol className="space-y-1 text-sm">
                                        {headings.map((heading, idx) => (
                                            <li key={heading.id || idx}>
                                                <a
                                                    href={`#${heading.id}`}
                                                    className="min-h-[44px] inline-flex items-center gap-2 text-[#1E242B] hover:text-[#1B4332] hover:underline rounded px-1"
                                                >
                                                    <span className="text-xs font-bold text-[#1B4332] tabular-nums">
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
                            <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] border-l-4 border-l-[#1B4332]">
                                <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1.5">
                                    Inti Pembahasan
                                </p>
                                <p className="text-base text-[#1E242B] font-medium leading-relaxed max-w-prose text-pretty break-words">
                                    {article.summary}
                                </p>
                            </div>
                        )}

                        {/* Badan Bacaan Terstruktur */}
                        <div className="bg-white rounded-2xl border border-[#D1D5DB] p-6 sm:p-8">
                            <EditorialContent
                                paragraphs={paragraphs}
                                headingMode="section"
                                accentTone="green"
                            />
                        </div>

                        {/* Artikel Terkait */}
                        {relatedArticles && relatedArticles.length > 0 && (
                            <section aria-labelledby="related-heading" className="pt-6 border-t border-[#D1D5DB]">
                                <h2 id="related-heading" className="font-display text-lg font-bold text-[#1E242B] mb-4">
                                    Modul Edukasi Terkait
                                </h2>

                                <div className="space-y-3">
                                    {relatedArticles.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={`/edukasi/${item.slug}`}
                                            className="min-h-[44px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-white border border-[#D1D5DB] hover:border-[#1B4332] transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2 text-xs mb-0.5">
                                                    <span className="font-semibold text-[#166534]">
                                                        {item.category_label}
                                                    </span>
                                                    <span className="text-[#4B5563]">
                                                        • {item.reading_time_minutes} mnt baca
                                                    </span>
                                                </div>
                                                <span className="text-sm font-bold text-[#1E242B] group-hover:underline">
                                                    {item.title}
                                                </span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] shrink-0">
                                                <span>Baca artikel</span>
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
                        {/* Daftar Pembahasan Desktop */}
                        {headings.length >= 2 && (
                            <nav
                                aria-label="Daftar Bagian Artikel"
                                className="hidden lg:block p-5 rounded-2xl bg-white border border-[#D1D5DB]"
                            >
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-3 pb-2.5 border-b border-[#E5E7EB]">
                                    <List className="w-4 h-4" aria-hidden="true" />
                                    <span>Daftar Pembahasan</span>
                                </div>
                                <ol className="space-y-1 text-sm">
                                    {headings.map((heading, idx) => (
                                        <li key={heading.id || idx}>
                                            <a
                                                href={`#${heading.id}`}
                                                className="min-h-[44px] flex items-start gap-2.5 py-2 px-2 rounded-lg text-[#1E242B] hover:bg-[#F8F9FA] hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                            >
                                                <span className="text-xs font-bold text-[#1B4332] tabular-nums mt-0.5 shrink-0">
                                                    {idx + 1}.
                                                </span>
                                                <span className="leading-snug">{String(heading.text || '').replace(/^\d+[\.)]\s+/, '')}</span>
                                            </a>
                                        </li>
                                    ))}
                                </ol>
                            </nav>
                        )}

                        {/* Kartu Sumber Rujukan Terpercaya */}
                        <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] border-l-4 border-l-[#1B4332] space-y-3">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-[#1B4332] block mb-1">
                                    Sumber Rujukan Terpercaya
                                </span>
                                <p className="text-sm sm:text-base font-bold text-[#1E242B] leading-snug">
                                    {article.source_name || 'Tim Riset Ekologi FireAware'}
                                </p>
                                {article.source_url && (
                                    <p className="text-xs text-[#4B5563] mt-1 break-all">
                                        {article.source_host ? `Domain resmi: ${article.source_host}` : article.source_url}
                                    </p>
                                )}
                            </div>
                            {article.source_url && (
                                <a
                                    href={article.source_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] hover:bg-[#1B4332] hover:text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <span>Buka Sumber Resmi</span>
                                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                                </a>
                            )}
                        </div>

                        {/* Langkah Lanjutan */}
                        <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] space-y-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                                Terapkan &amp; Pantau
                            </p>
                            <p className="text-xs text-[#374151] leading-relaxed">
                                Pelajari langkah praktis kesiapsiagaan keluarga atau cek sebaran titik panas terkini di wilayah Anda.
                            </p>
                            <div className="flex flex-col gap-2">
                                <Link
                                    href="/panduan"
                                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] hover:border-[#B93F14] text-xs font-semibold text-[#1E242B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <ShieldCheck className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                    <span>Lihat Panduan Keselamatan</span>
                                </Link>
                                <Link
                                    href="/peta-hotspot"
                                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] hover:border-[#1B4332] text-xs font-semibold text-[#1E242B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <span>Pantau Peta Hotspot</span>
                                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </PublicLayout>
    );
}
