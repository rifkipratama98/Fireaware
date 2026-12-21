<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\Province;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    /**
     * Halaman publik: Daftar Informasi Kewaspadaan & Peringatan Dini Karhutla.
     *
     * Berisi aliran informasi resmi berkredibilitas tinggi,
     * filter wilayah provinsi, level kewaspadaan, kategori, dan pencarian.
     */
    public function index(Request $request): Response
    {
        $provinceSlug = trim((string) $request->query('provinsi', ''));
        $levelParam = $request->query('level');
        $categoryParam = trim((string) $request->query('kategori', ''));
        $search = trim((string) $request->query('q', ''));
        $sort = trim((string) $request->query('sort', 'terbaru'));

        $provinces = Province::query()->orderBy('name')->get(['id', 'name', 'slug', 'code']);
        $activeProvince = $provinceSlug !== '' ? $provinces->firstWhere('slug', $provinceSlug) : null;

        // Resolusi level: langsung dari param level atau dari alias kategori
        $levelInt = null;
        if (is_numeric($levelParam) && array_key_exists((int) $levelParam, Announcement::LEVELS)) {
            $levelInt = (int) $levelParam;
        } elseif ($categoryParam === 'darurat') {
            $levelInt = Announcement::LEVEL_DARURAT;
        } elseif ($categoryParam === 'waspada') {
            $levelInt = Announcement::LEVEL_WASPADA;
        } elseif ($categoryParam === 'info') {
            $levelInt = Announcement::LEVEL_INFO;
        }

        $query = Announcement::query()
            ->published()
            ->with('province')
            ->when($activeProvince, fn ($q) => $q->where('province_id', $activeProvince->id))
            ->level($levelInt)
            ->search($search);

        if ($sort === 'terlama') {
            $query->orderBy('published_at', 'asc')->orderBy('id', 'asc');
        } elseif ($sort === 'urgensi') {
            $query->orderByDesc('level')->orderByDesc('published_at');
        } else {
            $query->orderByDesc('published_at')->orderByDesc('id');
        }

        $paginated = $query->paginate(9)->withQueryString();

        // Transform data announcement untuk frontend
        $transformedAnnouncements = $paginated->through(function (Announcement $item) {
            return $this->formatAnnouncement($item);
        });

        // Hitung statistik seluruh rilis resmi yang berstatus published
        $publishedQuery = Announcement::query()->published();
        $stats = [
            'total' => (clone $publishedQuery)->count(),
            'info' => (clone $publishedQuery)->where('level', Announcement::LEVEL_INFO)->count(),
            'waspada' => (clone $publishedQuery)->where('level', Announcement::LEVEL_WASPADA)->count(),
            'darurat' => (clone $publishedQuery)->where('level', Announcement::LEVEL_DARURAT)->count(),
            'last_updated_at' => (clone $publishedQuery)->max('published_at'),
        ];

        $hasDemoContent = (clone $publishedQuery)->where('is_demo', true)->exists();

        // Hitung jumlah per level sesuai provinsi/pencarian aktif agar tab status selalu akurat
        $scopedLevelCounts = Announcement::query()
            ->published()
            ->when($activeProvince, fn ($q) => $q->where('province_id', $activeProvince->id))
            ->search($search)
            ->selectRaw('level, COUNT(*) as aggregate_count')
            ->groupBy('level')
            ->pluck('aggregate_count', 'level');

        $scopedStats = [
            'total' => (int) $scopedLevelCounts->sum(),
            'darurat' => (int) ($scopedLevelCounts->get(Announcement::LEVEL_DARURAT) ?? 0),
            'waspada' => (int) ($scopedLevelCounts->get(Announcement::LEVEL_WASPADA) ?? 0),
            'info' => (int) ($scopedLevelCounts->get(Announcement::LEVEL_INFO) ?? 0),
        ];

        // Format waktu pembaruan terakhir
        $lastUpdatedFormatted = null;
        if ($stats['last_updated_at']) {
            $dt = Carbon::parse($stats['last_updated_at'])->setTimezone('Asia/Jakarta');
            $lastUpdatedFormatted = $dt->translatedFormat('d M Y, H:i') . ' WIB';
        }

        // Peringatan unggulan (Featured Alert): ambil yang paling darurat atau paling baru sesuai filter aktif
        $featuredItem = Announcement::query()
            ->published()
            ->with('province')
            ->when($activeProvince, fn ($q) => $q->where('province_id', $activeProvince->id))
            ->level($levelInt)
            ->search($search)
            ->orderByDesc('level')
            ->orderByDesc('published_at')
            ->first();

        $featured = $featuredItem ? $this->formatAnnouncement($featuredItem) : null;

        // Panel Status Kewaspadaan per Provinsi (agregasi tunggal untuk seluruh provinsi aktif tanpa N+1 query)
        $provinceAggregates = Announcement::query()
            ->published()
            ->whereNotNull('province_id')
            ->selectRaw('province_id, MAX(level) as highest_level, MAX(published_at) as latest_published_at, COUNT(*) as total_count')
            ->groupBy('province_id')
            ->get()
            ->keyBy('province_id');

        $regionalStatus = $provinces->map(function ($prov) use ($provinceAggregates) {
            $agg = $provinceAggregates->get($prov->id);
            $highestLevel = $agg?->highest_level !== null ? (int) $agg->highest_level : 0;

            $statusLabel = 'Kondusif';
            $statusBadge = 'bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]';
            $statusDot = 'bg-[#6B7280]';

            if ($highestLevel === Announcement::LEVEL_DARURAT) {
                $statusLabel = 'Siaga Darurat';
                $statusBadge = 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]';
                $statusDot = 'bg-[#B91C1C]';
            } elseif ($highestLevel === Announcement::LEVEL_WASPADA) {
                $statusLabel = 'Waspada';
                $statusBadge = 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]';
                $statusDot = 'bg-[#CA8A04]';
            } elseif ($highestLevel === Announcement::LEVEL_INFO) {
                $statusLabel = 'Informasi';
                $statusBadge = 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]';
                $statusDot = 'bg-[#15803D]';
            }

            return [
                'id' => $prov->id,
                'name' => $prov->name,
                'slug' => $prov->slug,
                'code' => $prov->code,
                'highest_level' => $highestLevel,
                'announcement_count' => (int) ($agg->total_count ?? 0),
                'status_label' => $statusLabel,
                'status_badge' => $statusBadge,
                'status_dot' => $statusDot,
                'latest_published_iso' => $agg?->latest_published_at
                    ? Carbon::parse($agg->latest_published_at)->toIso8601String()
                    : null,
                'latest_updated_at' => $agg?->latest_published_at
                    ? Carbon::parse($agg->latest_published_at)->setTimezone('Asia/Jakarta')->translatedFormat('d M, H:i') . ' WIB'
                    : null,
            ];
        })->values();

        // Kategori navigasi mengikuti filter wilayah/pencarian aktif agar jumlah tetap akurat
        $categories = [
            [
                'key' => 'semua',
                'label' => 'Semua Peringatan',
                'count' => $scopedStats['total'],
            ],
            [
                'key' => 'darurat',
                'label' => 'Siaga Darurat',
                'count' => $scopedStats['darurat'],
            ],
            [
                'key' => 'waspada',
                'label' => 'Waspada',
                'count' => $scopedStats['waspada'],
            ],
            [
                'key' => 'info',
                'label' => 'Informasi',
                'count' => $scopedStats['info'],
            ],
        ];

        $levelGuides = [
            [
                'key' => 'darurat',
                'level' => Announcement::LEVEL_DARURAT,
                'label' => Announcement::LEVELS[Announcement::LEVEL_DARURAT]['label'],
                'description' => Announcement::LEVELS[Announcement::LEVEL_DARURAT]['description'],
                'citizen_action' => 'Batasi keluar rumah, wajib masker N95/KN95, dan ikuti arahan posko atau hubungi 112.',
                'count' => $stats['darurat'],
            ],
            [
                'key' => 'waspada',
                'level' => Announcement::LEVEL_WASPADA,
                'label' => Announcement::LEVELS[Announcement::LEVEL_WASPADA]['label'],
                'description' => Announcement::LEVELS[Announcement::LEVEL_WASPADA]['description'],
                'citizen_action' => 'Pantau kualitas udara berkala dan siapkan masker respirator bagi kelompok sensitif.',
                'count' => $stats['waspada'],
            ],
            [
                'key' => 'info',
                'level' => Announcement::LEVEL_INFO,
                'label' => Announcement::LEVELS[Announcement::LEVEL_INFO]['label'],
                'description' => Announcement::LEVELS[Announcement::LEVEL_INFO]['description'],
                'citizen_action' => 'Cegah pembakaran lahan terbuka dan ikuti pembaruan resmi otoritas daerah.',
                'count' => $stats['info'],
            ],
        ];

        return Inertia::render('Public/Announcements/Index', [
            'announcements' => $transformedAnnouncements,
            'featured' => $featured,
            'provinces' => $provinces,
            'regionalStatus' => $regionalStatus,
            'activeProvince' => $activeProvince,
            'activeLevel' => $levelInt,
            'activeCategory' => $categoryParam ?: ($levelInt ? match ($levelInt) {
                Announcement::LEVEL_DARURAT => 'darurat',
                Announcement::LEVEL_WASPADA => 'waspada',
                Announcement::LEVEL_INFO => 'info',
                default => 'semua',
            } : 'semua'),
            'search' => $search,
            'sort' => $sort,
            'stats' => $stats,
            'hasDemoContent' => $hasDemoContent,
            'lastUpdatedIso' => $stats['last_updated_at']
                ? Carbon::parse($stats['last_updated_at'])->toIso8601String()
                : null,
            'lastUpdatedFormatted' => $lastUpdatedFormatted,
            'categories' => $categories,
            'levelGuides' => $levelGuides,
            'levels' => Announcement::LEVELS,
        ]);
    }

    /**
     * Halaman publik: Detail Informasi Kewaspadaan Resmi.
     */
    public function show(string $slug): Response
    {
        $announcement = Announcement::query()
            ->published()
            ->with('province')
            ->where('slug', $slug)
            ->firstOrFail();

        $recentAnnouncements = Announcement::query()
            ->published()
            ->with('province')
            ->where('id', '!=', $announcement->id)
            ->orderByDesc('published_at')
            ->limit(3)
            ->get()
            ->map(fn (Announcement $item) => $this->formatAnnouncement($item));

        return Inertia::render('Public/Announcements/Show', [
            'announcement' => $this->formatAnnouncement($announcement, includeBody: true),
            'recentAnnouncements' => $recentAnnouncements,
            'back_label' => 'Kembali ke Daftar Peringatan Dini',
        ]);
    }

    /**
     * Memformat objek Announcement dengan metadata terstandarisasi untuk frontend.
     *
     * @return array<string, mixed>
     */
    private function formatAnnouncement(Announcement $item, bool $includeBody = false): array
    {
        $publishedAt = $item->published_at ?? $item->created_at ?? now();
        $carbonDate = Carbon::parse($publishedAt);
        $displayDate = $carbonDate->copy()->setTimezone('Asia/Jakarta');
        $levelInt = (int) $item->level;

        $levelMap = [
            Announcement::LEVEL_DARURAT => [
                'label' => 'Siaga Darurat',
                'color' => '#991B1B',
                'badge_class' => 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
                'dot_class' => 'bg-[#B91C1C]',
                'icon' => 'ShieldAlert',
            ],
            Announcement::LEVEL_WASPADA => [
                'label' => 'Waspada',
                'color' => '#854D0E',
                'badge_class' => 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]',
                'dot_class' => 'bg-[#CA8A04]',
                'icon' => 'AlertTriangle',
            ],
            Announcement::LEVEL_INFO => [
                'label' => 'Informasi',
                'color' => '#166534',
                'badge_class' => 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
                'dot_class' => 'bg-[#15803D]',
                'icon' => 'Info',
            ],
        ];

        $levelMeta = $levelMap[$levelInt] ?? $levelMap[Announcement::LEVEL_INFO];
        $levelDef = Announcement::LEVELS[$levelInt] ?? Announcement::LEVELS[Announcement::LEVEL_INFO];

        // Pilih aset fotografi yang sesuai konteks artikel
        $textToCheck = Str::lower($item->title . ' ' . $item->summary . ' ' . $item->body);
        $imageUrl = '/images/forest-canopy.jpg';
        $imageCaption = 'Kondisi kanopi hutan tropis Indonesia';

        if (Str::contains($textToCheck, ['gambut', 'rawa', 'sekat kanal', 'sumur bor'])) {
            $imageUrl = '/images/peatland-gambut.jpg';
            $imageCaption = 'Lahan gambut rawan kekeringan di Indonesia';
        } elseif (Str::contains($textToCheck, ['padam', 'manggala agni', 'water bombing', 'patroli', 'pemadaman', 'api'])) {
            $imageUrl = '/images/wildfire-firefighter.jpg';
            $imageCaption = 'Petugas Manggala Agni dan posko siaga pemadaman';
        } elseif (Str::contains($textToCheck, ['asap', 'hujan', 'kering', 'hth', 'cuaca', 'bmkg', 'udara', 'klimatologi'])) {
            $imageUrl = '/images/smoke-haze.jpg';
            $imageCaption = 'Kondisi kabut asap dan cuaca kering';
        } elseif (Str::contains($textToCheck, ['sosialisasi', 'mpa', 'masyarakat', 'pelatihan', 'relawan', 'warga'])) {
            $imageUrl = '/images/conservation-action.jpg';
            $imageCaption = 'Partisipasi Masyarakat Peduli Api dan pencegahan';
        }

        // Estimasi waktu baca (~200 kata/menit)
        $wordCount = str_word_count(strip_tags((string) ($item->body ?: $item->summary ?: '')));
        $readingMinutes = max(1, (int) ceil($wordCount / 200));

        $cleanBody = trim(strip_tags((string) $item->body));
        $summaryText = filled($item->summary)
            ? trim((string) $item->summary)
            : Str::limit($cleanBody, 180);

        $data = [
            'id' => $item->id,
            'title' => $item->title,
            'slug' => $item->slug,
            'summary' => $summaryText,
            'level' => $levelInt,
            'level_label' => $levelMeta['label'],
            'level_description' => $levelDef['description'] ?? '',
            'action_steps' => $this->actionStepsForLevel($levelInt),
            'level_color' => $levelMeta['color'],
            'level_badge' => $levelMeta['badge_class'],
            'level_dot' => $levelMeta['dot_class'],
            'level_icon' => $levelMeta['icon'],
            'source_name' => $item->source_name ?: 'Pemerintah Daerah / Otoritas Kebencanaan',
            'source_url' => $item->source_url,
            'source_host' => $item->source_url ? (parse_url($item->source_url, PHP_URL_HOST) ?: null) : null,
            'is_demo' => (bool) $item->is_demo,
            'province' => $item->province ? [
                'id' => $item->province->id,
                'name' => $item->province->name,
                'slug' => $item->province->slug,
                'code' => $item->province->code,
            ] : null,
            'image_url' => $imageUrl,
            'image_caption' => $imageCaption,
            'reading_time' => $readingMinutes,
            'published_at' => $carbonDate->utc()->toIso8601String(),
            'published_date_formatted' => $displayDate->translatedFormat('d F Y'),
            'published_time_formatted' => $displayDate->translatedFormat('H:i') . ' WIB',
            'published_relative' => $carbonDate->diffForHumans(),
        ];

        if ($includeBody) {
            $paragraphs = $item->bodyParagraphs();
            $normalizedSummary = Str::lower(rtrim($summaryText, ". \t\n\r"));
            $normalizedFirstPara = isset($paragraphs[0]) ? Str::lower(trim($paragraphs[0])) : '';
            $normalizedBody = Str::lower($cleanBody);

            $data['body'] = $item->body;
            $data['paragraphs'] = $paragraphs;
            $data['is_summary_duplicate'] = $normalizedSummary !== '' && (
                $normalizedSummary === $normalizedFirstPara ||
                Str::startsWith($normalizedBody, $normalizedSummary)
            );
        }

        return $data;
    }

    /**
     * Langkah praktis bagi warga sesuai tingkat peringatan dini.
     *
     * @return list<string>
     */
    private function actionStepsForLevel(int $level): array
    {
        if ($level === Announcement::LEVEL_DARURAT) {
            return [
                'Kurangi aktivitas di luar ruangan dan tutup rapat pintu serta jendela rumah bila kabut asap mulai masuk.',
                'Gunakan masker respirator (N95, KN95, atau KF94) saat harus beraktivitas di luar ruangan.',
                'Ikuti arahan evakuasi BPBD atau satgas setempat dan hubungi layanan darurat 112 bila terjadi sesak napas akut atau api mendekati permukiman.',
            ];
        }

        if ($level === Announcement::LEVEL_WASPADA) {
            return [
                'Pantau kondisi kualitas udara (ISPU) dan sebaran titik panas di wilayah Anda secara berkala.',
                'Siapkan masker respirator N95/KN95, terutama untuk anak-anak, lansia, ibu hamil, dan penderita asma.',
                'Jangan membuka atau membersihkan lahan dengan cara membakar di tengah kondisi cuaca kering atau berangin.',
            ];
        }

        return [
            'Cegah potensi kebakaran dengan tidak membakar sampah, semak kering, atau membuang puntung rokok sembarangan.',
            'Pelajari panduan kesiapsiagaan keluarga dan pantau pembaruan informasi cuaca serta titik panas daerah.',
            'Segera laporkan ke posko BPBD atau aparat setempat bila melihat kepulan asap mencurigakan di lahan sekitar.',
        ];
    }
}
