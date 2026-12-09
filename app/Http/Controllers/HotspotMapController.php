<?php

namespace App\Http\Controllers;

use App\Models\Hotspot;
use App\Models\Province;
use App\Models\SyncLog;
use App\Services\AirQuality\AirQualityService;
use App\Services\Integrations\FirmsHotspotSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class HotspotMapController extends Controller
{
    private const MAX_POINTS = 3000;

    private const INDONESIA_BOUNDS = [
        [-11.5, 94.0],
        [7.0, 142.0],
    ];

    public function __construct(
        private AirQualityService $airQuality,
        private FirmsHotspotSyncService $firmsSync
    ) {
    }

    /**
     * Tampilkan halaman Peta Hotspot & Kualitas Udara Indonesia.
     */
    public function index(Request $request): Response
    {
        $provinces = Province::query()
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'center_lat', 'center_lng']);

        $start = $this->sanitizeDate($request->query('dari'));
        $end = $this->sanitizeDate($request->query('sampai'));
        $confidence = $this->sanitizeConfidence($request->query('confidence'));

        $filter = [
            'provinsi' => trim((string) $request->query('provinsi', '')),
            'dari' => $start?->format('Y-m-d') ?? '',
            'sampai' => $end?->format('Y-m-d') ?? '',
            'confidence' => $confidence,
        ];

        $activeProvince = $filter['provinsi'] !== ''
            ? $provinces->firstWhere('slug', $filter['provinsi'])
            : null;

        $lastUpdatedAt = Hotspot::query()->max('detected_at');
        $totalHotspots = Hotspot::query()->count();
        $demoCount = Hotspot::query()->where('source', 'demo')->count();
        $realCount = $totalHotspots - $demoCount;
        $isConfigured = $this->firmsSync->isConfigured();

        $latestSync = SyncLog::query()
            ->whereIn('source_key', [FirmsHotspotSyncService::SOURCE_KEY, 'firms'])
            ->latest('id')
            ->first();

        $syncStatus = $this->determineSyncStatus($latestSync, $lastUpdatedAt, $realCount, $demoCount, $isConfigured);

        $allStations = $this->airQuality->getMapStations();
        $mapStations = $activeProvince
            ? $allStations->where('province_slug', $activeProvince->slug)->values()
            : $allStations;

        $provinceNames = $provinces->pluck('name', 'id');
        $confidenceCounts = $this->computeConfidenceCounts($activeProvince?->id, $start, $end);

        $initialHotspotsQuery = Hotspot::query()
            ->select(['id', 'province_id', 'latitude', 'longitude', 'confidence', 'frp', 'source', 'sensor', 'city', 'detected_at'])
            ->orderByDesc('detected_at')
            ->limit(self::MAX_POINTS);

        if ($activeProvince) {
            $initialHotspotsQuery->where('province_id', $activeProvince->id);
        }
        if ($start) {
            $initialHotspotsQuery->where('detected_at', '>=', $start->copy()->startOfDay());
        }
        if ($end) {
            $initialHotspotsQuery->where('detected_at', '<=', $end->copy()->endOfDay());
        }
        $this->applyConfidenceFilter($initialHotspotsQuery, $confidence);

        $initialHotspots = $initialHotspotsQuery->get()->map(function (Hotspot $h) use ($provinceNames) {
            return [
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
            ];
        });

        return Inertia::render('Public/HotspotMap', [
            'provinces' => $provinces,
            'filter' => $filter,
            'activeProvince' => $activeProvince,
            'mapStations' => $mapStations,
            'initialHotspots' => $initialHotspots,
            'confidenceCounts' => $confidenceCounts,
            'indonesiaBounds' => self::INDONESIA_BOUNDS,
            'lastUpdatedAt' => $lastUpdatedAt ? Carbon::parse($lastUpdatedAt)->toIso8601String() : null,
            'syncStatus' => $syncStatus,
            'isFirmsConfigured' => $isConfigured,
            'hasDemoHotspots' => $demoCount > 0,
            'maxPoints' => self::MAX_POINTS,
            'apiEndpoint' => route('hotspot.map.data', [], false),
        ]);
    }

    /**
     * Tentukan status pembaruan data hotspot secara jujur berdasarkan konfigurasi, sumber, dan SyncLog.
     *
     * @return array<string, mixed>
     */
    private function determineSyncStatus(
        ?SyncLog $latestSync,
        ?string $lastUpdatedAt,
        int $realCount,
        int $demoCount,
        bool $isConfigured
    ): array {
        $totalHotspots = $realCount + $demoCount;

        if ($demoCount > 0 && $realCount === 0) {
            return [
                'code' => 'demo',
                'label' => 'Data Demo / Simulasi',
                'description' => 'Titik panas yang ditampilkan berasal dari data contoh (demo), bukan deteksi satelit NASA FIRMS riil.',
                'lastSyncAt' => $latestSync?->completed_at?->toIso8601String(),
                'lastObservationAt' => $lastUpdatedAt ? Carbon::parse($lastUpdatedAt)->toIso8601String() : null,
            ];
        }

        if (! $isConfigured && $realCount === 0) {
            return [
                'code' => 'not_configured',
                'label' => 'NASA FIRMS belum dikonfigurasi',
                'description' => 'Setel FIRMS_MAP_KEY di file .env lalu jalankan sinkronisasi NASA FIRMS untuk menampilkan deteksi satelit riil seluruh Indonesia.',
                'lastSyncAt' => null,
                'lastObservationAt' => null,
            ];
        }

        if ($latestSync) {
            if (in_array($latestSync->status, [SyncLog::STATUS_FAILED, SyncLog::STATUS_TIMEOUT], true)) {
                return [
                    'code' => 'failed',
                    'label' => 'Sinkronisasi terkendala',
                    'description' => $latestSync->error_message ?: 'Penarikan telemetri satelit terakhir mengalami kendala koneksi.',
                    'lastSyncAt' => $latestSync->completed_at?->toIso8601String(),
                    'lastObservationAt' => $lastUpdatedAt ? Carbon::parse($lastUpdatedAt)->toIso8601String() : null,
                ];
            }

            if ($latestSync->status === SyncLog::STATUS_RUNNING) {
                return [
                    'code' => 'pending',
                    'label' => 'Sinkronisasi berjalan',
                    'description' => 'Proses penarikan telemetri satelit NASA FIRMS sedang berlangsung.',
                    'lastSyncAt' => $latestSync->started_at?->toIso8601String(),
                    'lastObservationAt' => $lastUpdatedAt ? Carbon::parse($lastUpdatedAt)->toIso8601String() : null,
                ];
            }
        }

        if ($totalHotspots === 0 && $latestSync?->status === SyncLog::STATUS_SUCCESS) {
            return [
                'code' => 'latest',
                'label' => 'Nihil titik panas aktif',
                'description' => 'Sinkronisasi NASA FIRMS terakhir berhasil dan tidak mendeteksi titik panas pada periode pemantauan.',
                'lastSyncAt' => $latestSync->completed_at?->toIso8601String(),
                'lastObservationAt' => $latestSync->observation_at?->toIso8601String(),
            ];
        }

        if ($lastUpdatedAt) {
            $parsedDate = Carbon::parse($lastUpdatedAt);
            $hoursAgo = (int) $parsedDate->diffInHours(now());

            if ($hoursAgo <= 48) {
                return [
                    'code' => 'latest',
                    'label' => 'Data satelit terkini',
                    'description' => 'Telemetri satelit termutakhir terdaftar dalam 48 jam terakhir.',
                    'lastSyncAt' => $latestSync?->completed_at?->toIso8601String(),
                    'lastObservationAt' => $parsedDate->toIso8601String(),
                ];
            }

            $daysAgo = (int) floor($hoursAgo / 24);

            return [
                'code' => 'outdated',
                'label' => 'Data perlu diperbarui',
                'description' => "Deteksi titik panas terakhir tercatat {$daysAgo} hari lalu.",
                'lastSyncAt' => $latestSync?->completed_at?->toIso8601String(),
                'lastObservationAt' => $parsedDate->toIso8601String(),
            ];
        }

        return [
            'code' => 'unavailable',
            'label' => 'Belum ada data titik panas',
            'description' => 'Belum ada rekaman titik panas satelit tersimpan di basis data.',
            'lastSyncAt' => null,
            'lastObservationAt' => null,
        ];
    }

    /**
     * Endpoint JSON untuk peta hotspot. Filter divalidasi di server.
     */
    public function data(Request $request): JsonResponse
    {
        $provinceSlug = trim((string) $request->query('provinsi', ''));
        $start = $this->sanitizeDate($request->query('dari'));
        $end = $this->sanitizeDate($request->query('sampai'));
        $confidence = $this->sanitizeConfidence($request->query('confidence'));

        $provinceId = null;
        if ($provinceSlug !== '') {
            $provinceId = Province::query()->where('slug', $provinceSlug)->value('id');
            if ($provinceId === null) {
                return response()->json([
                    'error' => 'Provinsi tidak dikenali.',
                    'data' => [],
                    'meta' => ['total' => 0],
                ], 422);
            }
            $provinceId = (int) $provinceId;
        }

        if ($start && $end && $start->gt($end)) {
            return response()->json([
                'error' => 'Tanggal "dari" tidak boleh setelah "sampai".',
                'data' => [],
                'meta' => ['total' => 0],
            ], 422);
        }

        $query = Hotspot::query()
            ->select(['id', 'province_id', 'latitude', 'longitude', 'confidence', 'frp', 'source', 'sensor', 'city', 'detected_at'])
            ->orderByDesc('detected_at')
            ->limit(self::MAX_POINTS);

        if ($provinceId !== null) {
            $query->where('province_id', $provinceId);
        }
        if ($start) {
            $query->where('detected_at', '>=', $start->copy()->startOfDay());
        }
        if ($end) {
            $query->where('detected_at', '<=', $end->copy()->endOfDay());
        }
        $this->applyConfidenceFilter($query, $confidence);

        $hotspots = $query->get();
        $provinceNames = Province::query()->pluck('name', 'id');

        $points = $hotspots->map(function (Hotspot $h) use ($provinceNames) {
            return [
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
            ];
        });

        $distinctSources = $hotspots->pluck('source')->filter()->unique()->values();
        $isDemoOnly = $distinctSources->count() === 1 && $distinctSources->first() === 'demo';
        $hasDemo = $distinctSources->contains('demo');

        $metaSource = match (true) {
            $distinctSources->isEmpty() => $this->firmsSync->isConfigured() ? 'nasa_firms' : 'unconfigured',
            $isDemoOnly => 'demo',
            $hasDemo => 'mixed',
            default => (string) $distinctSources->first(),
        };

        $attribution = match ($metaSource) {
            'demo' => 'Data simulasi (demo) FireAware. Bukan deteksi satelit riil.',
            'unconfigured' => 'Integrasi NASA FIRMS belum dikonfigurasi.',
            'mixed' => 'Gabungan data NASA FIRMS NRT dan data demo.',
            default => 'Telemetri NASA FIRMS NRT (VIIRS/MODIS). Titik panas adalah anomali termal satelit dan bukan bukti tunggal kebakaran di lapangan.',
        };

        $confidenceCounts = $this->computeConfidenceCounts($provinceId, $start, $end);
        $latestAt = Hotspot::query()->max('detected_at');

        $allStations = $this->airQuality->getMapStations();
        $filteredStations = $provinceSlug !== ''
            ? $allStations->where('province_slug', $provinceSlug)->values()
            : $allStations;

        return response()->json([
            'data' => $points,
            'stations' => $filteredStations,
            'meta' => [
                'total' => $points->count(),
                'stations_total' => $filteredStations->count(),
                'province_id' => $provinceId,
                'province_slug' => $provinceSlug !== '' ? $provinceSlug : null,
                'province_name' => $provinceId !== null ? ($provinceNames[$provinceId] ?? null) : null,
                'confidence' => $confidence,
                'confidence_counts' => $confidenceCounts,
                'updated_at' => $latestAt ? Carbon::parse($latestAt)->toIso8601String() : null,
                'source' => $metaSource,
                'is_demo' => $hasDemo,
                'attribution' => $attribution,
            ],
        ]);
    }

    /**
     * Hitung distribusi keyakinan satelit untuk cakupan provinsi & rentang tanggal aktif.
     *
     * @return array{total: int, high: int, nominal: int, low: int}
     */
    private function computeConfidenceCounts(?int $provinceId, ?Carbon $start, ?Carbon $end): array
    {
        $query = Hotspot::query();
        if ($provinceId !== null) {
            $query->where('province_id', $provinceId);
        }
        if ($start) {
            $query->where('detected_at', '>=', $start->copy()->startOfDay());
        }
        if ($end) {
            $query->where('detected_at', '<=', $end->copy()->endOfDay());
        }

        $row = $query->selectRaw(
            'COUNT(*) as total, '
            . 'SUM(CASE WHEN confidence >= 80 THEN 1 ELSE 0 END) as high, '
            . 'SUM(CASE WHEN confidence >= 60 AND confidence < 80 THEN 1 ELSE 0 END) as nominal, '
            . 'SUM(CASE WHEN confidence < 60 OR confidence IS NULL THEN 1 ELSE 0 END) as low'
        )->first();

        return [
            'total' => (int) ($row->total ?? 0),
            'high' => (int) ($row->high ?? 0),
            'nominal' => (int) ($row->nominal ?? 0),
            'low' => (int) ($row->low ?? 0),
        ];
    }

    private function sanitizeConfidence($value): string
    {
        $clean = strtolower(trim((string) $value));

        return in_array($clean, ['all', 'high', 'nominal', 'low'], true) ? $clean : 'all';
    }

    private function applyConfidenceFilter($query, string $confidence): void
    {
        match ($confidence) {
            'high' => $query->where('confidence', '>=', 80),
            'nominal' => $query->where('confidence', '>=', 60)->where('confidence', '<', 80),
            'low' => $query->where(fn ($q) => $q->where('confidence', '<', 60)->orWhereNull('confidence')),
            default => null,
        };
    }

    private function sanitizeDate($value): ?Carbon
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            $date = Carbon::createFromFormat('Y-m-d', trim($value));
            if (! $date || $date->format('Y-m-d') !== trim($value)) {
                return null;
            }

            return $date;
        } catch (\Throwable) {
            return null;
        }
    }
}
