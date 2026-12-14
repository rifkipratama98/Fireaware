<?php

namespace Tests\Feature;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Announcement;
use App\Models\EducationArticle;
use App\Models\Guide;
use App\Models\Hotspot;
use App\Models\Province;
use App\Models\SyncLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PublicPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_page_loads_successfully_with_data(): void
    {
        $prov = Province::create([
            'name' => 'Kalimantan Barat',
            'slug' => 'kalimantan-barat',
            'code' => 'KALBAR',
            'center_lat' => 0.123,
            'center_lng' => 110.750,
        ]);

        Hotspot::create([
            'source' => 'demo',
            'province_id' => $prov->id,
            'latitude' => 0.1,
            'longitude' => 110.7,
            'confidence' => 85,
            'frp' => 45.0,
            'detected_at' => now()->subHours(2),
        ]);

        Announcement::create([
            'title' => 'Pengumuman Cuaca Panas',
            'slug' => 'pengumuman-cuaca-panas',
            'summary' => 'Ringkasan pengumuman',
            'body' => 'Isi teks pengumuman',
            'level' => 1,
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now()->subHour(),
        ]);

        $response = $this->get(route('home'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Home')
                ->has('provinces')
                ->has('announcements', 1)
                ->where('announcements.0.title', 'Pengumuman Cuaca Panas')
                ->where('provinces.0.name', 'Kalimantan Barat')
        );
    }

    public function test_home_summary_api_returns_valid_json(): void
    {
        $prov = Province::create([
            'name' => 'Kalimantan Tengah',
            'slug' => 'kalimantan-tengah',
            'code' => 'KALTENG',
            'center_lat' => -1.5,
            'center_lng' => 113.0,
        ]);

        Hotspot::create([
            'source' => 'demo',
            'province_id' => $prov->id,
            'latitude' => -1.5,
            'longitude' => 113.0,
            'confidence' => 90,
            'detected_at' => now()->subHours(5),
        ]);

        $response = $this->get(route('home.summary', ['provinsi' => 'kalimantan-tengah']));

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'activeProvince',
            'summary' => ['total_7d', 'last_24h', 'high_confidence', 'last_detected_at'],
            'provinces',
            'updated_at',
        ]);
        $response->assertJson([
            'activeProvince' => ['slug' => 'kalimantan-tengah'],
            'summary' => ['total_7d' => 1],
        ]);
    }

    public function test_hotspot_map_page_loads_with_provinces(): void
    {
        Province::create(['name' => 'Kalimantan Timur', 'slug' => 'kalimantan-timur']);

        $response = $this->get(route('hotspot.map'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/HotspotMap')
                ->has('provinces', 1)
                ->where('provinces.0.name', 'Kalimantan Timur')
                ->where('apiEndpoint', '/api/hotspot-map/data')
        );
    }

    public function test_hotspot_map_data_api_filters_correctly(): void
    {
        $kalsel = Province::create(['name' => 'Kalsel', 'slug' => 'kalsel']);
        $kaltara = Province::create(['name' => 'Kaltara', 'slug' => 'kaltara']);

        AirQualityStation::create([
            'province_id' => $kalsel->id,
            'name' => 'Stasiun Banjarmasin',
            'slug' => 'stasiun-banjarmasin',
            'source' => 'ispu',
            'latitude' => -3.3,
            'longitude' => 114.6,
            'is_active' => true,
        ]);

        AirQualityStation::create([
            'province_id' => $kaltara->id,
            'name' => 'Stasiun Tarakan',
            'slug' => 'stasiun-tarakan',
            'source' => 'ispu',
            'latitude' => 3.3,
            'longitude' => 117.6,
            'is_active' => true,
        ]);

        Hotspot::create([
            'source' => 'demo',
            'province_id' => $kalsel->id,
            'latitude' => -3.1,
            'longitude' => 115.4,
            'confidence' => 80,
            'detected_at' => now()->subDay(),
        ]);

        Hotspot::create([
            'source' => 'demo',
            'province_id' => $kaltara->id,
            'latitude' => 3.1,
            'longitude' => 116.2,
            'confidence' => 60,
            'detected_at' => now()->subDays(3),
        ]);

        $response = $this->get(route('hotspot.map.data', ['provinsi' => 'kalsel']));

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals(1, $data['meta']['total']);
        $this->assertEquals(1, $data['meta']['stations_total']);
        $this->assertCount(1, $data['stations']);
        $this->assertEquals('Stasiun Banjarmasin', $data['stations'][0]['name']);
        $this->assertEquals('Kalsel', $data['data'][0]['province']);
        $this->assertEquals('demo', $data['meta']['source']);
        $this->assertTrue($data['meta']['is_demo']);
    }

    public function test_hotspot_map_data_api_reports_real_firms_source_accurately(): void
    {
        $riau = Province::create(['name' => 'Riau', 'slug' => 'riau']);

        Hotspot::create([
            'source' => 'nasa_firms',
            'sensor' => 'VIIRS (N)',
            'province_id' => $riau->id,
            'latitude' => 0.45,
            'longitude' => 101.85,
            'confidence' => 90,
            'frp' => 32.5,
            'detected_at' => now()->subHours(2),
        ]);

        $response = $this->get(route('hotspot.map.data'));

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals('nasa_firms', $data['meta']['source']);
        $this->assertFalse($data['meta']['is_demo']);
    }

    public function test_air_quality_page_loads_and_displays_measurements(): void
    {
        $prov = Province::create(['name' => 'Kalbar', 'slug' => 'kalbar']);
        $station = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Pontianak Kota',
            'slug' => 'stasiun-pontianak-kota',
            'source' => 'openaq',
            'latitude' => -0.02,
            'longitude' => 109.33,
            'is_active' => true,
        ]);

        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 42.0,
            'unit' => 'µg/m³',
            'aqi_category' => 'Sedang',
            'measured_at' => now()->subHours(1),
            'fetched_at' => now(),
            'source' => 'openaq',
        ]);

        $response = $this->get(route('air.quality', ['stasiun' => 'stasiun-pontianak-kota']));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/AirQuality')
                ->has('provinces')
                ->has('stations', 1)
                ->where('activeStation.name', 'Stasiun Pontianak Kota')
                ->where('latest.value', fn($val) => (float) $val === 42.0)
                ->where('latest.aqi_category', 'Sedang')
                ->where('category.label', 'Sedang')
        );
    }

    public function test_air_quality_page_displays_friendly_empty_state_when_station_has_no_reading(): void
    {
        $prov = Province::create(['name' => 'Kalteng', 'slug' => 'kalteng']);
        AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Palangka Raya Mandiri',
            'slug' => 'stasiun-palangka-raya-mandiri',
            'source' => 'openaq',
            'is_active' => true,
        ]);

        $response = $this->get(route('air.quality', ['stasiun' => 'stasiun-palangka-raya-mandiri']));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/AirQuality')
                ->where('activeStation.name', 'Stasiun Palangka Raya Mandiri')
                ->where('latest', null)
                ->where('mapStations.0.ispu', null)
                ->where('mapStations.0.pm25', null)
                ->where('mapStations.0.has_reading', false)
                ->has('allCategories')
        );
    }

    public function test_air_quality_page_flags_missing_station_slug_and_builds_regional_summary(): void
    {
        $prov = Province::create(['name' => 'DKI Jakarta', 'slug' => 'dki-jakarta']);
        $station = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'DKI 1 Bundaran HI',
            'slug' => 'dki-1-bundaran-hi',
            'source' => 'ispu',
            'latitude' => -6.19,
            'longitude' => 106.82,
            'is_active' => true,
        ]);

        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 58.0,
            'unit' => 'µg/m³',
            'aqi_value' => 104,
            'aqi_category' => 'Tidak Sehat',
            'critical_pollutant' => 'PM2.5',
            'measured_at' => now()->subHour(),
            'fetched_at' => now(),
            'source' => 'ispu',
        ]);

        $response = $this->get(route('air.quality', ['stasiun' => 'slug-tidak-ada']));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/AirQuality')
                ->where('stationNotFound', true)
                ->where('activeStation', null)
                ->where('regionalSummary.0.province_name', 'DKI Jakarta')
                ->where('regionalSummary.0.ispu', 104)
                ->where('regionalSummary.0.category', 'Tidak Sehat')
        );
    }

    public function test_air_quality_page_displays_friendly_empty_state_when_no_stations(): void
    {
        $prov = Province::create(['name' => 'Kaltara', 'slug' => 'kaltara']);

        $response = $this->get(route('air.quality', ['provinsi' => 'kaltara']));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/AirQuality')
                ->where('activeStation', null)
                ->has('stations', 0)
                ->has('allCategories')
        );
    }

    public function test_air_quality_page_renders_chart_and_stats_when_history_available(): void
    {
        $prov = Province::create(['name' => 'Kalsel', 'slug' => 'kalsel']);
        $station = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Banjarbaru',
            'slug' => 'stasiun-banjarbaru',
            'source' => 'openaq',
            'is_active' => true,
        ]);

        // Buat 3 titik pembacaan berkala agar riwayat valid
        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 20.0,
            'unit' => 'µg/m³',
            'aqi_category' => 'Baik',
            'measured_at' => now()->subDays(2),
            'fetched_at' => now(),
            'source' => 'openaq',
        ]);
        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 35.0,
            'unit' => 'µg/m³',
            'aqi_category' => 'Baik',
            'measured_at' => now()->subDay(),
            'fetched_at' => now(),
            'source' => 'openaq',
        ]);
        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 50.0,
            'unit' => 'µg/m³',
            'aqi_category' => 'Baik',
            'measured_at' => now()->subHours(2),
            'fetched_at' => now(),
            'source' => 'openaq',
        ]);

        $response = $this->get(route('air.quality', ['stasiun' => 'stasiun-banjarbaru']));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/AirQuality')
                ->where('activeStation.name', 'Stasiun Banjarbaru')
                ->where('history.available', true)
                ->has('history.points', 3)
                ->where('historyStats.min', fn($v) => (float) $v === 20.0)
                ->where('historyStats.max', fn($v) => (float) $v === 50.0)
                ->where('historyStats.avg', fn($v) => (float) $v === 35.0)
        );
    }

    public function test_about_page_loads_successfully_with_provinces_and_disclaimer(): void
    {
        Province::create(['name' => 'Kalimantan Barat', 'slug' => 'kalimantan-barat', 'code' => 'KALBAR']);
        Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KALTENG']);

        $response = $this->get(route('about'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/About')
                ->has('provinces', 2)
                ->where('provinces.0.name', 'Kalimantan Barat')
                ->where('provinces.1.name', 'Kalimantan Tengah')
        );
    }

    public function test_about_page_exposes_sanitized_data_sources_and_real_province_counts(): void
    {
        config(['services.firms.map_key' => 'test-firms-key']);

        $prov = Province::create([
            'name' => 'Riau',
            'slug' => 'riau',
            'code' => 'RIAU',
            'center_lat' => 0.507,
            'center_lng' => 101.447,
        ]);

        Hotspot::create([
            'source' => 'nasa_firms',
            'province_id' => $prov->id,
            'latitude' => 0.50,
            'longitude' => 101.44,
            'confidence' => 88,
            'frp' => 25.0,
            'detected_at' => now()->subHours(2),
        ]);

        AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Pekanbaru',
            'slug' => 'stasiun-pekanbaru',
            'source' => 'ispu_klhk',
            'latitude' => 0.51,
            'longitude' => 101.45,
            'is_active' => true,
        ]);

        EducationArticle::create([
            'title' => 'Restorasi Gambut Riau',
            'slug' => 'restorasi-gambut-riau',
            'category' => 'ekosistem-gambut',
            'summary' => 'Ringkasan restorasi gambut.',
            'content' => 'Konten edukasi gambut.',
            'status' => EducationArticle::STATUS_PUBLISHED,
            'published_at' => now()->subHour(),
        ]);

        Guide::create([
            'title' => 'Protokol Masker N95',
            'slug' => 'protokol-masker-n95',
            'category' => 'menghadapi-asap',
            'summary' => 'Ringkasan penggunaan masker.',
            'content' => 'Konten panduan masker.',
            'source_name' => 'Kemenkes RI',
            'status' => Guide::STATUS_PUBLISHED,
            'published_at' => now()->subHour(),
        ]);

        SyncLog::create([
            'source_key' => 'nasa_firms',
            'source_name' => 'NASA FIRMS',
            'status' => SyncLog::STATUS_FAILED,
            'error_message' => 'SECRET_INTERNAL_TRACE_FIRMS_KEY',
            'started_at' => now()->subMinutes(10),
        ]);

        $response = $this->get(route('about'));

        $response->assertStatus(200);
        $response->assertDontSee('SECRET_INTERNAL_TRACE_FIRMS_KEY');
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/About')
                ->has('provinces', 1)
                ->where('provinces.0.hotspots_count', 1)
                ->where('provinces.0.air_quality_stations_count', 1)
                ->has('dataSources', 3)
                ->where('dataSources.0.key', 'nasa_firms')
                ->where('dataSources.0.status_tone', 'issue')
                ->where('dataSources.0.status_label', 'Gangguan Sinkronisasi')
                ->where('dataSources.1.key', 'bmkg_karhutla')
                ->where('dataSources.2.key', 'air_quality')
                ->missing('dataSources.0.errors')
                ->missing('dataSources.0.last_log')
                ->missing('dataSources.1.errors')
                ->missing('dataSources.1.last_log')
                ->missing('dataSources.2.errors')
                ->missing('dataSources.2.last_log')
                ->where('platformStats.provinces_count', 1)
                ->where('platformStats.active_stations_count', 1)
                ->where('platformStats.published_articles_count', 1)
                ->where('platformStats.published_guides_count', 1)
        );
    }

    public function test_announcements_index_page_loads_with_inertia_and_props(): void
    {
        $prov = Province::create(['name' => 'Kalimantan Timur', 'slug' => 'kalimantan-timur', 'code' => 'KALTIM']);

        Announcement::create([
            'title' => 'Peringatan Asap Tebal Kutai Kartanegara',
            'slug' => 'peringatan-asap-tebal-kukar',
            'summary' => 'Ringkasan rilis siaga kabut asap wilayah Kukar.',
            'body' => 'Posko BPBD mengimbau masyarakat untuk mengurangi aktivitas luar ruang.',
            'level' => Announcement::LEVEL_WASPADA,
            'province_id' => $prov->id,
            'source_name' => 'BPBD Kaltim',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now()->subHours(3),
        ]);

        $response = $this->get(route('announcements.index'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Announcements/Index')
                ->has('announcements.data', 1)
                ->has('provinces', 1)
                ->has('regionalStatus')
                ->has('categories', 4)
                ->has('stats')
                ->where('announcements.data.0.title', 'Peringatan Asap Tebal Kutai Kartanegara')
                ->where('announcements.data.0.level_label', 'Waspada')
        );
    }

    public function test_announcement_detail_page_loads_with_inertia(): void
    {
        $prov = Province::create(['name' => 'Kalimantan Utara', 'slug' => 'kalimantan-utara', 'code' => 'KALTARA']);

        $ann = Announcement::create([
            'title' => 'Imbauan Kesiapsiagaan Karhutla Nunukan',
            'slug' => 'imbauan-kesiapsiagaan-karhutla-nunukan',
            'summary' => 'Ringkasan imbauan pencegahan karhutla.',
            'body' => "Pemerintah Kabupaten Nunukan mengeluarkan surat edaran pencegahan pembukaan lahan dengan cara membakar.\n\nPatroli gabungan ditingkatkan.",
            'level' => Announcement::LEVEL_INFO,
            'province_id' => $prov->id,
            'source_name' => 'Pemkab Nunukan',
            'source_url' => 'https://nunukankab.go.id',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now()->subDay(),
        ]);

        $response = $this->get(route('announcements.show', $ann->slug));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Announcements/Show')
                ->where('announcement.title', 'Imbauan Kesiapsiagaan Karhutla Nunukan')
                ->where('announcement.source_name', 'Pemkab Nunukan')
                ->where('announcement.source_url', 'https://nunukankab.go.id')
                ->has('announcement.action_steps', 3)
                ->has('announcement.level_description')
                ->where('announcement.is_summary_duplicate', false)
                ->has('recentAnnouncements')
                ->has('back_label')
        );
    }

    public function test_announcements_expose_level_guides_regional_aggregates_and_duplicate_summary_detection(): void
    {
        $prov = Province::create(['name' => 'Riau', 'slug' => 'riau', 'code' => 'RIAU']);

        $ann = Announcement::create([
            'title' => 'Siaga Darurat Kabut Asap Pekanbaru',
            'slug' => 'siaga-darurat-kabut-asap-pekanbaru',
            'summary' => 'Posko BPBD Riau mengimbau warga mengurangi aktivitas luar ruang karena kepekatan asap meningkat.',
            'body' => "Posko BPBD Riau mengimbau warga mengurangi aktivitas luar ruang karena kepekatan asap meningkat.\n\nSegera gunakan masker N95 bila harus keluar rumah.",
            'level' => Announcement::LEVEL_DARURAT,
            'province_id' => $prov->id,
            'source_name' => 'BPBD Riau',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now()->subHour(),
        ]);

        $indexResponse = $this->get(route('announcements.index'));
        $indexResponse->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Announcements/Index')
                    ->has('levelGuides', 3)
                    ->where('levelGuides.0.label', 'Siaga Darurat')
                    ->where('levelGuides.0.count', 1)
                    ->where('regionalStatus.0.highest_level', Announcement::LEVEL_DARURAT)
                    ->where('regionalStatus.0.status_label', 'Siaga Darurat')
                    ->has('featured.action_steps', 3)
            );

        $showResponse = $this->get(route('announcements.show', $ann->slug));
        $showResponse->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Announcements/Show')
                    ->where('announcement.is_summary_duplicate', true)
                    ->has('announcement.action_steps', 3)
            );
    }

    public function test_education_index_page_loads_with_inertia(): void
    {
        EducationArticle::create([
            'title' => 'Anatomi Gambut Tropis',
            'slug' => 'anatomi-gambut-tropis',
            'category' => 'ekosistem-gambut',
            'summary' => 'Ringkasan anatomi gambut.',
            'content' => 'Isi materi gambut...',
            'author' => 'Tim Riset',
            'status' => EducationArticle::STATUS_PUBLISHED,
            'published_at' => now()->subDay(),
        ]);

        $response = $this->get(route('edukasi.index'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Education/Index')
                ->has('articles.data', 1)
                ->has('categories')
                ->has('totalCount')
                ->where('articles.data.0.title', 'Anatomi Gambut Tropis')
                ->where('articles.data.0.category_label', 'Ekosistem Lahan Gambut')
        );
    }

    public function test_education_detail_page_loads_with_inertia(): void
    {
        $article = EducationArticle::create([
            'title' => 'Teknik Sekat Kanal Gambut',
            'slug' => 'teknik-sekat-kanal-gambut',
            'category' => 'teknik-pencegahan',
            'summary' => 'Ringkasan sekat kanal.',
            'content' => "### Sekat Kanal Primer\nMetode penahanan air.\n\n### Revegetasi Lahan\nPenanaman bibit Belangeran.",
            'author' => 'Spesialis Gambut',
            'source_name' => 'Badan Restorasi Gambut',
            'status' => EducationArticle::STATUS_PUBLISHED,
            'published_at' => now()->subDay(),
        ]);

        $response = $this->get(route('edukasi.show', $article->slug));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Education/Show')
                ->where('article.title', 'Teknik Sekat Kanal Gambut')
                ->where('article.author', 'Spesialis Gambut')
                ->has('relatedArticles')
                ->has('article.headings', 2)
                ->has('back_label')
        );
    }

    public function test_guides_index_page_loads_with_inertia(): void
    {
        Guide::create([
            'title' => 'Panduan Menghadapi Asap Pejabat',
            'slug' => 'panduan-menghadapi-asap-pejabat',
            'category' => 'menghadapi-asap',
            'summary' => 'Ringkasan panduan asap.',
            'content' => 'Isi materi panduan perlindungan asap.',
            'source_name' => 'Kemenkes RI',
            'status' => Guide::STATUS_PUBLISHED,
            'published_at' => now()->subDay(),
        ]);

        $response = $this->get(route('guides.index'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Education/Index')
                ->where('activeType', 'panduan')
                ->has('guides.data', 1)
                ->has('categories')
                ->has('totalPublishedCount')
                ->where('guides.data.0.title', 'Panduan Menghadapi Asap Pejabat')
                ->where('guides.data.0.category_label', 'Menghadapi Asap')
        );
    }

    public function test_guide_detail_page_loads_with_inertia(): void
    {
        $guide = Guide::create([
            'title' => 'Prosedur Masker Partikulat Darurat',
            'slug' => 'prosedur-masker-partikulat-darurat',
            'category' => 'mengurangi-paparan-asap',
            'summary' => 'Ringkasan prosedur masker.',
            'content' => "### Pemilihan Masker N95\nStandar filtrasi 95%.\n\n### Cara Fit Check\nPastikan segel rapat.",
            'source_name' => 'WHO & Kemenkes',
            'status' => Guide::STATUS_PUBLISHED,
            'published_at' => now()->subDay(),
        ]);

        $response = $this->get(route('guides.show', $guide->slug));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Guides/Show')
                ->where('guide.title', 'Prosedur Masker Partikulat Darurat')
                ->where('guide.source_name', 'WHO & Kemenkes')
                ->where('guide.is_summary_duplicate', false)
                ->has('guide.published_at')
                ->has('relatedGuides')
                ->has('guide.headings', 2)
                ->has('back_label')
        );
    }

    public function test_education_and_guide_detail_detect_duplicate_summary_and_expose_iso_timestamp(): void
    {
        $article = EducationArticle::create([
            'title' => 'Pencegahan Kebakaran Lahan Gambut',
            'slug' => 'pencegahan-kebakaran-lahan-gambut',
            'category' => 'teknik-pencegahan',
            'summary' => 'Pembasahan gambut menjaga kadar air tetap tinggi sepanjang musim kemarau.',
            'content' => "### Konsep Sekat Kanal\nPembasahan gambut menjaga kadar air tetap tinggi sepanjang musim kemarau. Langkah ini mencegah penyalaan bara bawah tanah.",
            'author' => 'Tim BRGM',
            'status' => EducationArticle::STATUS_PUBLISHED,
            'published_at' => now()->subHours(5),
        ]);

        $guide = Guide::create([
            'title' => 'Evakuasi Keluarga Saat Kabut Asap',
            'slug' => 'evakuasi-keluarga-saat-kabut-asap',
            'category' => 'menghadapi-asap',
            'summary' => 'Siapkan masker N95 dan tutup ventilasi rumah saat kualitas udara memburuk.',
            'content' => "Siapkan masker N95 dan tutup ventilasi rumah saat kualitas udara memburuk.\n\n### Rencana Ruang Bersih\nGunakan ruangan tengah dengan celah pintu tertutup rapat.",
            'source_name' => 'BNPB',
            'status' => Guide::STATUS_PUBLISHED,
            'published_at' => now()->subHours(3),
        ]);

        $this->get(route('edukasi.show', $article->slug))
            ->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Education/Show')
                    ->where('article.is_summary_duplicate', true)
                    ->has('article.published_at')
            );

        $this->get(route('guides.show', $guide->slug))
            ->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Guides/Show')
                    ->where('guide.is_summary_duplicate', true)
                    ->has('guide.published_at')
            );
    }

    public function test_education_article_exposes_trusted_source_and_guide_exposes_youtube_video(): void
    {
        $article = EducationArticle::create([
            'title' => 'Restorasi Hidrologis Lahan Gambut',
            'slug' => 'restorasi-hidrologis-lahan-gambut',
            'category' => 'ekosistem-gambut',
            'summary' => 'Pembahasan sumber resmi mengenai pembasahan lahan gambut.',
            'content' => 'Pembasahan kubah gambut mencegah penyebaran bara bawah tanah.',
            'author' => 'Tim Riset Gambut',
            'source_name' => 'Kementerian Lingkungan Hidup / BRGM RI',
            'source_url' => 'https://kemenlh.go.id/news/detail/dari-regulasi-ke-aksi-memperkuat-perlindungan-ekosistem-gambut-dan-mangrove',
            'status' => EducationArticle::STATUS_PUBLISHED,
            'published_at' => now()->subHours(2),
        ]);

        $guide = Guide::create([
            'title' => 'Video Panduan Menghadapi Kabut Asap',
            'slug' => 'video-panduan-menghadapi-kabut-asap',
            'category' => 'menghadapi-asap',
            'summary' => 'Prosedur resmi perlindungan diri dari paparan kabut asap karhutla.',
            'content' => 'Gunakan masker N95 dan tutup ventilasi ruangan saat kabut asap melanda.',
            'source_name' => 'Kemenkes RI',
            'source_url' => 'https://p2ptm.kemkes.go.id',
            'video_url' => 'https://youtu.be/6Ubu8DwWICw',
            'video_title' => 'Cara Lindungi Diri dari Kabut Asap Karhutla',
            'status' => Guide::STATUS_PUBLISHED,
            'published_at' => now()->subHour(),
        ]);

        $this->get(route('edukasi.show', $article->slug))
            ->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Education/Show')
                    ->where('article.source_name', 'Kementerian Lingkungan Hidup / BRGM RI')
                    ->where('article.source_url', 'https://kemenlh.go.id/news/detail/dari-regulasi-ke-aksi-memperkuat-perlindungan-ekosistem-gambut-dan-mangrove')
                    ->where('article.source_host', 'kemenlh.go.id')
                    ->where('article.has_source_url', true)
            );

        $this->get(route('guides.show', $guide->slug))
            ->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Guides/Show')
                    ->where('guide.video_url', 'https://www.youtube.com/watch?v=6Ubu8DwWICw')
                    ->where('guide.youtube_video_id', '6Ubu8DwWICw')
                    ->where('guide.youtube_embed_url', 'https://www.youtube-nocookie.com/embed/6Ubu8DwWICw?rel=0')
                    ->where('guide.video_title', 'Cara Lindungi Diri dari Kabut Asap Karhutla')
                    ->where('guide.has_video', true)
                    ->where('guide.source_host', 'p2ptm.kemkes.go.id')
            );

        $this->get(route('edukasi.index', ['tipe' => 'panduan']))
            ->assertStatus(200)
            ->assertInertia(
                fn(\Inertia\Testing\AssertableInertia $page) => $page
                    ->component('Public/Education/Index')
                    ->where('articles.data.0.video_url', 'https://www.youtube.com/watch?v=6Ubu8DwWICw')
                    ->where('articles.data.0.has_video', true)
            );

        $this->assertNull(Guide::extractYoutubeVideoId('https://evil.example/watch?v=6Ubu8DwWICw'));
        $this->assertNull(Guide::extractYoutubeVideoId('javascript:alert(1)'));
        $this->assertSame('Rvv_R73FSPo', Guide::extractYoutubeVideoId('https://m.youtube.com/watch?v=Rvv_R73FSPo'));
    }

    public function test_wind_point_api_computes_smoke_drift_direction_and_caches_result(): void
    {
        Cache::flush();

        Http::fake([
            'api.open-meteo.com/*' => Http::response([
                'current' => [
                    'time' => '2026-11-30T05:00',
                    'wind_speed_10m' => 18.4,
                    'wind_direction_10m' => 135,
                    'wind_gusts_10m' => 27.6,
                ],
            ], 200),
        ]);

        $response = $this->getJson(route('wind.point', [
            'lat' => -2.21,
            'lng' => 113.92,
            'label' => 'Palangka Raya',
        ]));

        $response->assertStatus(200)
            ->assertJsonPath('meta.available', true)
            ->assertJsonPath('data.speed_kmh', 18.4)
            ->assertJsonPath('data.gust_kmh', 27.6)
            ->assertJsonPath('data.from_deg', 135)
            ->assertJsonPath('data.to_deg', 315)
            ->assertJsonPath('data.from_compass', 'Tenggara')
            ->assertJsonPath('data.to_compass', 'Barat Laut')
            ->assertJsonPath('data.smoke_drift_label', 'Dari Tenggara ke Barat Laut')
            ->assertJsonPath('data.level', 'moderate');

        Http::assertSentCount(1);

        // Permintaan kedua pada koordinat sama harus diambil dari cache tanpa HTTP baru.
        $cachedResponse = $this->getJson(route('wind.point', [
            'lat' => -2.211,
            'lng' => 113.922,
        ]));
        $cachedResponse->assertStatus(200);
        Http::assertSentCount(1);
    }

    public function test_wind_indonesia_grid_api_returns_all_provinces_and_handles_upstream_failure(): void
    {
        Cache::flush();

        $fakeBatch = array_fill(0, 390, [
            'current' => [
                'time' => '2026-11-30T05:00',
                'wind_speed_10m' => 10.0,
                'wind_direction_10m' => 180,
            ],
        ]);

        Http::fakeSequence()
            ->push($fakeBatch, 200)
            ->push('Gateway Error', 502);

        $okResponse = $this->getJson(route('wind.indonesia'));
        $okResponse->assertStatus(200)
            ->assertJsonPath('meta.available', true)
            ->assertJsonPath('meta.total', 390)
            ->assertJsonPath('meta.nx', 30)
            ->assertJsonPath('meta.ny', 13)
            ->assertJsonPath('meta.unit', 'm/s')
            ->assertJsonPath('grid.u.0', 0)
            ->assertJsonPath('grid.v.0', 10);

        Cache::flush();

        $failResponse = $this->getJson(route('wind.indonesia'));
        $failResponse->assertStatus(503)
            ->assertJsonPath('meta.available', false);
    }

    public function test_hotspot_map_data_api_filters_by_confidence(): void
    {
        $prov = Province::create(['name' => 'Kalteng', 'slug' => 'kalteng']);

        Hotspot::create([
            'source' => 'nasa_firms',
            'province_id' => $prov->id,
            'latitude' => -1.5,
            'longitude' => 113.0,
            'confidence' => 92,
            'detected_at' => now()->subHours(2),
        ]);
        Hotspot::create([
            'source' => 'nasa_firms',
            'province_id' => $prov->id,
            'latitude' => -1.6,
            'longitude' => 113.1,
            'confidence' => 45,
            'detected_at' => now()->subHours(2),
        ]);

        $highRes = $this->getJson(route('hotspot.map.data', ['confidence' => 'high']));
        $highRes->assertStatus(200)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.confidence', 'high')
            ->assertJsonPath('meta.confidence_counts.total', 2)
            ->assertJsonPath('meta.confidence_counts.high', 1)
            ->assertJsonPath('meta.confidence_counts.low', 1)
            ->assertJsonPath('data.0.confidence', 92);

        $lowRes = $this->getJson(route('hotspot.map.data', ['confidence' => 'low']));
        $lowRes->assertStatus(200)
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.confidence', 'low')
            ->assertJsonPath('meta.confidence_counts.total', 2)
            ->assertJsonPath('data.0.confidence', 45);
    }

    public function test_home_page_exposes_published_guides_and_air_quality_without_legacy_safety_guides(): void
    {
        $prov = Province::create(['name' => 'Riau', 'slug' => 'riau', 'code' => 'RIAU']);
        $station = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Pekanbaru',
            'slug' => 'stasiun-pekanbaru',
            'source' => 'ispu',
            'is_active' => true,
        ]);
        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 42.0,
            'unit' => 'µg/m³',
            'aqi_value' => 84,
            'aqi_category' => 'Sedang',
            'measured_at' => now()->subHour(),
            'fetched_at' => now(),
            'source' => 'ispu',
        ]);
        Guide::create([
            'title' => 'Panduan Respirator N95',
            'slug' => 'panduan-respirator-n95',
            'category' => 'menghadapi-asap',
            'summary' => 'Gunakan masker N95 saat kualitas udara menurun.',
            'content' => 'Langkah perlindungan pernapasan dari paparan kabut asap.',
            'source_name' => 'Kemenkes RI',
            'status' => Guide::STATUS_PUBLISHED,
            'published_at' => now(),
        ]);

        $response = $this->get(route('home'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Home')
                ->missing('safetyGuides')
                ->has('publishedGuides', 1)
                ->where('publishedGuides.0.title', 'Panduan Respirator N95')
                ->where('latestAirQuality.station_name', 'Stasiun Pekanbaru')
                ->where('latestAirQuality.category', 'Sedang')
        );
    }

    public function test_guides_index_pagination_preserves_panduan_type(): void
    {
        for ($i = 1; $i <= 11; $i++) {
            Guide::create([
                'title' => "Panduan Keselamatan {$i}",
                'slug' => "panduan-keselamatan-{$i}",
                'category' => 'menghadapi-asap',
                'summary' => 'Ringkasan panduan keselamatan.',
                'content' => 'Isi materi panduan keselamatan untuk pengujian paginasi.',
                'source_name' => 'Kemenkes RI',
                'status' => Guide::STATUS_PUBLISHED,
                'published_at' => now()->subMinutes($i),
            ]);
        }

        $response = $this->get(route('guides.index'));
        $response->assertStatus(200);
        $response->assertInertia(
            fn(\Inertia\Testing\AssertableInertia $page) => $page
                ->component('Public/Education/Index')
                ->where('activeType', 'panduan')
                ->where('guides.next_page_url', fn($url) => str_contains((string) $url, 'tipe=panduan'))
        );
    }

    public function test_air_quality_point_api_returns_composite_ispu_and_7d_history_from_model(): void
    {
        Cache::flush();

        $prov = Province::create([
            'name' => 'Kalimantan Selatan',
            'slug' => 'kalimantan-selatan',
            'code' => 'KALSEL',
            'center_lat' => -3.32,
            'center_lng' => 114.59,
        ]);

        $station = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Banjarmasin Kayu Tangi',
            'slug' => 'banjarmasin-kayu-tangi',
            'source' => 'ispu',
            'latitude' => -3.29,
            'longitude' => 114.58,
            'is_active' => true,
        ]);

        AirQualityReading::create([
            'air_quality_station_id' => $station->id,
            'pollutant' => 'pm25',
            'value' => 11.5,
            'unit' => 'µg/m³',
            'aqi_value' => 38,
            'aqi_category' => 'Baik',
            'measured_at' => now()->subHour(),
            'fetched_at' => now(),
            'source' => 'ispu',
        ]);

        $nowUtc = now()->utc();
        Http::fake([
            'air-quality-api.open-meteo.com/*' => Http::response([
                'current' => [
                    'time' => $nowUtc->toIso8601String(),
                    'pm2_5' => 18.0,
                    'pm10' => 60.0,
                    'ozone' => 250.0,
                    'nitrogen_dioxide' => 40.0,
                    'sulphur_dioxide' => 26.0,
                    'carbon_monoxide' => 1200.0,
                ],
                'hourly' => [
                    'time' => [
                        $nowUtc->copy()->subDays(3)->format('Y-m-d\TH:00'),
                        $nowUtc->copy()->subDays(2)->format('Y-m-d\TH:00'),
                        $nowUtc->copy()->subDay()->format('Y-m-d\TH:00'),
                        $nowUtc->copy()->subHour()->format('Y-m-d\TH:00'),
                        $nowUtc->copy()->addHours(6)->format('Y-m-d\TH:00'),
                    ],
                    'pm2_5' => [10.0, 14.0, 16.0, 18.0, 22.0],
                    'pm10' => [20.0, 30.0, 45.0, 60.0, 70.0],
                    'ozone' => [80.0, 110.0, 150.0, 250.0, 260.0],
                    'nitrogen_dioxide' => [20.0, 25.0, 30.0, 40.0, 42.0],
                    'sulphur_dioxide' => [12.0, 18.0, 22.0, 26.0, 28.0],
                    'carbon_monoxide' => [800.0, 900.0, 1000.0, 1200.0, 1300.0],
                ],
            ], 200),
            'nominatim.openstreetmap.org/*' => Http::response([
                'name' => 'Komet',
                'display_name' => 'Komet, Banjarbaru, Kalimantan Selatan, Indonesia',
                'address' => [
                    'village' => 'Komet',
                    'city' => 'Banjarbaru',
                    'state' => 'Kalimantan Selatan',
                ],
            ], 200),
        ]);

        $response = $this->getJson(route('air.quality.point', [
            'lat' => -3.441,
            'lng' => 114.832,
        ]));

        $response->assertStatus(200)
            ->assertJsonPath('available', true)
            ->assertJsonPath('latest.aqi_value', 109)
            ->assertJsonPath('latest.critical_pollutant', 'O3')
            ->assertJsonPath('latest.locality_name', 'Komet, Banjarbaru')
            ->assertJsonPath('category.label', 'Tidak Sehat')
            ->assertJsonPath('latest.is_official_ispu', false)
            ->assertJsonPath('latest.provenance.type', 'model')
            ->assertJsonPath('history.available', true)
            ->assertJsonCount(4, 'history.points')
            ->assertJsonPath('location.locality.short_name', 'Komet, Banjarbaru')
            ->assertJsonPath('location.nearest_station.slug', 'banjarmasin-kayu-tangi')
            ->assertJsonPath('location.nearest_province.slug', 'kalimantan-selatan');
    }

    public function test_air_quality_point_api_validates_coordinate_bounds(): void
    {
        $response = $this->getJson(route('air.quality.point', [
            'lat' => 120,
            'lng' => 200,
        ]));

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['lat', 'lng']);
    }

    public function test_air_quality_point_api_uses_idw_fallback_when_open_meteo_fails(): void
    {
        Cache::flush();

        $prov = Province::create([
            'name' => 'Kalimantan Selatan',
            'slug' => 'kalimantan-selatan',
            'code' => 'KALSEL',
            'center_lat' => -3.32,
            'center_lng' => 114.59,
        ]);

        $nearStation = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Banjarmasin Kota',
            'slug' => 'banjarmasin-kota',
            'source' => 'ispu',
            'latitude' => -3.32,
            'longitude' => 114.59,
            'is_active' => true,
        ]);
        AirQualityReading::create([
            'air_quality_station_id' => $nearStation->id,
            'pollutant' => 'pm25',
            'value' => 12.0,
            'unit' => 'µg/m³',
            'aqi_value' => 40,
            'aqi_category' => 'Baik',
            'measured_at' => now()->subHour(),
            'fetched_at' => now(),
            'source' => 'ispu',
        ]);

        $neighborStation = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Banjarbaru Sekitar',
            'slug' => 'banjarbaru-sekitar',
            'source' => 'ispu',
            'latitude' => -3.44,
            'longitude' => 114.83,
            'is_active' => true,
        ]);
        AirQualityReading::create([
            'air_quality_station_id' => $neighborStation->id,
            'pollutant' => 'pm25',
            'value' => 35.0,
            'unit' => 'µg/m³',
            'aqi_value' => 80,
            'aqi_category' => 'Sedang',
            'measured_at' => now()->subHours(2),
            'fetched_at' => now(),
            'source' => 'ispu',
        ]);

        Http::fake([
            'air-quality-api.open-meteo.com/*' => Http::response(['error' => 'upstream down'], 500),
            'nominatim.openstreetmap.org/*' => Http::response([], 503),
        ]);

        $response = $this->getJson(route('air.quality.point', [
            'lat' => -3.32,
            'lng' => 114.59,
        ]));

        $response->assertStatus(200)
            ->assertJsonPath('available', true)
            ->assertJsonPath('meta.mode', 'idw_stations')
            ->assertJsonPath('latest.provenance.type', 'idw_stations')
            ->assertJsonPath('latest.aqi_value', 40)
            ->assertJsonPath('history.available', false);
    }

    public function test_air_quality_point_api_returns_503_when_upstream_fails_and_no_nearby_station(): void
    {
        Cache::flush();

        $prov = Province::create([
            'name' => 'Aceh',
            'slug' => 'aceh',
            'code' => 'ACEH',
        ]);
        $farStation = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Banda Aceh',
            'slug' => 'stasiun-banda-aceh',
            'source' => 'ispu',
            'latitude' => 5.55,
            'longitude' => 95.32,
            'is_active' => true,
        ]);
        AirQualityReading::create([
            'air_quality_station_id' => $farStation->id,
            'pollutant' => 'pm25',
            'value' => 12.0,
            'unit' => 'µg/m³',
            'aqi_value' => 40,
            'aqi_category' => 'Baik',
            'measured_at' => now()->subHour(),
            'fetched_at' => now(),
            'source' => 'ispu',
        ]);

        Http::fake([
            'air-quality-api.open-meteo.com/*' => Http::response([], 503),
            'nominatim.openstreetmap.org/*' => Http::response([], 503),
        ]);

        $response = $this->getJson(route('air.quality.point', [
            'lat' => -3.32,
            'lng' => 114.59,
        ]));

        $response->assertStatus(503)
            ->assertJsonPath('available', false)
            ->assertJsonPath('meta.mode', 'unavailable')
            ->assertJsonPath('latest', null);
    }
}
