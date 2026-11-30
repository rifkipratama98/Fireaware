<?php

namespace App\Services\AirQuality;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\SyncLog;
use App\Services\Integrations\AirQualitySyncService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class AirQualityService
{
    public const STATUS_OK = 'ok';
    public const STATUS_NO_DATA = 'no_data';
    public const STATUS_NOT_CONFIGURED = 'not_configured';
    public const STATUS_ERROR = 'error';

    private const CACHE_TTL = 600;
    private const STALE_THRESHOLD_HOURS = 6;

    public function isConfigured(): bool
    {
        return filled(config('services.ispu.token')) || filled(config('services.openaq.key'));
    }

    /**
     * Serialisasi daftar stasiun untuk peta interaktif (hanya data riil tanpa angka rekaan).
     *
     * @param  Collection<int, AirQualityStation>|null  $stations
     * @return Collection<int, array<string, mixed>>
     */
    public function getMapStations(?Collection $stations = null): Collection
    {
        $items = $stations ?? AirQualityStation::query()
            ->where('is_active', true)
            ->with(['province:id,name,slug', 'latestReadingRelation'])
            ->orderBy('name')
            ->get();

        return $items->map(function (AirQualityStation $s) {
            $reading = $s->latestReadingRelation;
            $pm25Val = $reading && $reading->value !== null ? (float) $reading->value : null;
            $ispuVal = $reading?->aqi_value !== null
                ? (int) $reading->aqi_value
                : ($pm25Val !== null ? AirQualityCategory::calculateIspu($pm25Val) : null);

            $resolvedCategory = AirQualityCategory::resolve($ispuVal, $pm25Val, $reading?->aqi_category);

            return [
                'id' => $s->id,
                'name' => $s->name,
                'slug' => $s->slug,
                'source' => $s->source,
                'province' => $s->province?->name ?? 'Indonesia',
                'province_slug' => $s->province?->slug ?? '',
                'lat' => $s->latitude !== null ? (float) $s->latitude : null,
                'lng' => $s->longitude !== null ? (float) $s->longitude : null,
                'ispu' => $ispuVal,
                'pm25' => $pm25Val,
                'category' => $resolvedCategory['label'] ?? null,
                'category_key' => $resolvedCategory['key'] ?? null,
                'critical_pollutant' => $reading?->critical_pollutant,
                'has_reading' => $reading !== null && ($ispuVal !== null || $pm25Val !== null),
                'measured_at' => $reading?->measured_at?->toIso8601String(),
            ];
        })->values();
    }

    /**
     * Evaluasi kesehatan sinkronisasi aktual berdasarkan SyncLog dan kesegaran data.
     *
     * @return array<string, mixed>
     */
    public function getSyncHealth(?string $lastSyncedAt = null): array
    {
        $isConfigured = $this->isConfigured();
        $lastLog = SyncLog::forSource(AirQualitySyncService::SOURCE_KEY)->latestFirst()->first();
        $latestObsRaw = AirQualityReading::query()->max('measured_at');
        $latestObs = $latestObsRaw ? Carbon::parse($latestObsRaw) : null;
        $syncTime = $lastLog?->completed_at ?? ($lastSyncedAt ? Carbon::parse($lastSyncedAt) : null);

        if (! $isConfigured) {
            return [
                'status' => 'not_configured',
                'label' => 'Belum Dikonfigurasi',
                'connection_label' => 'Belum Terhubung',
                'description' => 'Token API sumber data ISPU belum disetel pada konfigurasi server.',
                'is_stale' => true,
                'hours_ago' => null,
                'last_sync_at' => $syncTime?->toIso8601String(),
                'last_observation_at' => $latestObs?->toIso8601String(),
            ];
        }

        if ($lastLog && in_array($lastLog->status, [SyncLog::STATUS_FAILED, SyncLog::STATUS_TIMEOUT], true)) {
            return [
                'status' => 'failed',
                'label' => 'Sinkronisasi Terkendala',
                'connection_label' => 'Gangguan Sinkronisasi',
                'description' => $lastLog->error_message ?: 'Penarikan data terbaru dari ISPU Net KLHK mengalami kendala.',
                'is_stale' => true,
                'hours_ago' => $latestObs ? (int) $latestObs->diffInHours(now()) : null,
                'last_sync_at' => $syncTime?->toIso8601String(),
                'last_observation_at' => $latestObs?->toIso8601String(),
            ];
        }

        $referenceTime = $latestObs ?? $syncTime;
        if (! $referenceTime) {
            return [
                'status' => 'empty',
                'label' => 'Belum Ada Data',
                'connection_label' => 'Menunggu Sinkronisasi',
                'description' => 'Integrasi sudah dikonfigurasi, tetapi belum ada data observasi tersimpan.',
                'is_stale' => true,
                'hours_ago' => null,
                'last_sync_at' => null,
                'last_observation_at' => null,
            ];
        }

        $hoursAgo = (int) $referenceTime->diffInHours(now());
        $isStale = $hoursAgo > self::STALE_THRESHOLD_HOURS;

        if ($isStale) {
            $daysAgo = (int) floor($hoursAgo / 24);
            $ageLabel = $daysAgo >= 1 ? "{$daysAgo} hari lalu" : "{$hoursAgo} jam lalu";

            return [
                'status' => 'stale',
                'label' => 'Data Perlu Diperbarui',
                'connection_label' => 'Perlu Pembaruan',
                'description' => "Data observasi terakhir tercatat {$ageLabel}. Jadwal sinkronisasi berkala mungkin belum aktif.",
                'is_stale' => true,
                'hours_ago' => $hoursAgo,
                'last_sync_at' => $syncTime?->toIso8601String(),
                'last_observation_at' => $latestObs?->toIso8601String(),
            ];
        }

        return [
            'status' => 'fresh',
            'label' => 'Data Terkini',
            'connection_label' => 'Terhubung Normal',
            'description' => 'Data ISPU terbaru tersinkronisasi dari jaringan stasiun resmi KLHK.',
            'is_stale' => false,
            'hours_ago' => $hoursAgo,
            'last_sync_at' => $syncTime?->toIso8601String(),
            'last_observation_at' => $latestObs?->toIso8601String(),
        ];
    }

    /**
     * @return array{status:string,reading:?AirQualityReading,message:?string}
     */
    public function latestForStation(AirQualityStation $station): array
    {
        $cached = Cache::remember("aq.latest.{$station->id}", self::CACHE_TTL, function () use ($station) {
            $reading = $station->latestReading('pm25');

            return [
                'status' => $reading
                    ? self::STATUS_OK
                    : ($this->isConfigured() ? self::STATUS_NO_DATA : self::STATUS_NOT_CONFIGURED),
                'reading_id' => $reading?->id,
                'message' => $reading ? null : 'Belum ada data pengukuran untuk stasiun ini.',
            ];
        });

        if ($cached['reading_id'] === null) {
            return [
                'status' => $cached['status'],
                'reading' => null,
                'message' => $cached['message'],
            ];
        }

        $reading = AirQualityReading::query()->find($cached['reading_id']);

        return [
            'status' => $reading ? self::STATUS_OK : self::STATUS_ERROR,
            'reading' => $reading,
            'message' => $reading ? null : 'Data pembacaan tidak dapat dimuat.',
        ];
    }

    /**
     * @return array{available:bool,points:array<int,array{t:?string,v:?float,ispu:?int}>,window_label:string,is_archived_window:bool,message:?string}
     */
    public function historyForStation(AirQualityStation $station, int $days = 7): array
    {
        $days = max(1, min($days, 30));

        $rows = $station->readings()
            ->where('pollutant', 'pm25')
            ->where('measured_at', '>=', now()->subDays($days))
            ->orderBy('measured_at')
            ->get(['measured_at', 'value', 'aqi_value']);

        $isArchivedWindow = false;
        $windowLabel = "{$days} Hari Terakhir";

        // Bila tidak ada data 7 hari terakhir, cek 7 hari dari pembacaan terakhir agar pengguna tetap melihat riwayat secara jujur.
        if ($rows->count() < 3) {
            $latestAt = $station->readings()
                ->where('pollutant', 'pm25')
                ->max('measured_at');

            if ($latestAt) {
                $anchor = Carbon::parse($latestAt);
                $archivedRows = $station->readings()
                    ->where('pollutant', 'pm25')
                    ->where('measured_at', '>=', $anchor->copy()->subDays($days))
                    ->orderBy('measured_at')
                    ->get(['measured_at', 'value', 'aqi_value']);

                if ($archivedRows->count() >= 3) {
                    $rows = $archivedRows;
                    $isArchivedWindow = true;
                    $windowLabel = 'Arsip 7 Hari Terakhir Tercatat';
                }
            }
        }

        if ($rows->count() < 3) {
            $count = $rows->count();
            $msg = $count === 0
                ? 'Belum ada riwayat pengukuran dalam 7 hari terakhir untuk menampilkan grafik tren.'
                : "Baru tersedia {$count} titik pengukuran (minimal 3 titik berkala diperlukan untuk membentuk grafik tren).";

            return [
                'available' => false,
                'points' => [],
                'window_label' => $windowLabel,
                'is_archived_window' => false,
                'message' => $msg,
            ];
        }

        return [
            'available' => true,
            'points' => $rows->map(function (AirQualityReading $r) {
                $pm25 = $r->value !== null ? (float) $r->value : null;
                $ispu = $r->aqi_value !== null
                    ? (int) $r->aqi_value
                    : ($pm25 !== null ? AirQualityCategory::calculateIspu($pm25) : null);

                return [
                    't' => $r->measured_at?->toIso8601String(),
                    'v' => $pm25,
                    'ispu' => $ispu,
                ];
            })->all(),
            'window_label' => $windowLabel,
            'is_archived_window' => $isArchivedWindow,
            'message' => null,
        ];
    }

    /**
     * Sinkronisasi satu stasiun melalui OpenAQ v3 (hanya bila OPENAQ_API_KEY dikonfigurasi).
     *
     * @return array{status:string,saved:int,message:string}
     */
    public function syncStation(AirQualityStation $station): array
    {
        if (! filled(config('services.openaq.key'))) {
            Log::info('AirQuality sync OpenAQ dilewati: OPENAQ_API_KEY belum dikonfigurasi.', [
                'station' => $station->slug,
            ]);

            return [
                'status' => self::STATUS_NOT_CONFIGURED,
                'saved' => 0,
                'message' => 'OPENAQ_API_KEY belum dikonfigurasi.',
            ];
        }

        if (! $station->external_id) {
            return [
                'status' => self::STATUS_ERROR,
                'saved' => 0,
                'message' => 'Stasiun belum memiliki ID eksternal.',
            ];
        }

        $url = rtrim((string) config('services.openaq.url', 'https://api.openaq.org/v3'), '/')
            . '/locations/' . $station->external_id . '/latest';

        try {
            $response = Http::withHeaders(['X-API-Key' => config('services.openaq.key')])
                ->timeout(10)
                ->acceptJson()
                ->get($url);

            if (! $response->successful()) {
                Log::warning('AirQuality sync gagal: respons tidak sukses.', [
                    'station' => $station->slug,
                    'status' => $response->status(),
                ]);

                return [
                    'status' => self::STATUS_ERROR,
                    'saved' => 0,
                    'message' => 'Sumber data tidak merespons dengan benar.',
                ];
            }

            $saved = $this->storeFromPayload($station, $response->json());

            return [
                'status' => self::STATUS_OK,
                'saved' => $saved,
                'message' => $saved > 0 ? 'Data berhasil disimpan.' : 'Tidak ada nilai PM2.5 valid.',
            ];
        } catch (Throwable $e) {
            Log::error('AirQuality sync exception.', [
                'station' => $station->slug,
                'error' => $e->getMessage(),
            ]);

            return [
                'status' => self::STATUS_ERROR,
                'saved' => 0,
                'message' => 'Terjadi kesalahan saat mengambil data.',
            ];
        }
    }

    private function storeFromPayload(AirQualityStation $station, array $payload): int
    {
        $saved = 0;
        $results = $payload['results'] ?? [];

        foreach ($results as $row) {
            $parameter = strtolower((string) ($row['parameter'] ?? ''));
            if (! in_array($parameter, ['pm25', 'pm2.5'], true)) {
                continue;
            }

            $value = $row['value'] ?? null;
            if (! is_numeric($value)) {
                continue;
            }
            $value = (float) $value;

            if ($value < 0 || $value > 1000) {
                Log::warning('AirQuality nilai PM2.5 di luar rentang wajar, dilewati.', [
                    'station' => $station->slug,
                    'value' => $value,
                ]);
                continue;
            }

            $measuredAt = $this->parseDate($row['datetime']['utc'] ?? $row['datetime']['local'] ?? null);
            if ($measuredAt === null) {
                continue;
            }

            $ispu = AirQualityCategory::calculateIspu($value);
            $category = AirQualityCategory::forIspu($ispu);

            AirQualityReading::query()->updateOrCreate(
                [
                    'air_quality_station_id' => $station->id,
                    'pollutant' => 'pm25',
                    'measured_at' => $measuredAt->utc(),
                ],
                [
                    'value' => round($value, 2),
                    'unit' => 'µg/m³',
                    'aqi_value' => $ispu,
                    'aqi_category' => $category['label'],
                    'critical_pollutant' => 'PM2.5',
                    'standard' => 'ISPU',
                    'fetched_at' => now(),
                    'source' => $station->source,
                ]
            );

            $saved++;
        }

        if ($saved > 0) {
            Cache::forget("aq.latest.{$station->id}");
        }

        return $saved;
    }

    private function parseDate(?string $value): ?Carbon
    {
        if (! $value) {
            return null;
        }

        try {
            return Carbon::parse($value)->utc();
        } catch (Throwable) {
            return null;
        }
    }
}
