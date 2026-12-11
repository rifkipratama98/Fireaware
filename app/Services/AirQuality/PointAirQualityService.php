<?php

namespace App\Services\AirQuality;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Province;
use App\Services\Integrations\Support\IntegrationHttp;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class PointAirQualityService
{
    public const MODEL_SOURCE_URL = 'https://open-meteo.com/en/docs/air-quality-api';
    public const MODEL_SOURCE_LABEL = 'Open-Meteo Air Quality (Model Atmosfer CAMS/Global)';
    public const IDW_SOURCE_LABEL = 'Interpolasi Spasial Jaringan Stasiun ISPU Net KLHK';
    public const OFFICIAL_ISPU_URL = 'https://ispu.kemenlh.go.id/app/#/peta';
    public const MAX_IDW_RADIUS_KM = 150.0;
    public const MAX_IDW_AGE_HOURS = 72;
    private const MAX_PROVINCE_MATCH_KM = 500.0;

    /**
     * Ambil estimasi kualitas udara (ISPU Permen LHK 14/2020) dan riwayat 7 hari
     * untuk koordinat GPS riil pengguna. Mengutamakan Open-Meteo Air Quality API
     * dan melakukan fallback jujur ke interpolasi IDW stasiun KLHK dalam radius 150 km.
     *
     * @return array<string, mixed>
     */
    public function getPointAirQuality(float $lat, float $lng): array
    {
        $context = $this->buildSpatialContext($lat, $lng);

        [$modelData, $modelError] = $this->fetchOpenMeteoPoint($lat, $lng);
        if ($modelData !== null) {
            return $this->assembleModelPayload($lat, $lng, $modelData, $context);
        }

        $idwPayload = $this->buildIdwFallbackPayload($lat, $lng, $context);
        if ($idwPayload !== null) {
            return $idwPayload;
        }

        return [
            'available' => false,
            'location' => $this->formatLocationMeta($lat, $lng, $context),
            'latest' => null,
            'category' => null,
            'history' => [
                'available' => false,
                'points' => [],
                'window_label' => '7 Hari Terakhir',
                'is_archived_window' => false,
                'message' => 'Data kualitas udara koordinat ini sedang tidak tersedia.',
            ],
            'historyStats' => null,
            'meta' => [
                'available' => false,
                'mode' => 'unavailable',
                'source' => self::MODEL_SOURCE_LABEL,
                'error' => $modelError
                    ?? 'Layanan estimasi koordinat sedang tidak terjangkau dan tidak ada stasiun KLHK aktif dengan data baru dalam radius 150 km.',
            ],
        ];
    }

    /**
     * Ambil data Open-Meteo Air Quality dengan cache grid 0.01 derajat (~1.1 km).
     *
     * @return array{0:?array<string,mixed>,1:?string}
     */
    private function fetchOpenMeteoPoint(float $lat, float $lng): array
    {
        $cacheKey = $this->pointCacheKey($lat, $lng);
        $cached = Cache::get($cacheKey);
        if (is_array($cached) && isset($cached['composite'])) {
            return [$cached, null];
        }

        $endpoint = (string) config(
            'services.open_meteo_air_quality.url',
            'https://air-quality-api.open-meteo.com/v1/air-quality'
        );
        $ttl = max(60, (int) config('services.open_meteo_air_quality.cache_ttl', 1800));

        try {
            $response = IntegrationHttp::client()
                ->connectTimeout(6)
                ->timeout(10)
                ->retry(1, 250, throw: false)
                ->get($endpoint, [
                    'latitude' => number_format($lat, 4, '.', ''),
                    'longitude' => number_format($lng, 4, '.', ''),
                    'current' => 'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
                    'hourly' => 'pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
                    'past_days' => 7,
                    'forecast_days' => 1,
                    'timezone' => 'UTC',
                ]);

            if (! $response->successful()) {
                return [null, "Layanan kualitas udara koordinat merespons kode status HTTP {$response->status()}."];
            }

            $json = $response->json();
            if (! is_array($json)) {
                return [null, 'Format respons kualitas udara koordinat tidak dikenali.'];
            }

            $parsed = $this->parseOpenMeteoPayload($json);
            if ($parsed === null) {
                return [null, 'Data konsentrasi polutan pada koordinat ini belum tersedia.'];
            }

            Cache::put($cacheKey, $parsed, $ttl);

            return [$parsed, null];
        } catch (ConnectionException $e) {
            Log::warning('Open-Meteo point air quality fetch failed.', ['error' => $e->getMessage()]);

            $message = IntegrationHttp::isTimeoutException($e)
                ? 'Batas waktu koneksi habis saat mengambil data kualitas udara lokasi Anda.'
                : 'Koneksi ke penyedia data kualitas udara koordinat sedang terkendala.';

            return [null, $message];
        } catch (Throwable $e) {
            Log::error('Open-Meteo point air quality exception.', ['error' => $e->getMessage()]);

            return [null, 'Terjadi kendala saat memproses kualitas udara untuk koordinat Anda.'];
        }
    }

    /**
     * Ekstrak pembacaan terkini serta seri riwayat 7 hari dari payload Open-Meteo.
     *
     * @param  array<string, mixed>  $json
     * @return array<string, mixed>|null
     */
    private function parseOpenMeteoPayload(array $json): ?array
    {
        $nowUtc = Carbon::now('UTC');
        $cutoffUtc = $nowUtc->copy()->addMinutes(15);

        $hourly = is_array($json['hourly'] ?? null) ? $json['hourly'] : [];
        $times = is_array($hourly['time'] ?? null) ? $hourly['time'] : [];

        $rawPoints = [];
        $latestHourlyPollutants = null;
        $latestHourlyTime = null;

        foreach ($times as $idx => $timeStr) {
            if (! is_string($timeStr) || trim($timeStr) === '') {
                continue;
            }

            try {
                $ts = Carbon::parse($timeStr, 'UTC');
            } catch (Throwable) {
                continue;
            }

            // Hindari menampilkan jam prakiraan masa depan sebagai riwayat 7 hari terakhir.
            if ($ts->greaterThan($cutoffUtc)) {
                continue;
            }

            $hourPollutants = $this->extractPollutantsFromSeriesIndex($hourly, $idx);
            $composite = AirQualityCategory::calculateCompositeIspu($hourPollutants);
            if ($composite === null) {
                continue;
            }

            $rawPoints[] = [
                't' => $ts->toIso8601String(),
                'v' => $composite['pm25'],
                'ispu' => $composite['aqi_value'],
            ];

            $latestHourlyPollutants = $hourPollutants;
            $latestHourlyTime = $ts->toIso8601String();
        }

        $currentBlock = is_array($json['current'] ?? null) ? $json['current'] : [];
        $currentPollutants = $this->extractPollutantsFromCurrent($currentBlock);
        $currentComposite = AirQualityCategory::calculateCompositeIspu($currentPollutants);
        $measuredAtIso = null;

        if ($currentComposite !== null) {
            $rawTime = $currentBlock['time'] ?? null;
            if (is_string($rawTime) && trim($rawTime) !== '') {
                try {
                    $measuredAtIso = Carbon::parse($rawTime, 'UTC')->toIso8601String();
                } catch (Throwable) {
                    $measuredAtIso = $nowUtc->toIso8601String();
                }
            } else {
                $measuredAtIso = $nowUtc->toIso8601String();
            }
        } elseif ($latestHourlyPollutants !== null) {
            $currentComposite = AirQualityCategory::calculateCompositeIspu($latestHourlyPollutants);
            $measuredAtIso = $latestHourlyTime;
        }

        if ($currentComposite === null) {
            return null;
        }

        $sampledPoints = $this->downsampleSeries($rawPoints);

        return [
            'composite' => $currentComposite,
            'measured_at' => $measuredAtIso,
            'history_points' => $sampledPoints,
            'history_stats' => $this->computeHistoryStats($sampledPoints),
        ];
    }

    /**
     * @param  array<string, mixed>  $current
     * @return array<string, float|null>
     */
    private function extractPollutantsFromCurrent(array $current): array
    {
        return [
            'PM2.5' => $this->numericOrNull($current['pm2_5'] ?? null),
            'PM10' => $this->numericOrNull($current['pm10'] ?? null),
            'O3' => $this->numericOrNull($current['ozone'] ?? null),
            'NO2' => $this->numericOrNull($current['nitrogen_dioxide'] ?? null),
            'SO2' => $this->numericOrNull($current['sulphur_dioxide'] ?? null),
            'CO' => $this->numericOrNull($current['carbon_monoxide'] ?? null),
        ];
    }

    /**
     * @param  array<string, mixed>  $hourly
     * @return array<string, float|null>
     */
    private function extractPollutantsFromSeriesIndex(array $hourly, int $idx): array
    {
        return [
            'PM2.5' => $this->numericOrNull($hourly['pm2_5'][$idx] ?? null),
            'PM10' => $this->numericOrNull($hourly['pm10'][$idx] ?? null),
            'O3' => $this->numericOrNull($hourly['ozone'][$idx] ?? null),
            'NO2' => $this->numericOrNull($hourly['nitrogen_dioxide'][$idx] ?? null),
            'SO2' => $this->numericOrNull($hourly['sulphur_dioxide'][$idx] ?? null),
            'CO' => $this->numericOrNull($hourly['carbon_monoxide'][$idx] ?? null),
        ];
    }

    /**
     * Ambil sampel setiap 3 jam jika seri panjang (7 hari = 168 jam) agar grafik ringan namun tajam.
     *
     * @param  array<int, array{t:string,v:?float,ispu:int}>  $points
     * @return array<int, array{t:string,v:?float,ispu:int}>
     */
    private function downsampleSeries(array $points): array
    {
        $total = count($points);
        if ($total <= 24) {
            return $points;
        }

        $sampled = [];
        for ($i = 0; $i < $total; $i += 3) {
            $sampled[] = $points[$i];
        }

        $lastPoint = $points[$total - 1];
        if (end($sampled)['t'] !== $lastPoint['t']) {
            $sampled[] = $lastPoint;
        }

        return $sampled;
    }

    /**
     * @param  array<int, array{t:string,v:?float,ispu:int}>  $points
     * @return array<string, float|int|null>|null
     */
    private function computeHistoryStats(array $points): ?array
    {
        if (count($points) === 0) {
            return null;
        }

        $pm25Values = array_values(array_filter(array_column($points, 'v'), fn ($v) => $v !== null));
        $ispuValues = array_values(array_filter(array_column($points, 'ispu'), fn ($v) => $v !== null));

        if ($pm25Values === [] && $ispuValues === []) {
            return null;
        }

        return [
            'min' => $pm25Values !== [] ? (float) min($pm25Values) : null,
            'max' => $pm25Values !== [] ? (float) max($pm25Values) : null,
            'avg' => $pm25Values !== [] ? (float) round(array_sum($pm25Values) / count($pm25Values), 1) : null,
            'ispu_min' => $ispuValues !== [] ? (int) min($ispuValues) : null,
            'ispu_max' => $ispuValues !== [] ? (int) max($ispuValues) : null,
            'ispu_avg' => $ispuValues !== [] ? (int) round(array_sum($ispuValues) / count($ispuValues)) : null,
            'count' => count($points),
        ];
    }

    /**
     * Bangun konteks spasial lokal: provinsi terdekat dan jarak ke stasiun aktif KLHK.
     *
     * @return array{
     *     nearest_province:?array{name:string,slug:string,distance_km:float},
     *     nearest_station:?array<string,mixed>,
     *     stations_with_distance:Collection<int, array<string,mixed>>
     * }
     */
    private function buildSpatialContext(float $lat, float $lng): array
    {
        $nearestProvince = null;
        $provinces = Province::query()
            ->whereNotNull('center_lat')
            ->whereNotNull('center_lng')
            ->get(['id', 'name', 'slug', 'center_lat', 'center_lng']);

        $minProvDist = INF;
        foreach ($provinces as $prov) {
            $pLat = (float) $prov->center_lat;
            $pLng = (float) $prov->center_lng;
            if ($pLat === 0.0 && $pLng === 0.0) {
                continue;
            }
            $dist = $this->haversineDistanceKm($lat, $lng, $pLat, $pLng);
            if ($dist < $minProvDist) {
                $minProvDist = $dist;
                if ($dist <= self::MAX_PROVINCE_MATCH_KM) {
                    $nearestProvince = [
                        'name' => $prov->name,
                        'slug' => $prov->slug,
                        'distance_km' => round($dist, 1),
                    ];
                }
            }
        }

        $stations = AirQualityStation::query()
            ->where('is_active', true)
            ->with(['province:id,name,slug', 'latestReadingRelation'])
            ->get();

        $stationsWithDistance = $stations
            ->map(function (AirQualityStation $s) use ($lat, $lng) {
                if ($s->latitude === null || $s->longitude === null) {
                    return null;
                }
                $sLat = (float) $s->latitude;
                $sLng = (float) $s->longitude;
                if ($sLat === 0.0 && $sLng === 0.0) {
                    return null;
                }

                $reading = $s->latestReadingRelation;
                $pm25 = $reading && $reading->value !== null ? (float) $reading->value : null;
                $ispu = $reading?->aqi_value !== null
                    ? (int) $reading->aqi_value
                    : ($pm25 !== null ? AirQualityCategory::calculateIspu($pm25) : null);
                $cat = AirQualityCategory::resolve($ispu, $pm25, $reading?->aqi_category);

                return [
                    'station' => $s,
                    'reading' => $reading,
                    'distance_km' => $this->haversineDistanceKm($lat, $lng, $sLat, $sLng),
                    'ispu' => $ispu,
                    'pm25' => $pm25,
                    'category_label' => $cat['label'] ?? null,
                    'has_reading' => $reading !== null && ($ispu !== null || $pm25 !== null),
                    'measured_at' => $reading?->measured_at,
                ];
            })
            ->filter()
            ->sortBy('distance_km')
            ->values();

        $nearestAny = $stationsWithDistance->first();
        $nearestWithData = $stationsWithDistance->first(fn (array $item) => $item['has_reading']);
        $chosenNearest = $nearestAny;

        if ($nearestAny && $nearestWithData && $nearestWithData['distance_km'] <= ($nearestAny['distance_km'] + 150.0)) {
            $chosenNearest = $nearestWithData;
        }

        $nearestStationMeta = null;
        if ($chosenNearest !== null) {
            /** @var AirQualityStation $st */
            $st = $chosenNearest['station'];
            /** @var AirQualityReading|null $rd */
            $rd = $chosenNearest['reading'];

            $nearestStationMeta = [
                'name' => $st->name,
                'slug' => $st->slug,
                'province_name' => $st->province?->name ?? 'Indonesia',
                'province_slug' => $st->province?->slug ?? '',
                'distance_km' => round($chosenNearest['distance_km'], 1),
                'ispu' => $chosenNearest['ispu'],
                'pm25' => $chosenNearest['pm25'],
                'category' => $chosenNearest['category_label'],
                'measured_at' => $rd?->measured_at?->toIso8601String(),
            ];
        }

        return [
            'locality' => $this->resolveLocality($lat, $lng),
            'nearest_province' => $nearestProvince,
            'nearest_station' => $nearestStationMeta,
            'stations_with_distance' => $stationsWithDistance,
        ];
    }

    /**
     * Resolusi nama daerah administratif (kelurahan/kecamatan/kota/kabupaten) dari koordinat GPS.
     *
     * @return array<string, ?string>|null
     */
    private function resolveLocality(float $lat, float $lng): ?array
    {
        $cacheKey = $this->localityCacheKey($lat, $lng);
        $cached = Cache::get($cacheKey);
        if (is_array($cached) && array_key_exists('short_name', $cached)) {
            return $cached;
        }

        $endpoint = (string) config(
            'services.reverse_geocoding.url',
            'https://nominatim.openstreetmap.org/reverse'
        );
        $userAgent = (string) config(
            'services.reverse_geocoding.user_agent',
            'FireAwareIndonesia/1.0 (+https://fireaware.id)'
        );
        $ttl = max(300, (int) config('services.reverse_geocoding.cache_ttl', 86400));

        try {
            $response = IntegrationHttp::client()
                ->withHeaders([
                    'User-Agent' => $userAgent,
                    'Accept-Language' => 'id,en;q=0.8',
                ])
                ->connectTimeout(3)
                ->timeout(4)
                ->get($endpoint, [
                    'lat' => number_format($lat, 4, '.', ''),
                    'lon' => number_format($lng, 4, '.', ''),
                    'zoom' => 14,
                    'format' => 'jsonv2',
                    'addressdetails' => 1,
                ]);

            if (! $response->successful()) {
                return null;
            }

            $json = $response->json();
            if (! is_array($json)) {
                return null;
            }

            $addr = is_array($json['address'] ?? null) ? $json['address'] : [];
            $district = $this->firstNonEmptyAddressPart($addr, [
                'village',
                'suburb',
                'quarter',
                'neighbourhood',
                'hamlet',
                'city_district',
                'subdistrict',
                'district',
            ]);
            $city = $this->firstNonEmptyAddressPart($addr, [
                'city',
                'town',
                'municipality',
                'regency',
                'county',
            ]);
            $province = $this->firstNonEmptyAddressPart($addr, ['state', 'region']);

            if ($district !== null && $city !== null && strcasecmp($district, $city) === 0) {
                $district = null;
            }

            $fallbackName = $this->cleanTextOrNull($json['name'] ?? null);
            if ($fallbackName !== null && ($fallbackName === $province || strcasecmp($fallbackName, 'Indonesia') === 0)) {
                $fallbackName = null;
            }

            $shortName = match (true) {
                $district !== null && $city !== null => "{$district}, {$city}",
                $city !== null => $city,
                $district !== null => $district,
                default => $fallbackName,
            };

            if ($shortName === null && $province === null) {
                return null;
            }

            $locality = [
                'short_name' => $shortName,
                'district' => $district,
                'city' => $city,
                'province' => $province,
                'display_name' => $this->cleanTextOrNull($json['display_name'] ?? null),
                'source' => 'OpenStreetMap Nominatim',
            ];

            Cache::put($cacheKey, $locality, $ttl);

            return $locality;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * @param  array<string, mixed>  $address
     * @param  array<int, string>  $keys
     */
    private function firstNonEmptyAddressPart(array $address, array $keys): ?string
    {
        foreach ($keys as $key) {
            $cleaned = $this->cleanTextOrNull($address[$key] ?? null);
            if ($cleaned !== null) {
                return $cleaned;
            }
        }

        return null;
    }

    private function cleanTextOrNull(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * @param  array<string, mixed>  $modelData
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function assembleModelPayload(float $lat, float $lng, array $modelData, array $context): array
    {
        $composite = $modelData['composite'];
        $pm25 = $composite['pm25'];
        $pm25Category = $pm25 !== null ? AirQualityCategory::forPm25((float) $pm25) : null;
        $historyPoints = $modelData['history_points'] ?? [];
        $hasHistory = count($historyPoints) >= 3;

        $pollutantBreakdown = [];
        foreach (['PM2.5', 'PM10', 'O3', 'NO2', 'SO2', 'CO'] as $code) {
            if (! isset($composite['concentrations'][$code])) {
                continue;
            }
            $pollutantBreakdown[] = [
                'code' => $code,
                'value' => $composite['concentrations'][$code],
                'unit' => 'µg/m³',
                'sub_ispu' => $composite['sub_indices'][$code] ?? null,
            ];
        }

        $provinceName = $context['locality']['province']
            ?? $context['nearest_province']['name']
            ?? $context['nearest_station']['province_name']
            ?? 'Indonesia';

        return [
            'available' => true,
            'location' => $this->formatLocationMeta($lat, $lng, $context),
            'latest' => [
                'station_name' => 'Lokasi GPS Anda',
                'locality_name' => $context['locality']['short_name'] ?? null,
                'province_name' => $provinceName,
                'pollutant' => strtolower(str_replace('.', '', $composite['critical_pollutant'])),
                'critical_pollutant' => $composite['critical_pollutant'],
                'value' => $pm25,
                'unit' => 'µg/m³',
                'pm25_category_label' => $pm25Category['label'] ?? null,
                'aqi_value' => $composite['aqi_value'],
                'aqi_category' => $composite['category']['label'],
                'pollutants' => $pollutantBreakdown,
                'standard' => 'ISPU (Permen LHK No. 14/2020)',
                'measured_at' => $modelData['measured_at'],
                'fetched_at' => Carbon::now('UTC')->toIso8601String(),
                'source' => 'open_meteo_air_quality',
                'averaging_period' => 'Estimasi Per Jam (Model Atmosfer Global)',
                'is_official_ispu' => false,
                'provenance' => [
                    'type' => 'model',
                    'badge_label' => 'Estimasi Model Atmosfer • Lokasi GPS Anda',
                    'source_name' => self::MODEL_SOURCE_LABEL,
                    'source_url' => self::MODEL_SOURCE_URL,
                    'disclaimer' => 'Skor ISPU dihitung di server dari estimasi polutan model atmosfer global (resolusi grid beberapa kilometer, per jam) tepat pada koordinat GPS Anda, bukan pengukuran sensor darat langsung KLHK.',
                ],
            ],
            'category' => $composite['category'],
            'history' => [
                'available' => $hasHistory,
                'points' => $historyPoints,
                'window_label' => '7 Hari Terakhir (Estimasi Model)',
                'is_archived_window' => false,
                'message' => $hasHistory ? null : 'Data riwayat model 7 hari di titik koordinat ini belum mencukupi.',
            ],
            'historyStats' => $hasHistory ? ($modelData['history_stats'] ?? null) : null,
            'meta' => [
                'available' => true,
                'mode' => 'model',
                'source' => self::MODEL_SOURCE_LABEL,
            ],
        ];
    }

    /**
     * Hitung interpolasi Inverse Distance Weighting (IDW) dari maks 3 stasiun KLHK aktif
     * dalam radius <= 150 km yang memiliki pembacaan terbaru (<= 72 jam).
     *
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>|null
     */
    private function buildIdwFallbackPayload(float $lat, float $lng, array $context): ?array
    {
        $freshThreshold = now()->subHours(self::MAX_IDW_AGE_HOURS);

        /** @var Collection<int, array<string, mixed>> $eligible */
        $eligible = $context['stations_with_distance']
            ->filter(function (array $item) use ($freshThreshold) {
                if (! $item['has_reading'] || $item['ispu'] === null) {
                    return false;
                }
                if ($item['distance_km'] > self::MAX_IDW_RADIUS_KM) {
                    return false;
                }
                /** @var Carbon|null $measuredAt */
                $measuredAt = $item['measured_at'];

                return $measuredAt !== null && $measuredAt->greaterThanOrEqualTo($freshThreshold);
            })
            ->take(3)
            ->values();

        if ($eligible->isEmpty()) {
            return null;
        }

        $totalWeight = 0.0;
        $weightedIspuSum = 0.0;
        $pm25WeightSum = 0.0;
        $weightedPm25Sum = 0.0;
        $latestTimestamp = null;

        $contributors = [];
        foreach ($eligible as $item) {
            $dist = (float) $item['distance_km'];
            $weight = 1.0 / pow(max(0.5, $dist), 2);
            $totalWeight += $weight;
            $weightedIspuSum += $weight * (float) $item['ispu'];

            if ($item['pm25'] !== null) {
                $pm25WeightSum += $weight;
                $weightedPm25Sum += $weight * (float) $item['pm25'];
            }

            /** @var Carbon|null $ts */
            $ts = $item['measured_at'];
            if ($ts && ($latestTimestamp === null || $ts->greaterThan($latestTimestamp))) {
                $latestTimestamp = $ts;
            }

            $contributors[] = [
                'station' => $item['station'],
                'reading' => $item['reading'],
                'distance_km' => round($dist, 1),
                'ispu' => (int) $item['ispu'],
                'pm25' => $item['pm25'],
                'weight' => $weight,
            ];
        }

        if ($totalWeight <= 0.0) {
            return null;
        }

        $idwIspu = (int) max(0, min(500, round($weightedIspuSum / $totalWeight)));
        $idwPm25 = $pm25WeightSum > 0.0 ? round($weightedPm25Sum / $pm25WeightSum, 2) : null;
        $category = AirQualityCategory::forIspu($idwIspu);
        $pm25Category = $idwPm25 !== null ? AirQualityCategory::forPm25($idwPm25) : null;

        /** @var AirQualityReading|null $primaryReading */
        $primaryReading = $contributors[0]['reading'];
        $criticalPollutant = $primaryReading?->critical_pollutant ?: ($idwPm25 !== null ? 'PM2.5' : 'ISPU Gabungan');

        $contributorSummaries = array_map(function (array $c) use ($totalWeight) {
            /** @var AirQualityStation $st */
            $st = $c['station'];

            return [
                'name' => $st->name,
                'slug' => $st->slug,
                'distance_km' => $c['distance_km'],
                'ispu' => $c['ispu'],
                'pm25' => $c['pm25'],
                'weight_pct' => (int) round(($c['weight'] / $totalWeight) * 100),
            ];
        }, $contributors);

        $stationLabelList = implode(', ', array_map(
            fn (array $s) => "{$s['name']} ({$s['distance_km']} km)",
            $contributorSummaries
        ));
        $count = count($contributorSummaries);
        $provinceName = $context['locality']['province']
            ?? $context['nearest_province']['name']
            ?? $context['nearest_station']['province_name']
            ?? 'Indonesia';

        return [
            'available' => true,
            'location' => $this->formatLocationMeta($lat, $lng, $context),
            'latest' => [
                'station_name' => 'Lokasi GPS Anda',
                'locality_name' => $context['locality']['short_name'] ?? null,
                'province_name' => $provinceName,
                'pollutant' => 'pm25',
                'critical_pollutant' => $criticalPollutant,
                'value' => $idwPm25,
                'unit' => 'µg/m³',
                'pm25_category_label' => $pm25Category['label'] ?? null,
                'aqi_value' => $idwIspu,
                'aqi_category' => $category['label'],
                'pollutants' => [],
                'standard' => 'ISPU (Permen LHK No. 14/2020)',
                'measured_at' => $latestTimestamp?->toIso8601String(),
                'fetched_at' => Carbon::now('UTC')->toIso8601String(),
                'source' => 'idw_stations',
                'averaging_period' => 'Interpolasi Spasial IDW (Stasiun KLHK Sekitar)',
                'is_official_ispu' => false,
                'provenance' => [
                    'type' => 'idw_stations',
                    'badge_label' => 'Interpolasi Stasiun KLHK Terdekat',
                    'source_name' => self::IDW_SOURCE_LABEL,
                    'source_url' => self::OFFICIAL_ISPU_URL,
                    'disclaimer' => "Layanan model koordinat sedang tidak terjangkau. Nilai dihitung menggunakan interpolasi jarak terbalik (IDW) dari {$count} stasiun resmi dalam radius <= 150 km: {$stationLabelList}.",
                    'contributing_stations' => $contributorSummaries,
                ],
            ],
            'category' => $category,
            'history' => [
                'available' => false,
                'points' => [],
                'window_label' => '7 Hari Terakhir',
                'is_archived_window' => false,
                'message' => 'Grafik tren 7 hari tidak tersedia pada mode interpolasi cadangan. Buka tab Stasiun Terdekat KLHK untuk melihat riwayat stasiun.',
            ],
            'historyStats' => null,
            'meta' => [
                'available' => true,
                'mode' => 'idw_stations',
                'source' => self::IDW_SOURCE_LABEL,
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function formatLocationMeta(float $lat, float $lng, array $context): array
    {
        return [
            'latitude' => round($lat, 4),
            'longitude' => round($lng, 4),
            'display_coordinates' => sprintf('%.3f, %.3f', $lat, $lng),
            'locality' => $context['locality'] ?? null,
            'nearest_province' => $context['nearest_province'],
            'nearest_station' => $context['nearest_station'],
        ];
    }

    private function haversineDistanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadiusKm = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) * sin($dLat / 2)
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) * sin($dLng / 2);
        $c = 2 * atan2(sqrt($a), sqrt(max(0.0, 1.0 - $a)));

        return $earthRadiusKm * $c;
    }

    private function numericOrNull(mixed $value): ?float
    {
        if ($value === null || ! is_numeric($value)) {
            return null;
        }

        $num = (float) $value;

        return is_finite($num) && $num >= 0.0 ? $num : null;
    }

    private function pointCacheKey(float $lat, float $lng): string
    {
        return sprintf(
            'aq.point.model.v1.%s.%s',
            number_format(round($lat, 2), 2, '.', ''),
            number_format(round($lng, 2), 2, '.', '')
        );
    }

    private function localityCacheKey(float $lat, float $lng): string
    {
        return sprintf(
            'aq.point.geo.v1.%s.%s',
            number_format(round($lat, 2), 2, '.', ''),
            number_format(round($lng, 2), 2, '.', '')
        );
    }
}
