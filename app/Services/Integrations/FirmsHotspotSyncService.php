<?php

namespace App\Services\Integrations;

use App\Models\Hotspot;
use App\Models\Province;
use App\Models\SyncLog;
use App\Services\Integrations\Contracts\SyncServiceInterface;
use App\Services\Integrations\Support\IntegrationHttp;
use App\Services\Notifications\NotificationDispatcherService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Throwable;

class FirmsHotspotSyncService implements SyncServiceInterface
{
    public const SOURCE_KEY = 'nasa_firms';
    public const SOURCE_NAME = 'NASA FIRMS (Titik Panas Satelit)';
    public const PROVIDER_NAME = 'NASA FIRMS / VIIRS & MODIS NRT Telemetry';
    public const ICON = 'bi-fire';
    public const DEFAULT_AREA = '94.0,-11.5,142.0,7.0';

    public function __construct(
        private readonly ?NotificationDispatcherService $dispatcher = null
    ) {
    }

    public function getSourceKey(): string
    {
        return self::SOURCE_KEY;
    }

    public function getSourceName(): string
    {
        return self::SOURCE_NAME;
    }

    public function getProviderName(): string
    {
        return self::PROVIDER_NAME;
    }

    public function getIcon(): string
    {
        return self::ICON;
    }

    public function isConfigured(): bool
    {
        return filled(config('services.firms.map_key'));
    }

    public function sync(string $trigger = 'manual', ?int $userId = null): SyncResult
    {
        $startTime = microtime(true);
        $startedAt = now();

        if (! $this->isConfigured()) {
            $log = SyncLog::create([
                'source_key' => self::SOURCE_KEY,
                'source_name' => self::SOURCE_NAME,
                'status' => SyncLog::STATUS_NOT_CONFIGURED,
                'records_processed' => 0,
                'records_added' => 0,
                'records_updated' => 0,
                'started_at' => $startedAt,
                'completed_at' => now(),
                'duration_ms' => (int) round((microtime(true) - $startTime) * 1000),
                'error_message' => 'Kunci akses NASA FIRMS (FIRMS_MAP_KEY) belum dikonfigurasi pada environment server.',
                'trigger' => $trigger,
                'user_id' => $userId,
            ]);

            return SyncResult::notConfigured(
                sourceKey: self::SOURCE_KEY,
                sourceName: self::SOURCE_NAME,
                reason: 'NASA FIRMS MAP_KEY belum dikonfigurasi pada environment.',
                log: $log
            );
        }

        $log = SyncLog::create([
            'source_key' => self::SOURCE_KEY,
            'source_name' => self::SOURCE_NAME,
            'status' => SyncLog::STATUS_RUNNING,
            'records_processed' => 0,
            'started_at' => $startedAt,
            'trigger' => $trigger,
            'user_id' => $userId,
        ]);

        $mapKey = (string) config('services.firms.map_key');
        $baseUrl = rtrim((string) config('services.firms.url', 'https://firms.modaps.eosdis.nasa.gov/api/area/csv'), '/');
        $source = (string) config('services.firms.source', 'VIIRS_SNPP_NRT');
        $area = (string) config('services.firms.area', self::DEFAULT_AREA);
        $dayRange = (int) config('services.firms.day_range', 1);
        $endpoint = "{$baseUrl}/{$mapKey}/{$source}/{$area}/{$dayRange}";

        try {
            $response = IntegrationHttp::client()
                ->connectTimeout(10)
                ->timeout(30)
                ->retry(2, 500, throw: false)
                ->get($endpoint);
            $durationMs = (int) round((microtime(true) - $startTime) * 1000);

            if (! $response->successful()) {
                $status = $response->status();
                $body = $response->body();
                $sanitized = $this->sanitizeErrorMessage("HTTP {$status}: " . substr(strip_tags($body), 0, 180), $mapKey);
                $log->update(['status' => SyncLog::STATUS_FAILED, 'completed_at' => now(), 'duration_ms' => $durationMs, 'error_message' => $sanitized]);
                return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $sanitized, $log);
            }

            $csvBody = trim($response->body());
            if (str_starts_with(strtolower($csvBody), 'invalid map_key') || str_starts_with(strtolower($csvBody), 'error:')) {
                $sanitized = $this->sanitizeErrorMessage("NASA FIRMS: {$csvBody}", $mapKey);
                $log->update(['status' => SyncLog::STATUS_FAILED, 'completed_at' => now(), 'duration_ms' => $durationMs, 'error_message' => $sanitized]);
                return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $sanitized, $log);
            }

            return $this->processCsvBody($csvBody, $source, $area, $log, $startTime, $durationMs);
        } catch (ConnectionException $e) {
            $durationMs = (int) round((microtime(true) - $startTime) * 1000);
            $sanitizedRaw = $this->sanitizeErrorMessage($e->getMessage(), $mapKey);

            if (IntegrationHttp::isTimeoutException($e)) {
                $msg = 'Batas waktu koneksi (timeout) terlampaui saat menghubungi server NASA FIRMS.';
                $log->update(['status' => SyncLog::STATUS_TIMEOUT, 'completed_at' => now(), 'duration_ms' => $durationMs, 'error_message' => $msg]);
                Log::warning('NASA FIRMS sync timeout.', ['error' => $sanitizedRaw]);
                return SyncResult::timeout(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
            }

            $msg = IntegrationHttp::isSslException($e)
                ? 'Verifikasi sertifikat SSL/TLS gagal saat menghubungi NASA FIRMS. Pastikan CA bundle (curl.cainfo) terkonfigurasi.'
                : 'Gagal terhubung ke server NASA FIRMS: ' . substr($sanitizedRaw, 0, 180);

            $log->update(['status' => SyncLog::STATUS_FAILED, 'completed_at' => now(), 'duration_ms' => $durationMs, 'error_message' => $msg]);
            Log::warning('NASA FIRMS sync connection failed.', ['error' => $sanitizedRaw]);
            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        } catch (Throwable $e) {
            $durationMs = (int) round((microtime(true) - $startTime) * 1000);
            $sanitizedRaw = $this->sanitizeErrorMessage($e->getMessage(), $mapKey);
            $msg = 'Kesalahan saat sinkronisasi data NASA FIRMS: ' . $sanitizedRaw;
            $log->update(['status' => SyncLog::STATUS_FAILED, 'completed_at' => now(), 'duration_ms' => $durationMs, 'error_message' => $msg]);
            Log::error('NASA FIRMS sync exception.', ['error' => $sanitizedRaw]);
            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }
    }

    private function processCsvBody(string $csvBody, string $source, string $area, SyncLog $log, float $startTime, int $durationMs): SyncResult
    {
        $lines = preg_split('/\r\n|\r|\n/', $csvBody);
        if (! $lines || count($lines) <= 1) {
            Hotspot::query()->where('source', 'demo')->delete();

            $log->update([
                'status' => SyncLog::STATUS_SUCCESS,
                'records_processed' => 0,
                'records_added' => 0,
                'records_updated' => 0,
                'observation_at' => now(),
                'completed_at' => now(),
                'duration_ms' => $durationMs,
                'payload_summary' => 'Tidak ada titik panas aktif terdeteksi untuk wilayah Indonesia.',
            ]);

            return SyncResult::success(self::SOURCE_KEY, self::SOURCE_NAME, 0, 0, 0, now(), $log, '0 titik panas terdeteksi.');
        }

        [$minLng, $minLat, $maxLng, $maxLat] = $this->parseAreaBounds($area);

        $header = str_getcsv(array_shift($lines));
        $header = array_map(fn ($h) => strtolower(trim((string) $h)), $header);

        $provinces = Province::all();
        $provinceNames = $provinces->pluck('name', 'id');
        $parsedRows = [];
        $minDetected = null;
        $maxDetected = null;
        $latestObs = null;

        foreach ($lines as $line) {
            $line = trim((string) $line);
            if ($line === '') {
                continue;
            }

            $row = str_getcsv($line);
            if (count($row) < count($header)) {
                continue;
            }

            $data = array_combine($header, array_slice($row, 0, count($header)));
            if (! isset($data['latitude'], $data['longitude'])) {
                continue;
            }

            $lat = (float) $data['latitude'];
            $lng = (float) $data['longitude'];

            if ($lat < $minLat || $lat > $maxLat || $lng < $minLng || $lng > $maxLng) {
                continue;
            }

            $detectedAt = $this->parseAcquisitionDateTime($data['acq_date'] ?? null, $data['acq_time'] ?? null);
            if ($detectedAt) {
                if ($latestObs === null || $detectedAt->gt($latestObs)) {
                    $latestObs = $detectedAt;
                }
                if ($minDetected === null || $detectedAt->lt($minDetected)) {
                    $minDetected = $detectedAt;
                }
                if ($maxDetected === null || $detectedAt->gt($maxDetected)) {
                    $maxDetected = $detectedAt;
                }
            }

            $parsedRows[] = [
                'lat' => $lat,
                'lng' => $lng,
                'detected_at' => $detectedAt,
                'confidence' => $this->parseConfidence($data['confidence'] ?? null),
                'frp' => isset($data['frp']) && is_numeric($data['frp']) ? (float) $data['frp'] : null,
                'sensor' => $this->resolveSensorName($data['satellite'] ?? null, $data['instrument'] ?? null, $source),
                'province_id' => $this->resolveProvinceId($lat, $lng, $provinces),
            ];
        }

        // Preload kandidat titik panas dalam jendela waktu CSV agar bebas N+1 query
        $existingBuckets = [];
        if ($parsedRows !== []) {
            $existingQuery = Hotspot::query()->where('source', 'nasa_firms');
            if ($minDetected !== null && $maxDetected !== null) {
                $existingQuery->whereBetween('detected_at', [
                    $minDetected->copy()->subMinute(),
                    $maxDetected->copy()->addMinute(),
                ]);
            }
            foreach ($existingQuery->get() as $candidate) {
                $tsKey = $candidate->detected_at ? (string) $candidate->detected_at->getTimestamp() : 'null';
                $existingBuckets[$tsKey][] = $candidate;
            }
        }

        $added = 0;
        $updated = 0;
        $processed = count($parsedRows);
        $alertsByProvince = [];

        foreach ($parsedRows as $item) {
            $detectedAt = $item['detected_at'];
            $tsKey = $detectedAt ? (string) $detectedAt->getTimestamp() : 'null';
            $existing = null;

            foreach ($existingBuckets[$tsKey] ?? [] as $candidate) {
                if (abs($candidate->latitude - $item['lat']) < 0.0001 && abs($candidate->longitude - $item['lng']) < 0.0001) {
                    $existing = $candidate;
                    break;
                }
            }

            if ($existing) {
                $existing->update([
                    'confidence' => $item['confidence'],
                    'frp' => $item['frp'],
                    'sensor' => $item['sensor'],
                    'province_id' => $item['province_id'] ?? $existing->province_id,
                ]);
                $updated++;
            } else {
                $created = Hotspot::create([
                    'source' => 'nasa_firms',
                    'sensor' => $item['sensor'],
                    'province_id' => $item['province_id'],
                    'latitude' => $item['lat'],
                    'longitude' => $item['lng'],
                    'confidence' => $item['confidence'],
                    'frp' => $item['frp'],
                    'detected_at' => $detectedAt,
                ]);
                $existingBuckets[$tsKey][] = $created;
                $added++;

                $provKey = $item['province_id'] ?? 0;
                $confVal = $item['confidence'] ?? 0;
                $frpVal = $item['frp'] ?? 0.0;
                if (! isset($alertsByProvince[$provKey])) {
                    $alertsByProvince[$provKey] = [
                        'province_id' => $item['province_id'],
                        'count' => 1,
                        'max_confidence' => $confVal,
                        'max_frp' => $frpVal,
                    ];
                } else {
                    $alertsByProvince[$provKey]['count']++;
                    $alertsByProvince[$provKey]['max_confidence'] = max($alertsByProvince[$provKey]['max_confidence'], $confVal);
                    $alertsByProvince[$provKey]['max_frp'] = max($alertsByProvince[$provKey]['max_frp'], $frpVal);
                }
            }
        }

        Hotspot::query()->where('source', 'demo')->delete();

        $dispatcher = $this->dispatcher ?? app(NotificationDispatcherService::class);
        foreach ($alertsByProvince as $alert) {
            $provName = $alert['province_id'] ? ($provinceNames[$alert['province_id']] ?? 'Indonesia') : 'Indonesia';
            $isDanger = $alert['max_confidence'] >= 80 && $alert['max_frp'] >= 50.0;
            $dispatcher->dispatchAlert(
                category: 'hotspot',
                title: "Deteksi {$alert['count']} Titik Panas Baru di {$provName}",
                message: "Sensor satelit NASA FIRMS mendeteksi {$alert['count']} titik panas baru di {$provName} (kepercayaan maks. {$alert['max_confidence']}%, FRP maks. " . round($alert['max_frp'], 1) . ' MW).',
                level: $isDanger ? 'danger' : 'warning',
                provinceId: $alert['province_id'],
                metadata: [
                    'confidence' => $alert['max_confidence'],
                    'frp' => $alert['max_frp'],
                    'count' => $alert['count'],
                ]
            );
        }

        $durationMs = (int) round((microtime(true) - $startTime) * 1000);

        $log->update([
            'status' => SyncLog::STATUS_SUCCESS,
            'records_processed' => $processed,
            'records_added' => $added,
            'records_updated' => $updated,
            'observation_at' => $latestObs ?? now(),
            'completed_at' => now(),
            'duration_ms' => $durationMs,
            'payload_summary' => "Berhasil memproses {$processed} rekaman ({$added} baru, {$updated} diperbarui).",
        ]);

        return SyncResult::success(
            self::SOURCE_KEY,
            self::SOURCE_NAME,
            $processed,
            $added,
            $updated,
            $latestObs ?? now(),
            $log,
            "{$added} titik baru ditambahkan, {$updated} diperbarui."
        );
    }

    public function getStatusSummary(): array
    {
        $lastLog = SyncLog::forSource(self::SOURCE_KEY)->latestFirst()->first();
        $totalRecords = Hotspot::where('source', 'nasa_firms')->count();
        $fallbackTotal = Hotspot::count();
        $latestDetection = Hotspot::max('detected_at');
        $isConfigured = $this->isConfigured();

        $errors = [];
        if (! $isConfigured) {
            $errors[] = 'Kunci akses FIRMS_MAP_KEY belum disetel pada konfigurasi (.env).';
        } elseif ($lastLog && $lastLog->status === SyncLog::STATUS_FAILED) {
            $errors[] = $lastLog->error_message ?? 'Sinkronisasi terakhir gagal.';
        } elseif ($lastLog && $lastLog->status === SyncLog::STATUS_TIMEOUT) {
            $errors[] = 'Koneksi ke NASA FIRMS mengalami batas waktu (timeout).';
        }

        return [
            'key' => self::SOURCE_KEY,
            'name' => self::SOURCE_NAME,
            'provider' => self::PROVIDER_NAME,
            'icon' => self::ICON,
            'is_configured' => $isConfigured,
            'connection_status' => $isConfigured ? 'Terkonfigurasi' : 'Belum Dikonfigurasi',
            'sync_status' => $this->deriveSyncStatus($lastLog),
            'last_sync_at' => $lastLog?->completed_at ?? $lastLog?->created_at,
            'last_observation_at' => $lastLog?->observation_at ?? ($latestDetection ? Carbon::parse($latestDetection) : null),
            'last_log' => $lastLog,
            'records_count' => $totalRecords,
            'records_added_last' => $lastLog?->records_added ?? 0,
            'records_updated_last' => $lastLog?->records_updated ?? 0,
            'errors' => $errors,
            'meta' => [
                'Cakupan Wilayah' => 'Seluruh Indonesia (' . config('services.firms.area', self::DEFAULT_AREA) . ')',
                'Sensor Utama' => config('services.firms.source', 'VIIRS_SNPP_NRT'),
            ],
        ];
    }

    /**
     * Parse kotak koordinat "west,south,east,north" dengan fallback batas Indonesia.
     *
     * @return array{0:float,1:float,2:float,3:float}
     */
    private function parseAreaBounds(string $area): array
    {
        $parts = array_map('trim', explode(',', $area));
        if (count($parts) === 4 && collect($parts)->every(fn ($p) => is_numeric($p))) {
            $minLng = min((float) $parts[0], (float) $parts[2]);
            $maxLng = max((float) $parts[0], (float) $parts[2]);
            $minLat = min((float) $parts[1], (float) $parts[3]);
            $maxLat = max((float) $parts[1], (float) $parts[3]);

            return [$minLng, $minLat, $maxLng, $maxLat];
        }

        return [94.0, -11.5, 142.0, 7.0];
    }

    private function deriveSyncStatus(?SyncLog $lastLog): string
    {
        if (! $lastLog) {
            return 'Belum Pernah Sinkron';
        }

        return match ($lastLog->status) {
            SyncLog::STATUS_SUCCESS => 'Berhasil (' . $lastLog->created_at->diffForHumans() . ')',
            SyncLog::STATUS_FAILED => 'Gagal',
            SyncLog::STATUS_TIMEOUT => 'Timeout',
            SyncLog::STATUS_NOT_CONFIGURED => 'Belum Dikonfigurasi',
            SyncLog::STATUS_RUNNING => 'Sedang Berjalan',
            default => ucfirst((string) $lastLog->status),
        };
    }

    private function parseAcquisitionDateTime(?string $acqDate, ?string $acqTime): ?Carbon
    {
        if (! $acqDate) {
            return null;
        }

        try {
            $timeStr = '00:00';
            if ($acqTime !== null && $acqTime !== '') {
                $pad = str_pad(trim($acqTime), 4, '0', STR_PAD_LEFT);
                $timeStr = substr($pad, 0, 2) . ':' . substr($pad, 2, 2);
            }

            return Carbon::createFromFormat('Y-m-d H:i', "{$acqDate} {$timeStr}", 'UTC');
        } catch (Throwable) {
            return null;
        }
    }

    private function parseConfidence(mixed $val): ?int
    {
        if ($val === null || $val === '') {
            return null;
        }

        if (is_numeric($val)) {
            return max(0, min(100, (int) $val));
        }

        $c = strtolower(trim((string) $val));
        return match ($c) {
            'l', 'low' => 30,
            'n', 'nominal', 'med' => 65,
            'h', 'high' => 90,
            default => 50,
        };
    }

    private function resolveSensorName(?string $satellite, ?string $instrument, string $source): string
    {
        if ($satellite && $instrument) {
            return "{$instrument} ({$satellite})";
        }

        return match ($source) {
            'VIIRS_SNPP_NRT' => 'VIIRS S-NPP',
            'VIIRS_NOAA20_NRT' => 'VIIRS NOAA-20',
            'MODIS_NRT' => 'MODIS NRT',
            default => 'Satelit Polar Earth',
        };
    }

    private function resolveProvinceId(float $lat, float $lng, $provinces): ?int
    {
        $closestId = null;
        $shortestDist = PHP_FLOAT_MAX;

        foreach ($provinces as $prov) {
            if ($prov->center_lat === null || $prov->center_lng === null) {
                continue;
            }

            $dist = pow($lat - (float) $prov->center_lat, 2) + pow($lng - (float) $prov->center_lng, 2);
            if ($dist < $shortestDist) {
                $shortestDist = $dist;
                $closestId = $prov->id;
            }
        }

        return $closestId ?? $provinces->first()?->id;
    }

    private function sanitizeErrorMessage(string $message, string $secret): string
    {
        if ($secret !== '') {
            $message = str_replace($secret, '***KEY***', $message);
        }

        return $message;
    }
}
