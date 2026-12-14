<?php

namespace App\Http\Controllers;

use App\Models\Guide;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class GuideController extends Controller
{
    /**
     * Halaman publik: Daftar Panduan Keselamatan Asap & Mitigasi Karhutla Indonesia.
     *
     * Menampilkan hanya panduan yang berstatus published, dilengkapi filter
     * kategori, pencarian, sort, dan layout editorial interaktif.
     */
    public function index(Request $request): Response
    {
        return app(EducationController::class)->index($request, 'panduan');
    }

    /**
     * Halaman publik: Detail Panduan Keselamatan.
     *
     * Hanya menampilkan panduan berstatus published dengan URL berbasis slug.
     * Draft panduan mengembalikan respons 404.
     */
    public function show(string $slug): Response
    {
        $guide = Guide::query()
            ->published()
            ->where('slug', $slug)
            ->firstOrFail();

        // Panduan terkait dalam kategori yang sama
        $relatedGuides = Guide::query()
            ->published()
            ->where('id', '!=', $guide->id)
            ->where('category', $guide->category)
            ->orderByDesc('published_at')
            ->limit(3)
            ->get();

        // Jika panduan sejenis kurang dari 3, tambahkan artikel published lainnya
        if ($relatedGuides->count() < 3) {
            $filler = Guide::query()
                ->published()
                ->where('id', '!=', $guide->id)
                ->whereNotIn('id', $relatedGuides->pluck('id'))
                ->orderByDesc('published_at')
                ->limit(3 - $relatedGuides->count())
                ->get();

            $relatedGuides = $relatedGuides->concat($filler);
        }

        $transformedRelated = $relatedGuides->map(fn (Guide $g) => $this->formatGuide($g));

        return Inertia::render('Public/Guides/Show', [
            'guide' => $this->formatGuideDetail($guide),
            'relatedGuides' => $transformedRelated,
            'categoryMeta' => Guide::CATEGORIES[$guide->category] ?? null,
            'back_label' => 'Kembali ke Panduan & Edukasi',
        ]);
    }

    /**
     * Format ringkas panduan untuk kartu katalog.
     */
    protected function formatGuide(Guide $guide): array
    {
        return [
            'id' => $guide->id,
            'title' => $guide->title,
            'slug' => $guide->slug,
            'category' => $guide->category,
            'category_label' => $guide->categoryLabel(),
            'category_icon' => $guide->categoryIcon(),
            'category_description' => $guide->categoryDescription(),
            'summary' => $guide->summary,
            'source_name' => $guide->source_name,
            'source_url' => $guide->source_url,
            'source_host' => $guide->source_url ? (parse_url($guide->source_url, PHP_URL_HOST) ?: null) : null,
            'video_url' => $guide->youtubeWatchUrl(),
            'video_title' => $guide->video_title,
            'youtube_video_id' => $guide->youtubeVideoId(),
            'youtube_embed_url' => $guide->youtubeEmbedUrl(),
            'has_video' => $guide->youtubeVideoId() !== null,
            'reading_time_minutes' => $guide->reading_time_minutes ?: 4,
            'thumbnail_image' => $guide->thumbnailImage(),
            'thumbnail_alt' => $guide->thumbnailAlt(),
            'published_at' => $guide->effectiveDate() ? Carbon::parse($guide->effectiveDate())->utc()->toIso8601String() : null,
            'published_date_formatted' => $this->formatDate($guide->effectiveDate()),
        ];
    }

    /**
     * Format komprehensif panduan untuk halaman detail.
     */
    protected function formatGuideDetail(Guide $guide): array
    {
        $data = $this->formatGuide($guide);
        $data['content'] = $guide->content;
        $data['source_notes'] = $guide->source_notes;
        $data['updated_date_formatted'] = $guide->updated_at ? $this->formatDate($guide->updated_at) : null;

        // Ekstraksi paragraf
        $paragraphs = $guide->contentParagraphs();
        $data['paragraphs'] = $paragraphs;

        $summaryNormalized = preg_replace('/\s+/', ' ', mb_strtolower(trim((string) $guide->summary)));
        $bodyWithoutLeadingHeadings = trim((string) preg_replace('/^(?:#{1,6}\s+[^\r\n]+\R*)+/u', '', ltrim((string) $guide->content)));
        $openingSegment = preg_split('/\R{2,}/u', $bodyWithoutLeadingHeadings)[0] ?? '';
        $firstParagraphNormalized = preg_replace('/\s+/', ' ', mb_strtolower(trim($openingSegment)));
        $data['is_summary_duplicate'] = $summaryNormalized !== ''
            && $firstParagraphNormalized !== ''
            && ($summaryNormalized === $firstParagraphNormalized || str_starts_with($firstParagraphNormalized, $summaryNormalized));

        // Ekstraksi heading untuk daftar isi (TOC)
        $headings = [];
        foreach ($paragraphs as $idx => $p) {
            if (Str::startsWith($p, '### ') || Str::startsWith($p, '## ')) {
                $firstLine = preg_split('/\r?\n/', $p)[0] ?? $p;
                $hText = Str::startsWith($firstLine, '### ') ? Str::after($firstLine, '### ') : Str::after($firstLine, '## ');
                $headings[] = [
                    'id' => 'bagian-' . ($idx + 1),
                    'text' => trim($hText),
                    'level' => Str::startsWith($firstLine, '## ') ? 2 : 3,
                ];
            }
        }
        $data['headings'] = $headings;

        return $data;
    }

    /**
     * Format tanggal ke standar Indonesia yang mudah dibaca.
     */
    protected function formatDate(?Carbon $date): string
    {
        if (! $date) {
            return '-';
        }

        return $date->copy()->setTimezone('Asia/Jakarta')->locale('id')->translatedFormat('d F Y');
    }
}
