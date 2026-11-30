import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    Clock,
    MapPin,
    Shield,
    ShieldCheck,
    ExternalLink,
    Share2,
    Copy,
    Check,
    ArrowRight,
    AlertTriangle,
    ShieldAlert,
    Info,
    Wind,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';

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
            } catch (err) {
                // User cancelled or unsupported
            }
        } else {
            handleCopyLink();
        }
    };

    const paragraphs = announcement.paragraphs || (announcement.body ? announcement.body.split(/\n\s*\n/) : []);

    const isOfficialAlert = Boolean(
        announcement.level === 3 ||
        announcement.level === 2 ||
        (announcement.source_name && /bpbd|bmkg|klhk|pemda|bnpb|satgas/i.test(announcement.source_name))
    );

    const isElevatedAlert = announcement.level >= 2;

    return (
        <PublicLayout title={`${announcement.title} — Peringatan Dini FireAware`}>
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-24 selection:bg-[#E05A2B]/20 selection:text-[#E05A2B]">
                {/* 1. TOP NAV / BACK LINK */}
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                        <Link
                            href="/peringatan-dini"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#1E242B] transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>{back_label}</span>
                        </Link>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCopyLink}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-600 bg-stone-200/60 hover:bg-stone-200 rounded-md transition-colors cursor-pointer"
                                title="Salin tautan peringatan dini"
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
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#1E242B] hover:bg-[#E05A2B] rounded-md transition-colors cursor-pointer"
                                title="Bagikan peringatan dini"
                            >
                                <Share2 className="w-3 h-3" />
                                <span>Bagikan</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* 2. DETAIL PERINGATAN DINI */}
                <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="mb-8">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            {isOfficialAlert ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-[#1E242B] text-white">
                                    <Shield className="w-3 h-3 text-[#52B788]" />
                                    Peringatan Dini Resmi
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-stone-200 text-stone-700">
                                    Informasi Kewaspadaan FireAware
                                </span>
                            )}

                            {announcement.level === 3 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-[#E05A2B]/10 text-[#E05A2B]">
                                    <ShieldAlert className="w-3 h-3" />
                                    Siaga Darurat
                                </span>
                            ) : announcement.level === 2 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-[#F4A261]/20 text-[#B85D19]">
                                    <AlertTriangle className="w-3 h-3" />
                                    Waspada
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-[#52B788]/15 text-[#1B4332]">
                                    <Info className="w-3 h-3" />
                                    Informasi
                                </span>
                            )}

                            {announcement.province && (
                                <span className="inline-flex items-center gap-1 text-xs text-stone-600 font-medium">
                                    <MapPin className="w-3.5 h-3.5 text-[#E05A2B]" />
                                    Wilayah: {announcement.province.name}
                                </span>
                            )}
                        </div>

                        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#1E242B] tracking-tight leading-tight mb-4">
                            {announcement.title}
                        </h1>

                        <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-stone-500 py-3 border-y border-stone-200">
                            <span className="flex items-center gap-1.5 font-medium text-stone-600">
                                <Calendar className="w-3.5 h-3.5 text-[#E05A2B]" />
                                Terbit: {announcement.published_date_formatted} ({announcement.published_time_formatted})
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="flex items-center gap-1 text-stone-600">
                                <Clock className="w-3.5 h-3.5 text-stone-400" />
                                Waktu baca: ±{announcement.reading_time || 2} menit
                            </span>
                            <span className="text-stone-300">•</span>
                            <span>
                                Sumber: <strong className="text-stone-700 font-semibold">{announcement.source_name}</strong>
                            </span>
                        </div>
                    </header>

                    {announcement.summary && (
                        <div className="text-base sm:text-lg text-stone-700 font-medium leading-relaxed mb-8 pb-6 border-b border-stone-200">
                            {announcement.summary}
                        </div>
                    )}

                    <div className="space-y-4 text-sm sm:text-base text-stone-700 leading-relaxed font-normal mb-10">
                        {paragraphs.map((p, idx) => (
                            <p key={idx} className="leading-relaxed">
                                {p}
                            </p>
                        ))}
                    </div>

                    {/* Kotak Tindakan Cepat & Mitigasi Warga */}
                    <div
                        className={`p-5 rounded-xl border mb-6 ${
                            isElevatedAlert
                                ? 'bg-[#E05A2B]/5 border-[#E05A2B]/25'
                                : 'bg-[#1B4332]/5 border-[#1B4332]/20'
                        }`}
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <span
                                    className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1 ${
                                        isElevatedAlert ? 'text-[#E05A2B]' : 'text-[#1B4332]'
                                    }`}
                                >
                                    <ShieldCheck className="w-4 h-4" />
                                    <span>Tindakan Cepat &amp; Perlindungan Warga</span>
                                </span>
                                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                                    Ikuti protokol keselamatan kabut asap dan pantau kondisi indeks kualitas udara (ISPU) di wilayah sekitar Anda.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <Link
                                    href="/edukasi?tipe=panduan"
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E05A2B] text-white hover:bg-[#c94d22] transition-colors"
                                >
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>Panduan Keselamatan</span>
                                </Link>
                                <Link
                                    href="/kualitas-udara"
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-[#1E242B] border border-stone-300 hover:bg-stone-100 transition-colors"
                                >
                                    <Wind className="w-3.5 h-3.5 text-[#1B4332]" />
                                    <span>Cek Kualitas Udara</span>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Sumber & Verifikasi Resmi */}
                    <div className="p-4 sm:p-5 rounded-xl bg-[#F6F5F2] border border-stone-200 mb-12">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div>
                                <span className="text-stone-500 font-medium block mb-0.5">
                                    Sumber Referensi Otoritas
                                </span>
                                <p className="font-semibold text-[#1E242B]">
                                    {announcement.source_name}
                                </p>
                            </div>

                            {announcement.source_url ? (
                                <a
                                    href={announcement.source_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-[#E05A2B] hover:underline"
                                >
                                    <span>Kunjungi tautan rilis asli</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            ) : (
                                <span className="text-stone-500 italic">
                                    Rilis resmi dikonfirmasi melalui kanal BPBD daerah
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Peringatan Dini Terkait Lainnya */}
                    {recentAnnouncements && recentAnnouncements.length > 0 && (
                        <section aria-labelledby="recent-heading" className="pt-8 border-t border-stone-200">
                            <h2 id="recent-heading" className="text-base font-bold text-[#1E242B] mb-4">
                                Peringatan Dini Terkait Lainnya
                            </h2>

                            <div className="divide-y divide-stone-200">
                                {recentAnnouncements.map((item) => (
                                    <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 group">
                                        <div className="flex-1">
                                            <span className="text-[11px] text-stone-500 font-medium mr-2">
                                                {item.published_date_formatted}
                                            </span>
                                            <Link
                                                href={`/peringatan-dini/${item.slug}`}
                                                className="text-xs sm:text-sm font-semibold text-[#1E242B] group-hover:text-[#E05A2B] transition-colors"
                                            >
                                                {item.title}
                                            </Link>
                                        </div>
                                        <Link
                                            href={`/peringatan-dini/${item.slug}`}
                                            className="text-xs font-semibold text-[#E05A2B] hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                                        >
                                            <span>Lihat</span>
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
