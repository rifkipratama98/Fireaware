<?php

namespace Database\Seeders;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Province;
use App\Services\AirQuality\AirQualityCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class AirQualityDemoSeeder extends Seeder
{
    public function run(): void
    {
        // Bersihkan data lama jika ada
        AirQualityReading::query()->truncate();
        AirQualityStation::query()->delete();

        $provinces = Province::query()->pluck('id', 'slug');

        $stationConfigs = [
            // 1. Kalimantan Tengah (Kawasan Rawan Gambut)
            [
                'province_slug' => 'kalimantan-tengah',
                'name' => 'Palangka Raya (BMKG Tjilik Riwut)',
                'slug' => 'bmkg-tjilik-riwut-palangka-raya',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96655',
                'latitude' => -2.2136,
                'longitude' => 113.9165,
                'base_pm25' => 45.0,
                'variance' => 18.0,
            ],
            [
                'province_slug' => 'kalimantan-tengah',
                'name' => 'Sampit (Sensor Komunitas Gambut)',
                'slug' => 'sensor-komunitas-sampit',
                'source' => 'openaq',
                'external_id' => 'OPENAQ-ID-SMPT',
                'latitude' => -2.5330,
                'longitude' => 112.9500,
                'base_pm25' => 48.0,
                'variance' => 15.0,
            ],

            // 2. Kalimantan Barat
            [
                'province_slug' => 'kalimantan-barat',
                'name' => 'Pontianak Kota (Stasiun ISPU DLH)',
                'slug' => 'ispu-dlh-pontianak',
                'source' => 'ispu',
                'external_id' => 'KLHK-ISPU-PTK',
                'latitude' => -0.0263,
                'longitude' => 109.3425,
                'base_pm25' => 28.0,
                'variance' => 10.0,
            ],
            [
                'province_slug' => 'kalimantan-barat',
                'name' => 'Kubu Raya (Sensor Gambut Komunitas)',
                'slug' => 'sensor-gambut-kubu-raya',
                'source' => 'openaq',
                'external_id' => 'OPENAQ-ID-KBR',
                'latitude' => -0.1245,
                'longitude' => 109.4128,
                'base_pm25' => 32.0,
                'variance' => 12.0,
            ],

            // 3. Kalimantan Selatan
            [
                'province_slug' => 'kalimantan-selatan',
                'name' => 'Banjarmasin (DLH Kota Banjarmasin)',
                'slug' => 'ispu-dlh-banjarmasin',
                'source' => 'ispu',
                'external_id' => 'KLHK-ISPU-BJM',
                'latitude' => -3.3194,
                'longitude' => 114.5908,
                'base_pm25' => 24.0,
                'variance' => 8.0,
            ],
            [
                'province_slug' => 'kalimantan-selatan',
                'name' => 'Banjarbaru (BMKG Syamsudin Noor)',
                'slug' => 'bmkg-syamsudin-noor-banjarbaru',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96685',
                'latitude' => -3.4442,
                'longitude' => 114.8375,
                'base_pm25' => 26.0,
                'variance' => 9.0,
            ],

            // 4. Kalimantan Timur
            [
                'province_slug' => 'kalimantan-timur',
                'name' => 'Balikpapan (BMKG Sepinggan)',
                'slug' => 'bmkg-sepinggan-balikpapan',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96633',
                'latitude' => -1.2654,
                'longitude' => 116.8944,
                'base_pm25' => 14.0,
                'variance' => 5.0,
            ],
            [
                'province_slug' => 'kalimantan-timur',
                'name' => 'Samarinda (DLH Kalimantan Timur)',
                'slug' => 'ispu-dlh-samarinda',
                'source' => 'ispu',
                'external_id' => 'KLHK-ISPU-SMD',
                'latitude' => -0.5022,
                'longitude' => 117.1537,
                'base_pm25' => 18.0,
                'variance' => 6.0,
            ],

            // 5. Kalimantan Utara
            [
                'province_slug' => 'kalimantan-utara',
                'name' => 'Tarakan (BMKG Juwata Tarakan)',
                'slug' => 'bmkg-juwata-tarakan',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96535',
                'latitude' => 3.3275,
                'longitude' => 117.5781,
                'base_pm25' => 9.5,
                'variance' => 3.5,
            ],

            // 6. DKI Jakarta (US Embassy & KLHK)
            [
                'province_slug' => 'dki-jakarta',
                'name' => 'Jakarta Pusat (Kedubes AS / US Embassy)',
                'slug' => 'us-embassy-jakarta-pusat',
                'source' => 'us_embassy',
                'external_id' => 'USEMB-JKT-01',
                'latitude' => -6.1821,
                'longitude' => 106.8335,
                'base_pm25' => 58.0,
                'variance' => 18.0,
            ],
            [
                'province_slug' => 'dki-jakarta',
                'name' => 'Jakarta Timur (Stasiun ISPU GBK)',
                'slug' => 'ispu-gbk-jakarta-timur',
                'source' => 'ispu',
                'external_id' => 'KLHK-ISPU-JKT',
                'latitude' => -6.2201,
                'longitude' => 106.8804,
                'base_pm25' => 52.0,
                'variance' => 16.0,
            ],

            // 7. Jawa Barat & Jawa Timur
            [
                'province_slug' => 'jawa-barat',
                'name' => 'Bandung (BMKG Geofisika)',
                'slug' => 'bmkg-geofisika-bandung',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96783',
                'latitude' => -6.9175,
                'longitude' => 107.6191,
                'base_pm25' => 30.0,
                'variance' => 11.0,
            ],
            [
                'province_slug' => 'jawa-timur',
                'name' => 'Surabaya (Konsulat Jenderal AS)',
                'slug' => 'us-consulate-surabaya',
                'source' => 'us_embassy',
                'external_id' => 'USEMB-SBY-01',
                'latitude' => -7.2891,
                'longitude' => 112.7388,
                'base_pm25' => 42.0,
                'variance' => 14.0,
            ],

            // 8. Sumatera (Riau, Sumsel, Sumut)
            [
                'province_slug' => 'riau',
                'name' => 'Pekanbaru (BMKG Sultan Syarif Kasim II)',
                'slug' => 'bmkg-pekanbaru-riau',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96109',
                'latitude' => 0.5071,
                'longitude' => 101.4478,
                'base_pm25' => 34.0,
                'variance' => 14.0,
            ],
            [
                'province_slug' => 'sumatera-selatan',
                'name' => 'Palembang (Stasiun ISPU Jakabaring)',
                'slug' => 'ispu-jakabaring-palembang',
                'source' => 'ispu',
                'external_id' => 'KLHK-ISPU-PLB',
                'latitude' => -2.9909,
                'longitude' => 104.7565,
                'base_pm25' => 38.0,
                'variance' => 15.0,
            ],
            [
                'province_slug' => 'sumatera-utara',
                'name' => 'Medan (BMKG Wilayah I Medan)',
                'slug' => 'bmkg-wilayah-1-medan',
                'source' => 'bmkg',
                'external_id' => 'BMKG-96035',
                'latitude' => 3.5952,
                'longitude' => 98.6722,
                'base_pm25' => 28.0,
                'variance' => 10.0,
            ],

            // 9. Sulawesi, Bali, & Papua
            [
                'province_slug' => 'sulawesi-selatan',
                'name' => 'Makassar (BMKG Hasanuddin)',
                'slug' => 'bmkg-hasanuddin-makassar',
                'source' => 'bmkg',
                'external_id' => 'BMKG-97180',
                'latitude' => -5.1477,
                'longitude' => 119.4327,
                'base_pm25' => 16.0,
                'variance' => 6.0,
            ],
            [
                'province_slug' => 'bali',
                'name' => 'Denpasar (BMKG Ngurah Rai)',
                'slug' => 'bmkg-ngurah-rai-denpasar',
                'source' => 'bmkg',
                'external_id' => 'BMKG-97230',
                'latitude' => -8.6705,
                'longitude' => 115.2126,
                'base_pm25' => 11.0,
                'variance' => 4.5,
            ],
            [
                'province_slug' => 'papua',
                'name' => 'Jayapura (BMKG Sentani)',
                'slug' => 'bmkg-sentani-jayapura',
                'source' => 'bmkg',
                'external_id' => 'BMKG-97980',
                'latitude' => -2.5916,
                'longitude' => 140.6690,
                'base_pm25' => 6.0,
                'variance' => 2.5,
            ],
        ];

        $now = Carbon::now();

        foreach ($stationConfigs as $cfg) {
            $provinceId = $provinces[$cfg['province_slug']] ?? null;
            if (!$provinceId) {
                continue;
            }

            $station = AirQualityStation::create([
                'province_id' => $provinceId,
                'name' => $cfg['name'],
                'slug' => $cfg['slug'],
                'source' => $cfg['source'],
                'external_id' => $cfg['external_id'],
                'latitude' => $cfg['latitude'],
                'longitude' => $cfg['longitude'],
                'is_active' => true,
            ]);

            // Buat pembacaan berkala selama 7 hari terakhir (setiap 3 jam = 56 titik data tren)
            $readings = [];
            $totalPoints = 56;
            for ($i = $totalPoints; $i >= 0; $i--) {
                $measuredTime = $now->copy()->subHours($i * 3);

                // Pola diurnal (fluktuasi siang-malam & asap karhutla)
                $hour = (int) $measuredTime->format('H');
                $diurnalFactor = sin(($hour - 6) / 24 * 2 * M_PI) * 0.3; // Puncak siang hari
                $noise = (sin($i * 0.7) * 0.5 + cos($i * 1.3) * 0.5) * $cfg['variance'];

                $pm25Value = max(4.0, round($cfg['base_pm25'] + ($cfg['base_pm25'] * $diurnalFactor) + $noise, 1));
                $categoryData = AirQualityCategory::forPm25($pm25Value);
                $ispuValue = AirQualityCategory::calculateIspu($pm25Value);

                $readings[] = [
                    'air_quality_station_id' => $station->id,
                    'pollutant' => 'pm25',
                    'value' => $pm25Value,
                    'unit' => 'µg/m³',
                    'aqi_value' => $ispuValue,
                    'aqi_category' => $categoryData['label'],
                    'standard' => 'ISPU',
                    'measured_at' => $measuredTime,
                    'fetched_at' => $measuredTime->copy()->addMinutes(10),
                    'source' => $cfg['source'],
                    'created_at' => $measuredTime,
                    'updated_at' => $measuredTime,
                ];
            }

            AirQualityReading::insert($readings);
        }
    }
}
