<?php

namespace App\Http\Controllers;

use App\Models\AirQualityStation;
use App\Models\EducationArticle;
use App\Models\Guide;
use App\Models\Province;
use App\Services\Integrations\IntegrationManagerService;
use DateTimeInterface;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class AboutController extends Controller
{
    /**
     * Halaman publik: Tentang FireAware Indonesia.
     */
    public function index(IntegrationManagerService $integrationManager): Response
    {
        $provinces = Province::query()
            ->orderBy('name')
            ->withCount(['hotspots', 'airQualityStations'])
            ->get();

        $dataSources = collect($integrationManager->getIntegrationStatuses())
            ->map(function (array $status): array {
                $isConfigured = (bool) ($status['is_configured'] ?? false);
                $rawSyncStatus = (string) ($status['sync_status'] ?? 'Belum Pernah Sinkron');
                [$tone, $publicLabel] = $this->resolvePublicStatus($isConfigured, $rawSyncStatus);

                return [
                    'key' => (string) ($status['key'] ?? ''),
                    'name' => (string) ($status['name'] ?? ''),
                    'provider' => (string) ($status['provider'] ?? ''),
                    'is_configured' => $isConfigured,
                    'sync_status' => $rawSyncStatus,
                    'status_tone' => $tone,
                    'status_label' => $publicLabel,
                    'last_sync_at' => $this->toIsoUtc($status['last_sync_at'] ?? null),
                    'last_observation_at' => $this->toIsoUtc($status['last_observation_at'] ?? null),
                    'records_count' => (int) ($status['records_count'] ?? 0),
                ];
            })
            ->values()
            ->all();

        $platformStats = [
            'provinces_count' => $provinces->count(),
            'active_stations_count' => AirQualityStation::query()->where('is_active', true)->count(),
            'published_guides_count' => Guide::query()->published()->count(),
            'published_articles_count' => EducationArticle::query()->published()->count(),
        ];

        return Inertia::render('Public/About', [
            'provinces' => $provinces,
            'dataSources' => $dataSources,
            'platformStats' => $platformStats,
        ]);
    }

    /**
     * Memetakan status sinkronisasi internal ke label publik yang jujur dan ringkas.
     *
     * @return array{0: string, 1: string}
     */
    private function resolvePublicStatus(bool $isConfigured, string $rawSyncStatus): array
    {
        $normalized = mb_strtolower(trim($rawSyncStatus));

        if (! $isConfigured || str_contains($normalized, 'belum dikonfigurasi')) {
            return ['unconfigured', 'Belum Dikonfigurasi'];
        }

        if (str_starts_with($normalized, 'berhasil')) {
            return ['synced', 'Tersinkron Terbaru'];
        }

        if (str_contains($normalized, 'gagal') || str_contains($normalized, 'timeout')) {
            return ['issue', 'Gangguan Sinkronisasi'];
        }

        if (str_contains($normalized, 'sedang berjalan')) {
            return ['running', 'Sedang Sinkron'];
        }

        return ['pending', 'Belum Pernah Sinkron'];
    }

    private function toIsoUtc(mixed $value): ?string
    {
        if (! $value) {
            return null;
        }

        if ($value instanceof DateTimeInterface) {
            return Carbon::instance($value)->utc()->toIso8601String();
        }

        try {
            return Carbon::parse((string) $value)->utc()->toIso8601String();
        } catch (\Throwable) {
            return null;
        }
    }
}
