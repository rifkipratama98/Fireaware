import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ChevronRight,
    ArrowLeft,
    Calendar,
    Clock,
    Shield,
    ExternalLink,
    Share2,
    Copy,
    Check,
    ArrowRight,
    AlertOctagon,
    PhoneCall,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { ImageWithFallback } from '@/Components/ImageWithFallback';

export default function GuideShow({
    guide,
    relatedGuides = [],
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
                    title: guide.title,
                    text: guide.summary,
                    url: window.location.href,
                });
            } catch (err) {
                // User cancelled
            }
        } else {
            handleCopyLink();
        }
    };

    const paragraphs = guide.paragraphs || (guide.content ? guide.content.split(/\n\s*\n/) : []);

    const isFireReportingCategory =
        guide.category === 'tindakan-ketika-melihat-indikasi-kebakaran' ||
        guide.title.toLowerCase().includes('kebakaran') ||
        guide.title.toLowerCase().includes('titik api');

    return (
        <PublicLayout title={`${guide.title} — Panduan Keselamatan FireAware`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1C2526] pt-28 sm:pt-32 pb-24 selection:bg-[#E05A2B]/20 selection:text-[#E05A2B]">
                {/* 1. TOP NAV / BREADCRUMBS */}
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                        <Link
                            href="/edukasi?tipe=panduan"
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
                                title="Salin tautan panduan"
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
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#1C2526] hover:bg-[#E05A2B] rounded-md transition-colors cursor-pointer"
                                title="Bagikan panduan"
                            >
                                <Share2 className="w-3 h-3" />
                                <span>Bagikan</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* 2. ARTIKEL PANDUAN */}
                <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="mb-8">
                        <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
                            <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-[#E05A2B] text-white">
                                {guide.category_label}
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="text-stone-500 font-medium">
                                {guide.published_date_formatted}
                            </span>
                            {guide.updated_date_formatted && (
                                <>
                                    <span className="text-stone-300">•</span>
                                    <span className="text-stone-500 font-medium">
                                        Diperbarui: {guide.updated_date_formatted}
                                    </span>
                                </>
                            )}
                            <span className="text-stone-300">•</span>
                            <span className="text-stone-500 font-medium">
                                {guide.reading_time_minutes} menit baca
                            </span>
                        </div>

                        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#1C2526] tracking-tight leading-tight mb-4">
                            {guide.title}
                        </h1>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 py-3 border-y border-stone-200">
                            <span>
                                Sumber Referensi: <strong className="text-stone-700 font-medium">{guide.source_name}</strong>
                            </span>
                            {guide.source_notes && (
                                <>
                                    <span className="text-stone-300">•</span>
                                    <span className="italic text-stone-500">{guide.source_notes}</span>
                                </>
                            )}
                        </div>
                    </header>

                    {/* Peringatan Keamanan Jiwa Khusus (Bila Relevan dengan Api) */}
                    {isFireReportingCategory && (
                        <div className="mb-8 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs sm:text-sm text-stone-800">
                            <AlertOctagon className="w-5 h-5 text-[#E05A2B] flex-shrink-0 mt-0.5" />
                            <div>
                                <strong className="block font-bold text-[#1C2526] mb-0.5">
                                    Peringatan Keselamatan: Dilarang Mendekati Titik Api
                                </strong>
                                <p className="leading-relaxed text-stone-700">
                                    Masyarakat dilarang mendekati api atau mencoba memadamkan kebakaran gambut secara mandiri. Tanah gambut dapat runtuh membara di kedalaman. Catat patokan lokasi aman dan segera hubungi <strong>112</strong> atau posko BPBD.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Gambar Pendukung Bila Tersedia */}
                    {guide.thumbnail_image && (
                        <div className="mb-8 rounded-2xl overflow-hidden aspect-[16/9] bg-stone-100 border border-stone-200">
                            <ImageWithFallback
                                src={guide.thumbnail_image}
                                alt={guide.thumbnail_alt || guide.title}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    )}

                    {/* Ringkasan Pembuka */}
                    {guide.summary && (
                        <div className="text-base sm:text-lg text-stone-700 font-medium leading-relaxed mb-8 pb-6 border-b border-stone-200">
                            {guide.summary}
                        </div>
                    )}

                    {/* Isi Panduan Terstruktur */}
                    <div className="space-y-5 text-sm sm:text-base text-stone-700 leading-relaxed font-normal mb-12">
                        {paragraphs.map((p, idx) => {
                            // Cek jika baris merupakan subjudul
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

                    {/* Rujukan Resmi */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#F6F5F2] border border-stone-200 mb-12 text-xs">
                        <span className="text-stone-500 font-medium block mb-0.5">
                            Rujukan Standar Operasional Resmi
                        </span>
                        <p className="font-semibold text-[#1C2526] mb-1">
                            {guide.source_name}
                        </p>
                        {guide.source_url && (
                            <a
                                href={guide.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#E05A2B] hover:underline"
                            >
                                <span>Kunjungi kanal rujukan resmi</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        )}
                    </div>

                    {/* Panduan Terkait Sederhana (Horizontal List) */}
                    {relatedGuides && relatedGuides.length > 0 && (
                        <section aria-labelledby="related-heading" className="pt-8 border-t border-stone-200">
                            <h2 id="related-heading" className="text-base font-bold text-[#1C2526] mb-4">
                                Panduan Keselamatan Terkait
                            </h2>

                            <div className="divide-y divide-stone-200">
                                {relatedGuides.map((item) => (
                                    <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 group">
                                        <div className="flex-1">
                                            <span className="text-[11px] text-stone-500 font-medium mr-2">
                                                {item.category_label}
                                            </span>
                                            <Link
                                                href={`/panduan/${item.slug}`}
                                                className="text-xs sm:text-sm font-semibold text-[#1C2526] group-hover:text-[#E05A2B] transition-colors"
                                            >
                                                {item.title}
                                            </Link>
                                        </div>
                                        <Link
                                            href={`/panduan/${item.slug}`}
                                            className="text-xs font-semibold text-[#E05A2B] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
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
