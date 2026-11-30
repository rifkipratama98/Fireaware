import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ChevronRight,
    ArrowLeft,
    Calendar,
    Clock,
    User,
    Share2,
    Copy,
    Check,
    ArrowRight,
    ExternalLink,
    BookOpen,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { ImageWithFallback } from '@/Components/ImageWithFallback';

export default function EducationShow({
    article,
    relatedArticles = [],
    categoryMeta,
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
            } catch (err) {
                // User cancelled
            }
        } else {
            handleCopyLink();
        }
    };

    const paragraphs = article.paragraphs || (article.content ? article.content.split(/\n\s*\n/) : []);

    return (
        <PublicLayout title={`${article.title} — Edukasi FireAware`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1C2526] pt-28 sm:pt-32 pb-24 selection:bg-[#52B788]/20 selection:text-[#1B4332]">
                {/* 1. TOP NAV / BREADCRUMBS */}
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                        <Link
                            href="/edukasi"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#1C2526] transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>{back_label}</span>
                        </Link>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-600 bg-stone-200/60 hover:bg-stone-200 rounded-md transition-colors cursor-pointer"
                                title="Salin tautan artikel"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-3 h-3 text-[#2A9D8F]" />
                                        <span className="text-[#2A9D8F]">Tersalin</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3 h-3" />
                                        <span>Salin</span>
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={handleShare}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#2D6A4F] rounded-md transition-colors cursor-pointer"
                                title="Bagikan materi"
                            >
                                <Share2 className="w-3 h-3" />
                                <span>Bagikan</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* 2. ARTIKEL DETAIL */}
                <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="mb-8">
                        <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
                            <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-[#1B4332] text-white">
                                {article.category_label}
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="text-stone-500 font-medium">
                                {article.published_date_formatted}
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="text-stone-500 font-medium">
                                {article.reading_time_minutes} menit baca
                            </span>
                        </div>

                        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#1C2526] tracking-tight leading-tight mb-4">
                            {article.title}
                        </h1>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 py-3 border-y border-stone-200">
                            <span className="flex items-center gap-1.5 font-medium text-stone-700">
                                <User className="w-3.5 h-3.5 text-[#52B788]" />
                                Ditulis oleh {article.author}
                            </span>
                            {article.source_name && (
                                <>
                                    <span className="text-stone-300">•</span>
                                    <span>
                                        Rujukan: <strong className="text-stone-700 font-medium">{article.source_name}</strong>
                                    </span>
                                </>
                            )}
                        </div>
                    </header>

                    {/* Gambar Pendukung */}
                    {article.image_url && (
                        <div className="mb-8 rounded-2xl overflow-hidden aspect-[16/9] bg-stone-100 border border-stone-200">
                            <ImageWithFallback
                                src={article.image_url}
                                alt={article.title}
                                className="w-full h-full object-cover"
                            />
                            {article.image_caption && (
                                <p className="p-2.5 text-xs text-stone-500 bg-stone-50 border-t border-stone-200">
                                    {article.image_caption}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Ringkasan Pembuka */}
                    {article.summary && (
                        <div className="text-base sm:text-lg text-stone-700 font-medium leading-relaxed mb-8 pb-6 border-b border-stone-200">
                            {article.summary}
                        </div>
                    )}

                    {/* Isi Artikel dengan Subjudul & Paragraf Pendek */}
                    <div className="space-y-5 text-sm sm:text-base text-stone-700 leading-relaxed font-normal mb-12">
                        {paragraphs.map((p, idx) => {
                            // Cek jika baris merupakan subjudul (dimulai dengan ## atau ###)
                            if (p.startsWith('### ') || p.startsWith('## ')) {
                                const cleanHeading = p.replace(/^###?\s+/, '');
                                return (
                                    <h2
                                        key={idx}
                                        className="font-display text-lg sm:text-xl font-bold text-[#1C2526] pt-4 pb-1 border-b border-stone-200 tracking-tight"
                                    >
                                        {cleanHeading}
                                    </h2>
                                );
                            }

                            return (
                                <p key={idx} className="leading-relaxed">
                                    {p}
                                </p>
                            );
                        })}
                    </div>

                    {/* Sumber & Rujukan Ilmiah */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#F6F5F2] border border-stone-200 mb-12 text-xs">
                        <span className="text-stone-500 font-medium block mb-0.5">
                            Sumber Referensi Ilmiah
                        </span>
                        <p className="font-semibold text-[#1C2526] mb-1">
                            {article.source_name || 'Tim Riset Ekologi FireAware'}
                        </p>
                        {article.source_url && (
                            <a
                                href={article.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                            >
                                <span>Lihat publikasi rujukan</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        )}
                    </div>

                    {/* Artikel Terkait Sederhana (Horizontal List) */}
                    {relatedArticles && relatedArticles.length > 0 && (
                        <section aria-labelledby="related-heading" className="pt-8 border-t border-stone-200">
                            <h2 id="related-heading" className="text-base font-bold text-[#1C2526] mb-4">
                                Modul Edukasi Terkait
                            </h2>

                            <div className="divide-y divide-stone-200">
                                {relatedArticles.map((item) => (
                                    <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 group">
                                        <div className="flex-1">
                                            <span className="text-[11px] text-stone-500 font-medium mr-2">
                                                {item.category_label}
                                            </span>
                                            <Link
                                                href={`/edukasi/${item.slug}`}
                                                className="text-xs sm:text-sm font-semibold text-[#1C2526] group-hover:text-[#1B4332] transition-colors"
                                            >
                                                {item.title}
                                            </Link>
                                        </div>
                                        <Link
                                            href={`/edukasi/${item.slug}`}
                                            className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                                        >
                                            <span>Baca</span>
                                            <ArrowRight className="w-3 h-3" />
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </article>
            </div>
        </PublicLayout>
    );
}
