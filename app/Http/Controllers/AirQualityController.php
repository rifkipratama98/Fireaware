<?php

namespace App\Http\Controllers;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Hotspot;
use App\Models\Province;
use App\Services\AirQuality\AirQualityCategory;
use App\Services\AirQuality\AirQualityService;
use App\Services\Weather\WindDataService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class AirQualityController extends Controller
{
    public function __construct(
        private AirQualityService $airQuality,
        private WindDataService $windService
    ) {
    }

    /**
     * Halaman Kualitas Udara seluruh Indonesia (Standar ISPU Permen LHK No. 14/2020).
     */
    public function index(Request $request): Response
    {
        $provinces = Province::query()
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'code', 'center_lat', 'center_lng']);

        $provinceSlug = trim((string) $request->query('provinsi', ''));
        $activeProvince = $provinceSlug !== ''
            ? $provinces->firstWhere('slug', $provinceSlug)
            : null;

        // Muat seluruh stasiun aktif + pembacaan terbaru sekali saja (tanpa N+1 query).
        $allStations = AirQualityStation::query()
            ->where('is_active', true)
            ->with(['province:id,name,slug', 'latestReadingRelation'])
            ->orderBy('name')
            ->get();

        $stations = $activeProvince
            ? $allStations->where('province_id', $activeProvince->id)->values()
            : $allStations;

        $stationSlug = trim((string) $request->query('stasiun', ''));
        $stationNotFound = false;

        if ($stationSlug !== '') {
            $activeStation = $stations->firstWhere('slug', $stationSlug);
            if (! $activeStation) {
                $stationNotFound = true;
            }
        } else {
            // Prioritaskan stasiun yang sudah memiliki pembacaan terbaru sebagai default.
            $activeStation = $stations->first(fn (AirQualityStation $s) => $s->latestReadingRelation !== null)
                ?? $stations->first();
        }

        $mapStations = $this->airQuality->getMapStations($allStations);

        $latest = null;
        $history = [
            'available' => false,
            'points' => [],
            'window_label' => '7 Hari Terakhir',
            'is_archived_window' => false,
            'message' => null,
        ];
        $historyStats = null;
        $category = null;

        if ($activeStation) {
            $result = $this->airQuality->latestForStation($activeStation);
            $latestReading = $result['reading'];
            $history = $this->airQuality->historyForStation($activeStation);

            if ($history['available'] && count($history['points']) > 0) {
                $pm25Values = array_values(array_filter(
                    array_column($history['points'], 'v'),
                    fn ($v) => $v !== null
                ));
                $ispuValues = array_values(array_filter(
                    array_column($history['points'], 'ispu'),
                    fn ($v) => $v !== null
                ));

                if (count($pm25Values) > 0 || count($ispuValues) > 0) {
                    $historyStats = [
                        'min' => count($pm25Values) > 0 ? (float) min($pm25Values) : null,
                        'max' => count($pm25Values) > 0 ? (float) max($pm25Values) : null,
                        'avg' => count($pm25Values) > 0 ? (float) round(array_sum($pm25Values) / count($pm25Values), 1) : null,
                        'ispu_min' => count($ispuValues) > 0 ? (int) min($ispuValues) : null,
                        'ispu_max' => count($ispuValues) > 0 ? (int) max($ispuValues) : null,
                        'ispu_avg' => count($ispuValues) > 0 ? (int) round(array_sum($ispuValues) / count($ispuValues)) : null,
                        'count' => count($history['points']),
                    ];
                }
            }

            if ($latestReading) {
                $pm25Val = $latestReading->value !== null ? (float) $latestReading->value : null;
                $ispuVal = $latestReading->aqi_value !== null
                    ? (int) $latestReading->aqi_value
                    : ($pm25Val !== null ? AirQualityCategory::calculateIspu($pm25Val) : null);

                $category = AirQualityCategory::resolve($ispuVal, $pm25Val, $latestReading->aqi_category);
                $pm25Category = $pm25Val !== null ? AirQualityCategory::forPm25($pm25Val) : null;

                $latest = [
                    'id' => $latestReading->id,
                    'station_name' => $activeStation->name,
                    'province_name' => $activeStation->province?->name ?? 'Indonesia',
                    'pollutant' => $latestReading->pollutant,
                    'critical_pollutant' => $latestReading->critical_pollutant,
                    'value' => $pm25Val,
                    'unit' => $latestReading->unit ?? 'µg/m³',
                    'pm25_category_label' => $pm25Category['label'] ?? null,
                    'aqi_value' => $ispuVal,
                    'aqi_category' => $category['label'] ?? $latestReading->aqi_category,
                    'standard' => $latestReading->standard ?: 'ISPU (Permen LHK No. 14/2020)',
                    'measured_at' => $latestReading->measured_at?->toIso8601String(),
                    'fetched_at' => $latestReading->fetched_at?->toIso8601String(),
                    'source' => $latestReading->source ?? 'ispu',
                    'averaging_period' => $latestReading->source === 'ispu'
                        ? 'Standar ISPU KLHK (Rata-rata 24 Jam)'
                        : 'Observasi Sensor Berkala',
                    'is_official_ispu' => $latestReading->source === 'ispu',
                ];
            }
        }

        // Bangun ringkasan seluruh provinsi di memori tanpa query tambahan.
        $stationsByProvince = $allStations->groupBy('province_id');
        $regionalSummary = $provinces->map(function (Province $prov) use ($stationsByProvince) {
            $provStations = $stationsByProvince->get($prov->id, collect());
            $withReadings = $provStations->filter(fn (AirQualityStation $s) => $s->latestReadingRelation !== null);

            // Pilih stasiun dengan skor ISPU tertinggi sebagai indikator kewaspadaan provinsi.
            $worstStation = $withReadings->sortByDesc(function (AirQualityStation $s) {
                $r = $s->latestReadingRelation;
                if ($r->aqi_value !== null) {
                    return (int) $r->aqi_value;
                }

                return $r->value !== null ? AirQualityCategory::calculateIspu((float) $r->value) : -1;
            })->first() ?? $provStations->first();

            $reading = $worstStation?->latestReadingRelation;
            $pm25Val = $reading && $reading->value !== null ? (float) $reading->value : null;
            $ispuVal = $reading?->aqi_value !== null
                ? (int) $reading->aqi_value
                : ($pm25Val !== null ? AirQualityCategory::calculateIspu($pm25Val) : null);
            $cat = AirQualityCategory::resolve($ispuVal, $pm25Val, $reading?->aqi_category);

            return [
                'province_id' => $prov->id,
                'province_name' => $prov->name,
                'province_slug' => $prov->slug,
                'province_code' => $prov->code,
                'station_count' => $provStations->count(),
                'reporting_count' => $withReadings->count(),
                'station_name' => $worstStation?->name,
                'station_slug' => $worstStation?->slug,
                'has_station' => $provStations->isNotEmpty(),
                'has_data' => $reading !== null && ($ispuVal !== null || $pm25Val !== null),
                'ispu' => $ispuVal,
                'pm25' => $pm25Val,
                'unit' => $reading?->unit ?? 'µg/m³',
                'critical_pollutant' => $reading?->critical_pollutant,
                'category' => $cat['label'] ?? null,
                'category_key' => $cat['key'] ?? null,
                'measured_at' => $reading?->measured_at?->toIso8601String(),
            ];
        })->values();

        $lastSyncedAt = AirQualityReading::query()->max('fetched_at')
            ?? AirQualityReading::query()->max('measured_at');
        $syncHealth = $this->airQuality->getSyncHealth($lastSyncedAt);

        // Hanya tampilkan titik panas 7 hari terakhir agar hotspot historis lama tidak tampak seperti api aktif.
        $hotspotWindowDays = 7;
        $provinceNames = $provinces->pluck('name', 'id');
        $latestHotspotAt = Hotspot::query()->max('detected_at');

        $mapHotspots = Hotspot::query()
            ->select(['id', 'province_id', 'latitude', 'longitude', 'confidence', 'frp', 'source', 'sensor', 'city', 'detected_at'])
            ->where('detected_at', '>=', now()->subDays($hotspotWindowDays))
            ->orderByDesc('detected_at')
            ->limit(1000)
            ->get()
            ->map(fn (Hotspot $h) => [
                'id' => $h->id,
                'lat' => (float) $h->latitude,
                'lng' => (float) $h->longitude,
                'confidence' => $h->confidence,
                'frp' => $h->frp,
                'source' => $h->source,
                'sensor' => $h->sensor,
                'city' => $h->city,
                'province' => $provinceNames[$h->province_id] ?? 'Indonesia',
                'detected_at' => $h->detected_at?->toIso8601String(),
            ]);

        $initialWind = ($activeStation && $activeStation->latitude !== null && $activeStation->longitude !== null)
            ? $this->windService->getCachedPointWind((float) $activeStation->latitude, (float) $activeStation->longitude)
            : null;

        return Inertia::render('Public/AirQuality', [
            'provinces' => $provinces,
            'activeProvince' => $activeProvince,
            'initialWind' => $initialWind,
            'stations' => $stations->map(fn (AirQualityStation $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'slug' => $s->slug,
                'source' => $s->source,
                'latitude' => $s->latitude !== null ? (float) $s->latitude : null,
                'longitude' => $s->longitude !== null ? (float) $s->longitude : null,
                'province_id' => $s->province_id,
                'province' => $s->province ? [
                    'id' => $s->province->id,
                    'name' => $s->province->name,
                    'slug' => $s->province->slug,
                ] : null,
            ])->values(),
            'mapStations' => $mapStations,
            'mapHotspots' => $mapHotspots,
            'hotspotMeta' => [
                'window_days' => $hotspotWindowDays,
                'recent_count' => $mapHotspots->count(),
                'latest_detected_at' => $latestHotspotAt ? Carbon::parse($latestHotspotAt)->toIso8601String() : null,
            ],
            'activeStation' => $activeStation ? [
                'id' => $activeStation->id,
                'name' => $activeStation->name,
                'slug' => $activeStation->slug,
                'source' => $activeStation->source,
                'latitude' => $activeStation->latitude !== null ? (float) $activeStation->latitude : null,
                'longitude' => $activeStation->longitude !== null ? (float) $activeStation->longitude : null,
                'province_id' => $activeStation->province_id,
                'province' => $activeStation->province ? [
                    'id' => $activeStation->province->id,
                    'name' => $activeStation->province->name,
                    'slug' => $activeStation->province->slug,
                ] : null,
            ] : null,
            'stationNotFound' => $stationNotFound,
            'requestedStationSlug' => $stationSlug !== '' ? $stationSlug : null,
            'latest' => $latest,
            'history' => $history,
            'historyStats' => $historyStats,
            'category' => $category,
            'allCategories' => AirQualityCategory::allCategories(),
            'regionalSummary' => $regionalSummary,
            'isConfigured' => $this->airQuality->isConfigured(),
            'syncHealth' => $syncHealth,
            'dataSourceName' => 'ISPU Net KLHK',
            'dataSourceUrl' => 'https://ispu.kemenlh.go.id/app/#/peta',
            'lastSyncedAt' => $lastSyncedAt ? Carbon::parse($lastSyncedAt)->toIso8601String() : null,
        ]);
    }
}
