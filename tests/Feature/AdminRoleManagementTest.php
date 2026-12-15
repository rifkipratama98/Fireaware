<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Hotspot;
use App\Models\Province;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminRoleManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_regional_admin_without_province_is_rejected_by_middleware(): void
    {
        $invalidRegional = User::factory()->create([
            'role' => User::ROLE_REGIONAL_ADMIN,
            'province_id' => null,
        ]);

        $response = $this->actingAs($invalidRegional)->get(route('admin.dashboard'));

        $response->assertForbidden();
        $this->assertGuest();
    }

    public function test_super_admin_can_crud_admin_accounts_with_province_assignment(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        $riau = Province::create(['name' => 'Riau', 'slug' => 'riau', 'code' => 'RIAU']);
        $jambi = Province::create(['name' => 'Jambi', 'slug' => 'jambi', 'code' => 'JAMBI']);

        $this->actingAs($superAdmin)
            ->get(route('admin.users.index'))
            ->assertOk()
            ->assertSee('Kelola Akun Pengelola Admin');

        // Validasi regional_admin wajib memiliki province_id
        $this->actingAs($superAdmin)
            ->post(route('admin.users.store'), [
                'name' => 'Operator Tanpa Provinsi',
                'email' => 'noprov@fireaware.id',
                'role' => User::ROLE_REGIONAL_ADMIN,
                'password' => 'password123',
                'password_confirmation' => 'password123',
            ])
            ->assertSessionHasErrors('province_id');

        // Buat admin wilayah Riau
        $this->actingAs($superAdmin)
            ->post(route('admin.users.store'), [
                'name' => 'Operator Riau',
                'email' => 'riau@fireaware.id',
                'role' => User::ROLE_REGIONAL_ADMIN,
                'province_id' => $riau->id,
                'password' => 'password123',
                'password_confirmation' => 'password123',
            ])
            ->assertRedirect(route('admin.users.index'));

        $created = User::where('email', 'riau@fireaware.id')->firstOrFail();
        $this->assertTrue($created->isRegionalAdmin());
        $this->assertSame($riau->id, $created->province_id);

        // Perbarui ke provinsi Jambi tanpa mengganti password
        $this->actingAs($superAdmin)
            ->put(route('admin.users.update', $created), [
                'name' => 'Operator Jambi',
                'email' => 'riau@fireaware.id',
                'role' => User::ROLE_REGIONAL_ADMIN,
                'province_id' => $jambi->id,
            ])
            ->assertRedirect(route('admin.users.index'));

        $created->refresh();
        $this->assertSame('Operator Jambi', $created->name);
        $this->assertSame($jambi->id, $created->province_id);

        // Hapus akun
        $this->actingAs($superAdmin)
            ->delete(route('admin.users.destroy', $created))
            ->assertRedirect(route('admin.users.index'));

        $this->assertDatabaseMissing('users', ['id' => $created->id]);
    }

    public function test_super_admin_cannot_delete_or_demote_self(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        $riau = Province::create(['name' => 'Riau', 'slug' => 'riau', 'code' => 'RIAU']);

        $this->actingAs($superAdmin)
            ->put(route('admin.users.update', $superAdmin), [
                'name' => $superAdmin->name,
                'email' => $superAdmin->email,
                'role' => User::ROLE_REGIONAL_ADMIN,
                'province_id' => $riau->id,
            ])
            ->assertSessionHas('error');

        $superAdmin->refresh();
        $this->assertTrue($superAdmin->isSuperAdmin());

        $this->actingAs($superAdmin)
            ->delete(route('admin.users.destroy', $superAdmin))
            ->assertSessionHas('error');

        $this->assertDatabaseHas('users', ['id' => $superAdmin->id]);
    }

    public function test_regional_admin_cannot_access_super_admin_routes(): void
    {
        $prov = Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KALTENG']);
        $regionalAdmin = User::factory()->regionalAdmin($prov)->create();

        $this->actingAs($regionalAdmin)->get(route('admin.guides.index'))->assertForbidden();
        $this->actingAs($regionalAdmin)->get(route('admin.education.index'))->assertForbidden();
        $this->actingAs($regionalAdmin)->get(route('admin.integrations.index'))->assertForbidden();
        $this->actingAs($regionalAdmin)->post(route('admin.integrations.sync', 'nasa_firms'))->assertForbidden();
        $this->actingAs($regionalAdmin)->get(route('admin.notifications.index'))->assertForbidden();
        $this->actingAs($regionalAdmin)->put(route('admin.notifications.update'), [])->assertForbidden();
        $this->actingAs($regionalAdmin)->get(route('admin.users.index'))->assertForbidden();
        $this->actingAs($regionalAdmin)->post(route('admin.users.store'), [])->assertForbidden();
        $this->actingAs($regionalAdmin)->post(route('admin.regions.store'), ['name' => 'Baru'])->assertForbidden();
    }

    public function test_regional_admin_dashboard_scopes_metrics_and_hides_global_navigation(): void
    {
        $kalteng = Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KALTENG']);
        $riau = Province::create(['name' => 'Riau', 'slug' => 'riau', 'code' => 'RIAU']);
        $regionalAdmin = User::factory()->regionalAdmin($kalteng)->create(['name' => 'Admin Kalteng']);

        Hotspot::create([
            'province_id' => $kalteng->id,
            'latitude' => -1.5,
            'longitude' => 113.0,
            'confidence' => 90,
            'detected_at' => now()->subHour(),
            'source' => 'nasa_firms',
        ]);
        Hotspot::create([
            'province_id' => $riau->id,
            'latitude' => 0.5,
            'longitude' => 101.4,
            'confidence' => 90,
            'detected_at' => now()->subHour(),
            'source' => 'nasa_firms',
        ]);

        Announcement::create([
            'title' => 'Siaran Nasional BMKG Pusat',
            'slug' => 'siaran-nasional-bmkg',
            'summary' => 'Ringkasan peringatan nasional.',
            'body' => 'Peringatan cuaca panas lintas pulau Indonesia.',
            'level' => 2,
            'province_id' => null,
            'source_name' => 'BMKG Pusat',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now(),
        ]);

        $response = $this->actingAs($regionalAdmin)->get(route('admin.dashboard'));

        $response->assertOk();
        $response->assertSee('Admin Kalteng');
        $response->assertSee('Wilayah: Kalimantan Tengah');
        $response->assertSee('Siaran Nasional Pusat');
        $response->assertSee('Siaran Nasional BMKG Pusat');
        $response->assertDontSee('Status Integrasi Sumber Data');
        $response->assertDontSee('Kelola Akun Admin');
        $response->assertDontSee(route('admin.guides.index'));
        $response->assertDontSee(route('admin.integrations.index'));
    }

    public function test_regional_admin_announcements_are_scoped_to_own_province(): void
    {
        $kalteng = Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KALTENG']);
        $sumsel = Province::create(['name' => 'Sumatera Selatan', 'slug' => 'sumatera-selatan', 'code' => 'SUMSEL']);
        $regionalAdmin = User::factory()->regionalAdmin($kalteng)->create();

        $ownAnn = Announcement::create([
            'title' => 'Peringatan Karhutla Kalteng',
            'slug' => 'peringatan-kalteng',
            'summary' => 'Ringkasan Kalteng',
            'body' => 'Isi warta resmi wilayah Kalimantan Tengah.',
            'level' => 2,
            'province_id' => $kalteng->id,
            'source_name' => 'BPBD Kalteng',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now(),
        ]);

        $otherAnn = Announcement::create([
            'title' => 'Peringatan Karhutla Sumsel',
            'slug' => 'peringatan-sumsel',
            'summary' => 'Ringkasan Sumsel',
            'body' => 'Isi warta resmi wilayah Sumatera Selatan.',
            'level' => 2,
            'province_id' => $sumsel->id,
            'source_name' => 'BPBD Sumsel',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now(),
        ]);

        $nationalAnn = Announcement::create([
            'title' => 'Peringatan Nasional Indonesia',
            'slug' => 'peringatan-nasional',
            'summary' => 'Ringkasan Nasional',
            'body' => 'Isi warta resmi nasional Indonesia.',
            'level' => 1,
            'province_id' => null,
            'source_name' => 'BMKG Pusat',
            'status' => Announcement::STATUS_PUBLISHED,
            'is_active' => true,
            'published_at' => now(),
        ]);

        // Index hanya menampilkan pengumuman provinsinya
        $indexRes = $this->actingAs($regionalAdmin)->get(route('admin.announcements.index'));
        $indexRes->assertOk()
            ->assertSee('Peringatan Karhutla Kalteng')
            ->assertDontSee('Peringatan Karhutla Sumsel')
            ->assertDontSee('Peringatan Nasional Indonesia');

        // Store mengunci province_id meskipun form dimanipulasi ke sumsel / null
        $this->actingAs($regionalAdmin)->post(route('admin.announcements.store'), [
            'title' => 'Rilis Uji Manipulasi Wilayah',
            'summary' => 'Ringkasan rilis uji.',
            'body' => 'Isi pengumuman minimal lima belas karakter.',
            'level' => 1,
            'province_id' => $sumsel->id,
            'source_name' => 'BPBD Kalteng',
            'status' => Announcement::STATUS_DRAFT,
        ])->assertRedirect(route('admin.announcements.index'));

        $stored = Announcement::where('title', 'Rilis Uji Manipulasi Wilayah')->firstOrFail();
        $this->assertSame($kalteng->id, $stored->province_id);

        // Boleh kelola milik sendiri
        $this->actingAs($regionalAdmin)->get(route('admin.announcements.show', $ownAnn))->assertOk();
        $this->actingAs($regionalAdmin)->get(route('admin.announcements.edit', $ownAnn))->assertOk();

        // Ditolak 403 untuk provinsi lain dan pengumuman nasional
        $this->actingAs($regionalAdmin)->get(route('admin.announcements.show', $otherAnn))->assertForbidden();
        $this->actingAs($regionalAdmin)->get(route('admin.announcements.edit', $otherAnn))->assertForbidden();
        $this->actingAs($regionalAdmin)->put(route('admin.announcements.update', $otherAnn), [
            'title' => 'Coba Edit Sumsel',
            'body' => 'Isi teks pengumuman percobaan.',
            'level' => 1,
            'source_name' => 'BPBD',
            'status' => Announcement::STATUS_DRAFT,
        ])->assertForbidden();
        $this->actingAs($regionalAdmin)->delete(route('admin.announcements.destroy', $otherAnn))->assertForbidden();
        $this->actingAs($regionalAdmin)->get(route('admin.announcements.show', $nationalAnn))->assertForbidden();
        $this->actingAs($regionalAdmin)->delete(route('admin.announcements.destroy', $nationalAnn))->assertForbidden();
    }

    public function test_regional_admin_regions_management_is_scoped_to_own_province(): void
    {
        $kalbar = Province::create(['name' => 'Kalimantan Barat', 'slug' => 'kalimantan-barat', 'code' => 'KALBAR']);
        $kaltim = Province::create(['name' => 'Kalimantan Timur', 'slug' => 'kalimantan-timur', 'code' => 'KALTIM']);
        $regionalAdmin = User::factory()->regionalAdmin($kalbar)->create();

        $indexRes = $this->actingAs($regionalAdmin)->get(route('admin.regions.index'));
        $indexRes->assertOk()
            ->assertSee('Kalimantan Barat')
            ->assertDontSee('Kalimantan Timur')
            ->assertDontSee('Tambah Wilayah Baru');

        // Boleh update provinsi sendiri
        $this->actingAs($regionalAdmin)
            ->put(route('admin.regions.update', $kalbar), [
                'name' => 'Kalimantan Barat',
                'code' => 'KALBAR',
                'center_lat' => 0.15,
                'center_lng' => 110.80,
            ])
            ->assertRedirect(route('admin.regions.index'));

        $this->assertDatabaseHas('provinces', [
            'id' => $kalbar->id,
            'center_lat' => 0.15,
        ]);

        // Ditolak 403 jika mencoba update provinsi lain
        $this->actingAs($regionalAdmin)
            ->put(route('admin.regions.update', $kaltim), [
                'name' => 'Kalimantan Timur',
                'code' => 'KALTIM',
                'center_lat' => 0.55,
                'center_lng' => 116.55,
            ])
            ->assertForbidden();

        // Admin wilayah tidak dapat mengubah nama/kode master provinsi meskipun dimanipulasi di payload
        $this->actingAs($regionalAdmin)
            ->put(route('admin.regions.update', $kalbar), [
                'name' => 'Nama Manipulasi',
                'code' => 'HACK',
                'center_lat' => -0.25,
                'center_lng' => 109.45,
            ])
            ->assertRedirect(route('admin.regions.index'));

        $kalbar->refresh();
        $this->assertSame('Kalimantan Barat', $kalbar->name);
        $this->assertSame('KALBAR', $kalbar->code);
        $this->assertSame(-0.25, (float) $kalbar->center_lat);
    }

    public function test_super_admin_user_index_excludes_non_admin_accounts(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        User::factory()->create([
            'name' => 'Pengguna Non Admin',
            'email' => 'warga.nonadmin@fireaware.id',
        ]);

        $response = $this->actingAs($superAdmin)->get(route('admin.users.index'));

        $response->assertOk()
            ->assertDontSee('warga.nonadmin@fireaware.id')
            ->assertDontSee('Pengguna Non Admin');
    }

    public function test_super_admin_cannot_manage_non_admin_user_and_province_change_rotates_token(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        $warga = User::factory()->create([
            'role' => 'user',
            'email' => 'warga.biasa@fireaware.id',
        ]);

        $this->actingAs($superAdmin)
            ->get(route('admin.users.edit', $warga))
            ->assertForbidden();

        $this->actingAs($superAdmin)
            ->put(route('admin.users.update', $warga), [
                'name' => 'Warga Diedit',
                'email' => 'warga.biasa@fireaware.id',
                'role' => User::ROLE_SUPER_ADMIN,
                'province_id' => null,
            ])
            ->assertForbidden();

        $this->actingAs($superAdmin)
            ->delete(route('admin.users.destroy', $warga))
            ->assertForbidden();

        $riau = Province::create(['name' => 'Riau', 'slug' => 'riau', 'code' => 'RIAU']);
        $jambi = Province::create(['name' => 'Jambi', 'slug' => 'jambi', 'code' => 'JAMBI']);
        $regionalAdmin = User::factory()->regionalAdmin($riau)->create([
            'remember_token' => 'initial-remember-token',
        ]);

        $this->actingAs($superAdmin)
            ->put(route('admin.users.update', $regionalAdmin), [
                'name' => $regionalAdmin->name,
                'email' => $regionalAdmin->email,
                'role' => User::ROLE_REGIONAL_ADMIN,
                'province_id' => $jambi->id,
            ])
            ->assertRedirect(route('admin.users.index'));

        $regionalAdmin->refresh();
        $this->assertEquals($jambi->id, $regionalAdmin->province_id);
        $this->assertNotEquals('initial-remember-token', $regionalAdmin->remember_token);
    }

    public function test_region_validation_rejects_out_of_indonesia_or_unpaired_coordinates(): void
    {
        $superAdmin = User::factory()->superAdmin()->create();
        $riau = Province::create([
            'name' => 'Riau',
            'slug' => 'riau',
            'code' => 'RIAU',
            'center_lat' => 0.50,
            'center_lng' => 101.45,
        ]);

        $this->actingAs($superAdmin)
            ->post(route('admin.regions.store'), [
                'name' => 'Wilayah Invalid Lat',
                'code' => 'INV',
                'center_lat' => 45.0,
                'center_lng' => 114.0,
            ])
            ->assertSessionHasErrors('center_lat');

        $this->actingAs($superAdmin)
            ->post(route('admin.regions.store'), [
                'name' => 'Wilayah Unpaired',
                'code' => 'UNP',
                'center_lat' => -1.5,
                'center_lng' => null,
            ])
            ->assertSessionHasErrors('center_lng');

        $this->actingAs($superAdmin)
            ->put(route('admin.regions.update', $riau), [
                'name' => 'Riau',
                'code' => 'RIAU',
                'center_lat' => -1.5,
                'center_lng' => 10.0,
            ])
            ->assertSessionHasErrors('center_lng');
    }
}
