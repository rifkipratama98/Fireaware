<?php

namespace App\Http\Controllers;

use App\Services\AirQuality\AirQualityCategory;
use App\Services\AirQuality\AirQualityService;
use App\Services\HomeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __construct(
        private HomeService $homeService,
        private AirQualityService $airQuality
    ) {
    }

    /**
     * Halaman utama publik dengan filter provinsi opsional (?provinsi=slug).
     */
    public function index(Request $request): Response
    {
        $slug = $request->query('provinsi');
        $provinceId = $this->homeService->resolveProvinceId(is_string($slug) ? $slug : null);
        $data = $this->homeService->getHomeData($provinceId);

        $mapStations = $this->airQuality->getMapStations();

        return Inertia::render('Public/Home', [
            'provinces' => $data['provinces'],
            'activeProvince' => $data['activeProvince'],
            'summary' => [
                'total_7d' => $data['summary']['total_7d'],
                'last_24h' => $data['summary']['last_24h'],
                'high_confidence' => $data['summary']['high_confidence'],
                'last_detected_at' => $data['summary']['last_detected_at']?->toIso8601String(),
            ],
            'hotspots' => $data['hotspots'],
            'mapHotspots' => $data['mapHotspots']->map(fn ($h) => [
                'id' => $h->id,
                'lat' => (float) $h->latitude,
                'lng' => (float) $h->longitude,
                'confidence' => $h->confidence,
                'frp' => $h->frp,
                'source' => $h->source,
                'sensor' => $h->sensor,
                'city' => $h->city,
                'province' => $h->province?->name,
                'detected_at' => $h->detected_at?->toIso8601String(),
            ]),
            'mapStations' => $mapStations,
            'announcements' => $data['announcements']->map(fn ($a) => [
                'id' => $a->id,
                'title' => $a->title,
                'slug' => $a->slug,
                'summary' => $a->summary,
                'level' => $a->level,
                'level_label' => $a->levelLabel(),
                'source_name' => $a->source_name,
                'published_at' => $a->published_at?->toIso8601String(),
                'effective_date' => $a->effectiveDate()?->isoFormat('D MMMM Y'),
                'is_demo' => (bool) $a->is_demo,
            ]),
            'publishedGuides' => ($data['publishedGuides'] ?? collect())->map(fn ($g) => [
                'id' => $g->id,
                'title' => $g->title,
                'slug' => $g->slug,
                'summary' => $g->summary,
                'category' => $g->category,
                'category_label' => $g->categoryLabel(),
                'category_icon' => $g->categoryIcon(),
                'reading_time_minutes' => $g->reading_time_minutes,
                'published_at' => $g->published_at?->toIso8601String(),
            ]),
            'latestAirQuality' => $this->formatLatestAirQuality($data['latestAirQuality']),
        ]);
    }

    /**
     * Format pembacaan kualitas udara terbaru agar selaras dengan kategori ISPU resmi.
     *
     * @return array<string, mixed>|null
     */
    private function formatLatestAirQuality(?\App\Models\AirQualityReading $reading): ?array
    {
        if (! $reading) {
            return null;
        }

        $value = $reading->value !== null ? (float) $reading->value : null;
        $ispu = $reading->aqi_value !== null ? (int) $reading->aqi_value : null;
        $resolved = AirQualityCategory::resolve($ispu, $value, $reading->aqi_category);

        return [
            'station_name' => $reading->station?->name ?? 'Stasiun Pemantau',
            'province_name' => $reading->station?->province?->name ?? 'Indonesia',
            'value' => $value,
            'unit' => $reading->unit ?? 'µg/m³',
            'ispu_value' => $ispu,
            'critical_pollutant' => $reading->critical_pollutant,
            'category' => $resolved['label'] ?? ($reading->aqi_category ?? 'Tidak Tersedia'),
            'badge_bg' => $resolved['badge_bg'] ?? null,
            'badge_text' => $resolved['badge_text'] ?? null,
            'measured_at' => $reading->measured_at?->diffForHumans() ?? 'Baru saja',
        ];
    }

    /**
     * Ringkasan JSON untuk pemilih wilayah (fetch JS).
     */
    public function summary(Request $request): JsonResponse
    {
        $slug = $request->query('provinsi');
        $provinceId = $this->homeService->resolveProvinceId(is_string($slug) ? $slug : null);
        $data = $this->homeService->getHomeData($provinceId);

        return response()->json([
            'activeProvince' => $data['activeProvince']?->only(['id', 'name', 'slug']),
            'summary' => [
                'total_7d' => $data['summary']['total_7d'],
                'last_24h' => $data['summary']['last_24h'],
                'high_confidence' => $data['summary']['high_confidence'],
                'last_detected_at' => $data['summary']['last_detected_at']?->toIso8601String(),
            ],
            'provinces' => $data['provinces']->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'slug' => $p->slug,
                'hotspots_7d_count' => $p->hotspots_7d_count,
            ]),
            'updated_at' => now()->toIso8601String(),
        ]);
    }
}

