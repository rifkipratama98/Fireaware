import React, { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    ChevronRight,
    ExternalLink,
    Layers,
    PlayCircle,
    RotateCcw,
    Search,
    ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { VisualEducationSection } from '@/Components/Education/VisualEducationSection';
import { SafetyInteractiveSection } from '@/Components/Guides/SafetyInteractiveSection';
import { ImageWithFallback } from '@/Components/ImageWithFallback';
import { EmptyState } from '@/Components/EmptyState';

export default function EducationIndex({
    articles,
    featuredArticle,
    typeTabs = [],
    activeType = 'semua',
    categories = [],
    activeCategory = null,
    search = '',
    sort = 'terbaru',
    totalCount = 0,
    empty_message = 'Tidak Ada Materi yang Ditemukan',
}) {
    const [selectedType, setSelectedType] = useState(activeType || 'semua');
    const [searchQuery, setSearchQuery] = useState(search || '');
    const [selectedSort, setSelectedSort] = useState(sort || 'terbaru');
    const [activeCategoryKey, setActiveCategoryKey] = useState(activeCategory || 'semua');
    const [isSearching, setIsSearching] = useState(false);

    const activePillarRef = useRef(null);
    const activeCatRef = useRef(null);

    useEffect(() => {
        setSelectedType(activeType || 'semua');
        setSearchQuery(search || '');
        setSelectedSort(sort || 'terbaru');
        setActiveCategoryKey(activeCategory || 'semua');
    }, [activeType, search, activeCategory, sort]);

    useEffect(() => {
        activePillarRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }, [selectedType]);

    useEffect(() => {
        activeCatRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }, [activeCategoryKey]);

    const applyFilters = (overrides = {}, onDone = null) => {
        setIsSearching(true);
        const nextType = overrides.tipe !== undefined ? overrides.tipe : selectedType;
        const nextCat = overrides.kategori !== undefined ? overrides.kategori : activeCategoryKey;
        const nextQuery = overrides.q !== undefined ? overrides.q : searchQuery;
        const nextSort = overrides.sort !== undefined ? overrides.sort : selectedSort;

        const params = {};
        if (nextType && nextType !== 'semua') params.tipe = nextType;
        if (nextCat && nextCat !== 'semua') params.kategori = nextCat;
        if (nextQuery && nextQuery.trim() !== '') params.q = nextQuery.trim();
        if (nextSort && nextSort !== 'terbaru') params.sort = nextSort;

        router.get('/edukasi', params, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => {
                setIsSearching(false);
                if (typeof onDone === 'function') {
                    onDone();
                }
            },
        });
    };

    const handleTypeChange = (typeKey, scrollToInteractive = false) => {
        setSelectedType(typeKey);
        setActiveCategoryKey('semua');
        applyFilters({ tipe: typeKey, kategori: 'semua' }, () => {
            if (!scrollToInteractive) return;
            window.requestAnimationFrame(() => {
                const target = document.getElementById('interactive-module');
                if (!target) return;
                const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
            });
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (e.nativeEvent?.isComposing) return;
        applyFilters({ q: searchQuery });
    };

    const handleCategoryClick = (key) => {
        setActiveCategoryKey(key);
        applyFilters({ kategori: key });
    };

    const handleSortChange = (e) => {
        const val = e.target.value;
        setSelectedSort(val);
        applyFilters({ sort: val });
    };

    const handleResetFilter = () => {
        setSearchQuery('');
        setSelectedSort('terbaru');
        setActiveCategoryKey('semua');
        setIsSearching(true);

        const resetParams = selectedType && selectedType !== 'semua' ? { tipe: selectedType } : {};
        router.get('/edukasi', resetParams, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsSearching(false),
        });
    };

    const hasActiveFilters = Boolean(
        searchQuery ||
        (activeCategoryKey && activeCategoryKey !== 'semua') ||
        (selectedSort && selectedSort !== 'terbaru')
    );

    const items = articles?.data || [];
    const currentPage = articles?.current_page || 1;
    const totalResults = articles?.total ?? items.length;
    const showFeaturedBlock = Boolean(featuredArticle && !hasActiveFilters && currentPage === 1);

    // Hindari duplikasi item unggulan di daftar tepat di bawahnya saat halaman 1 tanpa filter aktif.
    const visibleItems = showFeaturedBlock
        ? items.filter((item) => item.uid !== featuredArticle.uid)
        : items;

    const resolvedTypeTabs = typeTabs.length > 0 ? typeTabs : [
        { key: 'semua', label: 'Semua Materi', count: totalCount },
        { key: 'edukasi', label: 'Edukasi Karhutla', count: 0 },
        { key: 'panduan', label: 'Panduan Keselamatan', count: 0 },
    ];

    const pillarIcon = (key) => {
        if (key === 'edukasi') return BookOpen;
        if (key === 'panduan') return ShieldCheck;
        return Layers;
    };

    const heroMeta = {
        semua: {
            eyebrow: 'Pusat Literasi & Kesiapsiagaan Masyarakat',
            eyebrowColor: 'text-[#1B4332]',
            title: 'Edukasi & Panduan Karhutla',
            description:
                'Pusat informasi terpadu untuk memahami karakteristik ekosistem gambut, penyebab kebakaran hutan dan lahan, serta protokol praktis keselamatan diri dan keluarga saat terjadi paparan kabut asap.',
            image: '/images/forest-canopy.jpg',
            imageCaption: 'Perlindungan ekosistem hutan, lahan gambut, dan kesiapsiagaan masyarakat Indonesia',
        },
        edukasi: {
            eyebrow: 'Platform Literasi Lingkungan',
            eyebrowColor: 'text-[#1B4332]',
            title: 'Edukasi & Literasi Karhutla',
            description:
                'Memahami penyebab kebakaran hutan dan lahan, karakteristik ekosistem gambut Indonesia, dampak ekologis, serta langkah nyata pencegahan dan pemulihan lingkungan.',
            image: '/images/forest-canopy.jpg',
            imageCaption: 'Kanopi hutan tropis dan ekosistem lahan gambut Indonesia',
        },
        panduan: {
            eyebrow: 'Protokol Mitigasi & Kesiapsiagaan',
            eyebrowColor: 'text-[#B93F14]',
            title: 'Panduan Keselamatan Karhutla',
            description:
                'Langkah perlindungan diri, keluarga, dan lingkungan dari risiko kebakaran hutan, lahan gambut, serta paparan kabut asap berbahaya berdasarkan rujukan resmi.',
            image: '/images/smoke-haze.jpg',
            imageCaption: 'Protokol perlindungan pernapasan dan kesiapsiagaan darurat asap',
        },
    }[selectedType] || {
        eyebrow: 'Pusat Literasi & Kesiapsiagaan Masyarakat',
        eyebrowColor: 'text-[#1B4332]',
        title: 'Edukasi & Panduan Karhutla',
        description:
            'Pusat informasi terpadu untuk memahami ekosistem gambut dan protokol keselamatan masyarakat.',
        image: '/images/forest-canopy.jpg',
        imageCaption: 'Edukasi dan Panduan Keselamatan FireAware Indonesia',
    };

    const isGuideItem = (item) => item?.content_type === 'panduan';

    return (
        <PublicLayout title="Edukasi & Panduan Karhutla - FireAware Indonesia">
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-20 selection:bg-[#1B4332]/15 selection:text-[#1B4332]">
                {/* A. HEADER HALAMAN & KONTEKS */}
                <header className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
                    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#4B5563] font-medium">
                        <Link
                            href="/"
                            className="min-h-[44px] inline-flex items-center px-1 -ml-1 hover:text-[#1E242B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded transition-colors"
                        >
                            Beranda
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-[#6B7280]" aria-hidden="true" />
                        <span className="text-[#1E242B] font-semibold">Edukasi &amp; Panduan</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center pb-6 border-b border-[#D1D5DB]">
                        <div className="lg:col-span-7">
                            <p className={`text-xs font-bold tracking-wider uppercase mb-2 ${heroMeta.eyebrowColor}`}>
                                {heroMeta.eyebrow}
                            </p>
                            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E242B] tracking-tight leading-tight mb-3">
                                {heroMeta.title}
                            </h1>
                            <p className="text-sm sm:text-base text-[#374151] leading-relaxed max-w-prose">
                                {heroMeta.description}
                            </p>
                        </div>

                        <div className="lg:col-span-5">
                            <figure className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-stone-200 border border-[#D1D5DB]">
                                <ImageWithFallback
                                    src={heroMeta.image}
                                    alt={heroMeta.title}
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                                <figcaption className="absolute bottom-3 left-3.5 right-3.5 text-xs text-white font-medium leading-snug">
                                    {heroMeta.imageCaption}
                                </figcaption>
                            </figure>
                        </div>
                    </div>
                </header>

                {/* B. NAVIGASI PILAR, SUB-KATEGORI, DAN PENCARIAN SATU PINTU (DI ATAS MATERI UNGGULAN) */}
                <section aria-label="Navigasi dan Filter Materi" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <div className="bg-white rounded-2xl border border-[#D1D5DB] p-4 sm:p-5 shadow-xs space-y-4">
                        {/* Tab Pilar Utama */}
                        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-4" role="group" aria-label="Pilih pilar materi">
                            {resolvedTypeTabs.map((tab) => {
                                const isSelected = selectedType === tab.key;
                                const IconComponent = pillarIcon(tab.key);

                                const activeClasses =
                                    tab.key === 'panduan'
                                        ? 'bg-[#B93F14] text-white border-[#B93F14]'
                                        : tab.key === 'edukasi'
                                            ? 'bg-[#1B4332] text-white border-[#1B4332]'
                                            : 'bg-[#1E242B] text-white border-[#1E242B]';

                                return (
                                    <button
                                        key={tab.key}
                                        ref={isSelected ? activePillarRef : null}
                                        type="button"
                                        aria-pressed={isSelected}
                                        onClick={() => handleTypeChange(tab.key)}
                                        className={`min-h-[44px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                            isSelected
                                                ? activeClasses
                                                : 'bg-[#F8F9FA] text-[#374151] border-[#D1D5DB] hover:bg-stone-100 hover:text-[#1E242B]'
                                        }`}
                                    >
                                        <IconComponent className="w-4 h-4 shrink-0" aria-hidden="true" />
                                        <span>{tab.label}</span>
                                        <span
                                            className={`text-[11px] px-2 py-0.5 rounded-full font-bold tabular-nums ${
                                                isSelected ? 'bg-white/20 text-white' : 'bg-stone-200 text-[#1E242B]'
                                            }`}
                                        >
                                            {tab.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Toolbar Search & Sort */}
                        <search className="space-y-3">
                            <form
                                action="/edukasi"
                                method="GET"
                                onSubmit={handleSearchSubmit}
                                className="grid grid-cols-1 lg:grid-cols-12 gap-3"
                            >
                                {selectedType && selectedType !== 'semua' && (
                                    <input type="hidden" name="tipe" value={selectedType} />
                                )}
                                {activeCategoryKey && activeCategoryKey !== 'semua' && (
                                    <input type="hidden" name="kategori" value={activeCategoryKey} />
                                )}

                                <div className="lg:col-span-7 flex flex-col sm:flex-row gap-2">
                                    <div className="relative flex-1">
                                        <label htmlFor="unified-search-q" className="sr-only">
                                            Cari artikel edukasi atau panduan keselamatan
                                        </label>
                                        <Search className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                                        <input
                                            id="unified-search-q"
                                            name="q"
                                            type="search"
                                            autoComplete="off"
                                            autoCorrect="off"
                                            autoCapitalize="none"
                                            spellCheck={false}
                                            enterKeyHint="search"
                                            placeholder="Cari topik gambut, masker N95, hukum, atau kata kunci..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full min-h-[44px] pl-10 pr-3 py-2 text-sm rounded-xl bg-white border border-[#6B7280] text-[#1E242B] placeholder:text-[#525866] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isSearching}
                                        className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                    >
                                        {isSearching ? 'Mencari...' : 'Cari'}
                                    </button>
                                </div>

                                <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center gap-2">
                                    <div className="flex-1 min-w-[160px]">
                                        <label htmlFor="unified-sort" className="sr-only">
                                            Urutkan materi
                                        </label>
                                        <select
                                            id="unified-sort"
                                            name="sort"
                                            value={selectedSort}
                                            onChange={handleSortChange}
                                            className="w-full min-h-[44px] text-sm py-2 px-3 rounded-xl bg-white border border-[#6B7280] text-[#1E242B] font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
                                        >
                                            <option value="terbaru">Urutkan: Terbaru</option>
                                            <option value="populer">Urutkan: Waktu Baca Terpanjang</option>
                                            <option value="terlama">Urutkan: Terlama</option>
                                        </select>
                                    </div>

                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            onClick={handleResetFilter}
                                            disabled={isSearching}
                                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-stone-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                        >
                                            <RotateCcw className="w-4 h-4" aria-hidden="true" />
                                            <span>Reset</span>
                                        </button>
                                    )}
                                </div>
                            </form>

                            {/* Sub-kategori (Single-row scrollable desktop & mobile friendly) */}
                            {categories.length > 0 && (
                                <div className="pt-1">
                                    <p className="text-xs font-semibold text-[#4B5563] mb-2">
                                        Filter Topik Pembahasan:
                                    </p>
                                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                        {categories.map((cat) => {
                                            const isActive = activeCategoryKey === cat.key;
                                            const isPanduanCat = selectedType === 'panduan' || cat.content_type === 'panduan';
                                            const activeSubClass = isPanduanCat
                                                ? 'bg-[#B93F14] text-white border-[#B93F14]'
                                                : 'bg-[#1B4332] text-white border-[#1B4332]';

                                            return (
                                                <button
                                                    key={cat.key}
                                                    ref={isActive ? activeCatRef : null}
                                                    type="button"
                                                    aria-pressed={isActive}
                                                    onClick={() => handleCategoryClick(cat.key)}
                                                    className={`min-h-[44px] flex-none inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                                        isActive
                                                            ? activeSubClass
                                                            : 'bg-[#F8F9FA] text-[#374151] border-[#D1D5DB] hover:bg-stone-100 hover:text-[#1E242B]'
                                                    }`}
                                                >
                                                    <span>{cat.name}</span>
                                                    <span
                                                        className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold tabular-nums ${
                                                            isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-[#1E242B]'
                                                        }`}
                                                    >
                                                        {cat.count}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563] pt-1" aria-live="polite">
                                <span>
                                    Menampilkan <strong className="text-[#1E242B]">{totalResults}</strong> materi
                                    {hasActiveFilters ? ' sesuai filter aktif' : ''}.
                                </span>
                                {selectedType === 'semua' && (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => handleTypeChange('edukasi', true)}
                                            className="min-h-[44px] inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                        >
                                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Buka Kuis &amp; Mitos Karhutla</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleTypeChange('panduan', true)}
                                            className="min-h-[44px] inline-flex items-center gap-1 font-semibold text-[#B93F14] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                        >
                                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Buka Checklist Keselamatan &amp; FAQ</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </search>
                    </div>
                </section>

                {/* C. MATERI UNGGULAN (EDITORIAL LEAD) */}
                {showFeaturedBlock && (
                    <section aria-labelledby="featured-item-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
                        <div className="bg-white rounded-2xl border border-[#D1D5DB] overflow-hidden shadow-xs">
                            <div className="grid grid-cols-1 md:grid-cols-12">
                                <div className="md:col-span-5 bg-stone-200 aspect-[16/10] md:aspect-auto">
                                    <ImageWithFallback
                                        src={featuredArticle.image_url || featuredArticle.thumbnail_image}
                                        alt={featuredArticle.image_caption || featuredArticle.title}
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
                                            <span
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold uppercase tracking-wider text-white ${
                                                    isGuideItem(featuredArticle) ? 'bg-[#B93F14]' : 'bg-[#1B4332]'
                                                }`}
                                            >
                                                {featuredArticle.featured_badge || (isGuideItem(featuredArticle) ? 'Panduan Utama' : 'Artikel Pilihan')}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold border ${
                                                    isGuideItem(featuredArticle)
                                                        ? 'bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]'
                                                        : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                                                }`}
                                            >
                                                {isGuideItem(featuredArticle) ? (
                                                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                ) : (
                                                    <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                )}
                                                <span>
                                                    {featuredArticle.content_type_label || (isGuideItem(featuredArticle) ? 'Panduan Keselamatan' : 'Edukasi Lingkungan')}
                                                </span>
                                            </span>
                                            <span className="text-[#374151] font-semibold">
                                                {featuredArticle.category_label}
                                            </span>
                                            <span className="text-[#4B5563]">
                                                • {featuredArticle.reading_time_minutes} mnt baca
                                            </span>
                                            {isGuideItem(featuredArticle) && featuredArticle.video_url && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]">
                                                    <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                    <span>Video YouTube</span>
                                                </span>
                                            )}
                                        </div>

                                        <h2 id="featured-item-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1E242B] tracking-tight leading-snug mb-3">
                                            <Link
                                                href={featuredArticle.url || `/edukasi/${featuredArticle.slug}`}
                                                className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                            >
                                                {featuredArticle.title}
                                            </Link>
                                        </h2>

                                        <p className="text-sm text-[#374151] leading-relaxed max-w-prose line-clamp-3">
                                            {featuredArticle.summary}
                                        </p>
                                    </div>

                                    <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                                        <span className="text-xs text-[#4B5563]">
                                            {featuredArticle.meta_label || 'Penulis'}:{' '}
                                            <strong className="text-[#1E242B] font-semibold">
                                                {featuredArticle.meta_value || featuredArticle.author || featuredArticle.source_name}
                                            </strong>
                                            {!isGuideItem(featuredArticle) && featuredArticle.source_name && (
                                                <>
                                                    {' '}• Sumber:{' '}
                                                    <strong className="text-[#1E242B] font-semibold">
                                                        {featuredArticle.source_name}
                                                    </strong>
                                                </>
                                            )}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {featuredArticle.source_url && (
                                                <a
                                                    href={featuredArticle.source_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F8F9FA] text-[#1E242B] border border-[#D1D5DB] hover:border-[#1B4332] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                                >
                                                    <span>Sumber Resmi</span>
                                                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                                </a>
                                            )}
                                            {isGuideItem(featuredArticle) && featuredArticle.video_url && (
                                                <a
                                                    href={featuredArticle.video_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#991B1B] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                                >
                                                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                                                    <span>Tonton di YouTube</span>
                                                </a>
                                            )}
                                            <Link
                                                href={featuredArticle.url || `/edukasi/${featuredArticle.slug}`}
                                                className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                                    isGuideItem(featuredArticle)
                                                        ? 'bg-[#B93F14] hover:bg-[#99320F]'
                                                        : 'bg-[#1B4332] hover:bg-[#143326]'
                                                }`}
                                            >
                                                <span>{featuredArticle.featured_cta || 'Baca selengkapnya'}</span>
                                                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* D. DAFTAR KATALOG TERPADU */}
                <section aria-labelledby="catalog-list-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
                    {items.length === 0 ? (
                        <EmptyState
                            title={empty_message}
                            description="Tidak ditemukan artikel edukasi maupun panduan keselamatan dengan kata kunci atau topik tersebut."
                            action={
                                <button
                                    type="button"
                                    onClick={handleResetFilter}
                                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E242B] text-white text-sm font-semibold hover:bg-[#1B4332] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                                    <span>Tampilkan Semua Materi</span>
                                </button>
                            }
                        />
                    ) : (
                        <div>
                            {visibleItems.length > 0 && (
                                <>
                                    <div className="flex items-center justify-between gap-2 mb-4">
                                        <h2 id="catalog-list-heading" className="font-display text-lg sm:text-xl font-bold text-[#1E242B]">
                                            {showFeaturedBlock ? 'Materi Lainnya' : 'Daftar Materi'}
                                        </h2>
                                    </div>

                                    <div className="space-y-4">
                                        {visibleItems.map((item) => {
                                            const isGuide = isGuideItem(item);
                                            const itemUrl = item.url || (isGuide ? `/panduan/${item.slug}` : `/edukasi/${item.slug}`);

                                            return (
                                                <article
                                                    key={item.uid || `${item.content_type || 'edu'}-${item.id}`}
                                                    className={`bg-white rounded-xl border border-[#D1D5DB] border-l-4 p-5 sm:p-6 hover:border-[#9CA3AF] transition-colors ${
                                                        isGuide ? 'border-l-[#B93F14]' : 'border-l-[#1B4332]'
                                                    }`}
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span
                                                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold border ${
                                                                    isGuide
                                                                        ? 'bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]'
                                                                        : 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]'
                                                                }`}
                                                            >
                                                                {isGuide ? (
                                                                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                                ) : (
                                                                    <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                                )}
                                                                <span>
                                                                    {item.content_type_label || (isGuide ? 'Panduan Keselamatan' : 'Edukasi Lingkungan')}
                                                                </span>
                                                            </span>

                                                            <span className="font-semibold text-[#1E242B]">
                                                                {item.category_label}
                                                            </span>
                                                            <span className="text-[#4B5563]">
                                                                • {item.published_date_formatted}
                                                            </span>
                                                            <span className="text-[#4B5563]">
                                                                • {item.reading_time_minutes} mnt baca
                                                            </span>
                                                            {isGuide && item.video_url && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]">
                                                                    <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                                                    <span>Video YouTube</span>
                                                                </span>
                                                            )}
                                                        </div>

                                                        <span className="text-[#4B5563]">
                                                            {item.meta_label || (isGuide ? 'Rujukan' : 'Penulis')}:{' '}
                                                            <strong className="text-[#1E242B] font-semibold">
                                                                {item.meta_value || item.author || item.source_name}
                                                            </strong>
                                                            {!isGuide && item.source_name && (
                                                                <>
                                                                    {' '}• Sumber:{' '}
                                                                    <strong className="text-[#1E242B] font-semibold">
                                                                        {item.source_name}
                                                                    </strong>
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>

                                                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#1E242B] leading-snug mb-2">
                                                        <Link
                                                            href={itemUrl}
                                                            className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] rounded"
                                                        >
                                                            {item.title}
                                                        </Link>
                                                    </h3>

                                                    <p className="text-sm text-[#374151] leading-relaxed max-w-prose mb-4 line-clamp-2">
                                                        {item.summary}
                                                    </p>

                                                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E5E7EB]">
                                                        <Link
                                                            href={itemUrl}
                                                            className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                                                isGuide
                                                                    ? 'bg-[#FFEDD5] text-[#9A3412] hover:bg-[#B93F14] hover:text-white'
                                                                    : 'bg-[#DCFCE7] text-[#166534] hover:bg-[#1B4332] hover:text-white'
                                                            }`}
                                                        >
                                                            <span>{item.read_cta || (isGuide ? 'Baca panduan' : 'Baca artikel')}</span>
                                                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                                        </Link>

                                                        <div className="flex flex-wrap items-center gap-2">
                                                            {item.source_url && (
                                                                <a
                                                                    href={item.source_url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F8F9FA] text-[#1E242B] border border-[#D1D5DB] hover:border-[#1B4332] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                                                >
                                                                    <span>Sumber Resmi{item.source_host ? ` (${item.source_host})` : ''}</span>
                                                                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                                                </a>
                                                            )}
                                                            {isGuide && item.video_url && (
                                                                <a
                                                                    href={item.video_url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#991B1B] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                                                >
                                                                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                                                                    <span>Tonton di YouTube</span>
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                </>
                            )}

                            {/* Pagination */}
                            {articles?.links && articles.links.length > 3 && (
                                <nav aria-label="Navigasi Halaman" className="pt-8 flex flex-wrap items-center justify-center gap-1.5 mt-6 border-t border-[#D1D5DB]">
                                    {articles.links.map((link, idx) => {
                                        const cleanLabel = link.label
                                            .replace('&laquo; Previous', 'Sebelumnya')
                                            .replace('Next &raquo;', 'Selanjutnya');

                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={idx}
                                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-medium text-[#525866] bg-stone-100 border border-[#E5E7EB] select-none cursor-not-allowed"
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
                                                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                                    link.active
                                                        ? 'bg-[#1E242B] text-white'
                                                        : 'bg-white text-[#1E242B] hover:bg-stone-100 border border-[#6B7280]'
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
                </section>

                {/* E. MODUL INTERAKTIF SESUAI PILAR AKTIF */}
                {selectedType === 'edukasi' && (
                    <section id="interactive-module" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-[#D1D5DB]">
                        <VisualEducationSection />
                    </section>
                )}

                {selectedType === 'panduan' && (
                    <section id="interactive-module" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-[#D1D5DB]">
                        <SafetyInteractiveSection />
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
