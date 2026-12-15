<?php

namespace Tests\Feature;

use App\Models\AirQualityReading;
use App\Models\AirQualityStation;
use App\Models\Announcement;
use App\Models\Hotspot;
use App\Models\Province;
use App\Models\SyncLog;
use App\Models\User;
use App\Services\Integrations\AirQualitySyncService;
use App\Services\Integrations\BmkgKarhutlaSyncService;
use App\Services\Integrations\FirmsHotspotSyncService;
use App\Services\Integrations\IntegrationManagerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class IntegrationSyncTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    public function test_guest_cannot_access_integrations_page(): void
    {
        $response = $this->get(route('admin.integrations.index'));
        $response->assertRedirect(route('admin.login'));
    }

    public function test_non_admin_cannot_trigger_sync(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $response = $this->actingAs($user)->post(route('admin.integrations.sync', 'nasa_firms'));
        $response->assertStatus(403);
    }

    public function test_admin_can_view_integrations_page_with_sources_and_history(): void
    {
        $admin = $this->createAdmin();

        SyncLog::create([
            'source_key' => FirmsHotspotSyncService::SOURCE_KEY,
            'source_name' => FirmsHotspotSyncService::SOURCE_NAME,
            'status' => SyncLog::STATUS_SUCCESS,
            'records_processed' => 12,
            'records_added' => 10,
            'records_updated' => 2,
            'observation_at' => now()->subHours(2),
            'started_at' => now()->subMinutes(10),
            'completed_at' => now()->subMinutes(9),
            'duration_ms' => 850,
            'trigger' => 'manual',
            'user_id' => $admin->id,
        ]);

        $response = $this->actingAs($admin)->get(route('admin.integrations.index'));

        $response->assertStatus(200);
        $response->assertSee('NASA FIRMS');
        $response->assertSee('BMKG Karhutla');
        $response->assertSee('Pemantauan Kualitas Udara');
        $response->assertSee('Riwayat Log Sinkronisasi');
        $response->assertSee('12');
        $response->assertSee('Sinkronisasi Manual');
    }

    public function test_firms_sync_returns_not_configured_when_key_is_missing(): void
    {
        Config::set('services.firms.map_key', null);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isNotConfigured());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => FirmsHotspotSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_NOT_CONFIGURED,
        ]);
    }

    public function test_firms_sync_success_processes_csv_and_prevents_duplicates(): void
    {
        Config::set('services.firms.map_key', 'test_secret_map_key_123');

        Province::create([
            'name' => 'Kalimantan Barat',
            'slug' => 'kalimantan-barat',
            'code' => 'KALBAR',
            'center_lat' => 0.123,
            'center_lng' => 110.750,
        ]);

        $csvContent = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n" .
                      "-0.0500,109.3000,325.5,0.4,0.4,2026-11-04,0630,N,VIIRS,nominal,2.0NRT,295.1,12.5,D\n" .
                      "0.6000,109.9000,340.2,0.5,0.4,2026-11-04,0630,N,VIIRS,high,2.0NRT,298.4,25.8,D\n";

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response($csvContent, 200),
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync('manual');

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(2, $result->recordsProcessed);
        $this->assertEquals(2, $result->recordsAdded);
        $this->assertEquals(0, $result->recordsUpdated);

        $this->assertDatabaseCount('hotspots', 2);

        // Uji deduplikasi: panggil lagi dengan data yang sama
        $result2 = $service->sync('manual');
        $this->assertTrue($result2->isSuccess());
        $this->assertEquals(0, $result2->recordsAdded);
        $this->assertEquals(2, $result2->recordsUpdated);
        $this->assertDatabaseCount('hotspots', 2);
    }

    public function test_firms_sync_accepts_all_indonesia_coordinates_and_clears_demo_hotspots(): void
    {
        Config::set('services.firms.map_key', 'test_secret_map_key_123');
        Config::set('services.firms.area', '94.0,-11.5,142.0,7.0');

        $riau = Province::create(['name' => 'Riau', 'slug' => 'riau', 'center_lat' => 0.5, 'center_lng' => 101.4]);
        $papua = Province::create(['name' => 'Papua', 'slug' => 'papua', 'center_lat' => -4.2, 'center_lng' => 138.0]);

        Hotspot::create([
            'source' => 'demo',
            'province_id' => $riau->id,
            'latitude' => 0.5,
            'longitude' => 101.4,
            'confidence' => 80,
            'detected_at' => now()->subDay(),
        ]);

        $csvContent = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n" .
                      "0.4500,101.8500,330.0,0.4,0.4,2026-11-29,0630,N,VIIRS,high,2.0NRT,295.1,24.5,D\n" .
                      "-4.1000,138.2000,335.0,0.5,0.4,2026-11-29,0630,N,VIIRS,nominal,2.0NRT,298.4,19.8,D\n";

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response($csvContent, 200),
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync('manual');

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(2, $result->recordsAdded);
        $this->assertDatabaseMissing('hotspots', ['source' => 'demo']);
        $this->assertDatabaseHas('hotspots', ['source' => 'nasa_firms', 'province_id' => $riau->id]);
        $this->assertDatabaseHas('hotspots', ['source' => 'nasa_firms', 'province_id' => $papua->id]);
    }
    public function test_firms_sync_handles_empty_hotspot_data(): void
    {
        Config::set('services.firms.map_key', 'test_secret_map_key_123');

        $csvOnlyHeader = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n";

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response($csvOnlyHeader, 200),
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(0, $result->recordsProcessed);
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => FirmsHotspotSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_SUCCESS,
            'records_processed' => 0,
        ]);
    }

    public function test_firms_sync_handles_failure_and_retains_existing_data(): void
    {
        Config::set('services.firms.map_key', 'test_secret_map_key_123');

        $prov = Province::create(['name' => 'Kalteng', 'slug' => 'kalteng']);
        $existing = Hotspot::create([
            'source' => 'nasa_firms',
            'province_id' => $prov->id,
            'latitude' => -1.5,
            'longitude' => 113.0,
            'confidence' => 80,
            'detected_at' => now()->subDay(),
        ]);

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response('Server Error 500', 500),
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isFailed());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => FirmsHotspotSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_FAILED,
        ]);

        // Pastikan data valid sebelumnya TIDAK terhapus saat terjadi kegagalan sinkronisasi
        $this->assertDatabaseHas('hotspots', ['id' => $existing->id]);
    }

    public function test_firms_sync_handles_timeout_properly(): void
    {
        Config::set('services.firms.map_key', 'test_secret_map_key_123');

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => function () {
                throw new ConnectionException('cURL error 28: Operation timed out');
            },
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isTimeout());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => FirmsHotspotSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_TIMEOUT,
        ]);
    }

    public function test_firms_sync_does_not_leak_map_key_in_logs_or_errors(): void
    {
        $secretKey = 'super_secret_firms_map_key_999';
        Config::set('services.firms.map_key', $secretKey);

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response("Invalid MAP_KEY: {$secretKey}", 403),
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync();

        $this->assertFalse(str_contains((string) $result->errorMessage, $secretKey));
        $this->assertDatabaseMissing('sync_logs', [
            'error_message' => $secretKey,
        ]);
    }

    public function test_firms_sync_classifies_ssl_error_as_failed_and_redacts_map_key(): void
    {
        $secretKey = 'super_secret_firms_ssl_key_777';
        Config::set('services.firms.map_key', $secretKey);

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => function () use ($secretKey) {
                throw new ConnectionException(
                    "cURL error 60: SSL certificate problem: unable to get local issuer certificate for https://firms.modaps.eosdis.nasa.gov/api/area/csv/{$secretKey}/VIIRS_SNPP_NRT/94.0,-11.5,142.0,7.0/1"
                );
            },
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isFailed());
        $this->assertFalse($result->isTimeout());
        $this->assertStringContainsString('SSL/TLS', (string) $result->errorMessage);
        $this->assertFalse(str_contains((string) $result->errorMessage, $secretKey));
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => FirmsHotspotSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_FAILED,
        ]);
    }

    public function test_bmkg_sync_returns_not_configured_when_url_missing(): void
    {
        Config::set('services.bmkg.karhutla_url', null);

        /** @var BmkgKarhutlaSyncService $service */
        $service = app(BmkgKarhutlaSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isNotConfigured());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => BmkgKarhutlaSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_NOT_CONFIGURED,
        ]);
    }

    public function test_bmkg_sync_success_stores_announcements_and_prevents_duplicates(): void
    {
        Config::set('services.bmkg.karhutla_url', 'https://data.bmkg.go.id/karhutla/feed.json');

        Province::create(['name' => 'Kalimantan Barat', 'slug' => 'kalimantan-barat']);

        $payload = [
            'data' => [
                [
                    'title' => 'Peringatan Dini Cuaca Panas Ekstrem Kalbar',
                    'summary' => 'Suhu udara maksimum berpotensi memicu kerentanan karhutla tinggi.',
                    'body' => 'Diharapkan posko siaga meningkatkan pemantauan patroli darat.',
                    'level' => 'siaga',
                    'wilayah' => 'Kalimantan Barat',
                    'published_at' => '2026-11-04 08:00:00',
                ],
            ],
        ];

        Http::fake([
            'data.bmkg.go.id/*' => Http::response($payload, 200),
        ]);

        /** @var BmkgKarhutlaSyncService $service */
        $service = app(BmkgKarhutlaSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(1, $result->recordsProcessed);
        $this->assertEquals(1, $result->recordsAdded);

        $this->assertDatabaseHas('announcements', [
            'title' => 'Peringatan Dini Cuaca Panas Ekstrem Kalbar',
            'source_name' => 'BMKG',
        ]);

        // Sinkronisasi ulang: cegah duplikasi
        $result2 = $service->sync();
        $this->assertTrue($result2->isSuccess());
        $this->assertEquals(0, $result2->recordsAdded);
        $this->assertEquals(1, $result2->recordsUpdated);
    }
    public function test_bmkg_sync_handles_empty_data(): void
    {
        Config::set('services.bmkg.karhutla_url', 'https://data.bmkg.go.id/karhutla/feed.json');

        Http::fake([
            'data.bmkg.go.id/*' => Http::response(['data' => []], 200),
        ]);

        /** @var BmkgKarhutlaSyncService $service */
        $service = app(BmkgKarhutlaSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(0, $result->recordsProcessed);
    }

    public function test_bmkg_sync_handles_failure_and_timeout(): void
    {
        Config::set('services.bmkg.karhutla_url', 'https://data.bmkg.go.id/karhutla/feed.json');

        Http::fake([
            'data.bmkg.go.id/*' => function () {
                throw new ConnectionException('Connection timed out');
            },
        ]);

        /** @var BmkgKarhutlaSyncService $service */
        $service = app(BmkgKarhutlaSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isTimeout());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => BmkgKarhutlaSyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_TIMEOUT,
        ]);
    }

    public function test_air_quality_sync_returns_not_configured_when_key_missing(): void
    {
        Config::set('services.ispu.token', null);
        Config::set('services.openaq.key', null);

        /** @var AirQualitySyncService $service */
        $service = app(AirQualitySyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isNotConfigured());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => AirQualitySyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_NOT_CONFIGURED,
        ]);
    }

    public function test_air_quality_sync_from_ispu_converts_local_timezone_and_stores_critical_pollutant(): void
    {
        Config::set('services.ispu.token', 'ispu_test_token_123');
        Config::set('services.openaq.key', null);

        Province::create(['name' => 'Kalimantan Timur', 'slug' => 'kalimantan-timur']);

        Http::fake([
            'ispu.kemenlh.go.id/*' => Http::response([
                'rows' => [
                    [
                        'id_stasiun' => 'BALIKPAPANBB',
                        'nama' => 'Balikpapan Baru',
                        'provinsi' => 'Kalimantan Timur',
                        'lat' => -1.24,
                        'lon' => 116.86,
                        'val' => 76,
                        'a_pm25' => 6.25,
                        'cat' => 'SEDANG',
                        'param' => 'O3',
                        'waktu' => '2026-11-29 11:00:00',
                    ],
                ],
            ], 200),
        ]);

        /** @var AirQualitySyncService $service */
        $service = app(AirQualitySyncService::class);
        $result = $service->sync('manual');

        $this->assertTrue($result->isSuccess());
        $reading = AirQualityReading::query()->firstOrFail();

        // 11:00 WITA (Kalimantan Timur, UTC+8) harus tersimpan sebagai 03:00 UTC.
        $this->assertEquals('2026-11-29 03:00:00', $reading->measured_at->format('Y-m-d H:i:s'));
        $this->assertEquals(76, $reading->aqi_value);
        $this->assertEquals('Sedang', $reading->aqi_category);
        $this->assertEquals('O3', $reading->critical_pollutant);
        $this->assertEquals(6.25, (float) $reading->value);
    }

    public function test_air_quality_sync_success_with_active_stations(): void
    {
        Config::set('services.openaq.key', 'openaq_test_api_key_456');

        $prov = Province::create(['name' => 'Kalbar', 'slug' => 'kalbar']);
        $station = AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Pontianak',
            'slug' => 'stasiun-pontianak',
            'source' => 'openaq',
            'external_id' => '101',
            'is_active' => true,
        ]);

        $payload = [
            'results' => [
                [
                    'parameter' => 'pm25',
                    'value' => 38.5,
                    'datetime' => ['utc' => '2026-11-04T07:00:00Z'],
                ],
            ],
        ];

        Http::fake([
            'api.openaq.org/*' => Http::response($payload, 200),
        ]);

        /** @var AirQualitySyncService $service */
        $service = app(AirQualitySyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(1, $result->recordsProcessed);
        $this->assertEquals(1, $result->recordsAdded);

        $this->assertDatabaseHas('air_quality_readings', [
            'air_quality_station_id' => $station->id,
            'value' => 38.5,
            'pollutant' => 'pm25',
        ]);
    }

    public function test_admin_can_trigger_manual_sync_via_web_route(): void
    {
        $admin = $this->createAdmin();

        Config::set('services.firms.map_key', 'test_key');
        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response("latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n", 200),
        ]);

        $response = $this->actingAs($admin)
            ->from(route('admin.integrations.index'))
            ->post(route('admin.integrations.sync', 'nasa_firms'));

        $response->assertRedirect(route('admin.integrations.index'));
        $response->assertSessionHas('success');
    }

    public function test_artisan_sync_command_executes_successfully(): void
    {
        Config::set('services.firms.map_key', 'test_key');
        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response("latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n", 200),
            'data.bmkg.go.id/*' => Http::response(['data' => []], 200),
            'api.openaq.org/*' => Http::response(['results' => []], 200),
        ]);

        $this->artisan('fireaware:sync firms')
            ->assertExitCode(0);
    }
    public function test_air_quality_sync_handles_failure_and_timeout(): void
    {
        Config::set('services.openaq.key', 'test_key');

        $prov = Province::create(['name' => 'Kalteng', 'slug' => 'kalteng']);
        AirQualityStation::create([
            'province_id' => $prov->id,
            'name' => 'Stasiun Palangka Raya',
            'slug' => 'stasiun-palangka-raya',
            'source' => 'openaq',
            'external_id' => '102',
            'is_active' => true,
        ]);

        Http::fake([
            'api.openaq.org/*' => function () {
                throw new ConnectionException('Timeout connecting to OpenAQ');
            },
        ]);

        /** @var AirQualitySyncService $service */
        $service = app(AirQualitySyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isTimeout());
        $this->assertDatabaseHas('sync_logs', [
            'source_key' => AirQualitySyncService::SOURCE_KEY,
            'status' => SyncLog::STATUS_TIMEOUT,
        ]);
    }

    public function test_api_keys_are_never_exposed_in_integrations_view(): void
    {
        $admin = $this->createAdmin();

        $secretFirmsKey = 'super_secret_firms_key_abc123';
        $secretOpenAqKey = 'super_secret_openaq_key_xyz789';

        Config::set('services.firms.map_key', $secretFirmsKey);
        Config::set('services.openaq.key', $secretOpenAqKey);

        $response = $this->actingAs($admin)->get(route('admin.integrations.index'));

        $response->assertStatus(200);
        $response->assertDontSee($secretFirmsKey);
        $response->assertDontSee($secretOpenAqKey);
    }

    public function test_bmkg_sync_handles_single_item_xml_and_avoids_short_code_false_match(): void
    {
        Config::set('services.bmkg.karhutla_url', 'https://data.bmkg.go.id/karhutla/feed.xml');

        $kalteng = Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KT']);
        $kalbar = Province::create(['name' => 'Kalimantan Barat', 'slug' => 'kalimantan-barat', 'code' => 'KALBAR']);

        $xml = <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<data>
    <item>
        <title>Peringatan Cuaca Kering Berikut Informasi Titik Panas</title>
        <summary>Kondisi kering terpantau di wilayah Kalimantan Barat.</summary>
        <level>waspada</level>
        <wilayah>Kalimantan Barat</wilayah>
        <published_at>2026-11-30 09:00:00</published_at>
    </item>
</data>
XML;

        Http::fake([
            'data.bmkg.go.id/*' => Http::response($xml, 200, ['Content-Type' => 'application/xml']),
        ]);

        /** @var BmkgKarhutlaSyncService $service */
        $service = app(BmkgKarhutlaSyncService::class);
        $result = $service->sync();

        $this->assertTrue($result->isSuccess());
        $this->assertEquals(1, $result->recordsAdded);
        $this->assertDatabaseHas('announcements', [
            'title' => 'Peringatan Cuaca Kering Berikut Informasi Titik Panas',
            'province_id' => $kalbar->id,
        ]);
        $this->assertDatabaseMissing('announcements', [
            'province_id' => $kalteng->id,
        ]);
    }

    public function test_firms_sync_dispatches_notification_alert_when_threshold_exceeded(): void
    {
        Config::set('services.firms.map_key', 'test_secret_map_key_123');
        \App\Models\NotificationSetting::current()->update([
            'is_enabled' => true,
            'browser_enabled' => true,
            'notify_hotspots' => true,
            'hotspot_min_confidence' => 80,
            'hotspot_min_frp' => 30.0,
        ]);

        $kalbar = Province::create([
            'name' => 'Kalimantan Barat',
            'slug' => 'kalimantan-barat',
            'code' => 'KALBAR',
            'center_lat' => 0.123,
            'center_lng' => 110.750,
        ]);

        $csvContent = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight\n" .
            "-0.0500,109.3000,345.5,0.4,0.4,2026-11-30,0630,N,VIIRS,high,2.0NRT,298.4,62.5,D\n";

        Http::fake([
            'firms.modaps.eosdis.nasa.gov/*' => Http::response($csvContent, 200),
        ]);

        /** @var FirmsHotspotSyncService $service */
        $service = app(FirmsHotspotSyncService::class);
        $result = $service->sync('manual');

        $this->assertTrue($result->isSuccess());
        $this->assertDatabaseHas('notification_logs', [
            'channel' => \App\Models\NotificationLog::CHANNEL_BROWSER,
            'category' => 'hotspot',
            'province_id' => $kalbar->id,
            'status' => \App\Models\NotificationLog::STATUS_SENT,
        ]);
    }

    public function test_air_quality_normalize_category_returns_null_when_empty(): void
    {
        $this->assertNull(\App\Services\AirQuality\AirQualityCategory::normalizeCategory(null));
        $this->assertNull(\App\Services\AirQuality\AirQualityCategory::normalizeCategory('   '));
        $this->assertEquals('Tidak Sehat', \App\Services\AirQuality\AirQualityCategory::normalizeCategory('TIDAK SEHAT'));
    }

    public function test_sync_all_returns_warning_flash_when_all_sources_are_not_configured(): void
    {
        $admin = $this->createAdmin();

        Config::set('services.firms.map_key', null);
        Config::set('services.bmkg.karhutla_url', null);
        Config::set('services.ispu.token', null);
        Config::set('services.openaq.key', null);

        $response = $this->actingAs($admin)->post(route('admin.integrations.sync', 'all'));

        $response->assertRedirect(route('admin.integrations.index'))
            ->assertSessionHas('warning');
    }

    public function test_air_quality_status_summary_surfaces_api_failure_even_when_zero_stations(): void
    {
        Config::set('services.openaq.key', 'test-openaq-key');

        SyncLog::create([
            'source_key' => 'air_quality',
            'source_name' => 'Pemantauan Kualitas Udara',
            'status' => SyncLog::STATUS_FAILED,
            'trigger' => 'manual',
            'started_at' => now()->subSeconds(3),
            'completed_at' => now(),
            'error_message' => 'HTTP 502 Bad Gateway',
        ]);

        /** @var AirQualitySyncService $service */
        $service = app(AirQualitySyncService::class);
        $summary = $service->getStatusSummary();

        $this->assertNotEmpty($summary['errors']);
        $this->assertSame('HTTP 502 Bad Gateway', $summary['errors'][0]);
    }

}
