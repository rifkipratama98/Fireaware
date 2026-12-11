<?php

namespace App\Services\AirQuality;

/**
 * Klasifikasi kategori ISPU berdasarkan Permen LHK RI Nomor 14 Tahun 2020
 * tentang Indeks Standar Pencemar Udara (ISPU).
 *
 * Sumber kebenaran tunggal untuk rentang ISPU, rentang PM2.5 (rata-rata 24 jam),
 * warna resmi terverifikasi kontras WCAG AA, deskripsi, dan saran kesehatan.
 */
class AirQualityCategory
{
    /**
     * Hitung kategori mutu udara berdasarkan skor ISPU resmi (0 - 500).
     *
     * @return array<string, mixed>
     */
    public static function forIspu(int $ispu): array
    {
        foreach (self::allCategories() as $item) {
            if ($ispu <= $item['max_ispu']) {
                return $item;
            }
        }

        $all = self::allCategories();

        return $all[count($all) - 1];
    }

    /**
     * Hitung kategori mutu udara berdasarkan konsentrasi fisik PM2.5 (µg/m³).
     *
     * @return array<string, mixed>
     */
    public static function forPm25(float $pm25): array
    {
        foreach (self::allCategories() as $item) {
            if ($pm25 <= $item['max_pm25']) {
                return $item;
            }
        }

        $all = self::allCategories();

        return $all[count($all) - 1];
    }

    /**
     * Tentukan kategori otoritatif untuk sebuah pembacaan.
     * Skor ISPU resmi diprioritaskan agar konsisten dengan parameter kritis KLHK.
     *
     * @return array<string, mixed>|null
     */
    public static function resolve(?int $ispu, ?float $pm25, ?string $storedLabel = null): ?array
    {
        if ($ispu !== null) {
            return self::forIspu($ispu);
        }

        if ($storedLabel !== null && trim($storedLabel) !== '') {
            $normalized = self::normalizeCategory($storedLabel);
            $details = self::categoryDetails($normalized);
            if ($details !== null) {
                return $details;
            }
        }

        if ($pm25 !== null) {
            return self::forPm25($pm25);
        }

        return null;
    }

    /**
     * Hitung nilai ISPU indikatif menggunakan rumus interpolasi Lampiran I Permen LHK 14/2020:
     * I = ((Ia - Ib) / (Xa - Xb)) * (Xx - Xb) + Ib
     */
    public static function calculateIspu(float $pm25): int
    {
        if ($pm25 <= 0) {
            return 0;
        }

        if ($pm25 <= 15.5) {
            return (int) round((50.0 / 15.5) * $pm25);
        }

        if ($pm25 <= 55.4) {
            $x = max(15.6, $pm25);
            $ispu = ((100.0 - 51.0) / (55.4 - 15.6)) * ($x - 15.6) + 51.0;

            return (int) max(51, min(100, round($ispu)));
        }

        if ($pm25 <= 150.4) {
            $x = max(55.5, $pm25);
            $ispu = ((200.0 - 101.0) / (150.4 - 55.5)) * ($x - 55.5) + 101.0;

            return (int) max(101, min(200, round($ispu)));
        }

        if ($pm25 <= 250.4) {
            $x = max(150.5, $pm25);
            $ispu = ((300.0 - 201.0) / (250.4 - 150.5)) * ($x - 150.5) + 201.0;

            return (int) max(201, min(300, round($ispu)));
        }

        $x = max(250.5, min(500.0, $pm25));
        $ispu = ((500.0 - 301.0) / (500.0 - 250.5)) * ($x - 250.5) + 301.0;

        return (int) max(301, min(500, round($ispu)));
    }

    /**
     * Konversi nilai ISPU kembali ke konsentrasi estimasi PM2.5 (µg/m³).
     */
    public static function ispuToPm25(int $ispu): float
    {
        if ($ispu <= 0) {
            return 0.0;
        }

        if ($ispu <= 50) {
            return round(($ispu / 50.0) * 15.5, 2);
        }

        if ($ispu <= 100) {
            return round(15.6 + (($ispu - 51) / (100 - 51)) * (55.4 - 15.6), 2);
        }

        if ($ispu <= 200) {
            return round(55.5 + (($ispu - 101) / (200 - 101)) * (150.4 - 55.5), 2);
        }

        if ($ispu <= 300) {
            return round(150.5 + (($ispu - 201) / (300 - 201)) * (250.4 - 150.5), 2);
        }

        return round(250.5 + (($ispu - 301) / (500 - 301)) * (500.0 - 250.5), 2);
    }

    /**
     * Normalisasi teks kategori kualitas udara dari berbagai sumber (misal KLHK 'TIDAK SEHAT' -> 'Tidak Sehat').
     */
    public static function normalizeCategory(?string $raw): ?string
    {
        if (! $raw || trim($raw) === '') {
            return null;
        }

        $upper = strtoupper(trim($raw));

        if (str_contains($upper, 'SANGAT')) {
            return 'Sangat Tidak Sehat';
        }
        if (str_contains($upper, 'TIDAK')) {
            return 'Tidak Sehat';
        }
        if (str_contains($upper, 'SEDANG')) {
            return 'Sedang';
        }
        if (str_contains($upper, 'BAIK')) {
            return 'Baik';
        }
        if (str_contains($upper, 'BAHAYA')) {
            return 'Berbahaya';
        }

        return ucwords(strtolower($raw));
    }

    /**
     * Normalisasi kode parameter pencemar kritis dari API KLHK.
     */
    public static function normalizePollutant(?string $raw): ?string
    {
        if ($raw === null || trim($raw) === '') {
            return null;
        }

        $clean = strtoupper(preg_replace('/\s+/', '', trim($raw)));

        return match ($clean) {
            'PM25', 'PM2.5', 'PM_25', 'PM2_5' => 'PM2.5',
            'PM10', 'PM_10' => 'PM10',
            'SO2' => 'SO2',
            'CO' => 'CO',
            'O3' => 'O3',
            'NO2' => 'NO2',
            'HC' => 'HC',
            default => $clean,
        };
    }

    /** Nama CSS class sesuai token desain untuk kategori. */
    public static function chipClass(string $label): string
    {
        return match ($label) {
            'Baik' => 'aq-good',
            'Sedang' => 'aq-moderate',
            'Tidak Sehat' => 'aq-unhealthy',
            'Sangat Tidak Sehat' => 'aq-very-unhealthy',
            default => 'aq-hazardous',
        };
    }

    /**
     * Daftar seluruh kategori ISPU resmi berdasarkan Permen LHK No. 14/2020.
     * Seluruh warna badge & pin telah diverifikasi lulus kontras WCAG AA (>= 4.5:1).
     *
     * @return array<int, array<string, mixed>>
     */
    public static function allCategories(): array
    {
        return [
            [
                'key' => 'good',
                'label' => 'Baik',
                'pm25_range' => '0 - 15.5 µg/m³',
                'ispu_range' => '0 - 50',
                'min_pm25' => 0.0,
                'max_pm25' => 15.5,
                'min_ispu' => 0,
                'max_ispu' => 50,
                'color' => 'success',
                'official_color' => 'Hijau',
                'hex' => '#15803D',
                'rgb' => '21, 128, 61',
                'pin_bg' => '#15803D',
                'pin_text' => '#FFFFFF',
                'bg_hex' => '#DCFCE7',
                'text_hex' => '#166534',
                'border_hex' => '#86EFAC',
                'chip' => 'aq-good',
                'risk' => 'Risiko rendah',
                'simple_desc' => 'Tingkat mutu udara sangat baik dan tidak berdampak negatif terhadap kesehatan manusia, hewan, maupun tumbuhan.',
                'advice' => 'Aman untuk seluruh aktivitas luar ruangan, termasuk olahraga dan kegiatan anak-anak.',
                'averaging_period' => 'Rata-rata 24 Jam (Standar Acuan ISPU)',
            ],
            [
                'key' => 'moderate',
                'label' => 'Sedang',
                'pm25_range' => '15.6 - 55.4 µg/m³',
                'ispu_range' => '51 - 100',
                'min_pm25' => 15.6,
                'max_pm25' => 55.4,
                'min_ispu' => 51,
                'max_ispu' => 100,
                'color' => 'primary',
                'official_color' => 'Biru',
                'hex' => '#1D4ED8',
                'rgb' => '29, 78, 216',
                'pin_bg' => '#1D4ED8',
                'pin_text' => '#FFFFFF',
                'bg_hex' => '#DBEAFE',
                'text_hex' => '#1E40AF',
                'border_hex' => '#93C5FD',
                'chip' => 'aq-moderate',
                'risk' => 'Risiko sedang',
                'simple_desc' => 'Tingkat mutu udara masih dapat diterima oleh masyarakat umum, hewan, dan tumbuhan.',
                'advice' => 'Aktivitas luar ruangan masih dapat dilakukan. Kelompok sensitif (asma, lansia, anak kecil) disarankan membatasi aktivitas fisik berat.',
                'averaging_period' => 'Rata-rata 24 Jam (Standar Acuan ISPU)',
            ],
            [
                'key' => 'unhealthy',
                'label' => 'Tidak Sehat',
                'pm25_range' => '55.5 - 150.4 µg/m³',
                'ispu_range' => '101 - 200',
                'min_pm25' => 55.5,
                'max_pm25' => 150.4,
                'min_ispu' => 101,
                'max_ispu' => 200,
                'color' => 'warning',
                'official_color' => 'Kuning',
                'hex' => '#EAB308',
                'rgb' => '234, 179, 8',
                'pin_bg' => '#EAB308',
                'pin_text' => '#1E242B',
                'bg_hex' => '#FEF9C3',
                'text_hex' => '#854D0E',
                'border_hex' => '#FDE047',
                'chip' => 'aq-unhealthy',
                'risk' => 'Risiko meningkat',
                'simple_desc' => 'Tingkat mutu udara merugikan kelompok rentan dan mulai menurunkan kenyamanan serta kualitas lingkungan.',
                'advice' => 'Kurangi aktivitas luar ruangan. Gunakan masker respirator (N95/KN95/KF94) saat bepergian, terutama bagi anak-anak, lansia, ibu hamil, dan penderita asma.',
                'averaging_period' => 'Rata-rata 24 Jam (Standar Acuan ISPU)',
            ],
            [
                'key' => 'very_unhealthy',
                'label' => 'Sangat Tidak Sehat',
                'pm25_range' => '150.5 - 250.4 µg/m³',
                'ispu_range' => '201 - 300',
                'min_pm25' => 150.5,
                'max_pm25' => 250.4,
                'min_ispu' => 201,
                'max_ispu' => 300,
                'color' => 'danger',
                'official_color' => 'Merah',
                'hex' => '#B91C1C',
                'rgb' => '185, 28, 28',
                'pin_bg' => '#B91C1C',
                'pin_text' => '#FFFFFF',
                'bg_hex' => '#FEE2E2',
                'text_hex' => '#991B1B',
                'border_hex' => '#FCA5A5',
                'chip' => 'aq-very-unhealthy',
                'risk' => 'Risiko tinggi',
                'simple_desc' => 'Tingkat mutu udara meningkatkan risiko kesehatan serius pada sebagian besar populasi yang terpapar.',
                'advice' => 'Hindari aktivitas di luar rumah, tutup pintu dan jendela rapat, serta wajib kenakan masker respirator N95/KN95 bila terpaksa keluar.',
                'averaging_period' => 'Rata-rata 24 Jam (Standar Acuan ISPU)',
            ],
            [
                'key' => 'hazardous',
                'label' => 'Berbahaya',
                'pm25_range' => '>= 250.5 µg/m³',
                'ispu_range' => '301 - 500',
                'min_pm25' => 250.5,
                'max_pm25' => 500.0,
                'min_ispu' => 301,
                'max_ispu' => 500,
                'color' => 'dark',
                'official_color' => 'Hitam',
                'hex' => '#1E242B',
                'rgb' => '30, 36, 43',
                'pin_bg' => '#1E242B',
                'pin_text' => '#FFFFFF',
                'bg_hex' => '#E5E7EB',
                'text_hex' => '#1E242B',
                'border_hex' => '#9CA3AF',
                'chip' => 'aq-hazardous',
                'risk' => 'Risiko sangat tinggi',
                'simple_desc' => 'Tingkat pencemaran darurat yang berdampak serius pada seluruh populasi dan memerlukan penanganan segera.',
                'advice' => 'Tetap berada di dalam ruangan tertutup, nyalakan pembersih udara bila tersedia, ikuti arahan posko kebencanaan, dan segera ke fasilitas kesehatan bila sesak napas.',
                'averaging_period' => 'Rata-rata 24 Jam (Standar Acuan ISPU)',
            ],
        ];
    }

    /**
     * Batas atas konsentrasi ambien (µg/m³) Lampiran I Permen LHK No. 14/2020
     * pada batas indeks ISPU [50, 100, 200, 300, 500].
     *
     * @var array<string, array<int, array{ib:float,ia:float,xb:float,xa:float}>>
     */
    private const POLLUTANT_SEGMENTS = [
        'PM10' => [
            ['ib' => 0.0, 'ia' => 50.0, 'xb' => 0.0, 'xa' => 50.0],
            ['ib' => 50.0, 'ia' => 100.0, 'xb' => 50.0, 'xa' => 150.0],
            ['ib' => 100.0, 'ia' => 200.0, 'xb' => 150.0, 'xa' => 350.0],
            ['ib' => 200.0, 'ia' => 300.0, 'xb' => 350.0, 'xa' => 420.0],
            ['ib' => 300.0, 'ia' => 500.0, 'xb' => 420.0, 'xa' => 500.0],
        ],
        'SO2' => [
            ['ib' => 0.0, 'ia' => 50.0, 'xb' => 0.0, 'xa' => 52.0],
            ['ib' => 50.0, 'ia' => 100.0, 'xb' => 52.0, 'xa' => 180.0],
            ['ib' => 100.0, 'ia' => 200.0, 'xb' => 180.0, 'xa' => 400.0],
            ['ib' => 200.0, 'ia' => 300.0, 'xb' => 400.0, 'xa' => 800.0],
            ['ib' => 300.0, 'ia' => 500.0, 'xb' => 800.0, 'xa' => 1200.0],
        ],
        'CO' => [
            ['ib' => 0.0, 'ia' => 50.0, 'xb' => 0.0, 'xa' => 4000.0],
            ['ib' => 50.0, 'ia' => 100.0, 'xb' => 4000.0, 'xa' => 8000.0],
            ['ib' => 100.0, 'ia' => 200.0, 'xb' => 8000.0, 'xa' => 15000.0],
            ['ib' => 200.0, 'ia' => 300.0, 'xb' => 15000.0, 'xa' => 30000.0],
            ['ib' => 300.0, 'ia' => 500.0, 'xb' => 30000.0, 'xa' => 45000.0],
        ],
        'O3' => [
            ['ib' => 0.0, 'ia' => 50.0, 'xb' => 0.0, 'xa' => 120.0],
            ['ib' => 50.0, 'ia' => 100.0, 'xb' => 120.0, 'xa' => 235.0],
            ['ib' => 100.0, 'ia' => 200.0, 'xb' => 235.0, 'xa' => 400.0],
            ['ib' => 200.0, 'ia' => 300.0, 'xb' => 400.0, 'xa' => 800.0],
            ['ib' => 300.0, 'ia' => 500.0, 'xb' => 800.0, 'xa' => 1000.0],
        ],
        'NO2' => [
            ['ib' => 0.0, 'ia' => 50.0, 'xb' => 0.0, 'xa' => 80.0],
            ['ib' => 50.0, 'ia' => 100.0, 'xb' => 80.0, 'xa' => 200.0],
            ['ib' => 100.0, 'ia' => 200.0, 'xb' => 200.0, 'xa' => 1130.0],
            ['ib' => 200.0, 'ia' => 300.0, 'xb' => 1130.0, 'xa' => 2260.0],
            ['ib' => 300.0, 'ia' => 500.0, 'xb' => 2260.0, 'xa' => 3000.0],
        ],
    ];

    /**
     * Hitung sub-indeks ISPU untuk satu parameter pencemar (µg/m³).
     */
    public static function calculatePollutantIspu(string $pollutant, float $concentration): ?int
    {
        $key = self::normalizePollutant($pollutant);
        if ($key === null || ! is_finite($concentration) || $concentration < 0) {
            return null;
        }

        if ($key === 'PM2.5') {
            return self::calculateIspu($concentration);
        }

        $segments = self::POLLUTANT_SEGMENTS[$key] ?? null;
        if ($segments === null) {
            return null;
        }

        if ($concentration <= 0.0) {
            return 0;
        }

        foreach ($segments as $seg) {
            if ($concentration <= $seg['xa']) {
                $ispu = (($seg['ia'] - $seg['ib']) / ($seg['xa'] - $seg['xb'])) * ($concentration - $seg['xb']) + $seg['ib'];

                return (int) max(0, min(500, round($ispu)));
            }
        }

        return 500;
    }

    /**
     * Hitung skor ISPU gabungan dari kumpulan konsentrasi polutan (µg/m³).
     * Skor akhir diambil dari nilai sub-indeks tertinggi (parameter kritis).
     *
     * @param  array<string, float|int|null>  $pollutants
     * @return array{
     *     aqi_value:int,
     *     critical_pollutant:string,
     *     pm25:?float,
     *     pm25_ispu:?int,
     *     sub_indices:array<string,int>,
     *     concentrations:array<string,float>,
     *     category:array<string,mixed>
     * }|null
     */
    public static function calculateCompositeIspu(array $pollutants): ?array
    {
        $subIndices = [];
        $concentrations = [];

        foreach ($pollutants as $rawKey => $rawValue) {
            if ($rawValue === null || ! is_numeric($rawValue)) {
                continue;
            }

            $val = (float) $rawValue;
            $key = self::normalizePollutant((string) $rawKey);
            if ($key === null) {
                continue;
            }

            $sub = self::calculatePollutantIspu($key, $val);
            if ($sub === null) {
                continue;
            }

            $subIndices[$key] = $sub;
            $concentrations[$key] = round($val, 2);
        }

        if ($subIndices === []) {
            return null;
        }

        $maxIspu = -1;
        $critical = null;

        foreach ($subIndices as $key => $score) {
            if ($score > $maxIspu) {
                $maxIspu = $score;
                $critical = $key;
            }
        }

        return [
            'aqi_value' => $maxIspu,
            'critical_pollutant' => (string) $critical,
            'pm25' => $concentrations['PM2.5'] ?? null,
            'pm25_ispu' => $subIndices['PM2.5'] ?? null,
            'sub_indices' => $subIndices,
            'concentrations' => $concentrations,
            'category' => self::forIspu($maxIspu),
        ];
    }

    /**
     * Cari detail kategori berdasarkan label.
     *
     * @return array<string, mixed>|null
     */
    public static function categoryDetails(string $label): ?array
    {
        foreach (self::allCategories() as $item) {
            if (strcasecmp($item['label'], $label) === 0) {
                return $item;
            }
        }

        return null;
    }
}
