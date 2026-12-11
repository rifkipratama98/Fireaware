import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    ChevronRight,
    Compass,
    ExternalLink,
    Eye,
    Flame,
    Globe2,
    Layers,
    MapPin,
    PhoneCall,
    Radio,
    Satellite,
    ShieldAlert,
    ShieldCheck,
    Wind,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { ImageWithFallback } from '@/Components/ImageWithFallback';
import { formatIndonesiaDateTime } from '@/Lib/ispu';

const PRIORITY_PROVINCE_CONTEXT = {
    'kalimantan-barat': {
        highlight: 'Bentang kubah gambut pesisir yang luas dan koridor perbatasan darat dengan ekosistem rawa gambut signifikan di sisi barat Borneo.',
        characteristics: 'Kawasan rawan kebakaran lahan di dataran rendah gambut dan pesisir saat musim kemarau.',
    },
    'kalimantan-tengah': {
        highlight: 'Salah satu pusat kubah gambut terdalam di Indonesia (hingga > 7 meter), bentang hidrologis Sungai Kahayan, dan zona prioritas restorasi sekat kanal BRGM.',
        characteristics: 'Rentan terhadap kebakaran bawah tanah (ground fire) dan kabut asap pekat berkepanjangan saat kemarau panjang.',
    },
    'kalimantan-selatan': {
        highlight: 'Dataran aluvial rawa pasang surut, zona penyangga kawasan bandara, serta koridor transportasi padat penduduk.',
        characteristics: 'Kerentanan kabut asap permukaan yang dapat menurunkan jarak pandang serta kualitas udara harian.',
    },
    'kalimantan-timur': {
        highlight: 'Bentang kanopi hutan hujan tropis, perbukitan karst, DAS Mahakam, dan wilayah penyangga Ibu Kota Nusantara.',
        characteristics: 'Potensi kebakaran semak belukar kering dan area terbuka di sekitar kawasan konsesi dan permukiman.',
    },
    'kalimantan-utara': {
        highlight: 'Kanopi hutan primer dataran tinggi, kawasan konservasi Kayan Mentarang, dan koridor perbatasan utara.',
        characteristics: 'Tutupan hutan lebat yang penting dijaga kelembapannya dari risiko pembukaan lahan kering.',
    },
    riau: {
        highlight: 'Koridor utama ekosistem gambut Sumatera bagian tengah dengan kawasan pulau-pulau pesisir dan lahan rawa.',
        characteristics: 'Memiliki sejarah kerentanan tinggi terhadap karhutla musiman di lahan gambut terdrainase.',
    },
    jambi: {
        highlight: 'Cekungan lahan gambut di bagian timur serta taman nasional hutan dataran rendah.',
        characteristics: 'Rawan bara api gambut bawah permukaan saat muka air tanah turun melewati batas aman.',
    },
    'sumatera-selatan': {
        highlight: 'Hamparan rawa gambut pasang surut di bagian timur dengan peran vital pengendalian asap lintas provinsi.',
        characteristics: 'Prioritas nasional pembasahan gambut dan pemantauan sebaran asap saat angin muson tenggara.',
    },
};

const SOURCE_DETAILS = {
    nasa_firms: {
        title: 'NASA FIRMS',
        subtitle: 'Deteksi Anomali Termal Satelit Global',
        description: 'Data titik panas diproses dari sensor VIIRS (resolusi 375 m pada satelit Suomi-NPP dan NOAA-20) serta sensor MODIS (1 km pada satelit Terra & Aqua).',
        bullets: [
            'Koordinat lintang dan bujur WGS84 wilayah Indonesia',
            'Tingkat kepercayaan deteksi dan daya radiasi termal (FRP)',
        ],
        linkLabel: 'Portal Resmi NASA FIRMS',
        linkUrl: 'https://firms.modaps.eosdis.nasa.gov/',
        icon: Satellite,
    },
    air_quality: {
        title: 'ISPU Net KLHK',
        subtitle: 'Pengukuran Stasiun Resmi & Baku Mutu Udara',
        description: 'Data stasiun darat Kementerian Lingkungan Hidup / KLHK mengacu pada Permen LHK No. 14 Tahun 2020 untuk 5 kategori resmi ISPU nasional.',
        bullets: [
            'Konsentrasi PM2.5 dan parameter kritis stasiun permukaan',
            'Konversi baku mutu 5 kategori ISPU resmi nasional',
        ],
        linkLabel: 'Portal SIPONGI & KLHK',
        linkUrl: 'https://sipongi.menlhk.go.id/',
        icon: ShieldCheck,
    },
    bmkg_karhutla: {
        title: 'BMKG Indonesia',
        subtitle: 'Informasi Cuaca & Peringatan Dini Karhutla',
        description: 'Rujukan buletin cuaca ekstrem, tingkat kemudahan terbakar, dan informasi kewaspadaan kebencanaan yang diteruskan bersama rilis BPBD.',
        bullets: [
            'Peringatan dini potensi cuaca kering dan kemudahan terbakar',
            'Sinergi informasi siaga daerah lintas provinsi',
        ],
        linkLabel: 'Portal BMKG Indonesia',
        linkUrl: 'https://www.bmkg.go.id/',
        icon: Wind,
    },
};

const STATUS_STYLE_MAP = {
    synced: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
    running: 'bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]',
    pending: 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]',
    issue: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    unconfigured: 'bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]',
};

export default function About({
    provinces = [],
    dataSources = [],
    platformStats = null,
}) {
    const [selectedSlug, setSelectedSlug] = useState(provinces[0]?.slug || '');

    useEffect(() => {
        if (provinces.length > 0 && !provinces.some((p) => p.slug === selectedSlug)) {
            setSelectedSlug(provinces[0].slug);
        }
    }, [provinces, selectedSlug]);

    const selectedProvince =
        provinces.find((p) => p.slug === selectedSlug) || provinces[0] || null;

    const provinceContext = selectedProvince
        ? PRIORITY_PROVINCE_CONTEXT[selectedProvince.slug]
        : null;

    const formattedCoords =
        selectedProvince?.center_lat != null && selectedProvince?.center_lng != null
            ? `${Number(selectedProvince.center_lat).toFixed(2)}, ${Number(selectedProvince.center_lng).toFixed(2)}`
            : '-';

    const totalProvinces = platformStats?.provinces_count ?? provinces.length;
    const activeStationsCount = platformStats?.active_stations_count;
    const totalLearningCount =
        platformStats != null
            ? (platformStats.published_articles_count ?? 0) + (platformStats.published_guides_count ?? 0)
            : null;

    const workflowSteps = [
        {
            num: '01',
            title: 'Pengambilan Data Sumber',
            desc: 'Menyerap deteksi termal NASA FIRMS, pengukuran stasiun ISPU Net KLHK, buletin BMKG, serta model atmosfer Open-Meteo untuk titik GPS pengguna.',
            icon: Satellite,
        },
        {
            num: '02',
            title: 'Validasi & Baku Mutu',
            desc: 'Memverifikasi batas koordinat geografis Indonesia (WGS84), tingkat kepercayaan deteksi, dan menstandarkan indeks ke baku mutu ISPU Permen LHK 14/2020.',
            icon: Layers,
        },
        {
            num: '03',
            title: 'Pemetaan & Peringatan Dini',
            desc: 'Menyajikan peta titik panas interaktif, kualitas udara di lokasi riil, arah sebaran angin, serta warta kewaspadaan per provinsi secara terbuka.',
            icon: Eye,
        },
        {
            num: '04',
            title: 'Edukasi & Tindakan Warga',
            desc: 'Menghubungkan data pemantauan dengan panduan praktis masker N95, ruang bersih di rumah, dan pelaporan darurat ke posko 112/BPBD.',
            icon: ShieldCheck,
        },
    ];

    const serviceLinks = [
        {
            title: 'Peta Hotspot Satelit',
            desc: 'Sebaran titik panas NASA FIRMS dengan filter wilayah, rentang waktu, dan tingkat kepercayaan.',
            href: '/peta-hotspot',
            cta: 'Buka Peta Hotspot',
            icon: Satellite,
        },
        {
            title: 'Kualitas Udara & GPS',
            desc: 'Pantau indeks ISPU di stasiun resmi KLHK dan estimasi kondisi udara langsung di titik GPS Anda.',
            href: '/kualitas-udara',
            cta: 'Cek Kualitas Udara',
            icon: Wind,
        },
        {
            title: 'Peringatan Dini Karhutla',
            desc: 'Siaran status kewaspadaan per provinsi dan langkah keselamatan cepat bagi warga terdampak.',
            href: '/peringatan-dini',
            cta: 'Lihat Peringatan Dini',
            icon: Radio,
        },
        {
            title: 'Edukasi Ekologi Karhutla',
            desc: 'Artikel mekanisme kebakaran lahan gambut, hukum lingkungan, mitos vs fakta, dan kuis literasi.',
            href: '/edukasi',
            cta: 'Baca Edukasi',
            icon: BookOpen,
        },
        {
            title: 'Panduan Keselamatan',
            desc: 'Protokol sebelum, saat, dan sesudah karhutla, daftar periksa keluarga, serta kontak darurat.',
            href: '/panduan',
            cta: 'Buka Panduan',
            icon: ShieldCheck,
        },
    ];

    const normalizedSources =
        dataSources.length > 0
            ? dataSources
            : [
                  { key: 'nasa_firms', status_tone: 'pending', status_label: 'Status Menunggu Sinkronisasi', records_count: 0 },
                  { key: 'air_quality', status_tone: 'pending', status_label: 'Status Menunggu Sinkronisasi', records_count: 0 },
                  { key: 'bmkg_karhutla', status_tone: 'pending', status_label: 'Status Menunggu Sinkronisasi', records_count: 0 },
              ];

    const technicalLimits = [
        {
            num: '1',
            title: 'Deteksi Termal Bukan Kepastian Api Aktif di Lapangan',
            desc: (
                <>
                    Hotspot adalah anomali suhu termal permukaan bumi saat satelit melintas. Verifikasi lapangan (<em>groundcheck</em>) oleh petugas berwenang tetap diperlukan.
                </>
            ),
        },
        {
            num: '2',
            title: 'Jumlah Hotspot Tidak Linier dengan Kepekatan Asap',
            desc: 'Banyaknya titik panas tidak selalu mencerminkan tingkat asap di permukiman tertentu karena dipengaruhi kecepatan angin, arah angin, dan kelembapan udara.',
        },
        {
            num: '3',
            title: 'Perbedaan Data Stasiun Resmi dan Estimasi Titik GPS',
            desc: 'Pengukuran stasiun darat berasal dari ISPU Net KLHK, sedangkan analisis pada titik koordinat bebas pengguna menggunakan model atmosfer Open-Meteo atau interpolasi sekitar.',
        },
        {
            num: '4',
            title: 'Jeda Lintas Orbit Satelit (Latency)',
            desc: (
                <>
                    Satelit pengamat polar melintas secara berkala setiap hari. Data merefleksikan rekaman waktu lintas terbaru, bukan siaran video waktu nyata (<em>real-time video</em>).
                </>
            ),
        },
        {
            num: '5',
            title: 'Bukan Pengganti Instruksi Otoritas Kedaruratan',
            desc: 'FireAware tidak menggantikan arahan resmi BNPB, BPBD, KLHK Manggala Agni, maupun BMKG. Saat kondisi darurat, utamakan koordinasi dengan 112 atau posko daerah.',
        },
    ];

    return (
        <PublicLayout title="Tentang FireAware Indonesia - Platform Informasi Lingkungan">
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20 selection:bg-[#1B4332]/15 selection:text-[#1B4332]">
                {/* 1. HEADER EDITORIAL & IDENTITAS PLATFORM */}
                <header className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
                    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#4B5563] font-medium">
                        <Link
                            href="/"
                            className="min-h-[44px] inline-flex items-center px-1 -ml-1 hover:text-[#1E242B] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                        >
                            Beranda
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
                        <span className="text-[#1E242B] font-semibold">Tentang FireAware</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-[#D1D5DB]">
                        <div className="lg:col-span-7">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-2">
                                Profil Platform &amp; Keterbukaan Data
                            </p>
                            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1E242B] tracking-tight leading-tight mb-4">
                                Mengenal FireAware Indonesia
                            </h1>
                            <p className="text-sm sm:text-base text-[#374151] leading-relaxed max-w-prose mb-5">
                                Platform informasi lingkungan publik yang menyatukan pantauan titik panas satelit, pengukuran kualitas udara ISPU, peringatan dini karhutla, dan panduan keselamatan warga secara transparan di seluruh wilayah Indonesia.
                            </p>

                            {/* Metrik Nyata Basis Data */}
                            <div className="flex flex-wrap gap-2.5 mb-6 text-xs">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D1D5DB] font-semibold text-[#1E242B]">
                                    <MapPin className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                                    <span>{totalProvinces > 0 ? `${totalProvinces} Provinsi Terdata` : 'Cakupan Nasional Indonesia'}</span>
                                </span>
                                {activeStationsCount !== undefined && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D1D5DB] font-semibold text-[#1E242B]">
                                        <Wind className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                                        <span>{activeStationsCount} Stasiun Udara Aktif</span>
                                    </span>
                                )}
                                {totalLearningCount !== null && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D1D5DB] font-semibold text-[#1E242B]">
                                        <BookOpen className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                                        <span>{totalLearningCount} Materi Edukasi &amp; Panduan</span>
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-3">
                                <Link
                                    href="/peta-hotspot"
                                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white font-semibold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <Satellite className="w-4 h-4" aria-hidden="true" />
                                    <span>Buka Peta Hotspot</span>
                                </Link>
                                <Link
                                    href="/panduan"
                                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#6B7280] hover:bg-stone-100 text-[#1E242B] font-semibold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <ShieldCheck className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                    <span>Panduan Keselamatan</span>
                                </Link>
                            </div>
                        </div>

                        <div className="lg:col-span-5">
                            <figure className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-stone-200 border border-[#D1D5DB]">
                                <ImageWithFallback
                                    src="/images/hero-kalimantan-rainforest.jpg"
                                    alt="Bentang kanopi hutan hujan tropis Indonesia"
                                    fallbackText="Hutan Hujan Tropis Indonesia"
                                    className="w-full h-full object-cover object-[center_35%]"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                                <figcaption className="absolute bottom-3 left-3.5 right-3.5 text-xs text-white font-medium leading-snug">
                                    Keterbukaan data lingkungan untuk perlindungan hutan, gambut, dan kesehatan warga Indonesia.
                                </figcaption>
                            </figure>
                        </div>
                    </div>
                </header>

                {/* 2. CARA KERJA SISTEM, KONTEKS EKOLOGIS, & EKOSISTEM LAYANAN */}
                <section aria-labelledby="how-it-works-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
                    <div className="mb-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                            Alur Sistem &amp; Layanan
                        </p>
                        <h2 id="how-it-works-heading" className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E242B] tracking-tight mb-2">
                            Bagaimana FireAware Bekerja?
                        </h2>
                        <p className="text-sm text-[#374151] leading-relaxed max-w-prose">
                            Dari pengamatan satelit dan stasiun kualitas udara hingga menjadi informasi mitigasi yang praktis dibaca masyarakat saat risiko kebakaran gambut dan kabut asap meningkat.
                        </p>
                    </div>

                    {/* 4 Tahap Proses */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                        {workflowSteps.map((step) => {
                            const StepIcon = step.icon;
                            return (
                                <div
                                    key={step.num}
                                    className="p-5 rounded-2xl bg-white border border-[#D1D5DB] flex flex-col justify-between gap-4"
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="font-display font-extrabold text-xl text-[#1B4332] tabular-nums">
                                                {step.num}
                                            </span>
                                            <StepIcon className="w-5 h-5 text-[#4B5563]" aria-hidden="true" />
                                        </div>
                                        <h3 className="font-display font-bold text-base text-[#1E242B] mb-1.5">
                                            {step.title}
                                        </h3>
                                        <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                                            {step.desc}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Konteks Masalah Gambut & PM2.5 dengan Foto Dokumenter */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
                        <div className="rounded-2xl bg-white border border-[#D1D5DB] overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                            <div className="sm:col-span-5 bg-stone-200 aspect-[16/10] sm:aspect-auto">
                                <ImageWithFallback
                                    src="/images/peatland-gambut.jpg"
                                    alt="Bentang alam lahan gambut tropis Indonesia"
                                    fallbackText="Lahan Gambut Tropis Indonesia"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="sm:col-span-7 p-5 flex flex-col justify-center">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332] mb-1.5">
                                    <Flame className="w-3.5 h-3.5 text-[#B93F14]" aria-hidden="true" />
                                    <span>Risiko Bara Bawah Tanah</span>
                                </span>
                                <h3 className="font-display font-bold text-base text-[#1E242B] mb-1.5">
                                    Karakteristik Lahan Gambut
                                </h3>
                                <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                                    Ketika muka air tanah gambut turun melewati batas kritis -40 cm, bara api merambat di kedalaman tanah tanpa nyala permukaan terbuka, sehingga memerlukan pemantauan berkelanjutan.
                                </p>
                            </div>
                        </div>

                        <div className="rounded-2xl bg-white border border-[#D1D5DB] overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                            <div className="sm:col-span-5 bg-stone-200 aspect-[16/10] sm:aspect-auto">
                                <ImageWithFallback
                                    src="/images/smoke-haze.jpg"
                                    alt="Kondisi kabut asap akibat kebakaran hutan dan lahan di Indonesia"
                                    fallbackText="Dampak Kabut Asap Karhutla"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="sm:col-span-7 p-5 flex flex-col justify-center">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A3412] mb-1.5">
                                    <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Perlindungan Pernapasan</span>
                                </span>
                                <h3 className="font-display font-bold text-base text-[#1E242B] mb-1.5">
                                    Ancaman Partikel PM2.5
                                </h3>
                                <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                                    Pembakaran tidak sempurna (<em>incomplete combustion</em>) melepaskan partikel halus PM2.5 yang terbawa angin puluhan kilometer dan menuntut kewaspadaan pemakaian respirator N95.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* 5 Tautan Halaman Layanan Aktif */}
                    <div className="bg-white rounded-2xl border border-[#D1D5DB] p-5 sm:p-6">
                        <h3 className="font-display text-base sm:text-lg font-bold text-[#1E242B] mb-4">
                            5 Halaman Utama Platform
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {serviceLinks.map((service) => {
                                const ServiceIcon = service.icon;
                                return (
                                    <Link
                                        key={service.href}
                                        href={service.href}
                                        className="min-h-[44px] p-4 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] hover:border-[#1B4332] hover:bg-white transition-colors flex flex-col justify-between gap-3 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <ServiceIcon className="w-4 h-4 text-[#1B4332] shrink-0" aria-hidden="true" />
                                                <span className="font-display font-bold text-sm text-[#1E242B] group-hover:underline">
                                                    {service.title}
                                                </span>
                                            </div>
                                            <p className="text-xs text-[#374151] leading-relaxed">
                                                {service.desc}
                                            </p>
                                        </div>
                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1B4332]">
                                            <span>{service.cta}</span>
                                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* 3. CAKUPAN WILAYAH PEMANTAUAN INDONESIA */}
                <section aria-labelledby="coverage-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
                    <div className="bg-white rounded-2xl border border-[#D1D5DB] p-6 sm:p-8">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                                    Cakupan Wilayah Geografis
                                </p>
                                <h2 id="coverage-heading" className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E242B] tracking-tight mb-2">
                                    Pemantauan Provinsi Seluruh Indonesia
                                </h2>
                                <p className="text-xs sm:text-sm text-[#374151] leading-relaxed max-w-prose">
                                    Pilih provinsi dari daftar di bawah untuk memeriksa titik tengah koordinat pemantauan, jumlah stasiun udara aktif, catatan hotspot tersimpan, dan akses langsung peta daerah tersebut.
                                </p>
                            </div>

                            {provinces.length > 0 && (
                                <div className="w-full lg:w-80 shrink-0">
                                    <label
                                        htmlFor="about-province-select"
                                        className="block text-xs font-bold text-[#1E242B] mb-1.5"
                                    >
                                        Pilih Provinsi ({provinces.length} Wilayah)
                                    </label>
                                    <select
                                        id="about-province-select"
                                        value={selectedProvince?.slug || ''}
                                        onChange={(e) => setSelectedSlug(e.target.value)}
                                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#6B7280] text-sm font-medium text-[#1E242B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
                                    >
                                        {provinces.map((prov) => (
                                            <option key={prov.id} value={prov.slug}>
                                                {prov.name} ({prov.code})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>

                        {selectedProvince ? (
                            <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                <div className="lg:col-span-8">
                                    <div className="flex flex-wrap items-center gap-2 mb-2.5 text-xs">
                                        <span className="font-bold px-2.5 py-1 rounded-md bg-[#1E242B] text-white tracking-wider">
                                            {selectedProvince.code}
                                        </span>
                                        <span className="font-mono text-[#4B5563]">
                                            Titik Tengah: {formattedCoords}
                                        </span>
                                    </div>

                                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1E242B] mb-3">
                                        {selectedProvince.name}
                                    </h3>

                                    {provinceContext ? (
                                        <>
                                            <p className="text-sm text-[#374151] leading-relaxed max-w-prose mb-2.5">
                                                {provinceContext.highlight}
                                            </p>
                                            <p className="text-sm text-[#374151] leading-relaxed max-w-prose mb-6">
                                                <strong className="text-[#1E242B]">Kerentanan Utama:</strong> {provinceContext.characteristics}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="text-sm text-[#374151] leading-relaxed max-w-prose mb-6">
                                            Wilayah pemantauan provinsi {selectedProvince.name} terhubung ke pemetaan satelit NASA FIRMS dan kanal peringatan dini daerah di FireAware Indonesia. Saat ini tercatat{' '}
                                            <strong className="text-[#1E242B]">{selectedProvince.air_quality_stations_count ?? 0} stasiun kualitas udara</strong>{' '}
                                            serta{' '}
                                            <strong className="text-[#1E242B]">{selectedProvince.hotspots_count ?? 0} rekaman titik panas</strong>{' '}
                                            dalam basis data wilayah ini.
                                        </p>
                                    )}

                                    <div className="flex flex-wrap gap-3">
                                        <Link
                                            href={`/peta-hotspot?provinsi=${encodeURIComponent(selectedProvince.slug)}`}
                                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B93F14] hover:bg-[#99320F] text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <span>Pantau Hotspot {selectedProvince.name}</span>
                                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                        </Link>
                                        <Link
                                            href={`/kualitas-udara?provinsi=${encodeURIComponent(selectedProvince.slug)}`}
                                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] hover:bg-[#1B4332] hover:text-white text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <span>Cek Udara {selectedProvince.name}</span>
                                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                        </Link>
                                    </div>
                                </div>

                                <div className="lg:col-span-4 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] p-5">
                                    <div className="flex items-center gap-2 text-xs font-bold text-[#1E242B] mb-3 pb-2.5 border-b border-[#E5E7EB]">
                                        <Globe2 className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                                        <span>Ringkasan Data Provinsi</span>
                                    </div>
                                    <dl className="space-y-2.5 text-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-[#4B5563]">Stasiun Kualitas Udara:</dt>
                                            <dd className="font-bold text-[#1E242B] tabular-nums">
                                                {selectedProvince.air_quality_stations_count ?? 0} stasiun
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-[#4B5563]">Rekaman Hotspot:</dt>
                                            <dd className="font-bold text-[#1E242B] tabular-nums">
                                                {selectedProvince.hotspots_count ?? 0} titik
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-[#4B5563]">Sistem Koordinat:</dt>
                                            <dd className="font-bold text-[#1E242B]">WGS84 / EPSG:4326</dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <dt className="text-[#4B5563]">Rujukan Baku Mutu:</dt>
                                            <dd className="font-bold text-[#166534]">Permen LHK 14/2020</dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>
                        ) : (
                            <p className="pt-6 text-sm text-[#4B5563]">
                                Belum ada data provinsi yang dimuat pada sistem.
                            </p>
                        )}
                    </div>
                </section>

                {/* 4. TRANSPARANSI SUMBER DATA & STATUS INTEGRASI RIIL */}
                <section aria-labelledby="sources-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-14">
                    <div className="mb-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412] mb-1">
                            Transparansi &amp; Integritas Sumber Data
                        </p>
                        <h2 id="sources-heading" className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E242B] tracking-tight mb-2">
                            Sumber Data &amp; Status Integrasi Resmi
                        </h2>
                        <p className="text-sm text-[#374151] leading-relaxed max-w-prose">
                            Status integrasi di bawah mencerminkan kondisi konfigurasi dan sinkronisasi aktual pada server FireAware saat halaman ini dimuat.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
                        {normalizedSources.map((source) => {
                            const detail = SOURCE_DETAILS[source.key];
                            if (!detail) return null;
                            const SourceIcon = detail.icon;
                            const badgeClasses = STATUS_STYLE_MAP[source.status_tone] || STATUS_STYLE_MAP.pending;
                            const updatedTime = source.last_observation_at || source.last_sync_at;

                            return (
                                <div
                                    key={source.key}
                                    className="p-6 rounded-2xl bg-white border border-[#D1D5DB] flex flex-col justify-between gap-5"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] text-[#1B4332] flex items-center justify-center shrink-0">
                                                <SourceIcon className="w-5 h-5" aria-hidden="true" />
                                            </div>
                                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${badgeClasses}`}>
                                                {source.status_label}
                                            </span>
                                        </div>

                                        <h3 className="font-display font-bold text-lg text-[#1E242B] mb-0.5">
                                            {detail.title}
                                        </h3>
                                        <p className="text-xs font-medium text-[#4B5563] mb-3">
                                            {detail.subtitle}
                                        </p>
                                        <p className="text-xs sm:text-sm text-[#374151] leading-relaxed mb-4">
                                            {detail.description}
                                        </p>

                                        <ul className="space-y-1.5 text-xs text-[#374151] pt-3 border-t border-[#E5E7EB]">
                                            {detail.bullets.map((bullet, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <span className="text-[#1B4332] font-bold" aria-hidden="true">•</span>
                                                    <span>{bullet}</span>
                                                </li>
                                            ))}
                                            <li className="pt-1 text-[#4B5563]">
                                                Rekaman tersimpan: <strong className="text-[#1E242B] tabular-nums">{source.records_count ?? 0}</strong>
                                                {updatedTime ? ` • Pembaruan: ${formatIndonesiaDateTime(updatedTime)}` : ''}
                                            </li>
                                        </ul>
                                    </div>

                                    <a
                                        href={detail.linkUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] hover:border-[#1B4332] text-xs font-bold text-[#1B4332] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <span>{detail.linkLabel}</span>
                                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                    </a>
                                </div>
                            );
                        })}
                    </div>

                    {/* Layanan Pendukung Koordinat GPS */}
                    <div className="p-5 rounded-2xl bg-white border border-[#D1D5DB] text-xs sm:text-sm text-[#374151]">
                        <h3 className="font-display font-bold text-sm text-[#1E242B] mb-2">
                            Layanan Pendukung Titik GPS &amp; Fallback Kualitas Udara
                        </h3>
                        <p className="leading-relaxed max-w-prose">
                            Pada fitur lokasi riil pengguna di halaman <Link href="/kualitas-udara" className="font-semibold text-[#1B4332] underline hover:text-[#143326]">Kualitas Udara</Link>, FireAware memanfaatkan <strong>Open-Meteo Air Quality &amp; Wind API</strong> untuk estimasi model atmosfer serta telemetri arah angin, <strong>OpenStreetMap Nominatim</strong> untuk penamaan wilayah administratif secara anonim di memori/cache grid tanpa menyimpan koordinat pribadi pengguna ke database, serta dukungan jalur cadangan <strong>OpenAQ v3</strong> apabila diaktifkan oleh administrator.
                        </p>
                    </div>
                </section>

                {/* 5. VISI, MISI, BATASAN TEKNIS, & AJAKAN PENUTUP */}
                <section aria-labelledby="vision-limits-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
                        {/* Visi & Misi */}
                        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#D1D5DB] border-l-4 border-l-[#1B4332] p-6 sm:p-7">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                                Arah Platform
                            </p>
                            <h2 id="vision-limits-heading" className="font-display text-xl sm:text-2xl font-extrabold text-[#1E242B] mb-4">
                                Visi &amp; Fokus Misi
                            </h2>

                            <blockquote className="p-4 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-sm sm:text-base font-medium text-[#1E242B] leading-relaxed mb-5">
                                &ldquo;Menjadi platform informasi lingkungan yang mendukung kesadaran masyarakat dan upaya pencegahan kebakaran hutan serta lahan di seluruh Indonesia.&rdquo;
                            </blockquote>

                            <ol className="space-y-3 text-xs sm:text-sm text-[#374151]">
                                <li className="flex items-start gap-2.5">
                                    <span className="font-bold text-[#1B4332] shrink-0">1.</span>
                                    <span>Menyajikan deteksi hotspot satelit NASA FIRMS secara terbuka dan mudah dibaca warga.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="font-bold text-[#1B4332] shrink-0">2.</span>
                                    <span>Menyampaikan mutu udara faktual sesuai standar baku mutu ISPU Permen LHK No. 14/2020.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="font-bold text-[#1B4332] shrink-0">3.</span>
                                    <span>Meneruskan peringatan dini resmi dari BMKG dan pemerintah daerah secara cepat.</span>
                                </li>
                                <li className="flex items-start gap-2.5">
                                    <span className="font-bold text-[#1B4332] shrink-0">4.</span>
                                    <span>Mendorong literasi pelestarian gambut, hukum pencegahan karhutla, dan keselamatan keluarga.</span>
                                </li>
                            </ol>
                        </div>

                        {/* Keterbatasan Teknis (Satu tempat terpadu) */}
                        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D1D5DB] p-6 sm:p-7">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FEF9C3] border border-[#FDE047] text-[#854D0E] text-xs font-bold mb-3">
                                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Batasan Teknis &amp; Penafian Data</span>
                            </div>

                            <h3 className="font-display text-xl font-extrabold text-[#1E242B] mb-2">
                                Media Pemantauan Publik, Bukan Sistem Prediksi Kebakaran
                            </h3>
                            <p className="text-xs sm:text-sm text-[#374151] leading-relaxed mb-5 max-w-prose">
                                FireAware menyajikan kondisi berbasis pengamatan sensor dan rilis otoritas yang tersedia. Harap pahami batasan berikut saat membaca data:
                            </p>

                            <div className="space-y-3 text-xs sm:text-sm text-[#374151]">
                                {technicalLimits.map((item) => (
                                    <div key={item.num} className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB]">
                                        <span className="w-6 h-6 rounded-md bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                            {item.num}
                                        </span>
                                        <div>
                                            <strong className="text-[#1E242B] block mb-0.5">{item.title}</strong>
                                            <p className="text-xs leading-relaxed text-[#374151]">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Panel Penutup Ringkas */}
                    <div className="rounded-2xl bg-[#1B4332] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="max-w-2xl">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#DCFCE7] mb-2">
                                <Compass className="w-4 h-4" aria-hidden="true" />
                                <span>Siaga &amp; Kepedulian Bersama</span>
                            </div>
                            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white mb-2">
                                Pantau Kondisi Terkini &amp; Lindungi Keluarga
                            </h2>
                            <p className="text-xs sm:text-sm text-[#F8F9FA] leading-relaxed">
                                Cek sebaran titik panas di sekitar wilayah Anda atau siapkan langkah perlindungan napas melalui panduan keselamatan resmi. Dalam keadaan darurat, hubungi <strong>112</strong> atau <strong>113</strong>.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <Link
                                href="/peta-hotspot"
                                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#B93F14] hover:bg-[#99320F] text-white font-semibold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                                <Satellite className="w-4 h-4" aria-hidden="true" />
                                <span>Jelajahi Peta Hotspot</span>
                            </Link>
                            <Link
                                href="/panduan"
                                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-[#1E242B] font-semibold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                                <PhoneCall className="w-4 h-4 text-[#B93F14]" aria-hidden="true" />
                                <span>Panduan Keselamatan</span>
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
