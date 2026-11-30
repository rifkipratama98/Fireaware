<?php

namespace App\Services\Integrations;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Province;
use App\Models\SyncLog;
use App\Services\AirQuality\AirQualityCategory;
use App\Services\Integrations\Contracts\SyncServiceInterface;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Throwable;

class AirQualitySyncService implements SyncServiceInterface
{
    public const SOURCE_KEY = 'air_quality';
    public const SOURCE_NAME = 'Pemantauan Kualitas Udara (ISPU Net KLHK)';
    public const PROVIDER_NAME = 'Kementerian Lingkungan Hidup / KLHK (ISPU Net)';
    public const ICON = 'bi-cloud-haze2';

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
        return filled(config('services.ispu.token')) || filled(config('services.openaq.key'));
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
                'error_message' => 'Token API ISPU KemenLH belum disetel pada konfigurasi sistem.',
                'trigger' => $trigger,
                'user_id' => $userId,
            ]);

            return SyncResult::notConfigured(
                sourceKey: self::SOURCE_KEY,
                sourceName: self::SOURCE_NAME,
                reason: 'Token API ISPU belum disetel pada file environment.',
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

        if (filled(config('services.ispu.token'))) {
            $result = $this->syncFromIspuNet($log, $startTime);
            if ($result->isSuccess()) {
                return $result;
            }
        }

        // Fallback ke OpenAQ bila ISPU gagal dan OpenAQ dikonfigurasi
        if (filled(config('services.openaq.key'))) {
            return $this->syncFromOpenAq($log, $startTime);
        }

        return $result ?? SyncResult::failed(
            sourceKey: self::SOURCE_KEY,
            sourceName: self::SOURCE_NAME,
            errorMessage: 'Gagal mengambil data dari penyedia ISPU KLHK.',
            log: $log
        );
    }

    /**
     * Sinkronisasi langsung dari API resmi ISPU KemenLH (KLHK).
     */
    private function syncFromIspuNet(SyncLog $log, float $startTime): SyncResult
    {
        $baseUrl = rtrim((string) config('services.ispu.url', 'https://ispu.kemenlh.go.id/apiweb'), '/');
        $token = (string) config('services.ispu.token');
        $url = "{$baseUrl}/stasiun";

        try {
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'User-Agent' => 'FireAware/1.0 (Mozilla/5.0)',
            ])
            ->withoutVerifying()
            ->timeout(20)
            ->retry(2, 600, throw: false)
            ->get($url);

            if (! $response->successful()) {
                $errorMsg = "API ISPU KemenLH merespons kode status HTTP {$response->status()}";
                $this->markLogFailed($log, $errorMsg, $startTime);
                return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $errorMsg, $log);
            }

            $json = $response->json();
            $rows = $json['rows'] ?? [];

            if (empty($rows)) {
                $errorMsg = 'API ISPU KemenLH tidak mengembalikan baris data stasiun.';
                $this->markLogFailed($log, $errorMsg, $startTime);
                return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $errorMsg, $log);
            }

            $provinces = Province::all();
            $processed = 0;
            $added = 0;
            $updated = 0;
            $latestObs = null;

            foreach ($rows as $row) {
                $stationId = trim((string) ($row['id_stasiun'] ?? ''));
                $stationName = trim((string) ($row['nama'] ?? ''));
                if ($stationId === '' || $stationName === '') {
                    continue;
                }

                $lat = isset($row['lat']) ? (float) $row['lat'] : null;
                $lon = isset($row['lon']) ? (float) $row['lon'] : null;
                if ($lat === null || $lon === null || ($lat === 0.0 && $lon === 0.0)) {
                    continue;
                }

                $rawProv = trim((string) ($row['provinsi'] ?? ''));
                $province = $this->resolveProvince($rawProv, $lat, $lon, $provinces);

                // Tentukan slug yang stabil dan unik
                $cleanId = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $stationId));
                $slug = Str::slug($stationName);
                if ($cleanId !== '') {
                    $slug .= '-' . $cleanId;
                }

                // Cari stasiun berdasarkan ID eksternal atau slug
                $station = AirQualityStation::where('external_id', $stationId)
                    ->orWhere('slug', $slug)
                    ->first();

                if (! $station) {
                    $station = AirQualityStation::create([
                        'province_id' => $province->id,
                        'name' => $stationName,
                        'slug' => $slug,
                        'source' => 'ispu',
                        'external_id' => $stationId,
                        'latitude' => $lat,
                        'longitude' => $lon,
                        'is_active' => true,
                    ]);
                } else {
                    $station->update([
                        'province_id' => $province->id,
                        'name' => $stationName,
                        'source' => 'ispu',
                        'latitude' => $lat,
                        'longitude' => $lon,
                        'is_active' => true,
                    ]);
                }

                $ispuVal = isset($row['val']) && is_numeric($row['val']) ? (int) $row['val'] : 0;
                $rawPm25 = isset($row['a_pm25']) && is_numeric($row['a_pm25']) ? (float) $row['a_pm25'] : 0.0;
                $pm25 = $rawPm25 > 0 ? $rawPm25 : AirQualityCategory::ispuToPm25($ispuVal);

                $cat = AirQualityCategory::normalizeCategory((string) ($row['cat'] ?? ''));
                $measuredAt = $this->parseDate($row['waktu'] ?? null) ?? now();

                if ($latestObs === null || $measuredAt->gt($latestObs)) {
                    $latestObs = $measuredAt;
                }

                $processed++;

                $reading = AirQualityReading::where('air_quality_station_id', $station->id)
                    ->where('pollutant', 'pm25')
                    ->where('measured_at', $measuredAt)
                    ->first();

                if ($reading) {
                    $reading->update([
                        'value' => round($pm25, 2),
                        'unit' => 'µg/m³',
                        'aqi_value' => $ispuVal > 0 ? $ispuVal : null,
                        'aqi_category' => $cat,
                        'standard' => 'ISPU',
                        'fetched_at' => now(),
                        'source' => 'ispu',
                    ]);
                    $updated++;
                } else {
                    AirQualityReading::create([
                        'air_quality_station_id' => $station->id,
                        'pollutant' => 'pm25',
                        'measured_at' => $measuredAt,
                        'value' => round($pm25, 2),
                        'unit' => 'µg/m³',
                        'aqi_value' => $ispuVal > 0 ? $ispuVal : null,
                        'aqi_category' => $cat,
                        'standard' => 'ISPU',
                        'fetched_at' => now(),
                        'source' => 'ispu',
                    ]);
                    $added++;
                }

                Cache::forget("aq.latest.{$station->id}");
            }

            Cache::forget('aq.stations.all');
            Cache::forget('aq.stations.map');

            $durationMs = (int) round((microtime(true) - $startTime) * 1000);
            $summaryText = "Sinkronisasi ISPU Net KLHK berhasil: diproses {$processed} stasiun ({$added} bacaan baru, {$updated} diperbarui) di seluruh provinsi Indonesia.";

            $log->update([
                'status' => SyncLog::STATUS_SUCCESS,
                'records_processed' => $processed,
                'records_added' => $added,
                'records_updated' => $updated,
                'observation_at' => $latestObs ?? now(),
                'completed_at' => now(),
                'duration_ms' => $durationMs,
                'payload_summary' => $summaryText,
            ]);

            return SyncResult::success(
                self::SOURCE_KEY,
                self::SOURCE_NAME,
                $processed,
                $added,
                $updated,
                $latestObs ?? now(),
                $log,
                $summaryText
            );
        } catch (ConnectionException $e) {
            $msg = 'Batas waktu koneksi (timeout) saat menghubungi API ISPU KemenLH.';
            $this->markLogFailed($log, $msg, $startTime, SyncLog::STATUS_TIMEOUT);
            return SyncResult::timeout(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        } catch (Throwable $e) {
            $msg = 'Kesalahan sinkronisasi ISPU KemenLH: ' . $e->getMessage();
            $this->markLogFailed($log, $msg, $startTime);
            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }
    }

    /**
     * Cari atau daftarkan provinsi yang bersesuaian.
     */
    private function resolveProvince(string $rawName, float $lat, float $lon, Collection &$provinces): Province
    {
        $clean = trim($rawName);
        $slug = Str::slug($clean);

        $matched = $provinces->first(function ($p) use ($clean, $slug) {
            return Str::slug($p->name) === $slug
                || str_contains(strtolower($p->name), strtolower($clean))
                || str_contains(strtolower($clean), strtolower($p->name));
        });

        if ($matched) {
            return $matched;
        }

        // Daftarkan provinsi baru bila belum terdata
        $newProv = Province::create([
            'name' => $clean ?: 'Indonesia',
            'slug' => $slug ?: ('prov-' . uniqid()),
            'center_lat' => $lat,
            'center_lng' => $lon,
        ]);

        $provinces->push($newProv);
        return $newProv;
    }

    /**
     * Fallback sinkronisasi dari OpenAQ v3 bila dibutuhkan.
     */
    private function syncFromOpenAq(SyncLog $log, float $startTime): SyncResult
    {
        $stations = AirQualityStation::where('is_active', true)->get();
        if ($stations->isEmpty()) {
            $msg = 'Belum ada stasiun pemantau aktif yang terdaftar untuk sinkronisasi OpenAQ.';
            $this->markLogFailed($log, $msg, $startTime);
            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }

        $apiKey = (string) config('services.openaq.key');
        $baseUrl = rtrim((string) config('services.openaq.url', 'https://api.openaq.org/v3'), '/');

        $added = 0;
        $updated = 0;
        $processed = 0;
        $latestObs = null;
        $errors = [];

        foreach ($stations as $station) {
            $locationId = $station->external_id ?: $station->id;
            $url = "{$baseUrl}/locations/{$locationId}/latest";

            try {
                $response = Http::withHeaders(['X-API-Key' => $apiKey])
                    ->timeout(12)
                    ->retry(2, 500, throw: false)
                    ->get($url);

                if (! $response->successful()) {
                    $errors[] = "Stasiun {$station->name}: HTTP {$response->status()}";
                    continue;
                }

                $json = $response->json();
                $results = $json['results'] ?? [];

                foreach ($results as $row) {
                    $param = strtolower((string) ($row['parameter'] ?? $row['pollutant'] ?? ''));
                    if (! in_array($param, ['pm25', 'pm2.5'], true)) {
                        continue;
                    }

                    $val = $row['value'] ?? null;
                    if (! is_numeric($val) || $val < 0 || $val > 1000) {
                        continue;
                    }
                    $val = (float) $val;

                    $measuredAt = $this->parseDate($row['datetime']['utc'] ?? $row['datetime']['local'] ?? null);
                    if ($measuredAt === null) {
                        continue;
                    }

                    if ($latestObs === null || $measuredAt->gt($latestObs)) {
                        $latestObs = $measuredAt;
                    }

                    $processed++;
                    $cat = AirQualityCategory::forPm25($val);

                    $existing = AirQualityReading::where('air_quality_station_id', $station->id)
                        ->where('pollutant', 'pm25')
                        ->where('measured_at', $measuredAt)
                        ->first();

                    if ($existing) {
                        $existing->update([
                            'value' => round($val, 2),
                            'unit' => 'µg/m³',
                            'aqi_category' => $cat['label'],
                            'fetched_at' => now(),
                            'source' => $station->source ?? 'openaq',
                        ]);
                        $updated++;
                    } else {
                        AirQualityReading::create([
                            'air_quality_station_id' => $station->id,
                            'pollutant' => 'pm25',
                            'measured_at' => $measuredAt,
                            'value' => round($val, 2),
                            'unit' => 'µg/m³',
                            'aqi_category' => $cat['label'],
                            'standard' => 'ISPU',
                            'fetched_at' => now(),
                            'source' => $station->source ?? 'openaq',
                        ]);
                        $added++;
                    }

                    Cache::forget("aq.latest.{$station->id}");
                }
            } catch (Throwable $e) {
                $errors[] = "Stasiun {$station->name}: " . $e->getMessage();
            }
        }

        $durationMs = (int) round((microtime(true) - $startTime) * 1000);
        $summaryText = "OpenAQ: diproses {$processed} pengukuran ({$added} baru, {$updated} diperbarui) dari " . count($stations) . ' stasiun.';

        $log->update([
            'status' => SyncLog::STATUS_SUCCESS,
            'records_processed' => $processed,
            'records_added' => $added,
            'records_updated' => $updated,
            'observation_at' => $latestObs ?? now(),
            'completed_at' => now(),
            'duration_ms' => $durationMs,
            'payload_summary' => $summaryText,
        ]);

        return SyncResult::success(self::SOURCE_KEY, self::SOURCE_NAME, $processed, $added, $updated, $latestObs ?? now(), $log, $summaryText);
    }

    private function markLogFailed(SyncLog $log, string $errorMessage, float $startTime, string $status = SyncLog::STATUS_FAILED): void
    {
        $log->update([
            'status' => $status,
            'completed_at' => now(),
            'duration_ms' => (int) round((microtime(true) - $startTime) * 1000),
            'error_message' => $errorMessage,
        ]);
    }

    public function getStatusSummary(): array
    {
        $lastLog = SyncLog::forSource(self::SOURCE_KEY)->latestFirst()->first();
        $isConfigured = $this->isConfigured();
        $totalStations = AirQualityStation::where('is_active', true)->count();
        $totalReadings = AirQualityReading::count();
        $latestReading = AirQualityReading::max('measured_at');

        $errors = [];
        if (! $isConfigured) {
            $errors[] = 'Konfigurasi integrasi kualitas udara belum lengkap.';
        } elseif ($totalStations === 0) {
            $errors[] = 'Belum ada stasiun pemantau aktif yang terdaftar di basis data.';
        } elseif ($lastLog && $lastLog->status === SyncLog::STATUS_FAILED) {
            $errors[] = $lastLog->error_message ?? 'Sinkronisasi kualitas udara terakhir gagal.';
        } elseif ($lastLog && $lastLog->status === SyncLog::STATUS_TIMEOUT) {
            $errors[] = 'Koneksi ke penyedia kualitas udara mengalami timeout.';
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
            'last_observation_at' => $lastLog?->observation_at ?? ($latestReading ? Carbon::parse($latestReading) : null),
            'last_log' => $lastLog,
            'records_count' => $totalReadings,
            'records_added_last' => $lastLog?->records_added ?? 0,
            'records_updated_last' => $lastLog?->records_updated ?? 0,
            'errors' => $errors,
            'meta' => [
                'Stasiun Aktif' => "{$totalStations} stasiun terdaftar",
                'Penyedia Utama' => 'ISPU Net KLHK (111 Stasiun Nasional)',
                'Parameter' => 'PM2.5 (µg/m³) & Indeks ISPU Resmi',
            ],
        ];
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

    private function parseDate(?string $val): ?Carbon
    {
        if (! $val) {
            return null;
        }

        try {
            return Carbon::parse($val);
        } catch (Throwable) {
            return null;
        }
    }
}
