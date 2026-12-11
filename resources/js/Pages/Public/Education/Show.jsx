import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    Check,
    Copy,
    ExternalLink,
    List,
    Share2,
    User,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { ImageWithFallback } from '@/Components/ImageWithFallback';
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

    let headingCounter = 0;

    return (
        <PublicLayout title={`${article.title} - Edukasi FireAware Indonesia`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20 selection:bg-[#1B4332]/15 selection:text-[#1B4332]">
                {/* 1. TOP BAR NAVIGASI & AKSI */}
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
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

                {/* 2. ARTIKEL DETAIL */}
                <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="mb-8">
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
                            {article.source_name && (
                                <span>
                                    Rujukan: <strong className="text-[#1E242B] font-semibold">{article.source_name}</strong>
                                </span>
                            )}
                        </div>
                    </header>

                    {/* Gambar Pendukung */}
                    {article.image_url && (
                        <figure className="mb-8 rounded-2xl overflow-hidden bg-stone-100 border border-[#D1D5DB]">
                            <div className="aspect-[16/9]">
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

                    {/* Daftar Isi bila terdapat >= 2 subjudul */}
                    {headings.length >= 2 && (
                        <nav
                            aria-label="Daftar Bagian Artikel"
                            className="mb-8 p-4 sm:p-5 rounded-2xl bg-white border border-[#D1D5DB]"
                        >
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-3">
                                <List className="w-4 h-4" aria-hidden="true" />
                                <span>Daftar Pembahasan</span>
                            </div>
                            <ol className="space-y-1 text-sm">
                                {headings.map((heading, idx) => (
                                    <li key={heading.id || idx}>
                                        <a
                                            href={`#${heading.id}`}
                                            className="min-h-[44px] inline-flex items-center gap-2 text-[#1E242B] hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded px-1"
                                        >
                                            <span className="text-xs font-bold text-[#1B4332] tabular-nums">
                                                {idx + 1}.
                                            </span>
                                            <span>{heading.text}</span>
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </nav>
                    )}

                    {/* Ringkasan Pembuka (hanya jika tidak duplikat dengan paragraf pertama) */}
                    {showSummary && (
                        <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] border-l-4 border-l-[#1B4332] mb-8">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1.5">
                                Inti Pembahasan
                            </p>
                            <p className="text-base sm:text-lg text-[#1E242B] font-medium leading-relaxed max-w-prose text-pretty break-words">
                                {article.summary}
                            </p>
                        </div>
                    )}

                    {/* Isi Artikel */}
                    <div className="bg-white rounded-2xl border border-[#D1D5DB] p-6 sm:p-8 mb-8">
                        <div className="space-y-5 text-base text-[#374151] leading-relaxed max-w-prose text-pretty break-words">
                            {paragraphs.map((p, idx) => {
                                if (p.startsWith('### ') || p.startsWith('## ')) {
                                    headingCounter += 1;
                                    const headingId = `section-${headingCounter}`;
                                    const lines = p.split(/\r?\n/);
                                    const cleanHeading = lines[0].replace(/^###?\s+/, '');
                                    const bodyAfterHeading = lines.slice(1).join('\n').trim();
                                    return (
                                        <React.Fragment key={idx}>
                                            <h2
                                                id={headingId}
                                                className="font-display text-lg sm:text-xl font-bold text-[#1E242B] pt-4 pb-1.5 border-b border-[#E5E7EB] tracking-tight scroll-mt-28"
                                            >
                                                {cleanHeading}
                                            </h2>
                                            {bodyAfterHeading && (
                                                <p className="leading-relaxed">
                                                    {bodyAfterHeading}
                                                </p>
                                            )}
                                        </React.Fragment>
                                    );
                                }

                                return (
                                    <p key={idx} className="leading-relaxed">
                                        {p}
                                    </p>
                                );
                            })}
                        </div>
                    </div>

                    {/* Sumber & Rujukan Ilmiah */}
                    <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] mb-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563] block mb-1">
                                Sumber Referensi Ilmiah
                            </span>
                            <p className="text-sm font-bold text-[#1E242B]">
                                {article.source_name || 'Tim Riset Ekologi FireAware'}
                            </p>
                        </div>
                        {article.source_url && (
                            <a
                                href={article.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] hover:bg-[#1B4332] hover:text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                <span>Lihat publikasi rujukan</span>
                                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                            </a>
                        )}
                    </div>

                    {/* Artikel Terkait */}
                    {relatedArticles && relatedArticles.length > 0 && (
                        <section aria-labelledby="related-heading" className="pt-8 border-t border-[#D1D5DB]">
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
                                            <span className="text-xs font-semibold text-[#1B4332] block mb-0.5">
                                                {item.category_label}
                                            </span>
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
            </div>
        </PublicLayout>
    );
}
