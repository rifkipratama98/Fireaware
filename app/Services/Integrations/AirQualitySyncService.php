<?php

namespace App\Services\Integrations;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Province;
use App\Models\SyncLog;
use App\Services\AirQuality\AirQualityCategory;
use App\Services\Integrations\Contracts\SyncServiceInterface;
use App\Services\Integrations\Support\IntegrationHttp;
use App\Services\Notifications\NotificationDispatcherService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Throwable;

class AirQualitySyncService implements SyncServiceInterface
{
    public const SOURCE_KEY = 'air_quality';
    public const SOURCE_NAME = 'Pemantauan Kualitas Udara (ISPU Net KLHK)';
    public const PROVIDER_NAME = 'Kementerian Lingkungan Hidup / KLHK (ISPU Net)';
    public const ICON = 'bi-cloud-haze2';

    /** Pemetaan zona waktu administratif provinsi Indonesia (WIB/WITA/WIT). */
    private const WITA_PROVINCE_SLUGS = [
        'kalimantan-selatan',
        'kalimantan-timur',
        'kalimantan-utara',
        'bali',
        'nusa-tenggara-barat',
        'nusa-tenggara-timur',
        'sulawesi-utara',
        'gorontalo',
        'sulawesi-tengah',
        'sulawesi-barat',
        'sulawesi-selatan',
        'sulawesi-tenggara',
    ];

    private const WIT_PROVINCE_SLUGS = [
        'maluku',
        'maluku-utara',
        'papua',
        'papua-barat',
        'papua-selatan',
        'papua-tengah',
        'papua-pegunungan',
        'papua-barat-daya',
    ];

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

        $result = null;

        if (filled(config('services.ispu.token'))) {
            $ispuLog = SyncLog::create([
                'source_key' => self::SOURCE_KEY,
                'source_name' => self::SOURCE_NAME,
                'status' => SyncLog::STATUS_RUNNING,
                'records_processed' => 0,
                'started_at' => $startedAt,
                'trigger' => $trigger,
                'user_id' => $userId,
            ]);

            $result = $this->syncFromIspuNet($ispuLog, $startTime);
            if ($result->isSuccess()) {
                return $result;
            }
        }

        if (filled(config('services.openaq.key'))) {
            $openAqLog = SyncLog::create([
                'source_key' => self::SOURCE_KEY,
                'source_name' => self::SOURCE_NAME,
                'status' => SyncLog::STATUS_RUNNING,
                'records_processed' => 0,
                'started_at' => now(),
                'trigger' => $trigger,
                'user_id' => $userId,
            ]);

            return $this->syncFromOpenAq($openAqLog, microtime(true));
        }

        return $result ?? SyncResult::failed(
            sourceKey: self::SOURCE_KEY,
            sourceName: self::SOURCE_NAME,
            errorMessage: 'Gagal mengambil data dari penyedia ISPU KLHK.',
            log: null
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
            $response = IntegrationHttp::client()
                ->withHeaders([
                    'Authorization' => "Bearer {$token}",
                    'User-Agent' => 'FireAware/1.0 (Indonesia Air Quality Monitor)',
                ])
                ->connectTimeout(10)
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
            $alertsByProvince = [];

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

                $cleanId = strtolower((string) preg_replace('/[^a-zA-Z0-9]/', '', $stationId));
                $slug = Str::slug($stationName);
                if ($cleanId !== '') {
                    $slug .= '-' . $cleanId;
                }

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
                        'external_id' => $station->external_id ?: $stationId,
                        'latitude' => $lat,
                        'longitude' => $lon,
                        'is_active' => true,
                    ]);
                }

                $ispuVal = isset($row['val']) && is_numeric($row['val']) ? (int) $row['val'] : null;
                $rawPm25 = isset($row['a_pm25']) && is_numeric($row['a_pm25']) ? (float) $row['a_pm25'] : null;
                $pm25 = ($rawPm25 !== null && $rawPm25 > 0 && $rawPm25 <= 1000) ? round($rawPm25, 2) : null;

                $criticalPollutant = AirQualityCategory::normalizePollutant(
                    $row['param'] ?? $row['parameter'] ?? $row['parameter_kritis'] ?? null
                );

                // Jika sumber tidak menyertakan parameter kritis namun PM2.5 tidak selaras dengan skor ISPU, tandai null agar tidak salah klaim.
                if ($criticalPollutant === null && $ispuVal !== null && $pm25 !== null) {
                    $pm25Cat = AirQualityCategory::forPm25($pm25)['label'];
                    $ispuCat = AirQualityCategory::forIspu($ispuVal)['label'];
                    if ($pm25Cat === $ispuCat) {
                        $criticalPollutant = 'PM2.5';
                    }
                }

                $cat = $ispuVal !== null
                    ? AirQualityCategory::forIspu($ispuVal)['label']
                    : AirQualityCategory::normalizeCategory($row['cat'] ?? null);

                $stationTz = $this->resolveIndonesiaTimezone($province->slug ?? '', $lon);
                $measuredAt = $this->parseDate($row['waktu'] ?? null, $stationTz) ?? now()->utc();

                if ($latestObs === null || $measuredAt->gt($latestObs)) {
                    $latestObs = $measuredAt;
                }

                $processed++;

                $reading = AirQualityReading::where('air_quality_station_id', $station->id)
                    ->where('pollutant', 'pm25')
                    ->where('measured_at', $measuredAt)
                    ->first();

                $payload = [
                    'value' => $pm25,
                    'unit' => 'µg/m³',
                    'aqi_value' => $ispuVal,
                    'aqi_category' => $cat,
                    'critical_pollutant' => $criticalPollutant,
                    'standard' => 'ISPU',
                    'fetched_at' => now(),
                    'source' => 'ispu',
                ];

                if ($reading) {
                    $reading->update($payload);
                    $updated++;
                } else {
                    AirQualityReading::create(array_merge($payload, [
                        'air_quality_station_id' => $station->id,
                        'pollutant' => 'pm25',
                        'measured_at' => $measuredAt,
                    ]));
                    $added++;

                    $effectivePm25 = $pm25 ?? ($ispuVal !== null ? AirQualityCategory::ispuToPm25($ispuVal) : null);
                    if ($effectivePm25 !== null) {
                        $provKey = $province->id;
                        if (! isset($alertsByProvince[$provKey]) || $effectivePm25 > $alertsByProvince[$provKey]['pm25']) {
                            $alertsByProvince[$provKey] = [
                                'province_id' => $province->id,
                                'province_name' => $province->name,
                                'station_name' => $station->name,
                                'pm25' => $effectivePm25,
                                'ispu' => $ispuVal ?? AirQualityCategory::calculateIspu($effectivePm25),
                                'category' => $cat ?? AirQualityCategory::forPm25($effectivePm25)['label'],
                            ];
                        }
                    }
                }

                Cache::forget("aq.latest.{$station->id}");
            }

            $this->dispatchAirQualityAlerts($alertsByProvince);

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
            if (IntegrationHttp::isTimeoutException($e)) {
                $msg = 'Batas waktu koneksi (timeout) saat menghubungi API ISPU KemenLH.';
                $this->markLogFailed($log, $msg, $startTime, SyncLog::STATUS_TIMEOUT);

                return SyncResult::timeout(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
            }

            $msg = IntegrationHttp::isSslException($e)
                ? 'Verifikasi sertifikat SSL/TLS gagal saat menghubungi API ISPU KemenLH. Pastikan CA bundle (curl.cainfo) terkonfigurasi.'
                : 'Gagal terhubung ke API ISPU KemenLH: ' . substr(IntegrationHttp::sanitize($e->getMessage(), [$token]), 0, 180);
            $this->markLogFailed($log, $msg, $startTime);

            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        } catch (Throwable $e) {
            $msg = 'Kesalahan sinkronisasi ISPU KemenLH: ' . IntegrationHttp::sanitize($e->getMessage(), [$token]);
            $this->markLogFailed($log, $msg, $startTime);

            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }
    }

    /**
     * Cocokkan atau daftarkan provinsi secara ketat agar tidak salah cocok pada string kosong atau substring pendek.
     */
    private function resolveProvince(string $rawName, float $lat, float $lon, Collection &$provinces): Province
    {
        $clean = trim($rawName);
        if ($clean === '') {
            $clean = 'Indonesia';
        }

        $normalized = preg_replace('/^(provinsi|prov\.?|daerah khusus ibukota|daerah istimewa)\s+/i', '', $clean);
        $slug = Str::slug($clean);
        $normalizedSlug = Str::slug((string) $normalized);

        // 1. Pencocokan slug persis
        $matched = $provinces->first(function (Province $p) use ($slug, $normalizedSlug) {
            $pSlug = Str::slug($p->name);

            return $p->slug === $slug
                || $pSlug === $slug
                || ($normalizedSlug !== '' && ($p->slug === $normalizedSlug || $pSlug === $normalizedSlug));
        });

        if ($matched) {
            return $matched;
        }

        // 2. Pencocokan alias umum (DKI Jakarta, DIY, Kepulauan Bangka Belitung, dll.)
        $aliases = [
            'jakarta' => 'dki-jakarta',
            'daerah-khusus-ibukota-jakarta' => 'dki-jakarta',
            'yogyakarta' => 'di-yogyakarta',
            'daerah-istimewa-yogyakarta' => 'di-yogyakarta',
            'kepulauan-bangka-belitung' => 'bangka-belitung',
            'nanggroe-aceh-darussalam' => 'aceh',
        ];

        if (isset($aliases[$slug]) || isset($aliases[$normalizedSlug])) {
            $aliasSlug = $aliases[$slug] ?? $aliases[$normalizedSlug];
            $matchedAlias = $provinces->firstWhere('slug', $aliasSlug);
            if ($matchedAlias) {
                return $matchedAlias;
            }
        }

        // 3. Daftarkan provinsi baru bila belum terdata
        $newProv = Province::create([
            'name' => $clean,
            'slug' => $slug !== '' ? $slug : ('prov-' . uniqid()),
            'center_lat' => $lat,
            'center_lng' => $lon,
        ]);

        $provinces->push($newProv);

        return $newProv;
    }

    /**
     * Tentukan zona waktu IANA Indonesia (WIB/WITA/WIT) berdasarkan provinsi atau bujur stasiun.
     */
    private function resolveIndonesiaTimezone(string $provinceSlug, ?float $lng): string
    {
        if (in_array($provinceSlug, self::WIT_PROVINCE_SLUGS, true)) {
            return 'Asia/Jayapura';
        }

        if (in_array($provinceSlug, self::WITA_PROVINCE_SLUGS, true)) {
            return 'Asia/Makassar';
        }

        if ($lng !== null) {
            if ($lng >= 126.5) {
                return 'Asia/Jayapura';
            }
            if ($lng >= 114.5) {
                return 'Asia/Makassar';
            }
        }

        return 'Asia/Jakarta';
    }

    /**
     * Fallback sinkronisasi dari OpenAQ v3 bila dibutuhkan.
     */
    private function syncFromOpenAq(SyncLog $log, float $startTime): SyncResult
    {
        $stations = AirQualityStation::where('is_active', true)
            ->where('source', 'openaq')
            ->whereNotNull('external_id')
            ->with('province:id,name')
            ->get();
        if ($stations->isEmpty()) {
            $msg = 'Belum ada stasiun OpenAQ aktif dengan ID eksternal yang terdaftar untuk sinkronisasi.';
            $this->markLogFailed($log, $msg, $startTime);

            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }

        $apiKey = (string) config('services.openaq.key');
        $baseUrl = rtrim((string) config('services.openaq.url', 'https://api.openaq.org/v3'), '/');

        $added = 0;
        $updated = 0;
        $processed = 0;
        $latestObs = null;
        $timedOut = false;
        $errors = [];
        $alertsByProvince = [];

        foreach ($stations as $station) {
            $locationId = $station->external_id ?: $station->id;
            $url = "{$baseUrl}/locations/{$locationId}/latest";

            try {
                $response = IntegrationHttp::client()
                    ->withHeaders(['X-API-Key' => $apiKey])
                    ->connectTimeout(8)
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

                    $measuredAt = $this->parseDate($row['datetime']['utc'] ?? $row['datetime']['local'] ?? null, 'UTC');
                    if ($measuredAt === null) {
                        continue;
                    }

                    if ($latestObs === null || $measuredAt->gt($latestObs)) {
                        $latestObs = $measuredAt;
                    }

                    $processed++;
                    $ispu = AirQualityCategory::calculateIspu($val);
                    $cat = AirQualityCategory::forIspu($ispu);

                    $existing = AirQualityReading::where('air_quality_station_id', $station->id)
                        ->where('pollutant', 'pm25')
                        ->where('measured_at', $measuredAt)
                        ->first();

                    $payload = [
                        'value' => round($val, 2),
                        'unit' => 'µg/m³',
                        'aqi_value' => $ispu,
                        'aqi_category' => $cat['label'],
                        'critical_pollutant' => 'PM2.5',
                        'standard' => 'ISPU',
                        'fetched_at' => now(),
                        'source' => $station->source ?? 'openaq',
                    ];

                    if ($existing) {
                        $existing->update($payload);
                        $updated++;
                    } else {
                        AirQualityReading::create(array_merge($payload, [
                            'air_quality_station_id' => $station->id,
                            'pollutant' => 'pm25',
                            'measured_at' => $measuredAt,
                        ]));
                        $added++;

                        $provId = $station->province_id;
                        $provKey = $provId ?? 0;
                        if (! isset($alertsByProvince[$provKey]) || $val > $alertsByProvince[$provKey]['pm25']) {
                            $alertsByProvince[$provKey] = [
                                'province_id' => $provId,
                                'province_name' => $station->province?->name ?? 'Indonesia',
                                'station_name' => $station->name,
                                'pm25' => $val,
                                'ispu' => $ispu,
                                'category' => $cat['label'],
                            ];
                        }
                    }

                    Cache::forget("aq.latest.{$station->id}");
                }
            } catch (ConnectionException $e) {
                if (IntegrationHttp::isTimeoutException($e)) {
                    $timedOut = true;
                    $errors[] = "Stasiun {$station->name}: timeout";
                } elseif (IntegrationHttp::isSslException($e)) {
                    $errors[] = "Stasiun {$station->name}: verifikasi SSL/TLS gagal";
                } else {
                    $errors[] = "Stasiun {$station->name}: gagal terhubung";
                }
            } catch (Throwable $e) {
                $errors[] = "Stasiun {$station->name}: " . IntegrationHttp::sanitize($e->getMessage(), [$apiKey]);
            }
        }

        if ($processed === 0 && $timedOut) {
            $msg = 'Koneksi ke API OpenAQ mengalami timeout pada seluruh stasiun.';
            $this->markLogFailed($log, $msg, $startTime, SyncLog::STATUS_TIMEOUT);

            return SyncResult::timeout(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }

        if ($processed === 0 && count($errors) > 0) {
            $msg = implode('; ', array_slice($errors, 0, 3));
            $this->markLogFailed($log, $msg, $startTime);

            return SyncResult::failed(self::SOURCE_KEY, self::SOURCE_NAME, $msg, $log);
        }

        $this->dispatchAirQualityAlerts($alertsByProvince);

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

    /**
     * Kirim notifikasi kualitas udara untuk pembacaan baru yang melewati ambang batas konfigurasi.
     *
     * @param  array<int, array<string, mixed>>  $alertsByProvince
     */
    private function dispatchAirQualityAlerts(array $alertsByProvince): void
    {
        if ($alertsByProvince === []) {
            return;
        }

        $dispatcher = $this->dispatcher ?? app(NotificationDispatcherService::class);
        foreach ($alertsByProvince as $alert) {
            $isDanger = ($alert['ispu'] ?? 0) >= 201 || ($alert['pm25'] ?? 0) >= 150.5;
            $dispatcher->dispatchAlert(
                category: 'air_quality',
                title: "Peringatan Kualitas Udara {$alert['category']} di {$alert['province_name']}",
                message: "Stasiun {$alert['station_name']} mencatat ISPU {$alert['ispu']} (PM2.5 " . round((float) $alert['pm25'], 1) . ' µg/m³).',
                level: $isDanger ? 'danger' : 'warning',
                provinceId: $alert['province_id'] ? (int) $alert['province_id'] : null,
                metadata: [
                    'pm25' => $alert['pm25'],
                    'ispu' => $alert['ispu'],
                ]
            );
        }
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
                'Penyedia Utama' => "ISPU Net KLHK ({$totalStations} Stasiun Aktif)",
                'Parameter' => 'Skor ISPU Resmi & PM2.5 (µg/m³)',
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

    /**
     * Parse timestamp sambil menghormati zona waktu stasiun Indonesia bila string sumber tidak memiliki offset.
     */
    private function parseDate(?string $val, string $defaultTimezone = 'Asia/Jakarta'): ?Carbon
    {
        if (! $val) {
            return null;
        }

        $trimmed = trim($val);

        try {
            $hasExplicitOffset = (bool) preg_match('/(Z|[+-]\d{2}:?\d{2})$/i', $trimmed);
            $parsed = $hasExplicitOffset
                ? Carbon::parse($trimmed)
                : Carbon::parse($trimmed, $defaultTimezone);

            return $parsed->utc();
        } catch (Throwable) {
            return null;
        }
    }
}
