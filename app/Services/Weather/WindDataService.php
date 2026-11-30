<?php

namespace App\Services\Weather;

use App\Services\Integrations\Support\IntegrationHttp;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class WindDataService
{
    public const GRID_CACHE_KEY = 'wind.indonesia.uv_grid.v2';
    public const SOURCE_LABEL = 'Open-Meteo Forecast API (Model Meteorologi Global)';

    // Domain reguler Latitude-Longitude mencakup seluruh Indonesia dan perairan sekitarnya.
    public const GRID_LA1 = 10.0;   // Batas Utara
    public const GRID_LA2 = -14.0;  // Batas Selatan
    public const GRID_LO1 = 88.0;   // Batas Barat
    public const GRID_LO2 = 146.0;  // Batas Timur
    public const GRID_DX = 2.0;
    public const GRID_DY = 2.0;
    public const GRID_NX = 30;      // (146 - 88) / 2 + 1
    public const GRID_NY = 13;      // (10 - (-14)) / 2 + 1

    /**
     * Ambil medan vektor angin reguler (U, V dalam m/s) 30x13 titik seluruh Indonesia dan perairan sekitar.
     *
     * @return array{available:bool,grid:?array<string,mixed>,updated_at:?string,source:string,error:?string}
     */
    public function getIndonesiaGrid(): array
    {
        $cached = Cache::get(self::GRID_CACHE_KEY);
        if (is_array($cached) && ($cached['available'] ?? false) === true && isset($cached['grid']['u'])) {
            return $cached;
        }

        $lats = [];
        $lngs = [];
        for ($j = 0; $j < self::GRID_NY; $j++) {
            $lat = self::GRID_LA1 - ($j * self::GRID_DY);
            for ($i = 0; $i < self::GRID_NX; $i++) {
                $lng = self::GRID_LO1 + ($i * self::GRID_DX);
                $lats[] = number_format($lat, 1, '.', '');
                $lngs[] = number_format($lng, 1, '.', '');
            }
        }

        $expectedCount = self::GRID_NX * self::GRID_NY;
        $endpoint = (string) config('services.open_meteo.url', 'https://api.open-meteo.com/v1/forecast');
        $ttl = max(60, (int) config('services.open_meteo.cache_ttl', 1800));

        try {
            $response = IntegrationHttp::client()
                ->connectTimeout(8)
                ->timeout(20)
                ->retry(1, 300, throw: false)
                ->get($endpoint, [
                    'latitude' => implode(',', $lats),
                    'longitude' => implode(',', $lngs),
                    'current' => 'wind_speed_10m,wind_gusts_10m,wind_direction_10m',
                    'wind_speed_unit' => 'ms',
                    'timezone' => 'UTC',
                ]);

            if (!$response->successful()) {
                return $this->gridFailure("Layanan meteorologi merespons kode status HTTP {$response->status()}.");
            }

            $json = $response->json();
            if (!is_array($json)) {
                return $this->gridFailure('Format respons medan vektor angin tidak dikenali.');
            }

            $entries = isset($json['current']) ? [$json] : array_values($json);
            if (count($entries) < $expectedCount) {
                return $this->gridFailure('Data grid angin yang diterima belum lengkap.');
            }

            $uValues = [];
            $vValues = [];
            $gValues = [];
            $latestObs = null;

            for ($idx = 0; $idx < $expectedCount; $idx++) {
                $current = $entries[$idx]['current'] ?? null;
                $speedMs = is_array($current) && isset($current['wind_speed_10m']) && is_numeric($current['wind_speed_10m'])
                    ? max(0.0, (float) $current['wind_speed_10m'])
                    : 0.0;
                $gustMs = is_array($current) && isset($current['wind_gusts_10m']) && is_numeric($current['wind_gusts_10m'])
                    ? max($speedMs, (float) $current['wind_gusts_10m'])
                    : round($speedMs * 1.35, 2);
                $fromDeg = is_array($current) && isset($current['wind_direction_10m']) && is_numeric($current['wind_direction_10m'])
                    ? (float) $current['wind_direction_10m']
                    : 0.0;

                // Konvensi WMO / NCEP GFS: U positif ke Timur, V positif ke Utara (m/s).
                $rad = deg2rad($fromDeg);
                $uValues[] = round(-$speedMs * sin($rad), 2);
                $vValues[] = round(-$speedMs * cos($rad), 2);
                $gValues[] = round($gustMs, 2);

                if ($latestObs === null && is_array($current) && !empty($current['time']) && is_string($current['time'])) {
                    try {
                        $latestObs = Carbon::parse($current['time'], 'UTC')->utc()->toIso8601String();
                    } catch (Throwable) {
                        $latestObs = null;
                    }
                }
            }

            $payload = [
                'available' => true,
                'grid' => [
                    'la1' => self::GRID_LA1,
                    'la2' => self::GRID_LA2,
                    'lo1' => self::GRID_LO1,
                    'lo2' => self::GRID_LO2,
                    'dx' => self::GRID_DX,
                    'dy' => self::GRID_DY,
                    'nx' => self::GRID_NX,
                    'ny' => self::GRID_NY,
                    'u' => $uValues,
                    'v' => $vValues,
                    'g' => $gValues,
                ],
                'updated_at' => $latestObs ?? now()->utc()->toIso8601String(),
                'source' => self::SOURCE_LABEL,
                'error' => null,
            ];

            Cache::put(self::GRID_CACHE_KEY, $payload, $ttl);

            return $payload;
        } catch (ConnectionException $e) {
            Log::warning('Open-Meteo UV wind grid fetch failed.', ['error' => $e->getMessage()]);

            return $this->gridFailure(
                IntegrationHttp::isTimeoutException($e)
                ? 'Batas waktu koneksi habis saat mengambil medan angin.'
                : 'Tidak dapat terhubung ke layanan medan angin.'
            );
        } catch (Throwable $e) {
            Log::error('Open-Meteo UV wind grid exception.', ['error' => $e->getMessage()]);

            return $this->gridFailure('Terjadi gangguan saat memproses medan kecepatan angin.');
        }
    }

    /**
     * @return array{available:bool,grid:null,updated_at:null,source:string,error:string}
     */
    private function gridFailure(string $message): array
    {
        return [
            'available' => false,
            'grid' => null,
            'updated_at' => null,
            'source' => self::SOURCE_LABEL,
            'error' => $message,
        ];
    }

    /**
     * Baca data angin titik dari cache saja (tanpa panggilan jaringan agar SSR tidak terblokir).
     *
     * @return array<string,mixed>|null
     */
    public function getCachedPointWind(float $lat, float $lng): ?array
    {
        $cached = Cache::get($this->pointCacheKey($lat, $lng));

        return is_array($cached) ? $cached : null;
    }

    /**
     * Ambil kecepatan dan arah angin aktual untuk koordinat tertentu (di-cache 30 menit).
     *
     * @return array{available:bool,data:?array<string,mixed>,source:string,error:?string}
     */
    public function getPointWind(float $lat, float $lng, ?string $name = null): array
    {
        $cacheKey = $this->pointCacheKey($lat, $lng);
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return [
                'available' => true,
                'data' => $cached,
                'source' => self::SOURCE_LABEL,
                'error' => null,
            ];
        }

        $endpoint = (string) config('services.open_meteo.url', 'https://api.open-meteo.com/v1/forecast');
        $ttl = max(60, (int) config('services.open_meteo.cache_ttl', 1800));

        try {
            $response = IntegrationHttp::client()
                ->connectTimeout(6)
                ->timeout(10)
                ->retry(1, 250, throw: false)
                ->get($endpoint, [
                    'latitude' => number_format($lat, 4, '.', ''),
                    'longitude' => number_format($lng, 4, '.', ''),
                    'current' => 'wind_speed_10m,wind_direction_10m,wind_gusts_10m',
                    'wind_speed_unit' => 'kmh',
                    'timezone' => 'UTC',
                ]);

            if (!$response->successful()) {
                return $this->pointFailure("Layanan data angin merespons HTTP {$response->status()}.");
            }

            $json = $response->json();
            $current = is_array($json) ? ($json['current'] ?? ($json[0]['current'] ?? null)) : null;

            if (!is_array($current)) {
                return $this->pointFailure('Data observasi angin untuk titik ini belum tersedia.');
            }

            $formatted = $this->formatWindEntry($current, 'point', $name ?: 'Titik Pantau', $lat, $lng);

            if ($formatted === null) {
                return $this->pointFailure('Nilai kecepatan angin tidak valid pada titik ini.');
            }

            Cache::put($cacheKey, $formatted, $ttl);

            return [
                'available' => true,
                'data' => $formatted,
                'source' => self::SOURCE_LABEL,
                'error' => null,
            ];
        } catch (ConnectionException $e) {
            Log::warning('Open-Meteo point wind fetch failed.', ['error' => $e->getMessage()]);

            return $this->pointFailure('Koneksi ke penyedia data angin sedang terkendala.');
        } catch (Throwable $e) {
            Log::error('Open-Meteo point wind exception.', ['error' => $e->getMessage()]);

            return $this->pointFailure('Gagal memuat telemetri angin.');
        }
    }

    /**
     * @return array{available:bool,data:null,source:string,error:string}
     */
    private function pointFailure(string $message): array
    {
        return [
            'available' => false,
            'data' => null,
            'source' => self::SOURCE_LABEL,
            'error' => $message,
        ];
    }

    /**
     * @param  array<string,mixed>  $current
     * @return array<string,mixed>|null
     */
    private function formatWindEntry(array $current, string $slug, string $name, float $lat, float $lng): ?array
    {
        if (!isset($current['wind_speed_10m']) || !is_numeric($current['wind_speed_10m'])) {
            return null;
        }

        $speedKmh = round(max(0.0, (float) $current['wind_speed_10m']), 1);
        $speedMs = round($speedKmh / 3.6, 2);
        $gustKmh = isset($current['wind_gusts_10m']) && is_numeric($current['wind_gusts_10m'])
            ? round(max(0.0, (float) $current['wind_gusts_10m']), 1)
            : null;

        $fromDeg = isset($current['wind_direction_10m']) && is_numeric($current['wind_direction_10m'])
            ? (((int) round((float) $current['wind_direction_10m'])) % 360 + 360) % 360
            : 0;
        $toDeg = ($fromDeg + 180) % 360;

        $fromCompass = self::degreeToCompass($fromDeg);
        $toCompass = self::degreeToCompass($toDeg);
        $classification = self::classifySpeed($speedKmh);

        $observedAt = null;
        if (!empty($current['time']) && is_string($current['time'])) {
            try {
                $observedAt = Carbon::parse($current['time'], 'UTC')->utc()->toIso8601String();
            } catch (Throwable) {
                $observedAt = null;
            }
        }

        return [
            'id' => 'wind-' . $slug,
            'name' => $name,
            'lat' => round($lat, 4),
            'lng' => round($lng, 4),
            'speed_ms' => $speedMs,
            'speed_kmh' => $speedKmh,
            'gust_kmh' => $gustKmh,
            'from_deg' => $fromDeg,
            'to_deg' => $toDeg,
            'from_compass' => $fromCompass['label'],
            'from_short' => $fromCompass['short'],
            'to_compass' => $toCompass['label'],
            'to_short' => $toCompass['short'],
            'smoke_drift_label' => "Dari {$fromCompass['label']} ke {$toCompass['label']}",
            'level' => $classification['level'],
            'level_label' => $classification['label'],
            'smoke_note' => $classification['smoke_note'],
            'observed_at' => $observedAt,
        ];
    }

    /**
     * @return array{label:string,short:string}
     */
    public static function degreeToCompass(int $deg): array
    {
        $normalized = (($deg % 360) + 360) % 360;
        $index = ((int) round($normalized / 45)) % 8;

        return match ($index) {
            0 => ['label' => 'Utara', 'short' => 'U'],
            1 => ['label' => 'Timur Laut', 'short' => 'TL'],
            2 => ['label' => 'Timur', 'short' => 'T'],
            3 => ['label' => 'Tenggara', 'short' => 'TG'],
            4 => ['label' => 'Selatan', 'short' => 'S'],
            5 => ['label' => 'Barat Daya', 'short' => 'BD'],
            6 => ['label' => 'Barat', 'short' => 'B'],
            default => ['label' => 'Barat Laut', 'short' => 'BL'],
        };
    }

    /**
     * Klasifikasi kecepatan angin berdasarkan dampak sebaran asap karhutla (rujukan skala Beaufort).
     *
     * @return array{level:string,label:string,smoke_note:string}
     */
    public static function classifySpeed(float $speedKmh): array
    {
        if ($speedKmh >= 29.0) {
            return [
                'level' => 'strong',
                'label' => 'Angin Kencang',
                'smoke_note' => 'Waspada perambatan api dan kiriman asap cepat lintas wilayah.',
            ];
        }

        if ($speedKmh >= 12.0) {
            return [
                'level' => 'moderate',
                'label' => 'Angin Sedang',
                'smoke_note' => 'Asap terdorong terarah mengikuti arah hembusan angin.',
            ];
        }

        return [
            'level' => 'calm',
            'label' => 'Angin Pelan',
            'smoke_note' => 'Sebaran asap lambat dan cenderung bertahan di sekitar sumber.',
        ];
    }

    private function pointCacheKey(float $lat, float $lng): string
    {
        return sprintf(
            'wind.point.v1.%s.%s',
            number_format(round($lat, 2), 2, '.', ''),
            number_format(round($lng, 2), 2, '.', '')
        );
    }
}
