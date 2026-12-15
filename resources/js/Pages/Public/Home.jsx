import React, { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { motion } from 'motion/react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { Badge } from '@/Components/Badge';
import { Button } from '@/Components/Button';
import { HotspotMapPreview } from '@/Components/HotspotMapPreview';
import {
    MapPin,
    BookOpen,
    Wind,
    Shield,
    Satellite,
    ArrowRight,
    Clock,
    Activity,
    CheckCircle2,
    Radio,
    Bell,
    FileText,
} from 'lucide-react';

export default function Home({
    provinces = [],
    activeProvince = null,
    summary = {},
    mapHotspots = [],
    mapStations = [],
    announcements = [],
    publishedGuides = [],
    latestAirQuality = null,
}) {
    const heroVideoRef = useRef(null);

    const [selectedProvince, setSelectedProvince] = useState(
        activeProvince ? activeProvince.slug : ''
    );

    useEffect(() => {
        const videoEl = heroVideoRef.current;
        if (!videoEl) return;

        videoEl.defaultMuted = true;
        videoEl.muted = true;
        videoEl.play().catch(() => {});
    }, []);

    const handleProvinceChange = (e) => {
        const slug = e.target.value;
        setSelectedProvince(slug);
        router.get(
            '/',
            slug ? { provinsi: slug } : {},
            { preserveState: true, preserveScroll: true }
        );
    };

    const getAnnouncementBadgeClass = (level) => {
        if (level >= 3) return 'bg-red-100 text-red-900 border border-red-200';
        if (level === 2) return 'bg-amber-100 text-amber-900 border border-amber-200';
        return 'bg-emerald-100 text-emerald-900 border border-emerald-200';
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1, delayChildren: 0.15 },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 16 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
        },
    };

    const formatTimestamp = (isoString) => {
        if (!isoString) return '-';
        try {
            const date = new Date(isoString);
            return date.toLocaleString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
        } catch {
            return '-';
        }
    };

    return (
        <PublicLayout title="Beranda Sistem Pemantauan Karhutla & Kualitas Udara Indonesia">
            {/* 1. HERO SECTION (Direct Autoplay Background Video) */}
            <section className="relative min-h-[85dvh] lg:min-h-[92dvh] flex items-center justify-center overflow-hidden bg-[#1E242B] text-white pt-28 sm:pt-36 pb-28 sm:pb-36 lg:pb-44">
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <video
                        ref={heroVideoRef}
                        src="/images/kebakaran.mp4"
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="auto"
                        width={1280}
                        height={720}
                        aria-hidden="true"
                        className="w-full h-full object-cover object-center select-none pointer-events-none"
                    />

                    {/* Left-to-Right Contrast Gradient: Darker on left for text legibility, transparent on right to reveal the fire */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#1E242B]/95 via-[#1E242B]/85 via-45% to-[#1E242B]/40 sm:to-transparent" />
                    {/* Top-to-Bottom Subtle Ambient Vignette: Charcoal Ash at top for navbar contrast, Deep Pine & Charcoal Ash at bottom */}
                    <div className="absolute inset-0 bg-gradient-to-b from-[#1E242B]/60 via-transparent via-50% to-[#1E242B]" />
                    {/* Subtle Warm Amber Glow accent at top-right to harmonize with fire embers */}
                    <div className="absolute -top-24 right-0 w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(224,90,43,0.2)_0%,transparent_70%)] pointer-events-none" />
                </div>

                {/* Content Container */}
                <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="max-w-3xl"
                    >
                        {/* Main Headline */}
                        <motion.h1
                            variants={itemVariants}
                            className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.025em] font-display text-[#F8F9FA] leading-[1.14]"
                        >
                            Kenali Kondisi Hutan, Lindungi Masa Depan{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F4A261] via-[#E05A2B] to-[#D94E34]">
                                Indonesia.
                            </span>
                        </motion.h1>

                        {/* Description */}
                        <motion.p
                            variants={itemVariants}
                            className="mt-6 text-sm sm:text-base lg:text-[17px] text-[#F8F9FA]/85 leading-[1.65] font-normal max-w-2xl"
                        >
                            Platform informasi dan pemantauan kebakaran hutan dan lahan untuk membantu masyarakat mengenali kondisi lingkungan serta meningkatkan kewaspadaan berbasis telemetri satelit NASA dan BMKG.
                        </motion.p>

                        {/* Call To Action Buttons */}
                        <motion.div
                            variants={itemVariants}
                            className="mt-8 sm:mt-10 flex flex-wrap items-center gap-3.5"
                        >
                            <Button
                                href="/peta-hotspot"
                                variant="primary"
                                size="lg"
                                className="shadow-[0_4px_20px_rgba(224,90,43,0.35)] hover:shadow-[0_8px_28px_rgba(224,90,43,0.5)]"
                            >
                                <MapPin className="w-4 h-4" />
                                <span>Jelajahi Peta Hotspot</span>
                            </Button>

                            <Button
                                href="/panduan"
                                variant="glass"
                                size="lg"
                            >
                                <BookOpen className="w-4 h-4 text-[#52B788]" />
                                <span>Pelajari Panduan Keselamatan</span>
                            </Button>
                        </motion.div>
                    </motion.div>
                </div>
            </section>

            {/* 2. MONITORING OVERVIEW (Controlled Overlap Transition) */}
            <div className="relative bg-gradient-to-b from-[#1E242B] via-[#1E242B] to-[#F6F5F2] pt-0 pb-10">
                <section className="relative z-20 -mt-16 sm:-mt-20 lg:-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: '-50px' }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        className="rounded-2xl sm:rounded-3xl bg-white shadow-[0_20px_50px_rgba(0,0,0,0.12),0_1px_3px_rgba(0,0,0,0.05)] border border-black/5 p-6 sm:p-8 backdrop-blur-sm"
                    >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-black/5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <Activity className="w-5 h-5 text-[#E05A2B]" />
                                    <h2 className="text-lg font-bold text-[#1E242B] font-display">
                                        Ringkasan Deteksi Titik Panas
                                    </h2>
                                </div>
                                <p className="mt-1 text-xs text-[#1E242B]/60">
                                    Data spasial 7 hari terakhir dari sensor termal satelit di seluruh Indonesia
                                </p>
                            </div>

                            {/* Province Quick Filter */}
                            <div className="flex items-center gap-2 self-start lg:self-auto">
                                <span className="text-xs font-semibold text-[#1E242B]/70 shrink-0">
                                    Filter Wilayah:
                                </span>
                                <select
                                    value={selectedProvince}
                                    onChange={handleProvinceChange}
                                    className="min-h-[44px] text-xs font-semibold text-[#1E242B] bg-[#F6F5F2] border border-[#2B303A]/15 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#E05A2B] cursor-pointer"
                                    aria-label="Pilih wilayah pemantauan"
                                >
                                    <option value="">Seluruh Indonesia</option>
                                    {provinces.map((p) => (
                                        <option key={p.id} value={p.slug}>
                                            {p.name} ({p.hotspots_7d_count || 0})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-6">
                            <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F5F2] border border-black/5 flex flex-col justify-between">
                                <span className="text-xs font-medium text-[#1E242B]/70 mb-2">
                                    Total 7 Hari
                                </span>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl sm:text-4xl font-extrabold text-[#1E242B] font-display">
                                        {summary?.total_7d ?? 0}
                                    </span>
                                    <span className="text-xs text-[#1E242B]/50 font-medium">titik</span>
                                </div>
                            </div>

                            <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F5F2] border border-black/5 flex flex-col justify-between">
                                <span className="text-xs font-medium text-[#1E242B]/70 mb-2">
                                    24 Jam Terakhir
                                </span>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl sm:text-4xl font-extrabold text-[#E05A2B] font-display">
                                        {summary?.last_24h ?? 0}
                                    </span>
                                    <span className="text-xs text-[#E05A2B]/70 font-medium">titik</span>
                                </div>
                            </div>

                            <div className="p-4 sm:p-5 rounded-2xl bg-[#1B4332] text-white border border-black/5 flex flex-col justify-between">
                                <span className="text-xs font-medium text-white/70 mb-2">
                                    Wilayah Terpilih
                                </span>
                                <div>
                                    <span className="text-lg sm:text-xl font-bold font-display block truncate">
                                        {activeProvince ? activeProvince.name : 'Seluruh Indonesia'}
                                    </span>
                                    <span className="text-[11px] text-[#52B788] font-medium">
                                        {provinces.length > 0 ? `${provinces.length} Provinsi Terpantau` : 'Seluruh Provinsi Terpantau'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </section>
            </div>

            {/* 3. HOTSPOT MAP PREVIEW (Two Columns: Editorial Context + Interactive Leaflet) */}
            <section className="py-20 lg:py-28 bg-[#F6F5F2]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                        {/* Left Column: Heading & Data Context */}
                        <div className="lg:col-span-5 flex flex-col items-start">
                            <Badge variant="burnt" className="mb-3">
                                <Satellite className="w-3.5 h-3.5 mr-1" />
                                Telemetri Spasial Satelit
                            </Badge>

                            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#1E242B] font-display leading-tight">
                                Persebaran Titik Panas Terkini di Indonesia
                            </h2>

                            <p className="mt-4 text-sm sm:text-base text-[#1E242B]/75 leading-relaxed">
                                Peta ini memvisualisasikan deteksi anomali suhu permukaan bumi yang terekam oleh instrumen satelit polar NASA VIIRS (375m) dan MODIS (1km) saat melintas di atas hutan dan lahan seluruh Indonesia.
                            </p>

                            {/* Key Highlights */}
                            <div className="mt-6 space-y-3 w-full">
                                <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-black/5">
                                    <CheckCircle2 className="w-5 h-5 text-[#2A9D8F] shrink-0 mt-0.5" />
                                    <div className="text-xs text-[#1E242B]/80 leading-relaxed">
                                        <strong className="block text-[#1E242B] font-semibold">Sensor Resolusi 375 Meter:</strong>
                                        Mendeteksi api bawah tanah gambut bahkan sebelum asap tebal membubung.
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 p-3 rounded-xl bg-white border border-black/5">
                                    <Shield className="w-5 h-5 text-[#52B788] shrink-0 mt-0.5" />
                                    <div className="text-xs text-[#1E242B]/80 leading-relaxed">
                                        <strong className="block text-[#1E242B] font-semibold">Integrasi Resmi NASA FIRMS:</strong>
                                        Sinkronisasi telemetri berkala tanpa pengubahan nilai sensor.
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 flex flex-wrap gap-3">
                                <Button href="/peta-hotspot" variant="primary" size="md">
                                    <MapPin className="w-4 h-4" />
                                    <span>Buka Peta Interaktif Penuh</span>
                                </Button>
                            </div>
                        </div>

                        {/* Right Column: Leaflet Map Preview */}
                        <div className="lg:col-span-7">
                            <HotspotMapPreview
                                hotspots={mapHotspots}
                                stations={mapStations}
                                activeProvince={activeProvince}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. KUALITAS UDARA TERBARU & PERINGATAN DINI RESMI */}
            <section className="py-20 lg:py-24 bg-white border-t border-black/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                        {/* Left Column: Latest Air Quality */}
                        <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-stone-200 bg-[#F6F5F2] p-6 sm:p-8">
                            <div>
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1B4332]/10 text-[#1B4332] text-xs font-bold uppercase tracking-wider mb-4">
                                    <Wind className="w-3.5 h-3.5" />
                                    <span>Kualitas Udara Permukaan</span>
                                </div>

                                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E242B] font-display mb-2">
                                    Pemantauan Mutu Udara Terbaru
                                </h2>
                                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-6">
                                    Rekaman sensor PM2.5 dan Indeks Standar Pencemar Udara (ISPU) mengacu pada baku mutu Permen LHK 14/2020.
                                </p>

                                {latestAirQuality ? (
                                    <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-xs space-y-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <div className="text-sm font-bold text-[#1E242B]">
                                                    {latestAirQuality.station_name}
                                                </div>
                                                <div className="text-xs text-stone-600 mt-0.5">
                                                    {latestAirQuality.province_name}
                                                </div>
                                            </div>
                                            <span
                                                className="px-2.5 py-1 rounded-full text-xs font-bold shrink-0"
                                                style={{
                                                    backgroundColor: latestAirQuality.badge_bg || '#E7EFE7',
                                                    color: latestAirQuality.badge_text || '#1B4332',
                                                }}
                                            >
                                                {latestAirQuality.category}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-stone-100">
                                            <div className="p-3 rounded-xl bg-[#F8F9FA]">
                                                <span className="text-[11px] font-medium text-stone-600 block">
                                                    Konsentrasi Partikulat
                                                </span>
                                                <span className="text-lg font-extrabold text-[#1E242B] font-display">
                                                    {latestAirQuality.value !== null ? latestAirQuality.value : '-'}
                                                </span>{' '}
                                                <span className="text-xs text-stone-600">
                                                    {latestAirQuality.unit}
                                                </span>
                                            </div>

                                            <div className="p-3 rounded-xl bg-[#F8F9FA]">
                                                <span className="text-[11px] font-medium text-stone-600 block">
                                                    Skor ISPU
                                                </span>
                                                <span className="text-lg font-extrabold text-[#1B4332] font-display">
                                                    {latestAirQuality.ispu_value !== null ? latestAirQuality.ispu_value : '-'}
                                                </span>
                                                {latestAirQuality.critical_pollutant && (
                                                    <span className="text-[11px] text-stone-600 ml-1">
                                                        ({latestAirQuality.critical_pollutant})
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 text-xs text-stone-600">
                                            <Clock className="w-3.5 h-3.5 shrink-0" />
                                            <span>Diperbarui {latestAirQuality.measured_at}</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="rounded-2xl bg-white border border-dashed border-stone-300 p-6 text-center">
                                        <Wind className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                                        <p className="text-sm font-semibold text-[#1E242B]">
                                            Data Sensor Belum Tersedia
                                        </p>
                                        <p className="text-xs text-stone-600 mt-1">
                                            Belum ada rekaman kualitas udara terbaru untuk cakupan wilayah ini.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="mt-6">
                                <Button href="/kualitas-udara" variant="outline" size="md" className="min-h-[44px] w-full sm:w-auto">
                                    <Radio className="w-4 h-4" />
                                    <span>Pantau Kualitas Udara Lengkap</span>
                                </Button>
                            </div>
                        </div>

                        {/* Right Column: Announcements */}
                        <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-stone-200 bg-[#F6F5F2] p-6 sm:p-8">
                            <div>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                                    <div>
                                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E05A2B]/10 text-[#B8431B] text-xs font-bold uppercase tracking-wider mb-3">
                                            <Bell className="w-3.5 h-3.5" />
                                            <span>Peringatan Dini Resmi</span>
                                        </div>
                                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E242B] font-display">
                                            Pengumuman &amp; Status Siaga Terkini
                                        </h2>
                                    </div>
                                    <Link
                                        href="/pengumuman"
                                        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332] hover:text-[#B8431B] transition-colors shrink-0 cursor-pointer"
                                    >
                                        <span>Semua Pengumuman</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </div>

                                {announcements.length > 0 ? (
                                    <div className="space-y-3.5">
                                        {announcements.map((item) => (
                                            <Link
                                                key={item.id}
                                                href={`/pengumuman/${item.slug}`}
                                                className="block rounded-2xl bg-white border border-stone-200/90 p-5 hover:border-[#1B4332]/40 hover:shadow-md transition-all group cursor-pointer"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getAnnouncementBadgeClass(item.level)}`}>
                                                        {item.level_label || 'Informasi Resmi'}
                                                    </span>
                                                    <span className="text-xs text-stone-600">
                                                        {item.effective_date || formatTimestamp(item.published_at)}
                                                    </span>
                                                </div>
                                                <h3 className="text-base font-bold text-[#1E242B] font-display group-hover:text-[#1B4332] transition-colors mb-1.5">
                                                    {item.title}
                                                </h3>
                                                {item.summary && (
                                                    <p className="text-xs text-stone-600 leading-relaxed line-clamp-2 mb-2">
                                                        {item.summary}
                                                    </p>
                                                )}
                                                <div className="flex items-center justify-between text-xs font-semibold text-[#B8431B]">
                                                    <span>Sumber: {item.source_name || 'Sistem FireAware'}</span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <span>Baca Rincian</span>
                                                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                                    </span>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl bg-white border border-dashed border-stone-300 p-8 text-center">
                                        <Bell className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                                        <p className="text-sm font-semibold text-[#1E242B]">
                                            Belum Ada Peringatan Dini Aktif
                                        </p>
                                        <p className="text-xs text-stone-600 mt-1 max-w-md mx-auto">
                                            Saat ini belum terdapat pengumuman darurat atau rilis siaga baru dari instansi berwenang.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. PANDUAN KESELAMATAN & EDUKASI */}
            <section className="py-20 lg:py-24 bg-[#F6F5F2] border-t border-black/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-300/80 mb-10">
                        <div className="max-w-2xl">
                            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4332] mb-2">
                                Kesiapsiagaan Masyarakat
                            </p>
                            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#1E242B] font-display leading-tight">
                                Panduan Perlindungan Diri &amp; Konservasi
                            </h2>
                            <p className="mt-2.5 text-sm sm:text-base text-[#52525B] leading-relaxed">
                                Prosedur praktis menghadapi kabut asap, pelaporan titik api, dan perlindungan kelompok rentan di sekitar kawasan rawan karhutla.
                            </p>
                        </div>
                        <Button
                            href="/panduan"
                            variant="outline"
                            size="sm"
                            className="min-h-[44px] self-start md:self-auto shrink-0 border-stone-300 text-[#1E242B] hover:border-[#1B4332] hover:text-[#1B4332]"
                        >
                            <span>Lihat Semua Panduan</span>
                        </Button>
                    </div>

                    {publishedGuides.length > 0 ? (() => {
                        const [featuredGuide, ...otherGuides] = publishedGuides;
                        const hasSecondaryGuides = otherGuides.length > 0;

                        return (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                                <article
                                    className={`${hasSecondaryGuides ? 'lg:col-span-5' : 'lg:col-span-12'} relative rounded-2xl bg-[#1B4332] text-white p-7 sm:p-9 flex flex-col justify-between min-h-[340px] border border-[#143326] transition-shadow duration-200 hover:shadow-xl focus-within:ring-2 focus-within:ring-[#1B4332] focus-within:ring-offset-2 focus-within:ring-offset-[#F6F5F2] group`}
                                >
                                    <div>
                                        <div className="text-xs text-[#D8E8DF] pb-5 mb-6 border-b border-white/15">
                                            <span className="font-semibold uppercase tracking-wider">
                                                01 / {featuredGuide.category_label || 'Panduan Utama'}
                                            </span>
                                        </div>

                                        <h3 className="font-display font-bold text-xl sm:text-2xl leading-snug text-white mb-4">
                                            <Link
                                                href={`/panduan/${featuredGuide.slug}`}
                                                className="after:absolute after:inset-0 focus-visible:outline-none group-hover:underline decoration-white/60 underline-offset-4"
                                            >
                                                {featuredGuide.title}
                                            </Link>
                                        </h3>

                                        <p className="text-sm text-[#D8E8DF] leading-relaxed mb-8">
                                            {featuredGuide.summary}
                                        </p>
                                    </div>

                                    <div className="pt-5 border-t border-white/15 flex items-center justify-between text-sm font-semibold text-white">
                                        <span>Baca panduan utama</span>
                                        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                                    </div>
                                </article>

                                {hasSecondaryGuides && (
                                    <div className="lg:col-span-7 divide-y divide-stone-300/80 border-y border-stone-300/80">
                                        {otherGuides.map((guide, index) => (
                                            <article
                                                key={guide.id}
                                                className="relative py-6 first:pt-2 last:pb-2 sm:px-3 transition-colors duration-150 hover:bg-white/70 focus-within:bg-white/90 focus-within:ring-2 focus-within:ring-[#1B4332] rounded-lg group"
                                            >
                                                <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-5">
                                                    <span className="font-mono text-xs font-bold text-[#9A3412] tabular-nums shrink-0">
                                                        {String(index + 2).padStart(2, '0')}
                                                    </span>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-xs font-semibold text-[#1B4332] mb-1.5">
                                                            {guide.category_label || 'Panduan'}
                                                        </p>

                                                        <h3 className="font-display font-bold text-lg text-[#1E242B] leading-snug mb-1.5 group-hover:text-[#1B4332] transition-colors">
                                                            <Link
                                                                href={`/panduan/${guide.slug}`}
                                                                className="after:absolute after:inset-0 focus-visible:outline-none"
                                                            >
                                                                {guide.title}
                                                            </Link>
                                                        </h3>

                                                        <p className="text-sm text-[#52525B] leading-relaxed line-clamp-2">
                                                            {guide.summary}
                                                        </p>
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })() : (
                        <div className="rounded-2xl bg-white border border-dashed border-stone-300 p-8 sm:p-10 text-center">
                            <BookOpen className="w-10 h-10 text-stone-400 mx-auto mb-3" aria-hidden="true" />
                            <h3 className="text-base sm:text-lg font-bold text-[#1E242B] font-display mb-1">
                                Panduan Keselamatan Belum Dipublikasikan
                            </h3>
                            <p className="text-xs sm:text-sm text-stone-600 max-w-lg mx-auto mb-6">
                                Belum ada panduan keselamatan terbit di basis data. Jelajahi modul edukasi atau direktori kesiapsiagaan yang tersedia.
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Button href="/panduan" variant="primary" size="md" className="min-h-[44px]">
                                    <span>Buka Direktori Panduan</span>
                                </Button>
                                <Button href="/edukasi" variant="outline" size="md" className="min-h-[44px]">
                                    <span>Jelajahi Edukasi Karhutla</span>
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </section>

        </PublicLayout>
    );
}

