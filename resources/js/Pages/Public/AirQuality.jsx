import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, router } from '@inertiajs/react';
import { motion } from 'motion/react';
import {
    Wind,
    Activity,
    ShieldCheck,
    MapPin,
    RotateCcw,
    ChevronRight,
    ExternalLink,
    ShieldAlert,
    HeartPulse,
    Trees,
    Radio,
    Flame,
    Building2,
    SlidersHorizontal,
    HelpCircle,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import UnifiedIndonesiaMap from '@/Components/UnifiedIndonesiaMap';
import { cn } from '@/Lib/utils';
import ChartJS from 'chart.js/auto';

/**
 * Format Waktu Standar WITA (Asia/Makassar)
 */
function formatWitaDateTime(isoString) {
    if (!isoString) return '-';
    try {
        const d = new Date(isoString);
        if (Number.isNaN(d.getTime())) return '-';
        return d.toLocaleString('id-ID', {
            timeZone: 'Asia/Makassar',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }) + ' WITA';
    } catch {
        return '-';
    }
}

/**
 * Peta Warna & Kategori Kualitas Udara (Standar Resmi ISPU Indonesia)
 */
const ISPU_PALETTE = {
    Baik: {
        color: '#2A9D8F',
        bg: '#E6F4EA',
        border: '#A8DAB5',
        text: '#137333',
        badge: 'bg-[#E6F4EA] text-[#137333] border-[#A8DAB5]',
        pm25_range: '0 - 15.5 µg/m³',
        ispu_range: '0 - 50',
        simple_desc: 'Udara sangat bersih dan segar.',
        advice: 'Sangat aman untuk berolahraga dan berkegiatan di luar rumah bagi seluruh keluarga.',
        official_color: 'Hijau',
    },
    Sedang: {
        color: '#2563EB',
        bg: '#E8F0FE',
        border: '#AECBFA',
        text: '#1967D2',
        badge: 'bg-[#E8F0FE] text-[#1967D2] border-[#AECBFA]',
        pm25_range: '15.6 - 55.4 µg/m³',
        ispu_range: '51 - 100',
        simple_desc: 'Udara masih cukup bersih dan wajar.',
        advice: 'Aman untuk kebanyakan orang. Warga dengan asma atau alergi sebaiknya kurangi aktivitas berat di luar.',
        official_color: 'Biru',
    },
    'Tidak Sehat': {
        color: '#E05A2B',
        bg: '#FEF7E0',
        border: '#FDD663',
        text: '#B06000',
        badge: 'bg-[#FEF7E0] text-[#B06000] border-[#FDD663]',
        pm25_range: '55.5 - 150.4 µg/m³',
        ispu_range: '101 - 200',
        simple_desc: 'Udara mulai tercemar kabut asap.',
        advice: 'Pakai masker saat keluar rumah. Anak-anak, lansia, dan ibu hamil sebaiknya beraktivitas di dalam rumah.',
        official_color: 'Kuning',
    },
    'Sangat Tidak Sehat': {
        color: '#E63946',
        bg: '#FCE8E6',
        border: '#F5A8A2',
        text: '#C5221F',
        badge: 'bg-[#FCE8E6] text-[#C5221F] border-[#F5A8A2]',
        pm25_range: '150.5 - 250.4 µg/m³',
        ispu_range: '201 - 300',
        simple_desc: 'Udara sangat kotor dan berbahaya.',
        advice: 'Hindari aktivitas di luar rumah. Wajib kenakan masker khusus (N95/KN95) jika harus bepergian.',
        official_color: 'Merah',
    },
    Berbahaya: {
        color: '#1E242B',
        bg: '#F1F3F4',
        border: '#DADCE0',
        text: '#202124',
        badge: 'bg-[#F1F3F4] text-[#202124] border-[#DADCE0]',
        pm25_range: 'Lebih dari 250 µg/m³',
        ispu_range: '301 - 500',
        simple_desc: 'Tingkat pencemaran parah dan darurat.',
        advice: 'Bahaya bagi semua orang. Tutup semua jendela, nyalakan pembersih udara, dan segera cari bantuan medis jika sesak napas.',
        official_color: 'Hitam',
    },
};

/**
 * Komponen Pengukur Setengah Lingkaran (Gauge Minimalis)
 */
function SemiCircularGauge({ value }) {
    const numericValue = typeof value === 'number' && !Number.isNaN(value) ? value : null;
    const maxScale = 250.5;
    const clamped = numericValue !== null ? Math.min(Math.max(numericValue, 0), maxScale) : 0;
    const percentage = numericValue !== null ? clamped / maxScale : 0;

    const radius = 80;
    const arcLength = Math.PI * radius;
    const strokeDashoffset = arcLength * (1 - percentage);

    return (
        <div className="relative flex flex-col items-center justify-center select-none py-2">
            <svg
                viewBox="0 0 210 120"
                className="w-52 sm:w-60 h-auto overflow-visible"
                aria-label={numericValue !== null ? `Kadar debu PM2.5: ${numericValue} µg/m³` : 'Data Belum Tersedia'}
            >
                <defs>
                    <linearGradient id="gaugeGradientEasy" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#2A9D8F" />
                        <stop offset="25%" stopColor="#2563EB" />
                        <stop offset="60%" stopColor="#E05A2B" />
                        <stop offset="85%" stopColor="#E63946" />
                        <stop offset="100%" stopColor="#1E242B" />
                    </linearGradient>
                </defs>

                {/* Garis Latar Abu-abu */}
                <path
                    d="M 25 110 A 80 80 0 0 1 185 110"
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="12"
                    strokeLinecap="round"
                />

                {/* Garis Warna Aktif */}
                {numericValue !== null && (
                    <motion.path
                        d="M 25 110 A 80 80 0 0 1 185 110"
                        fill="none"
                        stroke="url(#gaugeGradientEasy)"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={arcLength}
                        initial={{ strokeDashoffset: arcLength }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                    />
                )}
            </svg>

            {/* Nilai Utama */}
            <div className="absolute top-12 sm:top-14 flex flex-col items-center text-center">
                <span className="text-4xl sm:text-5xl font-extrabold font-display tracking-tight text-[#1E242B]">
                    {numericValue !== null ? numericValue.toFixed(1) : '-'}
                </span>
                <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mt-1">
                    µg/m³ (Kadar Debu)
                </span>
            </div>

            {/* Label Skala Sederhana */}
            <div className="w-52 sm:w-60 flex justify-between px-1 text-[10px] font-medium text-[#9CA3AF] mt-2 font-mono">
                <span>0 (Bersih)</span>
                <span>55 (Sedang)</span>
                <span>150+ (Bahaya)</span>
            </div>
        </div>
    );
}

/**
 * Halaman Kualitas Udara (Bahasa Bersahabat, Mudah Dipahami, Desain Rapi & Modern)
 */
export default function AirQuality({
    provinces = [],
    activeProvince = null,
    stations = [],
    activeStation = null,
    latest = null,
    history = { available: false, points: [], message: null },
    historyStats = null,
    category = null,
    allCategories = [],
    regionalSummary = [],
    isConfigured = false,
    dataSourceName = 'OpenAQ',
    dataSourceUrl = 'https://openaq.org/',
    lastSyncedAt = null,
}) {
    const [selectedProvSlug, setSelectedProvSlug] = useState(activeProvince?.slug || '');
    const [selectedStationSlug, setSelectedStationSlug] = useState(activeStation?.slug || '');

    const chartRef = useRef(null);
    const chartInstanceRef = useRef(null);

    useEffect(() => {
        setSelectedProvSlug(activeProvince?.slug || '');
        setSelectedStationSlug(activeStation?.slug || '');
    }, [activeProvince, activeStation]);

    const handleProvinceChange = (e) => {
        const slug = e.target.value;
        setSelectedProvSlug(slug);
        setSelectedStationSlug('');
        router.get(
            '/kualitas-udara',
            slug ? { provinsi: slug } : {},
            { preserveState: true, preserveScroll: true }
        );
    };

    const handleStationChange = (e) => {
        const slug = e.target.value;
        setSelectedStationSlug(slug);
        const params = {};
        if (selectedProvSlug) params.provinsi = selectedProvSlug;
        if (slug) params.stasiun = slug;

        router.get('/kualitas-udara', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleResetFilter = () => {
        setSelectedProvSlug('');
        setSelectedStationSlug('');
        router.get('/kualitas-udara', {}, { preserveState: true, preserveScroll: true });
    };

    const handleSelectProvinceCard = (provSlug) => {
        setSelectedProvSlug(provSlug);
        setSelectedStationSlug('');
        router.get('/kualitas-udara', { provinsi: provSlug }, { preserveState: true, preserveScroll: true });
    };

    const handleSelectFromMap = (mapStation) => {
        if (!mapStation) return;
        const matched = stations.find(
            (s) =>
                s.slug === mapStation.slug ||
                s.name.toLowerCase().includes(mapStation.city?.toLowerCase() || '') ||
                mapStation.name.toLowerCase().includes(s.name.toLowerCase())
        );
        if (matched) {
            setSelectedStationSlug(matched.slug);
            if (matched.province?.slug) {
                setSelectedProvSlug(matched.province.slug);
            }
            router.get(
                '/kualitas-udara',
                { stasiun: matched.slug },
                { preserveState: true, preserveScroll: true }
            );
        }
    };

    // Render Grafik Tren
    useEffect(() => {
        if (!chartRef.current) return;

        if (chartInstanceRef.current) {
            chartInstanceRef.current.destroy();
            chartInstanceRef.current = null;
        }

        if (!history?.available || !Array.isArray(history.points) || history.points.length < 3) {
            return;
        }

        const ctx = chartRef.current.getContext('2d');
        if (!ctx) return;

        const gradient = ctx.createLinearGradient(0, 0, 0, 240);
        gradient.addColorStop(0, 'rgba(224, 90, 43, 0.18)');
        gradient.addColorStop(1, 'rgba(224, 90, 43, 0.0)');

        const labels = history.points.map((pt) => {
            if (!pt.t) return '-';
            try {
                const d = new Date(pt.t);
                return d.toLocaleDateString('id-ID', {
                    timeZone: 'Asia/Makassar',
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                });
            } catch {
                return '-';
            }
        });

        const dataValues = history.points.map((pt) => Number(pt.v) || 0);

        const newChart = new ChartJS(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Kadar Debu PM2.5 (µg/m³)',
                        data: dataValues,
                        borderColor: '#E05A2B',
                        backgroundColor: gradient,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.3,
                        pointBackgroundColor: '#FFFFFF',
                        pointBorderColor: '#E05A2B',
                        pointBorderWidth: 2,
                        pointRadius: 3.5,
                        pointHoverRadius: 5,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 600 },
                interaction: { intersect: false, mode: 'index' },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1E242B',
                        titleColor: '#FFFFFF',
                        bodyColor: '#D1D5DB',
                        padding: 10,
                        cornerRadius: 8,
                        titleFont: { size: 11, weight: 'bold' },
                        bodyFont: { size: 11 },
                        displayColors: false,
                        callbacks: {
                            title: (items) => `${items[0].label} WITA`,
                            label: (item) => `Kadar Debu: ${Number(item.raw).toFixed(1)} µg/m³`,
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: '#9CA3AF',
                            font: { size: 10 },
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: 6,
                        },
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: '#F3F4F6' },
                        ticks: {
                            color: '#9CA3AF',
                            font: { size: 10 },
                            callback: (v) => `${v}`,
                        },
                    },
                },
            },
        });

        chartInstanceRef.current = newChart;

        return () => {
            if (chartInstanceRef.current) {
                chartInstanceRef.current.destroy();
                chartInstanceRef.current = null;
            }
        };
    }, [history]);

    const activePalette = useMemo(() => {
        if (!category?.label) return null;
        return ISPU_PALETTE[category.label] || null;
    }, [category]);

    return (
        <PublicLayout title="Kualitas Udara Indonesia — FireAware">
            <div className="bg-[#F8F9FA] text-[#1E242B] min-h-screen pt-24 sm:pt-28 pb-20">
                {/* 1. HEADER HALAMAN: JELAS & MUDAH DIPAHAMI */}
                <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <nav className="flex items-center gap-1.5 text-xs text-[#6B7280] mb-3 font-medium" aria-label="Breadcrumb">
                        <Link href="/" className="hover:text-[#1E242B] transition-colors">
                            Beranda
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        <span className="text-[#1E242B] font-semibold" aria-current="page">Kualitas Udara</span>
                    </nav>

                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E5E7EB]">
                        <div className="max-w-3xl">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#E05A2B] block mb-2">
                                Informasi Asap &amp; Kebersihan Udara
                            </span>
                            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-[#1E242B]">
                                Kualitas Udara Indonesia
                            </h1>
                            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
                                Cek seberapa bersih udara di sekitar Anda dan ketahui apakah ada bahaya kabut asap. Data diambil langsung dari sensor resmi BMKG, KLHK, Kedubes AS, dan stasiun komunitas di seluruh Indonesia.
                            </p>
                        </div>

                        {/* Baris Keterangan Sederhana Tanpa Simbol Bullet */}
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6B7280] shrink-0">
                            <div>
                                Wilayah Pantauan: <span className="font-semibold text-[#1E242B]">Seluruh Indonesia</span>
                            </div>
                            <div>
                                Acuan Standar: <span className="font-semibold text-[#1E242B]">Resmi Pemerintah (ISPU)</span>
                            </div>
                            <div>
                                Status Sensor:{' '}
                                <span className={cn('font-semibold', isConfigured ? 'text-[#1B4332]' : 'text-[#D97706]')}>
                                    {isConfigured ? 'Terhubung' : 'Terbatas'}
                                </span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* 2. PILIH WILAYAH & STASIUN */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8" aria-label="Pilih Wilayah">
                    <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-[#E5E7EB] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#1E242B]">
                            <SlidersHorizontal className="w-4 h-4 text-[#E05A2B]" />
                            <span>Pilih Lokasi yang Ingin Dilihat</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex-1 sm:w-52">
                                <label htmlFor="aq-province" className="sr-only">Provinsi</label>
                                <select
                                    id="aq-province"
                                    value={selectedProvSlug}
                                    onChange={handleProvinceChange}
                                    className="w-full text-xs font-medium px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-[#1E242B] focus:border-[#1E242B] focus:ring-1 focus:ring-[#1E242B] outline-none transition-colors cursor-pointer"
                                >
                                    <option value="">Semua Provinsi di Indonesia</option>
                                    {provinces.map((p) => (
                                        <option key={p.id} value={p.slug}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex-1 sm:w-60">
                                <label htmlFor="aq-station" className="sr-only">Stasiun Pemantau</label>
                                <select
                                    id="aq-station"
                                    value={selectedStationSlug}
                                    onChange={handleStationChange}
                                    disabled={stations.length === 0}
                                    className="w-full text-xs font-medium px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-[#1E242B] focus:border-[#1E242B] focus:ring-1 focus:ring-[#1E242B] outline-none transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                                >
                                    {stations.length > 0 ? (
                                        stations.map((s) => (
                                            <option key={s.id} value={s.slug}>
                                                {s.name} ({s.province?.name || 'Indonesia'})
                                            </option>
                                        ))
                                    ) : (
                                        <option value="">Belum ada stasiun aktif</option>
                                    )}
                                </select>
                            </div>

                            {(selectedProvSlug || selectedStationSlug) && (
                                <button
                                    type="button"
                                    onClick={handleResetFilter}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#1E242B] bg-[#F3F4F6] hover:bg-[#E5E7EB] transition-colors cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Kembalikan Semua</span>
                                </button>
                            )}
                        </div>
                    </div>
                </section>

                {/* 2. PETA INTERAKTIF & LAPISAN DATA KUALITAS UDARA INDONESIA (IQAIR-STYLE) */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-label="Peta Interaktif Kualitas Udara Indonesia">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
                        <div>
                            <span className="text-xs font-bold text-[#E05A2B] uppercase tracking-wider block mb-1">
                                Peta Pemantauan Langsung (Live Map)
                            </span>
                            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                                Peta Kualitas Udara &amp; Arah Angin Indonesia
                            </h2>
                            <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-3xl leading-relaxed">
                                Pantau sebaran kabut asap, arah aliran angin secara langsung, dan stasiun sensor kualitas udara gabungan resmi pemerintah (BMKG, KLHK), Kedutaan Besar AS, serta komunitas AirVisual di seluruh wilayah Indonesia.
                            </p>
                        </div>
                    </div>

                    <UnifiedIndonesiaMap
                        onSelectStation={handleSelectFromMap}
                        defaultActiveLayers={{
                            aqi: true,
                            fires: true,
                            wind: true,
                            heatmap: true,
                            shelters: false,
                            indoor: false,
                        }}
                        heightClass="h-[580px] sm:h-[660px] lg:h-[720px]"
                    />
                </section>

                {/* 3. HASIL PENGUKURAN UTAMA & GRAFIK MINGGUAN */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-label="Hasil Pemantauan Udara">
                    <div className="bg-white rounded-lg border border-[#E5E7EB] overflow-hidden">
                        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
                            {/* Sisi Kiri: Nilai Udara Saat Ini & Saran Tindakan (7 Kolom) */}
                            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                                <div>
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 pb-6 border-b border-[#F3F4F6]">
                                        <div>
                                            <span className="text-[11px] font-bold text-[#E05A2B] uppercase tracking-wider block mb-1">
                                                Lokasi Pemantauan
                                            </span>
                                            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                                                {activeStation ? activeStation.name : 'Wilayah Indonesia'}
                                            </h2>
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7280] mt-1.5">
                                                <span className="flex items-center gap-1">
                                                    <MapPin className="w-3.5 h-3.5 text-[#E05A2B]" />
                                                    <span>{activeStation?.province?.name || 'Indonesia'}</span>
                                                </span>
                                                <span>Sumber Data: {dataSourceName}</span>
                                                <span className="text-[#1B4332] font-medium">
                                                    Rata-rata 1 Jam Terakhir
                                                </span>
                                            </div>
                                        </div>

                                        {latest && category ? (
                                            <div className="flex flex-col sm:items-end gap-1">
                                                <span className={cn(
                                                    'px-3 py-1 rounded text-xs font-bold border self-start sm:self-auto',
                                                    activePalette?.badge || 'bg-black/5 text-[#1E242B]'
                                                )}>
                                                    Kondisi: {category.label}
                                                </span>
                                                <span className="text-[10px] text-[#6B7280]">
                                                    Standar Resmi Indonesia
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="px-3 py-1 rounded text-xs font-semibold bg-[#F3F4F6] text-[#6B7280] self-start sm:self-auto">
                                                Data Belum Ada
                                            </span>
                                        )}
                                    </div>

                                    {/* Indikator Setengah Lingkaran */}
                                    {latest ? (
                                        <div className="my-4 flex flex-col items-center">
                                            <SemiCircularGauge value={Number(latest.value)} />
                                            <div className="mt-4 text-center max-w-md">
                                                <div className="text-xs font-semibold text-[#1E242B] mb-1">
                                                    Status Udara:{' '}
                                                    <strong style={{ color: activePalette?.color || '#E05A2B' }}>
                                                        {category?.label}
                                                    </strong>
                                                </div>
                                                <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                                                    {activePalette?.advice || category?.advice || 'Pantau terus kondisi udara di sekitar Anda.'}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="my-8 py-10 px-4 text-center flex flex-col items-center justify-center bg-[#F8F9FA] rounded-lg">
                                            <Wind className="w-8 h-8 text-[#9CA3AF] mb-2" />
                                            <h3 className="text-sm font-bold text-[#1E242B] mb-1">
                                                Menunggu Data dari Stasiun
                                            </h3>
                                            <p className="text-xs text-[#6B7280] max-w-sm leading-relaxed mb-3">
                                                Stasiun ini sedang mempersiapkan data pembacaan udara terbaru.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={handleResetFilter}
                                                className="text-xs font-semibold text-[#E05A2B] hover:underline"
                                            >
                                                Tampilkan Seluruh Kalimantan &rarr;
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* 4 Angka Penting yang Mudah Dipahami */}
                                <div className="mt-6 pt-5 border-t border-[#E5E7EB] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                                    <div>
                                        <span className="text-[10px] text-[#6B7280] font-medium uppercase block">Kadar Debu (PM2.5)</span>
                                        <span className="font-bold text-[#1E242B] text-sm mt-0.5 block">
                                            {latest ? `${Number(latest.value).toFixed(1)} µg/m³` : '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-[#6B7280] font-medium uppercase block">Skor ISPU</span>
                                        <span className="font-bold text-[#1E242B] text-sm mt-0.5 block">
                                            {latest?.aqi_value != null ? latest.aqi_value : '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-[#6B7280] font-medium uppercase block">Waktu Pembaruan</span>
                                        <span className="font-bold text-[#1E242B] text-sm mt-0.5 block truncate">
                                            {latest?.measured_at ? formatWitaDateTime(latest.measured_at) : '-'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-[#6B7280] font-medium uppercase block">Standar Penilaian</span>
                                        <span className="font-bold text-[#1B4332] text-sm mt-0.5 block">
                                            Resmi Pemerintah
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Sisi Kanan: Grafik 7 Hari & Keterangan Sensor (5 Kolom) */}
                            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <Activity className="w-4 h-4 text-[#E05A2B]" />
                                            <h3 className="text-sm font-bold text-[#1E242B]">
                                                Tren Kualitas Udara 7 Hari Terakhir
                                            </h3>
                                        </div>
                                        {historyStats && (
                                            <span className="text-[11px] font-mono font-medium text-[#6B7280]">
                                                Rata-rata: <strong className="text-[#1E242B]">{historyStats.avg.toFixed(1)}</strong> µg/m³
                                            </span>
                                        )}
                                    </div>

                                    {history?.available && history.points?.length >= 3 ? (
                                        <div className="h-48 w-full relative">
                                            <canvas ref={chartRef} id="aqTrendChart" />
                                        </div>
                                    ) : (
                                        <div className="h-48 flex flex-col items-center justify-center p-4 text-center bg-[#F8F9FA] rounded-lg text-xs text-[#6B7280]">
                                            <Activity className="w-6 h-6 text-[#9CA3AF] mb-1.5" />
                                            <span>Sedang mengumpulkan data grafik mingguan</span>
                                        </div>
                                    )}
                                </div>

                                {/* Penjelasan Sumber Data Sederhana */}
                                <div className="pt-5 border-t border-[#E5E7EB]">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Radio className="w-4 h-4 text-[#1B4332]" />
                                        <h3 className="text-xs font-bold text-[#1E242B] uppercase tracking-wider">
                                            Tentang Data Udara Ini
                                        </h3>
                                    </div>

                                    <div className="space-y-2 text-xs divide-y divide-[#F3F4F6]">
                                        <div className="flex items-center justify-between pb-1.5">
                                            <span className="text-[#6B7280]">Penyedia Jaringan Sensor</span>
                                            <a
                                                href={dataSourceUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-[#E05A2B] hover:underline inline-flex items-center gap-1"
                                            >
                                                <span>{dataSourceName} Community</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </div>
                                        <div className="flex items-center justify-between py-1.5">
                                            <span className="text-[#6B7280]">Koneksi Server</span>
                                            <span className={cn('font-semibold', isConfigured ? 'text-[#1B4332]' : 'text-[#D97706]')}>
                                                {isConfigured ? 'Tersambung Normal' : 'Dalam Penyesuaian'}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between pt-1.5">
                                            <span className="text-[#6B7280]">Pembaruan Terakhir</span>
                                            <span className="font-medium text-[#1E242B]">
                                                {lastSyncedAt ? formatWitaDateTime(lastSyncedAt) : '-'}
                                            </span>
                                        </div>
                                    </div>

                                    <p className="mt-3 text-[11px] text-[#6B7280] leading-relaxed">
                                        Data diperbarui secara berkala dari stasiun lapangan untuk memberikan peringatan dini jika kabut asap meningkat di wilayah Anda.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. PERBANDINGAN KONDISI UDARA 5 PROVINSI */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-label="Kualitas Udara 5 Provinsi">
                    <div className="mb-4">
                        <span className="text-xs font-bold text-[#E05A2B] uppercase tracking-wider block mb-1">
                            Perbandingan Wilayah
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                            Kondisi Udara di 5 Provinsi Kalimantan
                        </h2>
                    </div>

                    <div className="bg-white rounded-lg border border-[#E5E7EB] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
                        {regionalSummary.map((item) => {
                            const isSelected = selectedProvSlug === item.province_slug;
                            const palette = item.category ? ISPU_PALETTE[item.category] : null;

                            return (
                                <button
                                    key={item.province_id}
                                    type="button"
                                    onClick={() => handleSelectProvinceCard(item.province_slug)}
                                    className={cn(
                                        'p-4 text-left transition-colors cursor-pointer flex flex-col justify-between group',
                                        isSelected ? 'bg-[#F9FAFB] border-b-2 border-b-[#E05A2B]' : 'hover:bg-[#F9FAFB]'
                                    )}
                                >
                                    <div>
                                        <div className="flex items-center justify-between text-xs text-[#6B7280] mb-1">
                                            <span className="font-semibold">{item.province_code || 'BORNEO'}</span>
                                            <span className="text-[10px]">{item.has_data ? 'Aktif' : 'Belum ada'}</span>
                                        </div>
                                        <h3 className="text-sm font-bold text-[#1E242B] group-hover:text-[#E05A2B] transition-colors mb-2">
                                            {item.province_name}
                                        </h3>

                                        {item.has_data && item.pm25 !== null ? (
                                            <div>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-2xl font-extrabold font-display text-[#1E242B]">
                                                        {item.pm25.toFixed(1)}
                                                    </span>
                                                    <span className="text-[10px] text-[#6B7280]">µg/m³</span>
                                                </div>
                                                <span className={cn(
                                                    'inline-block px-2 py-0.5 rounded text-[10px] font-bold mt-1 border',
                                                    palette?.badge || 'bg-[#F3F4F6] text-[#1E242B]'
                                                )}>
                                                    {item.category}
                                                </span>
                                            </div>
                                        ) : (
                                            <div className="py-2 text-[11px] text-[#9CA3AF]">
                                                {item.has_station ? 'Stasiun offline' : 'Belum ada stasiun'}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-3 pt-2 border-t border-[#F3F4F6] flex items-center justify-between text-[11px] text-[#6B7280]">
                                        <span className="truncate max-w-[120px]">
                                            {item.station_name || 'Tidak ada sensor'}
                                        </span>
                                        <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF] group-hover:text-[#E05A2B] transition-colors" />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* 5. ARTI WARNA KUALITAS UDARA (STANDAR ISPU) */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-label="Arti Warna Kualitas Udara">
                    <div className="bg-white p-6 sm:p-8 rounded-lg border border-[#E5E7EB]">
                        <div className="max-w-3xl mb-6">
                            <span className="text-xs font-bold text-[#2A9D8F] uppercase tracking-wider block mb-1">
                                Panduan Kategori
                            </span>
                            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E242B] mb-2">
                                Arti Warna dan Tingkatan Kualitas Udara (ISPU)
                            </h2>
                            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                                Pemerintah membagi kebersihan udara ke dalam 5 tingkatan warna agar masyarakat mudah mengenali kapan udara aman dan kapan harus waspada:
                            </p>
                        </div>

                        {/* Garis Warna Berurutan */}
                        <div className="w-full h-2.5 rounded-full overflow-hidden flex mb-6">
                            <div className="flex-1 bg-[#2A9D8F]" title="Hijau: Baik" />
                            <div className="flex-1 bg-[#2563EB]" title="Biru: Sedang" />
                            <div className="flex-1 bg-[#E05A2B]" title="Kuning: Tidak Sehat" />
                            <div className="flex-1 bg-[#E63946]" title="Sangat Tidak Sehat" />
                            <div className="flex-1 bg-[#1E242B]" title="Hitam: Berbahaya" />
                        </div>

                        {/* Daftar 5 Kategori Rapi */}
                        <div className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
                            {allCategories.map((cat) => {
                                const palette = ISPU_PALETTE[cat.label] || { color: '#E05A2B', bg: '#f8f9fa' };
                                const isCurrent = category?.label === cat.label;

                                return (
                                    <div
                                        key={cat.key}
                                        className={cn(
                                            'py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors',
                                            isCurrent && 'bg-[#F9FAFB] px-3 rounded-lg'
                                        )}
                                    >
                                        <div className="md:w-1/4">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span
                                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                                    style={{ backgroundColor: palette.color }}
                                                />
                                                <h3 className="text-sm font-bold text-[#1E242B]">
                                                    {cat.label}
                                                </h3>
                                            </div>
                                            <span className="text-xs text-[#6B7280]">
                                                Warna resmi: {palette.official_color || cat.official_color || 'Standar'}
                                            </span>
                                        </div>

                                        <div className="md:w-1/4 text-xs">
                                            <div className="font-mono font-bold text-[#1E242B]">
                                                {cat.pm25_range}
                                            </div>
                                            <span className="text-[#6B7280]">
                                                Skor ISPU: {cat.ispu_range}
                                            </span>
                                        </div>

                                        <div className="md:w-2/4 text-xs text-[#4B5563] leading-relaxed">
                                            <span className="font-semibold text-[#1E242B] block mb-0.5">
                                                {palette.simple_desc || cat.simple_desc}
                                            </span>
                                            <span>{palette.advice || cat.advice}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Penjelasan Istilah yang Sering Ditemui */}
                        <div className="mt-6 p-4 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-xs text-[#4B5563] leading-relaxed">
                            <div className="flex items-center gap-1.5 text-[#1E242B] font-bold mb-2">
                                <HelpCircle className="w-4 h-4 text-[#E05A2B]" />
                                <span>Istilah Penting yang Perlu Diketahui</span>
                            </div>
                            <div className="space-y-2">
                                <p>
                                    <strong>PM2.5 (Debu Halus):</strong> Debu berukuran sangat kecil (sepertiga puluh helai rambut manusia) yang dihasilkan dari kebakaran hutan. Karena sangat halus, debu ini bisa masuk langsung ke saluran pernapasan dan paru-paru.
                                </p>
                                <p>
                                    <strong>ISPU (Indeks Standar Pencemar Udara):</strong> Angka skor resmi pemerintah Indonesia (skala 0 sampai 500) untuk memudahkan masyarakat mengetahui tingkat kebersihan udara secara cepat.
                                </p>
                                <p>
                                    <strong>AQI (Air Quality Index):</strong> Standar internasional yang sering muncul di aplikasi cuaca HP. Tujuannya sama dengan ISPU, hanya rumus perhitungannya yang sedikit berbeda.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 6. TIPS MELINDUNGI DIRI DARI KABUT ASAP */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-label="Tips Perlindungan Diri">
                    <div className="mb-4">
                        <span className="text-xs font-bold text-[#E05A2B] uppercase tracking-wider block mb-1">
                            Langkah Keselamatan
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E242B]">
                            Cara Melindungi Diri &amp; Keluarga dari Asap
                        </h2>
                    </div>

                    <div className="bg-white rounded-lg border border-[#E5E7EB] divide-y md:divide-y-0 md:divide-x divide-[#E5E7EB] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 overflow-hidden">
                        {/* 1. Masker */}
                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <ShieldAlert className="w-5 h-5 text-[#E05A2B] mb-3" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Gunakan Masker Khusus (N95/KN95)
                                </h3>
                                <p className="text-xs text-[#4B5563] leading-relaxed">
                                    Masker kain biasa tidak bisa menyaring debu halus PM2.5. Gunakan masker respirator seperti N95, KN95, atau KF94 saat harus keluar ruangan.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#F3F4F6] text-xs font-semibold text-[#E05A2B]">
                                Masker kain tidak menyaring debu asap
                            </div>
                        </div>

                        {/* 2. Lindungi Anak & Lansia */}
                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <HeartPulse className="w-5 h-5 text-[#1B4332] mb-3" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Jaga Anak, Lansia, dan Ibu Hamil
                                </h3>
                                <p className="text-xs text-[#4B5563] leading-relaxed">
                                    Kelompok ini paling rentan mengalami sesak napas. Kurangi bermain atau beraktivitas di luar rumah saat udara sedang tidak sehat.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#F3F4F6] text-xs font-semibold text-[#1B4332]">
                                Siapkan obat pelega napas di rumah
                            </div>
                        </div>

                        {/* 3. Ruangan Bersih */}
                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <Building2 className="w-5 h-5 text-[#2A9D8F] mb-3" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Tutup Rapat Pintu dan Jendela
                                </h3>
                                <p className="text-xs text-[#4B5563] leading-relaxed">
                                    Saat asap pekat bertiup, tutup semua ventilasi rumah. Bersihkan lantai dengan pel basah agar debu asap yang masuk tidak berterbangan lagi.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#F3F4F6] text-xs font-semibold text-[#2A9D8F]">
                                Gunakan pembersih udara jika ada
                            </div>
                        </div>

                        {/* 4. Minum Air & Periksa */}
                        <div className="p-6 flex flex-col justify-between">
                            <div>
                                <Radio className="w-5 h-5 text-[#D97706] mb-3" />
                                <h3 className="text-sm font-bold text-[#1E242B] mb-2">
                                    Banyak Minum Air &amp; Cek Petugas
                                </h3>
                                <p className="text-xs text-[#4B5563] leading-relaxed">
                                    Minum air putih yang cukup agar tenggorokan tidak kering. Segera datangi puskesmas terdekat jika Anda atau keluarga merasa sesak napas.
                                </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#F3F4F6] text-xs font-semibold text-[#D97706]">
                                Segera berobat bila sesak napas akut
                            </div>
                        </div>
                    </div>
                </section>

                {/* 7. KENAPA ASAP GAMBUT BERBAHAYA */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12" aria-label="Edukasi Asap Gambut">
                    <div className="bg-white rounded-lg border border-[#E5E7EB] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#1E242B]">
                            <img
                                src="/images/smoke-haze.jpg"
                                alt="Kabut asap kebakaran lahan gambut di Kalimantan"
                                className="w-full h-full object-cover"
                                loading="lazy"
                            />
                        </div>

                        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                            <span className="text-xs font-bold text-[#E05A2B] uppercase tracking-wider block mb-1">
                                Edukasi Lingkungan
                            </span>
                            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#1E242B] mb-3">
                                Mengapa Asap Kebakaran Gambut Lebih Berbahaya?
                            </h2>

                            <div className="space-y-3 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                                <p>
                                    Berbeda dengan kayu biasa, lahan gambut terbakar di bawah tanah tanpa nyala api besar. Api membara perlahan seperti arang yang tertimbun.
                                </p>
                                <p>
                                    Karena kekurangan udara di bawah tanah, kebakaran ini menghasilkan asap yang sangat pekat dan dipenuhi debu halus <strong>PM2.5</strong>. Asap ini sangat ringan sehingga bisa terbawa angin hingga ratusan kilometer melintasi berbagai kota di Kalimantan.
                                </p>
                            </div>

                            <div className="mt-5 pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center gap-6 text-xs text-[#6B7280]">
                                <span className="flex items-center gap-1.5 font-semibold text-[#1B4332]">
                                    <Trees className="w-4 h-4 text-[#1B4332]" />
                                    <span>Konservasi Hutan Gambut</span>
                                </span>
                                <span className="flex items-center gap-1.5 font-semibold text-[#E05A2B]">
                                    <Flame className="w-4 h-4 text-[#E05A2B]" />
                                    <span>Pencegahan Api Bawah Tanah</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 8. CATATAN KEJUJURAN DATA */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Tentang Data Kami">
                    <div className="p-6 rounded-lg bg-[#1E242B] text-white text-xs sm:text-sm leading-relaxed">
                        <div className="flex items-center gap-2 mb-2 text-white font-bold text-sm">
                            <ShieldCheck className="w-4 h-4 text-[#2A9D8F]" />
                            <span>Kejujuran dan Sumber Data FireAware</span>
                        </div>
                        <p className="mb-2 text-[#D1D5DB] leading-relaxed">
                            Data kebersihan udara di halaman ini dihimpun langsung dari sensor publik <strong>{dataSourceName}</strong> dan dinilai berdasarkan standar resmi <strong>Indeks Standar Pencemar Udara (ISPU)</strong> dari Kementerian Lingkungan Hidup dan Kehutanan (KLHK).
                        </p>
                        <p className="text-[#9CA3AF] text-xs leading-relaxed">
                            Kebersihan udara di darat dipengaruhi oleh angin dan cuaca. Jumlah titik api satelit belum tentu sama persis dengan kadar asap di darat. FireAware menampilkan data apa adanya dari sensor yang aktif di lapangan tanpa angka rekaan, agar masyarakat mendapat informasi yang dapat dipercaya.
                        </p>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
