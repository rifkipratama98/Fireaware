<?php

namespace App\Http\Controllers;

use App\Models\EducationArticle;
use App\Models\Guide;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class EducationController extends Controller
{
    /**
     * Halaman publik terpadu: Pusat Edukasi Karhutla & Panduan Keselamatan.
     *
     * Menyatukan materi dari model EducationArticle dan Guide ke dalam tiga
     * pilar utama: Semua Materi, Edukasi Karhutla, dan Panduan Keselamatan.
     */
    public function index(Request $request, ?string $forcedDefaultType = null): Response
    {
        $rawType = strtolower(trim((string) $request->query('tipe', $forcedDefaultType ?? 'semua')));
        $activeType = in_array($rawType, ['semua', 'edukasi', 'panduan'], true) ? $rawType : 'semua';

        $categorySlug = trim((string) $request->query('kategori', ''));
        $search = trim((string) $request->query('q', ''));
        $sort = trim((string) $request->query('sort', 'terbaru'));
        if (! in_array($sort, ['terbaru', 'populer', 'terlama'], true)) {
            $sort = 'terbaru';
        }

        $allowedCategories = match ($activeType) {
            'edukasi' => EducationArticle::CATEGORIES,
            'panduan' => Guide::CATEGORIES,
            default => array_merge(EducationArticle::CATEGORIES, Guide::CATEGORIES),
        };

        $activeCategory = array_key_exists($categorySlug, $allowedCategories) ? $categorySlug : null;

        // Statistik jumlah materi published per kategori & tipe
        $eduCategoryCounts = EducationArticle::query()
            ->published()
            ->selectRaw('category, count(*) as total')
            ->groupBy('category')
            ->pluck('total', 'category')
            ->toArray();

        $guideCategoryCounts = Guide::query()
            ->published()
            ->selectRaw('category, count(*) as total')
            ->groupBy('category')
            ->pluck('total', 'category')
            ->toArray();

        $totalEduCount = (int) array_sum($eduCategoryCounts);
        $totalGuideCount = (int) array_sum($guideCategoryCounts);
        $totalAllCount = $totalEduCount + $totalGuideCount;

        $typeTabs = [
            [
                'key' => 'semua',
                'label' => 'Semua Materi',
                'description' => 'Seluruh modul literasi ekosistem gambut dan panduan keselamatan darurat asap.',
                'count' => $totalAllCount,
            ],
            [
                'key' => 'edukasi',
                'label' => 'Edukasi Karhutla',
                'description' => 'Memahami faktor pemicu karhutla, ekosistem gambut, restorasi, dan regulasi lingkungan.',
                'count' => $totalEduCount,
            ],
            [
                'key' => 'panduan',
                'label' => 'Panduan Keselamatan',
                'description' => 'Langkah praktis perlindungan napas, kesiapsiagaan keluarga, dan pelaporan titik api.',
                'count' => $totalGuideCount,
            ],
        ];

        // Susun sub-kategori sesuai pilar aktif
        $categoriesList = [];
        if ($activeType === 'edukasi') {
            $categoriesList[] = [
                'key' => 'semua',
                'name' => 'Semua Edukasi',
                'description' => 'Seluruh modul literasi kebakaran hutan, lahan gambut, dan restorasi lingkungan.',
                'icon' => 'BookOpen',
                'content_type' => 'edukasi',
                'count' => $totalEduCount,
            ];
            foreach (EducationArticle::CATEGORIES as $key => $meta) {
                $categoriesList[] = [
                    'key' => $key,
                    'name' => $meta['name'],
                    'description' => $meta['description'],
                    'icon' => $meta['icon'],
                    'content_type' => 'edukasi',
                    'count' => $eduCategoryCounts[$key] ?? 0,
                ];
            }
        } elseif ($activeType === 'panduan') {
            $categoriesList[] = [
                'key' => 'semua',
                'name' => 'Semua Panduan',
                'description' => 'Seluruh protokol keselamatan, mitigasi kabut asap, dan pelaporan darurat karhutla.',
                'icon' => 'ShieldCheck',
                'content_type' => 'panduan',
                'count' => $totalGuideCount,
            ];
            foreach (Guide::CATEGORIES as $key => $meta) {
                $categoriesList[] = [
                    'key' => $key,
                    'name' => $meta['name'],
                    'description' => $meta['description'],
                    'icon' => $meta['icon'],
                    'content_type' => 'panduan',
                    'count' => $guideCategoryCounts[$key] ?? 0,
                ];
            }
        } else {
            $categoriesList[] = [
                'key' => 'semua',
                'name' => 'Semua Topik',
                'description' => 'Seluruh topik literasi lingkungan dan protokol keselamatan masyarakat.',
                'icon' => 'BookOpen',
                'content_type' => 'semua',
                'count' => $totalAllCount,
            ];
            foreach (EducationArticle::CATEGORIES as $key => $meta) {
                $categoriesList[] = [
                    'key' => $key,
                    'name' => $meta['name'],
                    'description' => $meta['description'],
                    'icon' => $meta['icon'],
                    'content_type' => 'edukasi',
                    'count' => $eduCategoryCounts[$key] ?? 0,
                ];
            }
            foreach (Guide::CATEGORIES as $key => $meta) {
                $categoriesList[] = [
                    'key' => $key,
                    'name' => $meta['name'],
                    'description' => $meta['description'],
                    'icon' => $meta['icon'],
                    'content_type' => 'panduan',
                    'count' => $guideCategoryCounts[$key] ?? 0,
                ];
            }
        }

        // Ambil dan gabungkan data sesuai pilar & filter
        $merged = collect();

        if ($activeType === 'semua' || $activeType === 'edukasi') {
            if ($activeCategory === null || array_key_exists($activeCategory, EducationArticle::CATEGORIES)) {
                $eduItems = EducationArticle::query()
                    ->published()
                    ->category($activeCategory)
                    ->search($search)
                    ->get()
                    ->map(fn (EducationArticle $article) => $this->formatArticle($article));

                $merged = $merged->concat($eduItems);
            }
        }

        if ($activeType === 'semua' || $activeType === 'panduan') {
            if ($activeCategory === null || array_key_exists($activeCategory, Guide::CATEGORIES)) {
                $guideItems = Guide::query()
                    ->published()
                    ->category($activeCategory)
                    ->search($search)
                    ->get()
                    ->map(fn (Guide $guide) => $this->formatGuide($guide));

                $merged = $merged->concat($guideItems);
            }
        }

        // Pengurutan terpadu
        if ($sort === 'terlama') {
            $sorted = $merged->sort(function (array $a, array $b) {
                return ($a['published_timestamp'] <=> $b['published_timestamp'])
                    ?: ($a['id'] <=> $b['id']);
            })->values();
        } elseif ($sort === 'populer') {
            $sorted = $merged->sort(function (array $a, array $b) {
                return ($b['reading_time_minutes'] <=> $a['reading_time_minutes'])
                    ?: ($b['published_timestamp'] <=> $a['published_timestamp']);
            })->values();
        } else {
            $sorted = $merged->sort(function (array $a, array $b) {
                return ($b['published_timestamp'] <=> $a['published_timestamp'])
                    ?: ($b['id'] <=> $a['id']);
            })->values();
        }

        $perPage = 9;
        $currentPage = LengthAwarePaginator::resolveCurrentPage();
        $pageSlice = $sorted->slice(($currentPage - 1) * $perPage, $perPage)->values();

        $paginatorQuery = $request->query();
        if ($activeType !== 'semua' && ! array_key_exists('tipe', $paginatorQuery)) {
            $paginatorQuery['tipe'] = $activeType;
        }

        $paginated = new LengthAwarePaginator(
            $pageSlice,
            $sorted->count(),
            $perPage,
            $currentPage,
            [
                'path' => url('/edukasi'),
                'query' => $paginatorQuery,
            ]
        );

        // Materi unggulan (Featured/Lead) saat tanpa filter sub-kategori/pencarian & di halaman pertama
        $featuredItem = null;
        if ($activeCategory === null && $search === '' && $currentPage === 1 && $sorted->isNotEmpty()) {
            $featuredItem = $sorted->first();
        }

        $emptyMessage = match ($activeType) {
            'panduan' => 'Tidak Ada Panduan yang Ditemukan',
            'edukasi' => 'Tidak Ada Artikel Edukasi yang Ditemukan',
            default => 'Tidak Ada Materi yang Ditemukan',
        };

        $mergedCategoryCounts = array_merge($eduCategoryCounts, $guideCategoryCounts);

        return Inertia::render('Public/Education/Index', [
            'articles' => $paginated,
            'guides' => $paginated,
            'featuredArticle' => $featuredItem,
            'featuredGuide' => $featuredItem,
            'typeTabs' => $typeTabs,
            'activeType' => $activeType,
            'categories' => $categoriesList,
            'rawCategories' => $allowedCategories,
            'activeCategory' => $activeCategory,
            'search' => $search,
            'sort' => $sort,
            'categoryCounts' => $mergedCategoryCounts,
            'totalCount' => $totalAllCount,
            'totalEducationCount' => $totalEduCount,
            'totalPublishedCount' => $totalGuideCount,
            'empty_message' => $emptyMessage,
        ]);
    }

    /**
     * Halaman publik: Detail Artikel Edukasi Lingkungan.
     */
    public function show(string $slug): Response
    {
        $article = EducationArticle::query()
            ->published()
            ->where('slug', $slug)
            ->firstOrFail();

        $relatedArticles = EducationArticle::query()
            ->published()
            ->where('id', '!=', $article->id)
            ->where('category', $article->category)
            ->orderByDesc('published_at')
            ->limit(3)
            ->get();

        if ($relatedArticles->count() < 3) {
            $filler = EducationArticle::query()
                ->published()
                ->where('id', '!=', $article->id)
                ->whereNotIn('id', $relatedArticles->pluck('id'))
                ->orderByDesc('published_at')
                ->limit(3 - $relatedArticles->count())
                ->get();

            $relatedArticles = $relatedArticles->concat($filler);
        }

        $formattedRelated = $relatedArticles->map(fn (EducationArticle $item) => $this->formatArticle($item));

        return Inertia::render('Public/Education/Show', [
            'article' => $this->formatArticle($article, includeContent: true),
            'relatedArticles' => $formattedRelated,
            'categoryMeta' => EducationArticle::CATEGORIES[$article->category] ?? null,
            'back_label' => 'Kembali ke Edukasi & Panduan',
        ]);
    }

    /**
     * Format data EducationArticle untuk katalog terpadu & detail.
     */
    private function formatArticle(EducationArticle $article, bool $includeContent = false): array
    {
        $publishedAt = $article->published_at ?? $article->created_at ?? now();
        $carbonDate = Carbon::parse($publishedAt)->setTimezone('Asia/Jakarta');

        $categoryMeta = EducationArticle::CATEGORIES[$article->category] ?? [
            'name' => ucfirst(str_replace('-', ' ', (string) $article->category)),
            'description' => '',
            'icon' => 'BookOpen',
        ];

        $authorText = $article->author ?: 'Tim Riset Ekologi FireAware';

        $data = [
            'uid' => 'edu-' . $article->id,
            'id' => $article->id,
            'content_type' => 'edukasi',
            'content_type_label' => 'Edukasi Lingkungan',
            'url' => '/edukasi/' . $article->slug,
            'title' => $article->title,
            'slug' => $article->slug,
            'category' => $article->category,
            'category_label' => $categoryMeta['name'],
            'category_description' => $categoryMeta['description'] ?? '',
            'category_icon' => $categoryMeta['icon'] ?? 'BookOpen',
            'summary' => $article->summary,
            'author' => $authorText,
            'source_name' => $article->source_name,
            'source_url' => $article->source_url,
            'source_host' => $article->source_url ? (parse_url($article->source_url, PHP_URL_HOST) ?: null) : null,
            'has_source_url' => filled($article->source_url),
            'meta_label' => 'Penulis',
            'meta_value' => $authorText,
            'reading_time_minutes' => $article->reading_time_minutes ?: 4,
            'image_url' => $article->displayImageUrl(),
            'image_caption' => $article->displayImageAlt(),
            'thumbnail_image' => $article->displayImageUrl(),
            'thumbnail_alt' => $article->displayImageAlt(),
            'is_demo' => (bool) $article->is_demo,
            'published_timestamp' => $carbonDate->getTimestamp(),
            'published_at' => $carbonDate->copy()->utc()->toIso8601String(),
            'published_date_formatted' => $carbonDate->locale('id')->translatedFormat('d F Y'),
            'published_time_formatted' => $carbonDate->locale('id')->translatedFormat('H:i') . ' WIB',
            'published_relative' => $carbonDate->diffForHumans(),
            'read_cta' => 'Baca artikel',
            'featured_cta' => 'Baca artikel lengkap',
            'featured_badge' => 'Artikel Pilihan',
        ];

        if ($includeContent) {
            $paragraphs = $article->contentParagraphs();
            $summaryNormalized = preg_replace('/\s+/', ' ', mb_strtolower(trim((string) $article->summary)));
            $bodyWithoutLeadingHeadings = trim((string) preg_replace('/^(?:#{1,6}\s+[^\r\n]+\R*)+/u', '', ltrim((string) $article->content)));
            $openingSegment = preg_split('/\R{2,}/u', $bodyWithoutLeadingHeadings)[0] ?? '';
            $firstParagraphNormalized = preg_replace('/\s+/', ' ', mb_strtolower(trim($openingSegment)));
            $isSummaryDuplicate = $summaryNormalized !== ''
                && $firstParagraphNormalized !== ''
                && ($summaryNormalized === $firstParagraphNormalized || str_starts_with($firstParagraphNormalized, $summaryNormalized));

            $data['content'] = $article->content;
            $data['paragraphs'] = $paragraphs;
            $data['is_summary_duplicate'] = $isSummaryDuplicate;

            preg_match_all('/^###?\s+(.+)$/m', (string) $article->content, $matches);
            $headings = [];
            if (! empty($matches[1])) {
                foreach ($matches[1] as $idx => $heading) {
                    $headings[] = [
                        'id' => 'section-' . ($idx + 1),
                        'text' => trim($heading),
                    ];
                }
            }
            $data['headings'] = $headings;
        }

        return $data;
    }

    /**
     * Format data Guide agar seragam pada katalog terpadu.
     */
    private function formatGuide(Guide $guide): array
    {
        $effectiveDate = $guide->effectiveDate();
        $carbonDate = Carbon::parse($effectiveDate)->setTimezone('Asia/Jakarta');
        $sourceText = $guide->source_name ?: 'BPBD & Kementerian Kesehatan RI';

        return [
            'uid' => 'guide-' . $guide->id,
            'id' => $guide->id,
            'content_type' => 'panduan',
            'content_type_label' => 'Panduan Keselamatan',
            'url' => '/panduan/' . $guide->slug,
            'title' => $guide->title,
            'slug' => $guide->slug,
            'category' => $guide->category,
            'category_label' => $guide->categoryLabel(),
            'category_description' => $guide->categoryDescription(),
            'category_icon' => $guide->categoryIcon(),
            'summary' => $guide->summary,
            'author' => $sourceText,
            'source_name' => $sourceText,
            'source_url' => $guide->source_url,
            'source_host' => $guide->source_url ? (parse_url($guide->source_url, PHP_URL_HOST) ?: null) : null,
            'has_source_url' => filled($guide->source_url),
            'video_url' => $guide->youtubeWatchUrl(),
            'video_title' => $guide->video_title,
            'youtube_video_id' => $guide->youtubeVideoId(),
            'youtube_embed_url' => $guide->youtubeEmbedUrl(),
            'has_video' => $guide->youtubeVideoId() !== null,
            'meta_label' => 'Rujukan',
            'meta_value' => $sourceText,
            'reading_time_minutes' => $guide->reading_time_minutes ?: 4,
            'image_url' => $guide->thumbnailImage(),
            'image_caption' => $guide->thumbnailAlt(),
            'thumbnail_image' => $guide->thumbnailImage(),
            'thumbnail_alt' => $guide->thumbnailAlt(),
            'is_demo' => false,
            'published_timestamp' => $carbonDate->getTimestamp(),
            'published_at' => $carbonDate->copy()->utc()->toIso8601String(),
            'published_date_formatted' => $carbonDate->locale('id')->translatedFormat('d F Y'),
            'published_time_formatted' => $carbonDate->locale('id')->translatedFormat('H:i') . ' WIB',
            'published_relative' => $carbonDate->diffForHumans(),
            'read_cta' => 'Baca panduan',
            'featured_cta' => 'Baca panduan lengkap',
            'featured_badge' => 'Panduan Utama',
        ];
    }
}
