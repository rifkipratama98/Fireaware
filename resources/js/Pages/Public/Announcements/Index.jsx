import React, { useState, useEffect, useMemo } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Search,
    MapPin,
    ChevronRight,
    ShieldAlert,
    AlertTriangle,
    Info,
    RotateCcw,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { formatIndonesiaDateTime } from '@/Lib/ispu';
import { cn } from '@/Lib/utils';

const LEVEL_STYLES = {
    3: {
        label: 'Siaga Darurat',
        badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
        Icon: ShieldAlert,
    },
    2: {
        label: 'Waspada',
        badgeClass: 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]',
        Icon: AlertTriangle,
    },
    1: {
        label: 'Informasi',
        badgeClass: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
        Icon: Info,
    },
};

function getLevelStyle(level) {
    return LEVEL_STYLES[Number(level)] || LEVEL_STYLES[1];
}

function StatusTag({ level, label }) {
    const style = getLevelStyle(level);
    const IconComp = style.Icon;
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold border',
                style.badgeClass
            )}
        >
            <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{label || style.label}</span>
        </span>
    );
}

export default function AnnouncementsIndex({
    announcements,
    featured,
    provinces = [],
    regionalStatus = [],
    activeProvince,
    activeCategory = 'semua',
    search = '',
    sort = 'terbaru',
    stats,
    lastUpdatedIso = null,
    lastUpdatedFormatted,
    categories = [],
}) {
    const [searchQuery, setSearchQuery] = useState(search || '');
    const [selectedProvince, setSelectedProvince] = useState(activeProvince?.slug || '');
    const [selectedSort, setSelectedSort] = useState(sort || 'terbaru');
    const [activeTab, setActiveTab] = useState(activeCategory || 'semua');
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        setSearchQuery(search || '');
        setSelectedProvince(activeProvince?.slug || '');
        setSelectedSort(sort || 'terbaru');
        setActiveTab(activeCategory || 'semua');
    }, [search, activeProvince, sort, activeCategory]);

    const applyFilters = (overrides = {}) => {
        setIsSearching(true);
        const params = {
            q: overrides.q !== undefined ? overrides.q : searchQuery,
            provinsi: overrides.provinsi !== undefined ? overrides.provinsi : selectedProvince,
            kategori: overrides.kategori !== undefined ? overrides.kategori : activeTab,
            sort: overrides.sort !== undefined ? overrides.sort : selectedSort,
        };

        Object.keys(params).forEach((key) => {
            if (!params[key] || params[key] === 'semua' || params[key] === '') {
                delete params[key];
            }
        });

        router.get('/peringatan-dini', params, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsSearching(false),
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (e.nativeEvent?.isComposing) return;
        applyFilters({ q: searchQuery });
    };

    const handleProvinceChange = (e) => {
        const val = e.target.value;
        setSelectedProvince(val);
        applyFilters({ provinsi: val });
    };

    const handleSortChange = (e) => {
        const val = e.target.value;
        setSelectedSort(val);
        applyFilters({ sort: val });
    };

    const handleResetFilter = () => {
        setSearchQuery('');
        setSelectedProvince('');
        setSelectedSort('terbaru');
        setActiveTab('semua');
        setIsSearching(true);
        router.get('/peringatan-dini', {}, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsSearching(false),
        });
    };

    const hasActiveFilters = Boolean(
        searchQuery ||
        selectedProvince ||
        (activeTab && activeTab !== 'semua') ||
        (selectedSort && selectedSort !== 'terbaru')
    );

    const items = announcements?.data || [];
    const currentPage = announcements?.current_page ?? 1;
    const showFeaturedBanner = Boolean(!hasActiveFilters && currentPage === 1 && featured);

    // Peringatan utama tidak perlu diulang di daftar tepat di bawahnya saat halaman awal tanpa filter.
    const visibleItems = useMemo(() => {
        if (!showFeaturedBanner || !featured) {
            return items;
        }
        return items.filter((item) => item.id !== featured.id);
    }, [items, showFeaturedBanner, featured]);

    // Peta status per provinsi agar opsi dropdown dapat menampilkan status aktif yang jelas.
    const provinceStatusMap = useMemo(() => {
        const map = new Map();
        regionalStatus.forEach((r) => {
            map.set(r.slug, r);
        });
        return map;
    }, [regionalStatus]);

    const featuredActionHint = featured?.action_steps?.[0] || null;

    return (
        <PublicLayout title="Peringatan Dini Karhutla & Kabut Asap - FireAware Indonesia">
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-24 sm:pt-28 pb-20">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* 1. Header Sederhana & Jelas */}
                    <header className="pb-6 border-b border-[#D1D5DB] mb-8">
                        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-[#525866]">
                            <Link
                                href="/"
                                className="inline-flex items-center min-h-[44px] px-1 -ml-1 hover:text-[#1E242B] hover:underline rounded focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                            >
                                Beranda
                            </Link>
                            <ChevronRight className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                            <span className="text-[#1E242B] font-semibold" aria-current="page">
                                Peringatan Dini
                            </span>
                        </nav>

                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                            <div>
                                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E242B] tracking-tight text-balance mb-2">
                                    Peringatan Dini Karhutla
                                </h1>
                                <p className="text-sm sm:text-base text-[#374151] leading-relaxed max-w-prose text-pretty">
                                    Rilis status siaga kebakaran hutan, lahan, dan kabut asap dari BPBD, BMKG, serta instansi kebencanaan daerah.
                                </p>
                            </div>

                            <Link
                                href="/panduan"
                                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#6B7280] bg-white hover:bg-[#F3F4F6] text-xs font-bold text-[#1E242B] shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                Panduan Keselamatan Asap
                            </Link>
                        </div>

                        {/* Legenda 1 baris singkat tanpa kartu menumpuk */}
                        <p className="mt-4 text-xs text-[#525866] leading-relaxed">
                            <strong className="text-[#1E242B]">Tingkat status:</strong>{' '}
                            <span className="font-semibold text-[#991B1B]">Siaga Darurat</span> (dampak aktif ke permukiman, batasi keluar rumah) ·{' '}
                            <span className="font-semibold text-[#854D0E]">Waspada</span> (potensi asap meningkat, siapkan masker) ·{' '}
                            <span className="font-semibold text-[#166534]">Informasi</span> (imbauan pencegahan rutin).
                        </p>
                    </header>

                    {/* 2. Satu Baris Kontrol Pencarian & Penyaring (Selalu di Atas) */}
                    <search aria-label="Saring daftar peringatan dini" className="block mb-6">
                        <div className="bg-white rounded-xl border border-[#D1D5DB] p-4 space-y-3">
                            {/* Tab Status */}
                            <div className="flex flex-wrap items-center gap-1 border-b border-[#E5E7EB] pb-3">
                                {categories.map((cat) => {
                                    const isActive = activeTab === cat.key;
                                    return (
                                        <button
                                            key={cat.key}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() => {
                                                setActiveTab(cat.key);
                                                applyFilters({ kategori: cat.key });
                                            }}
                                            className={cn(
                                                'inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]',
                                                isActive
                                                    ? 'bg-[#1E242B] text-white'
                                                    : 'text-[#374151] hover:bg-[#F3F4F6] hover:text-[#1E242B]'
                                            )}
                                        >
                                            <span>{cat.label}</span>
                                            <span className={cn('font-mono text-[11px]', isActive ? 'text-white/80' : 'text-[#525866]')}>
                                                ({cat.count})
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Cari Kata Kunci, Provinsi, Urutan */}
                            <div className="flex flex-wrap items-center gap-2.5">
                                <form
                                    action="/peringatan-dini"
                                    method="GET"
                                    onSubmit={handleSearchSubmit}
                                    className="flex items-center gap-1.5 flex-1 min-w-[220px]"
                                >
                                    <div className="relative flex-1">
                                        <label htmlFor="peringatan-search-q" className="sr-only">
                                            Cari peringatan dini
                                        </label>
                                        <Search
                                            className="w-4 h-4 text-[#525866] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                            aria-hidden="true"
                                        />
                                        <input
                                            id="peringatan-search-q"
                                            name="q"
                                            type="search"
                                            autoComplete="off"
                                            enterKeyHint="search"
                                            placeholder="Cari nama kota, kabupaten, atau kata kunci..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full min-h-[44px] pl-9 pr-3 text-xs rounded-lg bg-white border border-[#6B7280] text-[#1E242B] placeholder-[#525866] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isSearching}
                                        className="min-h-[44px] px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        Cari
                                    </button>
                                </form>

                                <div>
                                    <label htmlFor="peringatan-provinsi" className="sr-only">
                                        Pilih Provinsi
                                    </label>
                                    <select
                                        id="peringatan-provinsi"
                                        name="provinsi"
                                        value={selectedProvince}
                                        onChange={handleProvinceChange}
                                        className="min-h-[44px] text-xs pl-3 pr-7 rounded-lg bg-white border border-[#6B7280] text-[#1E242B] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                                    >
                                        <option value="">Semua Wilayah Indonesia</option>
                                        {provinces.map((p) => {
                                            const st = provinceStatusMap.get(p.slug);
                                            const suffix = st && (st.highest_level ?? 0) >= 2 ? ` (${st.status_label})` : '';
                                            return (
                                                <option key={p.id} value={p.slug}>
                                                    {p.name}{suffix}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="peringatan-sort" className="sr-only">
                                        Urutkan
                                    </label>
                                    <select
                                        id="peringatan-sort"
                                        name="sort"
                                        value={selectedSort}
                                        onChange={handleSortChange}
                                        className="min-h-[44px] text-xs pl-3 pr-7 rounded-lg bg-white border border-[#6B7280] text-[#1E242B] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                                    >
                                        <option value="terbaru">Terbaru</option>
                                        <option value="urgensi">Paling Darurat</option>
                                        <option value="terlama">Terlama</option>
                                    </select>
                                </div>

                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={handleResetFilter}
                                        disabled={isSearching}
                                        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg text-xs font-bold text-[#1E242B] bg-[#E5E7EB] hover:bg-[#D1D5DB] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </search>

                    {/* 3. Peringatan Utama (Hanya 1 Blok Fokus Saat Halaman Awal) */}
                    {showFeaturedBanner && featured && (
                        <section aria-labelledby="featured-heading" className="mb-8">
                            <div className="bg-white rounded-xl border border-[#D1D5DB] p-6 sm:p-8">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#525866] mb-3">
                                    <span className="font-bold uppercase tracking-wide text-[#1E242B]">
                                        Peringatan Utama
                                    </span>
                                    <StatusTag level={featured.level} label={featured.level_label} />
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#1E242B]">
                                        <MapPin className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                                        <span>{featured.province ? featured.province.name : 'Seluruh Indonesia'}</span>
                                    </span>
                                    <span>{formatIndonesiaDateTime(featured.published_at)}</span>
                                </div>

                                <h2
                                    id="featured-heading"
                                    className="font-display text-xl sm:text-2xl font-extrabold text-[#1E242B] leading-snug text-balance break-words mb-2.5"
                                >
                                    <Link
                                        href={`/peringatan-dini/${featured.slug}`}
                                        className="hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                    >
                                        {featured.title}
                                    </Link>
                                </h2>

                                <p className="text-sm sm:text-base text-[#374151] leading-relaxed max-w-prose text-pretty mb-4">
                                    {featured.summary}
                                </p>

                                {featuredActionHint && (
                                    <p className="text-xs sm:text-sm text-[#1E242B] bg-[#F8F9FA] border border-[#E5E7EB] rounded-lg px-4 py-3 mb-5 max-w-prose leading-relaxed">
                                        <strong>Anjuran warga:</strong> {featuredActionHint}
                                    </p>
                                )}

                                <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <span className="text-[#525866]">
                                        Sumber resmi: <strong className="text-[#1E242B]">{featured.source_name}</strong>
                                    </span>

                                    <div className="flex flex-wrap items-center gap-3">
                                        {featured.province?.slug && (
                                            <Link
                                                href={`/peta-hotspot?provinsi=${featured.province.slug}`}
                                                className="inline-flex items-center min-h-[44px] px-2 font-semibold text-[#374151] hover:text-[#1E242B] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                Lihat Peta Hotspot {featured.province.name}
                                            </Link>
                                        )}

                                        <Link
                                            href={`/peringatan-dini/${featured.slug}`}
                                            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            Baca rincian lengkap
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 4. Daftar Kronologis Editorial yang Bersih & Cepat Dipindai */}
                    <section aria-labelledby="announcement-list-heading">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                            <h2 id="announcement-list-heading" className="text-base font-bold font-display text-[#1E242B]">
                                {showFeaturedBanner ? 'Rilis Lainnya' : 'Daftar Peringatan Dini'}
                            </h2>
                            <p className="text-xs text-[#525866]" aria-live="polite">
                                {isSearching
                                    ? 'Memuat daftar...'
                                    : showFeaturedBanner
                                        ? `${visibleItems.length} rilis tambahan ditampilkan`
                                        : `${visibleItems.length} dari ${announcements?.total ?? visibleItems.length} rilis ditemukan`}
                            </p>
                        </div>

                        {items.length === 0 ? (
                            <div className="bg-white rounded-xl border border-[#D1D5DB] p-8 sm:p-10 text-center">
                                <p className="text-sm font-bold text-[#1E242B] mb-1">
                                    Tidak ada peringatan dini yang sesuai filter
                                </p>
                                <p className="text-xs text-[#525866] mb-5 max-w-md mx-auto leading-relaxed">
                                    Coba ubah kata kunci pencarian atau pilih "Semua Wilayah Indonesia".
                                </p>
                                <button
                                    type="button"
                                    onClick={handleResetFilter}
                                    className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    Tampilkan Semua Peringatan
                                </button>
                            </div>
                        ) : visibleItems.length === 0 && showFeaturedBanner ? (
                            <div className="bg-white rounded-xl border border-[#D1D5DB] px-5 py-4 text-xs sm:text-sm text-[#374151]">
                                Seluruh rilis aktif saat ini sudah ditampilkan pada blok <strong>Peringatan Utama</strong> di atas.
                            </div>
                        ) : (
                            <div className="bg-white rounded-xl border border-[#D1D5DB] divide-y divide-[#E5E7EB]">
                                {visibleItems.map((item) => (
                                    <article key={item.id} className="p-5 sm:p-6 transition-colors hover:bg-[#F8F9FA]/70">
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
                                            <div className="flex flex-wrap items-center gap-2.5">
                                                <StatusTag level={item.level} label={item.level_label} />
                                                <span className="font-semibold text-[#1E242B]">
                                                    {item.province ? item.province.name : 'Nasional'}
                                                </span>
                                            </div>
                                            <span className="text-[#525866]">
                                                {formatIndonesiaDateTime(item.published_at)}
                                            </span>
                                        </div>

                                        <h3 className="font-display text-lg font-bold text-[#1E242B] leading-snug text-balance break-words mb-1.5">
                                            <Link
                                                href={`/peringatan-dini/${item.slug}`}
                                                className="hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                {item.title}
                                            </Link>
                                        </h3>

                                        <p className="text-sm text-[#374151] leading-relaxed max-w-prose text-pretty mb-3">
                                            {item.summary}
                                        </p>

                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <span className="text-[#525866]">
                                                Sumber: <span className="font-medium text-[#1E242B]">{item.source_name}</span>
                                            </span>
                                            <Link
                                                href={`/peringatan-dini/${item.slug}`}
                                                className="inline-flex items-center min-h-[44px] px-2 -mr-2 font-bold text-[#B93F14] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                Baca rincian
                                            </Link>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {announcements?.links && announcements.links.length > 3 && (
                            <nav
                                aria-label="Navigasi Halaman Peringatan Dini"
                                className="pt-8 flex flex-wrap items-center justify-center gap-2"
                            >
                                {announcements.links.map((link, idx) => {
                                    const cleanLabel = link.label
                                        .replace('&laquo; Previous', 'Sebelumnya')
                                        .replace('Next &raquo;', 'Selanjutnya');

                                    if (!link.url) {
                                        return (
                                            <span
                                                key={idx}
                                                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-medium text-[#525866] bg-[#E5E7EB]/60 select-none cursor-not-allowed"
                                            >
                                                {cleanLabel}
                                            </span>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={idx}
                                            href={link.url}
                                            preserveScroll
                                            preserveState
                                            aria-current={link.active ? 'page' : undefined}
                                            className={cn(
                                                'inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]',
                                                link.active
                                                    ? 'bg-[#1E242B] text-white'
                                                    : 'bg-white text-[#1E242B] hover:bg-[#F3F4F6] border border-[#6B7280]'
                                            )}
                                        >
                                            {cleanLabel}
                                        </Link>
                                    );
                                })}
                            </nav>
                        )}
                    </section>

                    {/* Footer Transparansi Sumber Ringkas */}
                    <footer className="mt-10 pt-6 border-t border-[#D1D5DB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#525866]">
                        <span>
                            Seluruh rilis bersumber dari pengumuman resmi BPBD, BMKG, KLHK, dan pemerintah daerah.
                        </span>
                        {(lastUpdatedIso || lastUpdatedFormatted) && (
                            <span>
                                Diperbarui: <strong className="text-[#1E242B]">{lastUpdatedIso ? formatIndonesiaDateTime(lastUpdatedIso) : lastUpdatedFormatted}</strong>
                            </span>
                        )}
                    </footer>
                </div>
            </div>
        </PublicLayout>
    );
}
