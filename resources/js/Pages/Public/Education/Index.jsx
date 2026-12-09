import React, { useState, useEffect, useRef } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Search,
    ArrowRight,
    RotateCcw,
    ChevronRight,
    BookOpen,
    ShieldCheck,
    Layers,
} from 'lucide-react';
import { PublicLayout } from '@/Layouts/PublicLayout';
import { VisualEducationSection } from '@/Components/Education/VisualEducationSection';
import { SafetyInteractiveSection } from '@/Components/Guides/SafetyInteractiveSection';
import { ImageWithFallback } from '@/Components/ImageWithFallback';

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

    const applyFilters = (overrides = {}) => {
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
            onFinish: () => setIsSearching(false),
        });
    };

    const handleTypeChange = (typeKey) => {
        setSelectedType(typeKey);
        setActiveCategoryKey('semua');
        applyFilters({ tipe: typeKey, kategori: 'semua' });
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
            imageCaption: 'Perlindungan ekosistem gambut & kesiapsiagaan masyarakat Indonesia',
        },
        edukasi: {
            eyebrow: 'Platform Literasi Lingkungan',
            eyebrowColor: 'text-[#52B788]',
            title: 'Edukasi & Literasi Karhutla',
            description:
                'Memahami penyebab kebakaran hutan dan lahan, karakteristik ekosistem gambut Kalimantan, dampak ekologis, serta langkah nyata pencegahan dan pemulihan lingkungan.',
            image: '/images/forest-canopy.jpg',
            imageCaption: 'Kanopi hutan hujan tropis & lahan gambut Kalimantan',
        },
        panduan: {
            eyebrow: 'Protokol Mitigasi & Kesiapsiagaan',
            eyebrowColor: 'text-[#E05A2B]',
            title: 'Panduan Keselamatan Karhutla',
            description:
                'Langkah perlindungan diri, keluarga, dan lingkungan dari risiko kebakaran hutan, lahan gambut, serta paparan kabut asap berbahaya berdasarkan rujukan resmi.',
            image: '/images/smoke-haze.jpg',
            imageCaption: 'Protokol perlindungan pernapasan & kesiapsiagaan darurat asap',
        },
    }[selectedType] || {
        eyebrow: 'Pusat Literasi & Kesiapsiagaan Masyarakat',
        eyebrowColor: 'text-[#1B4332]',
        title: 'Edukasi & Panduan Karhutla',
        description:
            'Pusat informasi terpadu untuk memahami ekosistem gambut dan protokol keselamatan masyarakat.',
        image: '/images/forest-canopy.jpg',
        imageCaption: 'Edukasi & Panduan Keselamatan FireAware',
    };

    const isGuideItem = (item) => item?.content_type === 'panduan';

    return (
        <PublicLayout title="Edukasi & Panduan Karhutla - FireAware Indonesia">
            <div className="min-h-screen bg-[#F8F9FA] text-[#1E242B] pt-28 sm:pt-32 pb-24 selection:bg-[#52B788]/20 selection:text-[#1B4332]">
                {/* A. HERO EDUKASI & PANDUAN TERPADU */}
                <header className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-stone-500 font-medium">
                        <Link href="/" className="hover:text-[#1E242B] transition-colors">
                            Beranda
                        </Link>
                        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                        <span className="text-[#1E242B] font-semibold">Edukasi &amp; Panduan</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-stone-200">
                        <div className="lg:col-span-7">
                            <p className={`text-xs font-semibold tracking-wider uppercase mb-2 ${heroMeta.eyebrowColor}`}>
                                {heroMeta.eyebrow}
                            </p>
                            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-[#1E242B] tracking-tight leading-tight mb-4">
                                {heroMeta.title}
                            </h1>
                            <p className="text-base sm:text-lg text-stone-600 font-normal leading-relaxed">
                                {heroMeta.description}
                            </p>
                        </div>

                        <div className="lg:col-span-5">
                            <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-stone-100 border border-stone-200">
                                <ImageWithFallback
                                    src={heroMeta.image}
                                    alt={heroMeta.title}
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                                <p className="absolute bottom-2.5 left-3 text-[11px] text-white/90 font-medium">
                                    {heroMeta.imageCaption}
                                </p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* B. SEGMENTED TAB PILAR UTAMA (SEMUA MATERI / EDUKASI KARHUTLA / PANDUAN KESELAMATAN) */}
                <section aria-label="Pilar Materi Utama" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
                    <div className="bg-[#F6F5F2] p-1.5 rounded-2xl border border-stone-200/80 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
                        {resolvedTypeTabs.map((tab) => {
                            const isSelected = selectedType === tab.key;
                            const IconComponent = pillarIcon(tab.key);

                            const activeClasses =
                                tab.key === 'panduan'
                                    ? 'bg-[#E05A2B] text-white border-b-2 border-[#1E242B] shadow-xs'
                                    : tab.key === 'edukasi'
                                        ? 'bg-[#1B4332] text-white border-b-2 border-[#52B788] shadow-xs'
                                        : 'bg-[#1E242B] text-white border-b-2 border-[#E05A2B] shadow-xs';

                            return (
                                <button
                                    key={tab.key}
                                    ref={isSelected ? activePillarRef : null}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => handleTypeChange(tab.key)}
                                    className={`flex-none sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                        isSelected
                                            ? activeClasses
                                            : 'text-stone-600 hover:text-[#1E242B] hover:bg-white/70 border-b-2 border-transparent'
                                    }`}
                                >
                                    <IconComponent className="w-4 h-4 shrink-0" />
                                    <span>{tab.label}</span>
                                    <span
                                        className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                                            isSelected ? 'bg-white/20 text-white' : 'bg-stone-200/80 text-stone-700'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* C. MATERI UNGGULAN (EDITORIAL LEAD) */}
                {featuredArticle && !hasActiveFilters && (
                    <section aria-labelledby="featured-item-heading" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-[#F6F5F2] rounded-2xl p-6 sm:p-8 items-center border border-stone-200/70">
                            <div className="md:col-span-5 overflow-hidden rounded-xl aspect-[16/10] bg-stone-200">
                                <ImageWithFallback
                                    src={featuredArticle.image_url || featuredArticle.thumbnail_image}
                                    alt={featuredArticle.image_caption || featuredArticle.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            <div className="md:col-span-7 flex flex-col justify-between">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs mb-2.5">
                                        <span
                                            className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider text-white ${
                                                isGuideItem(featuredArticle) ? 'bg-[#E05A2B]' : 'bg-[#1B4332]'
                                            }`}
                                        >
                                            {featuredArticle.featured_badge || (isGuideItem(featuredArticle) ? 'Panduan Utama' : 'Artikel Pilihan')}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                                isGuideItem(featuredArticle)
                                                    ? 'bg-[#E05A2B]/10 text-[#E05A2B] border-[#E05A2B]/25'
                                                    : 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/20'
                                            }`}
                                        >
                                            {featuredArticle.content_type_label || (isGuideItem(featuredArticle) ? 'Panduan Keselamatan' : 'Edukasi Lingkungan')}
                                        </span>
                                        <span className="text-[#1E242B] font-semibold">
                                            {featuredArticle.category_label}
                                        </span>
                                        <span className="text-stone-300">•</span>
                                        <span className="text-stone-500 font-medium">
                                            {featuredArticle.reading_time_minutes} mnt baca
                                        </span>
                                    </div>

                                    <h2 id="featured-item-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1E242B] tracking-tight leading-snug mb-3">
                                        <Link
                                            href={featuredArticle.url || `/edukasi/${featuredArticle.slug}`}
                                            className={isGuideItem(featuredArticle) ? 'hover:text-[#E05A2B] transition-colors' : 'hover:text-[#1B4332] transition-colors'}
                                        >
                                            {featuredArticle.title}
                                        </Link>
                                    </h2>

                                    <p className="text-sm text-stone-600 leading-relaxed mb-4 line-clamp-3">
                                        {featuredArticle.summary}
                                    </p>
                                </div>

                                <div className="pt-3 border-t border-stone-200 flex items-center justify-between text-xs">
                                    <span className="text-stone-500">
                                        {featuredArticle.meta_label || 'Penulis'}:{' '}
                                        <strong className="text-stone-700 font-medium">
                                            {featuredArticle.meta_value || featuredArticle.author || featuredArticle.source_name}
                                        </strong>
                                    </span>
                                    <Link
                                        href={featuredArticle.url || `/edukasi/${featuredArticle.slug}`}
                                        className={`inline-flex items-center gap-1 font-bold hover:underline ${
                                            isGuideItem(featuredArticle) ? 'text-[#E05A2B]' : 'text-[#1B4332]'
                                        }`}
                                    >
                                        <span>{featuredArticle.featured_cta || 'Baca selengkapnya'}</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* D. PENCARIAN SATU PINTU & FILTER SUB-KATEGORI */}
                <section aria-label="Filter dan Pencarian Materi" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
                    <search className="flex flex-col gap-3 pb-4 border-b border-stone-200">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            {/* Sub-kategori (Single-row scrollable) */}
                            <div className="flex items-center gap-1 overflow-x-auto whitespace-nowrap pb-1 scrollbar-none">
                                {categories.map((cat) => {
                                    const isActive = activeCategoryKey === cat.key;
                                    const activeSubClass =
                                        selectedType === 'panduan' || cat.content_type === 'panduan'
                                            ? isActive
                                                ? 'bg-[#E05A2B] text-white border-b-2 border-[#1E242B]'
                                                : 'text-stone-600 hover:text-[#1E242B] hover:bg-stone-200/60 border-b-2 border-transparent'
                                            : isActive
                                                ? 'bg-[#1B4332] text-white border-b-2 border-[#52B788]'
                                                : 'text-stone-600 hover:text-[#1E242B] hover:bg-stone-200/60 border-b-2 border-transparent';

                                    return (
                                        <button
                                            key={cat.key}
                                            ref={isActive ? activeCatRef : null}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() => handleCategoryClick(cat.key)}
                                            className={`flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${activeSubClass}`}
                                        >
                                            <span>{cat.name}</span>
                                            <span
                                                className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full ${
                                                    isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-600'
                                                }`}
                                            >
                                                {cat.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Kotak Pencarian Terpadu & Urutan */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <form action="/edukasi" method="GET" onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
                                    <label htmlFor="unified-search-q" className="sr-only">
                                        Cari artikel edukasi atau panduan keselamatan
                                    </label>
                                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        id="unified-search-q"
                                        name="q"
                                        type="search"
                                        autoComplete="off"
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="search"
                                        placeholder="Cari edukasi atau panduan..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#1B4332] text-[#1E242B]"
                                    />
                                </form>

                                <div>
                                    <label htmlFor="unified-sort" className="sr-only">
                                        Urutkan materi
                                    </label>
                                    <select
                                        id="unified-sort"
                                        name="sort"
                                        value={selectedSort}
                                        onChange={handleSortChange}
                                        className="text-xs py-1.5 pl-3 pr-7 rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#1B4332] text-stone-700 font-medium cursor-pointer"
                                    >
                                        <option value="terbaru">Terbaru</option>
                                        <option value="populer">Waktu Baca</option>
                                        <option value="terlama">Terlama</option>
                                    </select>
                                </div>

                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={handleResetFilter}
                                        disabled={isSearching}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-600 bg-stone-200/70 hover:bg-stone-300 transition-colors cursor-pointer"
                                        title="Reset filter pencarian"
                                    >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </search>
                </section>

                {/* E. DAFTAR KATALOG TERPADU (DENGAN BADGE PEMBEDA TIPE MATERI) */}
                <section aria-label="Katalog Edukasi dan Panduan" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
                    {items.length === 0 ? (
                        <div className="py-16 text-center max-w-md mx-auto">
                            <p className="text-sm font-semibold text-[#1E242B] mb-1">
                                {empty_message}
                            </p>
                            <p className="text-xs text-stone-500 mb-4 leading-relaxed">
                                Tidak ditemukan artikel edukasi maupun panduan keselamatan dengan kriteria pencarian tersebut.
                            </p>
                            <button
                                type="button"
                                onClick={handleResetFilter}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E242B] text-white text-xs font-semibold hover:bg-[#1B4332] transition-colors cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Tampilkan Semua Materi</span>
                            </button>
                        </div>
                    ) : (
                        <div>
                            <div className="divide-y divide-stone-200">
                                {items.map((item) => {
                                    const isGuide = isGuideItem(item);
                                    const itemUrl = item.url || (isGuide ? `/panduan/${item.slug}` : `/edukasi/${item.slug}`);

                                    return (
                                        <article
                                            key={item.uid || `${item.content_type || 'edu'}-${item.id}`}
                                            className="py-6 first:pt-2 transition-colors hover:bg-stone-100/50 -mx-4 px-4 rounded-xl group"
                                        >
                                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 mb-2.5">
                                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                                    {/* Badge Pembeda: Edukasi Lingkungan vs Panduan Keselamatan */}
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border ${
                                                            isGuide
                                                                ? 'bg-[#E05A2B]/10 text-[#E05A2B] border-[#E05A2B]/25'
                                                                : 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/20'
                                                        }`}
                                                    >
                                                        {isGuide ? (
                                                            <ShieldCheck className="w-3 h-3 shrink-0" />
                                                        ) : (
                                                            <BookOpen className="w-3 h-3 shrink-0" />
                                                        )}
                                                        <span>
                                                            {item.content_type_label || (isGuide ? 'Panduan Keselamatan' : 'Edukasi Lingkungan')}
                                                        </span>
                                                    </span>

                                                    <span className={`font-semibold ${isGuide ? 'text-[#E05A2B]' : 'text-[#1B4332]'}`}>
                                                        {item.category_label}
                                                    </span>
                                                    <span className="text-stone-300">•</span>
                                                    <span className="text-stone-500 font-medium">
                                                        {item.published_date_formatted}
                                                    </span>
                                                    <span className="text-stone-300">•</span>
                                                    <span className="text-stone-500 font-medium">
                                                        {item.reading_time_minutes} mnt baca
                                                    </span>
                                                </div>

                                                <span className="text-xs text-stone-500">
                                                    {item.meta_label || (isGuide ? 'Rujukan' : 'Penulis')}:{' '}
                                                    <span className="text-stone-700 font-medium">
                                                        {item.meta_value || item.author || item.source_name}
                                                    </span>
                                                </span>
                                            </div>

                                            <h2
                                                className={`font-display text-lg sm:text-xl font-bold text-[#1E242B] transition-colors leading-snug mb-2 ${
                                                    isGuide ? 'group-hover:text-[#E05A2B]' : 'group-hover:text-[#1B4332]'
                                                }`}
                                            >
                                                <Link href={itemUrl}>
                                                    {item.title}
                                                </Link>
                                            </h2>

                                            <p className="text-sm text-stone-600 leading-relaxed max-w-4xl mb-3 line-clamp-2">
                                                {item.summary}
                                            </p>

                                            <div>
                                                <Link
                                                    href={itemUrl}
                                                    className={`inline-flex items-center gap-1 text-xs font-bold hover:underline ${
                                                        isGuide ? 'text-[#E05A2B]' : 'text-[#1B4332]'
                                                    }`}
                                                >
                                                    <span>{item.read_cta || (isGuide ? 'Baca panduan' : 'Baca artikel')}</span>
                                                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                                                </Link>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            {/* Pagination */}
                            {articles?.links && articles.links.length > 3 && (
                                <nav aria-label="Navigasi Halaman" className="pt-10 flex items-center justify-center gap-1.5 border-t border-stone-200 mt-6">
                                    {articles.links.map((link, idx) => {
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
                </section>

                {/* F. MODUL INTERAKTIF SESUAI PILAR AKTIF */}
                {selectedType === 'edukasi' && (
                    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-stone-200">
                        <VisualEducationSection />
                    </section>
                )}

                {selectedType === 'panduan' && (
                    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-stone-200">
                        <SafetyInteractiveSection />
                    </section>
                )}

                {selectedType === 'semua' && (
                    <section aria-label="Modul Interaktif" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-stone-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="p-6 rounded-2xl bg-[#F6F5F2] border border-stone-200/80 flex flex-col justify-between">
                                <div>
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-2">
                                        <BookOpen className="w-3.5 h-3.5" />
                                        <span>Modul Interaktif Edukasi</span>
                                    </span>
                                    <h3 className="font-display text-lg font-bold text-[#1E242B] mb-2">
                                        Mitos vs Fakta &amp; Kuis Literasi Gambut
                                    </h3>
                                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                                        Uji pemahaman mengenai karakteristik kebakaran bawah tanah lahan gambut, fungsi sekat kanal, dan dampak ekologis karhutla.
                                    </p>
                                </div>
                                <div>
                                    <button
                                        type="button"
                                        onClick={() => handleTypeChange('edukasi')}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#2D6A4F] transition-colors cursor-pointer"
                                    >
                                        <span>Buka Tab Edukasi Karhutla</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            <div className="p-6 rounded-2xl bg-[#F6F5F2] border border-stone-200/80 flex flex-col justify-between">
                                <div>
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E05A2B] mb-2">
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        <span>Simulasi &amp; Daftar Periksa Darurat</span>
                                    </span>
                                    <h3 className="font-display text-lg font-bold text-[#1E242B] mb-2">
                                        Protokol Masker N95, Checklist Siaga &amp; Kontak Darurat
                                    </h3>
                                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                                        Panduan langkah perlindungan napas keluarga, daftar perlengkapan siaga asap di rumah, serta tanya-jawab darurat karhutla.
                                    </p>
                                </div>
                                <div>
                                    <button
                                        type="button"
                                        onClick={() => handleTypeChange('panduan')}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E05A2B] text-white text-xs font-semibold hover:bg-[#c94d22] transition-colors cursor-pointer"
                                    >
                                        <span>Buka Tab Panduan Keselamatan</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
