import React, { useState, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Search,
    MapPin,
    ArrowRight,
    RotateCcw,
    ChevronRight,
    Shield,
    ShieldCheck,
    AlertTriangle,
    ShieldAlert,
    Radio,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';

export default function AnnouncementsIndex({
    announcements,
    featured,
    provinces = [],
    regionalStatus = [],
    activeProvince,
    activeLevel,
    activeCategory = 'semua',
    search = '',
    sort = 'terbaru',
    stats,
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

    const handleCategoryClick = (categoryKey) => {
        setActiveTab(categoryKey);
        applyFilters({ kategori: categoryKey });
    };

    const handleProvinceChange = (e) => {
        const val = e.target.value;
        setSelectedProvince(val);
        applyFilters({ provinsi: val });
    };

    const handleProvinceChipClick = (provSlug) => {
        const nextProv = selectedProvince === provSlug ? '' : provSlug;
        setSelectedProvince(nextProv);
        applyFilters({ provinsi: nextProv });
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

    // Wilayah dengan status aktif (Siaga Darurat / Waspada / Informasi Aktif), fallback 5 wilayah pertama
    const highlightedRegions = (() => {
        const activeOnes = regionalStatus.filter((r) => r.status_label !== 'Kondusif');
        return activeOnes.length > 0 ? activeOnes.slice(0, 6) : regionalStatus.slice(0, 5);
    })();

    const renderLevelBadge = (level, label) => {
        if (level === 3) {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E05A2B]/10 text-[#E05A2B] border border-[#E05A2B]/25">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    {label || 'Siaga Darurat'}
                </span>
            );
        }
        if (level === 2) {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F4A261]/15 text-[#B85D19] border border-[#F4A261]/30">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {label || 'Waspada'}
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#52B788]/15 text-[#1B4332] border border-[#52B788]/30">
                <span className="w-1.5 h-1.5 rounded-full bg-[#52B788]" />
                {label || 'Informasi'}
            </span>
        );
    };

    return (
        <PublicLayout title="Peringatan Dini Karhutla & Kabut Asap — FireAware Indonesia">
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-24 selection:bg-[#E05A2B]/20 selection:text-[#E05A2B]">
                {/* A. HEADER PUSAT PERINGATAN DINI */}
                <header className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-stone-500 font-medium">
                        <Link href="/" className="hover:text-[#1E242B] transition-colors">
                            Beranda
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                        <span className="text-[#1E242B] font-semibold">Peringatan Dini</span>
                    </nav>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200">
                        <div className="max-w-2xl">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[#E05A2B] mb-2">
                                <Radio className="w-3.5 h-3.5" />
                                <span>Pusat Peringatan Dini (Early Warning)</span>
                            </p>
                            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-[#1E242B] tracking-tight leading-tight mb-3">
                                Peringatan Dini Karhutla &amp; Kabut Asap
                            </h1>
                            <p className="text-base sm:text-lg text-stone-600 font-normal leading-relaxed">
                                Pantau status kewaspadaan karhutla, peringatan lonjakan titik panas, serta rilis darurat kabut asap resmi dari BPBD, BMKG, dan otoritas kebencanaan.
                            </p>
                        </div>

                        {/* Ringkasan Level Urgensi Aktif */}
                        <div className="flex flex-col items-start md:items-end gap-3 self-start md:self-end">
                            <div className="flex items-center gap-4 text-xs text-stone-600 font-medium bg-white px-3.5 py-2 rounded-xl border border-stone-200">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#E05A2B]" />
                                    Siaga Darurat: <strong className="text-[#1E242B]">{stats?.darurat ?? 0}</strong>
                                </span>
                                <span className="text-stone-300">|</span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#F4A261]" />
                                    Waspada: <strong className="text-[#1E242B]">{stats?.waspada ?? 0}</strong>
                                </span>
                                <span className="text-stone-300">|</span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#52B788]" />
                                    Informasi: <strong className="text-[#1E242B]">{stats?.info ?? 0}</strong>
                                </span>
                            </div>

                            <Link
                                href="/edukasi?tipe=panduan"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4332] hover:text-[#E05A2B] transition-colors"
                            >
                                <ShieldCheck className="w-4 h-4 text-[#52B788]" />
                                <span>Lihat Panduan Keselamatan &amp; Protokol Asap</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>
                </header>

                {/* A2. STATUS KEWASPADAAN WILAYAH (EARLY WARNING MONITOR) */}
                {highlightedRegions.length > 0 && (
                    <section aria-label="Status Kewaspadaan Wilayah" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                Status Kewaspadaan Wilayah Terpantau
                            </h2>
                            {selectedProvince && (
                                <button
                                    type="button"
                                    onClick={() => handleProvinceChipClick(selectedProvince)}
                                    className="text-[11px] font-semibold text-[#E05A2B] hover:underline cursor-pointer"
                                >
                                    Tampilkan semua wilayah
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 scrollbar-none">
                            {highlightedRegions.map((reg) => {
                                const isSelected = selectedProvince === reg.slug;
                                return (
                                    <button
                                        key={reg.id}
                                        type="button"
                                        aria-pressed={isSelected}
                                        onClick={() => handleProvinceChipClick(reg.slug)}
                                        className={`flex-none inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-[#1E242B] text-white border-[#1E242B]'
                                                : 'bg-white text-[#1E242B] border-stone-200 hover:border-stone-300'
                                        }`}
                                    >
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${reg.status_dot || 'bg-[#52B788]'}`} />
                                        <span className="font-semibold">{reg.name}</span>
                                        <span
                                            className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                                                isSelected ? 'bg-white/15 text-white' : 'bg-stone-100 text-stone-600'
                                            }`}
                                        >
                                            {reg.status_label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* B. PERINGATAN UTAMA (FEATURED ALERT) */}
                {featured && !hasActiveFilters && (
                    <section aria-labelledby="featured-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
                        <div className="bg-[#F6F5F2] border-l-4 border-[#E05A2B] rounded-r-2xl p-6 sm:p-8 transition-colors">
                            <div className="flex flex-wrap items-center gap-2.5 mb-3 text-xs">
                                <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-[#E05A2B] text-white">
                                    Peringatan Utama
                                </span>
                                {renderLevelBadge(featured.level, featured.level_label)}
                                {featured.province && (
                                    <span className="inline-flex items-center gap-1 text-stone-600 font-medium">
                                        <MapPin className="w-3.5 h-3.5 text-[#E05A2B]" />
                                        {featured.province.name}
                                    </span>
                                )}
                                <span className="text-stone-400">•</span>
                                <span className="text-stone-500 font-medium">
                                    {featured.published_date_formatted}
                                </span>
                            </div>

                            <h2 id="featured-heading" className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E242B] tracking-tight leading-snug mb-3">
                                <Link
                                    href={`/peringatan-dini/${featured.slug}`}
                                    className="hover:text-[#E05A2B] transition-colors"
                                >
                                    {featured.title}
                                </Link>
                            </h2>

                            <p className="text-sm sm:text-base text-stone-700 leading-relaxed mb-4 max-w-4xl">
                                {featured.summary}
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stone-200/80 text-xs">
                                <span className="text-stone-500 font-medium">
                                    Sumber Otoritas: <strong className="text-stone-700 font-semibold">{featured.source_name}</strong>
                                </span>
                                <div className="flex flex-wrap items-center gap-4">
                                    {featured.level >= 2 && (
                                        <Link
                                            href="/edukasi?tipe=panduan"
                                            className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                                        >
                                            <ShieldCheck className="w-3.5 h-3.5 text-[#52B788]" />
                                            <span>Langkah Perlindungan Diri</span>
                                        </Link>
                                    )}
                                    <Link
                                        href={`/peringatan-dini/${featured.slug}`}
                                        className="inline-flex items-center gap-1.5 font-bold text-[#E05A2B] hover:underline transition-all"
                                    >
                                        <span>Baca Peringatan Lengkap</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* C. FILTER PERINGATAN DINI (LEVEL, PENCARIAN, WILAYAH, URUTAN) */}
                <section aria-label="Filter Peringatan Dini" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <search className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                        {/* Tabs Level Kewaspadaan */}
                        <div className="flex items-center gap-1 overflow-x-auto whitespace-nowrap pb-1 scrollbar-none">
                            {categories.map((cat) => {
                                const isActive = activeTab === cat.key;
                                return (
                                    <button
                                        key={cat.key}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() => handleCategoryClick(cat.key)}
                                        className={`flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                            isActive
                                                ? 'bg-[#1E242B] text-white border-b-2 border-[#E05A2B]'
                                                : 'text-stone-600 hover:text-[#1E242B] hover:bg-stone-200/60 border-b-2 border-transparent'
                                        }`}
                                    >
                                        <span>{cat.label}</span>
                                        <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-600'
                                            }`}>
                                            {cat.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Controls: Search, Province, Sort */}
                        <div className="flex flex-wrap items-center gap-2">
                            <form action="/peringatan-dini" method="GET" onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-56">
                                <label htmlFor="peringatan-search-q" className="sr-only">
                                    Cari peringatan dini
                                </label>
                                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    id="peringatan-search-q"
                                    name="q"
                                    type="search"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    enterKeyHint="search"
                                    placeholder="Cari peringatan dini..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#1E242B] text-[#1E242B]"
                                />
                            </form>

                            <select
                                name="provinsi"
                                value={selectedProvince}
                                onChange={handleProvinceChange}
                                aria-label="Pilih Wilayah Provinsi"
                                className="text-xs py-1.5 pl-3 pr-7 rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#1E242B] text-stone-700 font-medium cursor-pointer"
                            >
                                <option value="">Semua Wilayah</option>
                                {provinces.map((p) => (
                                    <option key={p.id} value={p.slug}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>

                            <select
                                name="sort"
                                value={selectedSort}
                                onChange={handleSortChange}
                                aria-label="Urutkan Peringatan Dini"
                                className="text-xs py-1.5 pl-3 pr-7 rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#1E242B] text-stone-700 font-medium cursor-pointer"
                            >
                                <option value="terbaru">Terbaru</option>
                                <option value="urgensi">Tingkat Urgensi</option>
                                <option value="terlama">Terlama</option>
                            </select>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilter}
                                    disabled={isSearching}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-600 bg-stone-200/70 hover:bg-stone-300 transition-colors cursor-pointer"
                                    title="Reset filter"
                                >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </search>
                </section>

                {/* D. DAFTAR PERINGATAN DINI */}
                <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    {items.length === 0 ? (
                        <div className="py-16 text-center max-w-md mx-auto">
                            <p className="text-sm font-semibold text-[#1E242B] mb-1">
                                Tidak ada peringatan dini yang sesuai
                            </p>
                            <p className="text-xs text-stone-500 mb-4 leading-relaxed">
                                Tidak ditemukan rilis peringatan dini atau status kewaspadaan dengan kriteria pencarian ini.
                            </p>
                            <button
                                type="button"
                                onClick={handleResetFilter}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E242B] text-white text-xs font-semibold hover:bg-[#E05A2B] transition-colors cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Tampilkan Semua Peringatan Dini</span>
                            </button>
                        </div>
                    ) : (
                        <div>
                            <div className="divide-y divide-stone-200">
                                {items.map((item) => (
                                    <article
                                        key={item.id}
                                        className="py-6 first:pt-2 transition-colors hover:bg-stone-100/50 -mx-4 px-4 rounded-xl group"
                                    >
                                        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-2 mb-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {renderLevelBadge(item.level, item.level_label)}
                                                {item.province ? (
                                                    <span className="text-xs font-medium text-stone-600 flex items-center gap-1">
                                                        <MapPin className="w-3 h-3 text-[#E05A2B]" />
                                                        {item.province.name}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs font-medium text-stone-500">
                                                        Seluruh Wilayah Terpantau
                                                    </span>
                                                )}
                                                <span className="text-stone-300">•</span>
                                                <span className="text-xs text-stone-500 font-medium">
                                                    {item.published_date_formatted}
                                                </span>
                                            </div>

                                            <span className="text-xs text-stone-500">
                                                Sumber: <span className="text-stone-700 font-medium">{item.source_name}</span>
                                            </span>
                                        </div>

                                        <h2 className="font-display text-lg sm:text-xl font-bold text-[#1E242B] group-hover:text-[#E05A2B] transition-colors leading-snug mb-2">
                                            <Link href={`/peringatan-dini/${item.slug}`}>
                                                {item.title}
                                            </Link>
                                        </h2>

                                        <p className="text-sm text-stone-600 leading-relaxed max-w-4xl mb-3">
                                            {item.summary}
                                        </p>

                                        <div className="flex flex-wrap items-center gap-4">
                                            <Link
                                                href={`/peringatan-dini/${item.slug}`}
                                                className="inline-flex items-center gap-1 text-xs font-bold text-[#E05A2B] hover:underline"
                                            >
                                                <span>Baca peringatan lengkap</span>
                                                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                                            </Link>

                                            {item.level >= 2 && (
                                                <Link
                                                    href="/edukasi?tipe=panduan"
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
                                                >
                                                    <ShieldCheck className="w-3.5 h-3.5 text-[#52B788]" />
                                                    <span>Panduan Keselamatan</span>
                                                </Link>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {/* Pagination */}
                            {announcements.links && announcements.links.length > 3 && (
                                <nav aria-label="Navigasi Halaman" className="pt-10 flex items-center justify-center gap-1.5 border-t border-stone-200 mt-6">
                                    {announcements.links.map((link, idx) => {
                                        const cleanLabel = link.label
                                            .replace('&laquo; Previous', '← Sebelumnya')
                                            .replace('Next &raquo;', 'Selanjutnya →');

                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={idx}
                                                    className="px-3 py-1.5 rounded-lg text-xs text-stone-400 bg-stone-100 select-none cursor-not-allowed"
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
                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                                    link.active
                                                        ? 'bg-[#1E242B] text-white'
                                                        : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-300'
                                                }`}
                                            >
                                                {cleanLabel}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            )}
                        </div>
                    )}
                </main>

                {/* Banner Tindakan Cepat Kesiapsiagaan */}
                <section aria-label="Tindakan Cepat Warga" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
                    <div className="p-6 rounded-2xl bg-[#F6F5F2] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="max-w-2xl">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                                Kesiapsiagaan Warga Saat Waspada &amp; Siaga Darurat
                            </p>
                            <p className="text-sm text-stone-600 leading-relaxed">
                                Jika wilayah Anda berstatus <strong>Waspada</strong> atau <strong>Siaga Darurat</strong>, segera pelajari protokol pemakaian masker N95, persiapan ruang bersih di rumah, dan kontak darurat 112.
                            </p>
                        </div>
                        <Link
                            href="/edukasi?tipe=panduan"
                            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#E05A2B] transition-colors"
                        >
                            <ShieldCheck className="w-4 h-4" />
                            <span>Buka Panduan Keselamatan</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </section>

                {/* Catatan Kredibilitas Sumber & Verifikasi Data */}
                <footer className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-8 border-t border-stone-200">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
                        <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-[#52B788] flex-shrink-0" />
                            <span>
                                <strong>Transparansi Sumber:</strong> Peringatan dini disinkronkan dari rilis resmi BPBD, BMKG, KLHK, dan otoritas kebencanaan terpercaya.
                            </span>
                        </div>
                        {lastUpdatedFormatted && (
                            <span className="text-stone-400">
                                Pembaruan data: {lastUpdatedFormatted}
                            </span>
                        )}
                    </div>
                </footer>
            </div>
        </PublicLayout>
    );
}
