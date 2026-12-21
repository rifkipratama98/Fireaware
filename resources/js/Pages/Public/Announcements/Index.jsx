import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Search,
    MapPin,
    ChevronRight,
    RotateCcw,
    CheckCircle2,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import {
    AlertStatusTag,
    AlertDemoTag,
    AlertDemoNotice,
    getAlertLevelStyle,
} from '@/Components/AlertStatusBadge';
import { EmptyState } from '@/Components/EmptyState';
import { ErrorState } from '@/Components/ErrorState';
import { formatIndonesiaDateTime } from '@/Lib/ispu';
import { cn } from '@/Lib/utils';

function decodePaginationLabel(rawLabel) {
    if (!rawLabel) return '';
    return String(rawLabel)
        .replace(/&laquo;\s*Previous/gi, 'Sebelumnya')
        .replace(/Next\s*&raquo;/gi, 'Selanjutnya')
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/&hellip;/g, '…')
        .replace(/Previous/gi, 'Sebelumnya')
        .replace(/Next/gi, 'Selanjutnya')
        .trim();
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
    hasDemoContent = false,
    lastUpdatedIso = null,
    lastUpdatedFormatted,
    categories = [],
    levelGuides = [],
}) {
    const [searchQuery, setSearchQuery] = useState(search || '');
    const [selectedProvince, setSelectedProvince] = useState(activeProvince?.slug || '');
    const [selectedSort, setSelectedSort] = useState(sort || 'terbaru');
    const [activeTab, setActiveTab] = useState(activeCategory || 'semua');
    const [isSearching, setIsSearching] = useState(false);
    const [fetchError, setFetchError] = useState(null);
    const lastRequestOverridesRef = useRef({});

    useEffect(() => {
        setSearchQuery(search || '');
        setSelectedProvince(activeProvince?.slug || '');
        setSelectedSort(sort || 'terbaru');
        setActiveTab(activeCategory || 'semua');
        setFetchError(null);
    }, [search, activeProvince, sort, activeCategory]);

    useEffect(() => {
        if (typeof router.on !== 'function') return undefined;

        const removeInvalid = router.on('invalid', () => {
            setIsSearching(false);
            setFetchError('Gagal memuat daftar peringatan dini. Silakan coba kembali.');
        });
        const removeException = router.on('exception', () => {
            setIsSearching(false);
            setFetchError('Koneksi terganggu saat memperbarui daftar peringatan. Periksa jaringan Anda.');
        });

        return () => {
            if (typeof removeInvalid === 'function') removeInvalid();
            if (typeof removeException === 'function') removeException();
        };
    }, []);

    const applyFilters = (overrides = {}) => {
        setIsSearching(true);
        setFetchError(null);
        lastRequestOverridesRef.current = overrides;

        const params = {
            q: overrides.q !== undefined ? overrides.q.trim() : searchQuery.trim(),
            provinsi: overrides.provinsi !== undefined ? overrides.provinsi : selectedProvince,
            kategori: overrides.kategori !== undefined ? overrides.kategori : activeTab,
            sort: overrides.sort !== undefined ? overrides.sort : selectedSort,
        };

        Object.keys(params).forEach((key) => {
            if (
                !params[key] ||
                params[key] === 'semua' ||
                params[key] === '' ||
                (key === 'sort' && params[key] === 'terbaru')
            ) {
                delete params[key];
            }
        });

        router.get('/peringatan-dini', params, {
            preserveState: true,
            preserveScroll: true,
            onError: () => {
                setFetchError('Gagal menyaring daftar peringatan dini. Silakan coba kembali.');
            },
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

    const handleQuickProvinceToggle = (slug) => {
        const nextSlug = selectedProvince === slug ? '' : slug;
        setSelectedProvince(nextSlug);
        applyFilters({ provinsi: nextSlug });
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
        setFetchError(null);
        lastRequestOverridesRef.current = {};

        router.get('/peringatan-dini', {}, {
            preserveState: true,
            preserveScroll: true,
            onError: () => {
                setFetchError('Gagal mengatur ulang filter. Silakan coba kembali.');
            },
            onFinish: () => setIsSearching(false),
        });
    };

    const hasActiveFilters = Boolean(
        searchQuery.trim() ||
        selectedProvince ||
        (activeTab && activeTab !== 'semua') ||
        (selectedSort && selectedSort !== 'terbaru')
    );

    const items = announcements?.data || [];
    const totalMatches = announcements?.total ?? items.length;
    const currentPage = announcements?.current_page ?? 1;
    const showFeaturedBanner = Boolean(!hasActiveFilters && currentPage === 1 && featured);

    // Peringatan utama tidak perlu diulang di daftar tepat di bawahnya saat halaman awal tanpa filter.
    const visibleItems = useMemo(() => {
        if (!showFeaturedBanner || !featured) {
            return items;
        }
        return items.filter((item) => item.id !== featured.id);
    }, [items, showFeaturedBanner, featured]);

    const provinceStatusMap = useMemo(() => {
        const map = new Map();
        regionalStatus.forEach((r) => {
            map.set(r.slug, r);
        });
        return map;
    }, [regionalStatus]);

    const alertProvinces = useMemo(() => {
        return regionalStatus
            .filter((r) => (r.highest_level ?? 0) >= 2)
            .sort((a, b) => (b.highest_level - a.highest_level) || a.name.localeCompare(b.name, 'id'));
    }, [regionalStatus]);

    const calmProvinceCount = Math.max(0, regionalStatus.length - alertProvinces.length);
    const activeProvinceStatus = activeProvince?.slug ? provinceStatusMap.get(activeProvince.slug) : null;
    const featuredStyle = featured ? getAlertLevelStyle(featured.level) : null;
    const featuredActionHint = featured?.action_steps?.[0] || null;
    const showDemoDisclosure = Boolean(hasDemoContent || featured?.is_demo || items.some((i) => i.is_demo));

    const emptyStateConfig = useMemo(() => {
        if (!hasActiveFilters && (stats?.total ?? 0) === 0) {
            return {
                title: 'Belum Ada Peringatan Dini Aktif',
                description: 'Saat ini belum ada peringatan karhutla maupun kabut asap yang diterbitkan untuk seluruh wilayah Indonesia.',
                action: null,
            };
        }

        if (
            activeProvince &&
            !searchQuery.trim() &&
            activeTab === 'semua' &&
            (activeProvinceStatus?.announcement_count ?? 0) === 0
        ) {
            return {
                title: `Belum Ada Peringatan Aktif di ${activeProvince.name}`,
                description: `Wilayah ${activeProvince.name} saat ini berstatus Kondusif dan belum memiliki catatan peringatan siaga aktif.`,
                action: (
                    <button
                        type="button"
                        onClick={handleResetFilter}
                        className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                    >
                        Lihat Semua Wilayah Indonesia
                    </button>
                ),
            };
        }

        return {
            title: 'Tidak Ada Peringatan yang Cocok',
            description: 'Tidak ditemukan peringatan untuk filter atau kata kunci tersebut. Coba ubah kata kunci pencarian atau pilih "Semua Wilayah Indonesia".',
            action: (
                <button
                    type="button"
                    onClick={handleResetFilter}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                >
                    Tampilkan Semua Peringatan
                </button>
            ),
        };
    }, [hasActiveFilters, stats?.total, activeProvince, searchQuery, activeTab, activeProvinceStatus]);

    const resultSummaryText = useMemo(() => {
        if (isSearching) {
            return 'Memuat daftar peringatan...';
        }
        if (showFeaturedBanner) {
            return `Menampilkan ${visibleItems.length} peringatan lainnya (total ${totalMatches} peringatan aktif)`;
        }
        return `Menampilkan ${visibleItems.length} dari ${totalMatches} peringatan ditemukan`;
    }, [isSearching, showFeaturedBanner, visibleItems.length, totalMatches]);

    return (
        <PublicLayout title="Peringatan Dini Karhutla & Kabut Asap - FireAware Indonesia">
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* 1. Header Halaman */}
                    <header className="pb-6 border-b border-[#D1D5DB] mb-6">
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
                                    Informasi status siaga kebakaran hutan, lahan, dan kabut asap per provinsi beserta langkah keselamatan warga.
                                </p>
                            </div>

                            <Link
                                href="/panduan"
                                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl border border-[#6B7280] bg-white hover:bg-[#F3F4F6] text-xs sm:text-sm font-bold text-[#1E242B] shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                            >
                                Panduan Keselamatan Asap
                            </Link>
                        </div>

                        {/* Ringkasan Wilayah Siaga (Quick Scan tanpa membuka dropdown) */}
                        {regionalStatus.length > 0 && (
                            <div className="mt-5 pt-4 border-t border-[#E5E7EB]">
                                {alertProvinces.length > 0 ? (
                                    <div className="flex flex-col gap-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <span className="font-bold text-[#1E242B]">
                                                Wilayah berstatus siaga saat ini:
                                            </span>
                                            <span className="text-[#525866]">
                                                {calmProvinceCount} provinsi lainnya berstatus Informasi atau Kondusif.
                                            </span>
                                        </div>
                                        <ul className="flex flex-wrap items-center gap-2">
                                            {alertProvinces.map((prov) => {
                                                const st = getAlertLevelStyle(prov.highest_level);
                                                const IconComp = st.Icon;
                                                const isSelected = selectedProvince === prov.slug;
                                                return (
                                                    <li key={prov.id}>
                                                        <button
                                                            type="button"
                                                            disabled={isSearching}
                                                            aria-pressed={isSelected}
                                                            onClick={() => handleQuickProvinceToggle(prov.slug)}
                                                            className={cn(
                                                                'inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]',
                                                                isSelected ? st.chipActiveClass : st.chipIdleClass
                                                            )}
                                                        >
                                                            <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                            <span>{prov.name}</span>
                                                            <span className="opacity-80 font-semibold">
                                                                ({prov.status_label})
                                                            </span>
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                ) : (
                                    <p className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#166534] font-medium">
                                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                        <span>
                                            Seluruh {regionalStatus.length} provinsi saat ini belum mencatat status Waspada maupun Siaga Darurat.
                                        </span>
                                    </p>
                                )}
                            </div>
                        )}
                    </header>

                    {/* Penanda jujur bila data simulasi/demo aktif (R-38, C-5) */}
                    {showDemoDisclosure && <AlertDemoNotice scope="list" />}

                    {/* 2. Peringatan Utama (Ditampilkan paling awal di halaman 1 tanpa filter agar langsung terlihat) */}
                    {showFeaturedBanner && featured && featuredStyle && (
                        <section aria-labelledby="featured-heading" className="mb-8">
                            <div className={cn('rounded-2xl border p-6 sm:p-8', featuredStyle.featuredBoxClass)}>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#374151] mb-3">
                                    <span className="font-bold uppercase tracking-wide text-[#1E242B]">
                                        Peringatan Utama
                                    </span>
                                    <AlertStatusTag level={featured.level} label={featured.level_label} />
                                    {featured.is_demo && <AlertDemoTag />}
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#1E242B]">
                                        <MapPin className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                                        <span>{featured.province ? featured.province.name : 'Seluruh Indonesia'}</span>
                                    </span>
                                    <span className="text-[#525866]">
                                        {formatIndonesiaDateTime(featured.published_at)}
                                    </span>
                                </div>

                                <h2
                                    id="featured-heading"
                                    className="font-display text-xl sm:text-2xl font-extrabold text-[#1E242B] leading-snug text-balance break-words mb-2.5"
                                >
                                    <Link
                                        href={`/peringatan-dini/${featured.slug}`}
                                        className="hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                    >
                                        {featured.title}
                                    </Link>
                                </h2>

                                <p className="text-sm sm:text-base text-[#1E242B] leading-relaxed max-w-prose text-pretty mb-4">
                                    {featured.summary}
                                </p>

                                {featuredActionHint && (
                                    <div className={cn('rounded-xl border px-4 py-3 mb-5 max-w-prose text-xs sm:text-sm leading-relaxed', featuredStyle.hintBoxClass)}>
                                        <strong className={cn('font-bold', featuredStyle.hintLabelClass)}>
                                            Anjuran untuk warga:
                                        </strong>{' '}
                                        {featuredActionHint}
                                    </div>
                                )}

                                <div className="pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                                    <span className="text-[#374151]">
                                        Sumber: <strong className="text-[#1E242B]">{featured.source_name}</strong>
                                    </span>

                                    <div className="flex flex-wrap items-center gap-3">
                                        {featured.province?.slug && (
                                            <Link
                                                href={`/peta-hotspot?provinsi=${featured.province.slug}`}
                                                className="inline-flex items-center min-h-[44px] px-2 font-semibold text-[#1E242B] hover:text-[#1B4332] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                Lihat Peta Hotspot {featured.province.name}
                                            </Link>
                                        )}

                                        <Link
                                            href={`/peringatan-dini/${featured.slug}`}
                                            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs sm:text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            Baca rincian lengkap
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* 3. Kontrol Pencarian & Penyaring */}
                    <search aria-label="Saring daftar peringatan dini" className="block mb-6">
                        <div className="bg-white rounded-2xl border border-[#D1D5DB] p-4 sm:p-5 space-y-3.5">
                            {/* Tab Status dengan hitungan kontekstual */}
                            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E5E7EB] pb-3.5">
                                {categories.map((cat) => {
                                    const isActive = activeTab === cat.key;
                                    return (
                                        <button
                                            key={cat.key}
                                            type="button"
                                            disabled={isSearching}
                                            aria-pressed={isActive}
                                            onClick={() => {
                                                setActiveTab(cat.key);
                                                applyFilters({ kategori: cat.key });
                                            }}
                                            className={cn(
                                                'inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]',
                                                isActive
                                                    ? 'bg-[#1E242B] text-white'
                                                    : 'text-[#374151] bg-[#F8F9FA] border border-[#D1D5DB] hover:bg-[#F3F4F6] hover:text-[#1E242B]'
                                            )}
                                        >
                                            <span>{cat.label}</span>
                                            <span className={cn('font-mono text-xs tabular-nums', isActive ? 'text-white/85' : 'text-[#525866]')}>
                                                ({cat.count})
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Cari Kata Kunci, Provinsi, Urutan */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
                                <form
                                    action="/peringatan-dini"
                                    method="GET"
                                    onSubmit={handleSearchSubmit}
                                    className="lg:col-span-5 flex items-stretch gap-2 min-w-0"
                                >
                                    {selectedProvince && (
                                        <input type="hidden" name="provinsi" value={selectedProvince} />
                                    )}
                                    {activeTab && activeTab !== 'semua' && (
                                        <input type="hidden" name="kategori" value={activeTab} />
                                    )}
                                    {selectedSort && selectedSort !== 'terbaru' && (
                                        <input type="hidden" name="sort" value={selectedSort} />
                                    )}

                                    <div className="relative flex-1 min-w-0">
                                        <label htmlFor="peringatan-search-q" className="sr-only">
                                            Cari peringatan dini
                                        </label>
                                        <Search
                                            className="w-4 h-4 text-[#525866] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                            aria-hidden="true"
                                        />
                                        <input
                                            id="peringatan-search-q"
                                            name="q"
                                            type="search"
                                            autoComplete="off"
                                            autoCorrect="off"
                                            autoCapitalize="none"
                                            spellCheck={false}
                                            enterKeyHint="search"
                                            placeholder="Cari nama kota, kabupaten, atau kata kunci..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base lg:text-sm rounded-xl bg-white border border-[#6B7280] text-[#1E242B] placeholder-[#525866] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isSearching}
                                        className="min-h-[44px] px-4 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        {isSearching ? 'Mencari...' : 'Cari'}
                                    </button>
                                </form>

                                <div className="min-w-0 lg:col-span-4">
                                    <label htmlFor="peringatan-provinsi" className="sr-only">
                                        Pilih Provinsi
                                    </label>
                                    <select
                                        id="peringatan-provinsi"
                                        name="provinsi"
                                        disabled={isSearching}
                                        value={selectedProvince}
                                        onChange={handleProvinceChange}
                                        className="w-full min-h-[44px] text-base lg:text-sm px-3 py-2 rounded-xl bg-white border border-[#6B7280] text-[#1E242B] font-semibold cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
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

                                <div className="flex items-stretch gap-2 min-w-0 lg:col-span-3">
                                    <div className="flex-1 min-w-0">
                                        <label htmlFor="peringatan-sort" className="sr-only">
                                            Urutkan
                                        </label>
                                        <select
                                            id="peringatan-sort"
                                            name="sort"
                                            disabled={isSearching}
                                            value={selectedSort}
                                            onChange={handleSortChange}
                                            className="w-full min-h-[44px] text-base lg:text-sm px-3 py-2 rounded-xl bg-white border border-[#6B7280] text-[#1E242B] font-semibold cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E242B]"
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
                                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-[#F3F4F6] transition-colors cursor-pointer shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Reset</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </search>

                    {/* 4. Daftar Peringatan Dini */}
                    <section aria-labelledby="announcement-list-heading">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                            <h2 id="announcement-list-heading" className="text-base sm:text-lg font-bold font-display text-[#1E242B]">
                                {showFeaturedBanner ? 'Peringatan Lainnya' : 'Daftar Peringatan Dini'}
                            </h2>
                            <p className="text-xs sm:text-sm text-[#525866]" aria-live="polite">
                                {resultSummaryText}
                            </p>
                        </div>

                        {fetchError ? (
                            <ErrorState
                                title="Gagal Memuat Peringatan Dini"
                                description={fetchError}
                                onRetry={() => applyFilters(lastRequestOverridesRef.current)}
                            />
                        ) : items.length === 0 ? (
                            <EmptyState
                                title={emptyStateConfig.title}
                                description={emptyStateConfig.description}
                                action={emptyStateConfig.action}
                            />
                        ) : visibleItems.length === 0 && showFeaturedBanner ? (
                            <div className="bg-white rounded-2xl border border-[#D1D5DB] px-5 py-4 text-xs sm:text-sm text-[#374151]">
                                Semua peringatan aktif saat ini sudah tampil pada bagian <strong>Peringatan Utama</strong> di atas.
                            </div>
                        ) : (
                            <ul
                                className={cn(
                                    'bg-white rounded-2xl border border-[#D1D5DB] divide-y divide-[#E5E7EB] transition-opacity duration-150',
                                    isSearching && 'opacity-60 pointer-events-none'
                                )}
                            >
                                {visibleItems.map((item) => (
                                    <li key={item.id}>
                                        <article className="relative group p-5 sm:p-6 transition-colors hover:bg-[#F6F5F2]/80 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#1E242B]">
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <AlertStatusTag level={item.level} label={item.level_label} />
                                                    {item.is_demo && <AlertDemoTag />}
                                                    <span className="inline-flex items-center gap-1 font-semibold text-[#1E242B]">
                                                        <MapPin className="w-3.5 h-3.5 text-[#525866]" aria-hidden="true" />
                                                        <span>{item.province ? item.province.name : 'Seluruh Indonesia'}</span>
                                                    </span>
                                                </div>
                                                <span className="text-[#525866]">
                                                    {formatIndonesiaDateTime(item.published_at)}
                                                </span>
                                            </div>

                                            <h3 className="font-display text-lg font-bold text-[#1E242B] leading-snug text-balance break-words mb-1.5">
                                                <Link
                                                    href={`/peringatan-dini/${item.slug}`}
                                                    className="after:absolute after:inset-0 group-hover:text-[#1B4332] group-hover:underline focus-visible:outline-none"
                                                >
                                                    {item.title}
                                                </Link>
                                            </h3>

                                            <p className="text-sm text-[#374151] leading-relaxed max-w-prose text-pretty mb-3">
                                                {item.summary}
                                            </p>

                                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                <span className="text-[#525866]">
                                                    Sumber: <span className="font-semibold text-[#1E242B]">{item.source_name}</span>
                                                </span>
                                                <span
                                                    aria-hidden="true"
                                                    className="inline-flex items-center gap-1 font-bold text-[#B93F14] group-hover:underline"
                                                >
                                                    <span>Baca rincian</span>
                                                    <ChevronRight className="w-3.5 h-3.5" />
                                                </span>
                                            </div>
                                        </article>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {/* Pagination */}
                        {announcements?.links && announcements.links.length > 3 && (
                            <nav
                                aria-label="Navigasi Halaman Peringatan Dini"
                                className="pt-8 flex flex-wrap items-center justify-center gap-2"
                            >
                                {announcements.links.map((link, idx) => {
                                    const cleanLabel = decodePaginationLabel(link.label);
                                    const isEllipsis = cleanLabel === '…' || cleanLabel === '...';

                                    if (isEllipsis) {
                                        return (
                                            <span
                                                key={idx}
                                                aria-hidden="true"
                                                className="inline-flex items-center justify-center min-h-[44px] px-2 text-xs font-semibold text-[#525866] select-none"
                                            >
                                                …
                                            </span>
                                        );
                                    }

                                    if (!link.url) {
                                        return (
                                            <span
                                                key={idx}
                                                aria-disabled="true"
                                                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-medium text-[#525866] bg-[#E5E7EB] select-none cursor-not-allowed"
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
                                                'inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]',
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

                    {/* 5. Panduan Arti Tingkat Kewaspadaan (Memanfaatkan prop levelGuides secara terstruktur) */}
                    {levelGuides.length > 0 && (
                        <section
                            aria-labelledby="level-guides-heading"
                            className="mt-10 rounded-2xl border border-[#D1D5DB] bg-[#F6F5F2] p-5 sm:p-6"
                        >
                            <h2 id="level-guides-heading" className="font-display text-base sm:text-lg font-bold text-[#1E242B] mb-1">
                                Arti Tingkat Peringatan &amp; Langkah Warga
                            </h2>
                            <p className="text-xs sm:text-sm text-[#374151] mb-4">
                                Setiap tingkat status menjelaskan kondisi di lapangan serta tindakan keselamatan yang disarankan.
                            </p>

                            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                                {levelGuides.map((guide) => (
                                    <li
                                        key={guide.key}
                                        className="rounded-xl bg-white border border-[#D1D5DB] p-4 flex flex-col justify-between gap-3"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <AlertStatusTag level={guide.level} label={guide.label} />
                                                <span className="text-xs font-mono font-semibold text-[#525866] tabular-nums">
                                                    {guide.count} aktif
                                                </span>
                                            </div>
                                            <p className="text-xs sm:text-sm text-[#374151] leading-relaxed mb-2">
                                                {guide.description}
                                            </p>
                                        </div>
                                        <p className="text-xs text-[#1E242B] pt-2.5 border-t border-[#E5E7EB] leading-relaxed">
                                            <strong className="font-semibold">Tindakan warga:</strong> {guide.citizen_action}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* 6. Footer Transparansi Sumber Ringkas */}
                    <footer className="mt-8 pt-6 border-t border-[#D1D5DB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#525866]">
                        <span>
                            {showDemoDisclosure
                                ? 'Data bertanda Data Demo adalah simulasi pengujian sistem; peringatan operasional merujuk pada rilis resmi BPBD, BMKG, KLHK, dan pemerintah daerah.'
                                : 'Seluruh peringatan bersumber dari pengumuman resmi BPBD, BMKG, KLHK, dan pemerintah daerah.'}
                        </span>
                        {(lastUpdatedIso || lastUpdatedFormatted) && (
                            <span className="shrink-0">
                                Diperbarui:{' '}
                                <strong className="text-[#1E242B]">
                                    {lastUpdatedIso ? formatIndonesiaDateTime(lastUpdatedIso) : lastUpdatedFormatted}
                                </strong>
                            </span>
                        )}
                    </footer>
                </div>
            </div>
        </PublicLayout>
    );
}
