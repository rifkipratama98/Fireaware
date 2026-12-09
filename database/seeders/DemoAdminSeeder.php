<?php

namespace Database\Seeders;

use App\Models\Province;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Membuat akun demo lokal (Super Admin & Admin Wilayah) untuk presentasi/pengujian cepat.
 * Hanya ditujukan untuk environment lokal (APP_ENV=local).
 */
class DemoAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->isLocal() && ! app()->runningUnitTests()) {
            $this->command?->warn('DemoAdminSeeder dilewati karena aplikasi tidak berjalan di environment local.');

            return;
        }

        $superEmail = (string) config('services.demo_login.super_admin.email');
        $superPassword = (string) config('services.demo_login.super_admin.password');

        User::updateOrCreate(
            ['email' => $superEmail],
            [
                'name' => 'Super Admin Demo',
                'role' => User::ROLE_SUPER_ADMIN,
                'province_id' => null,
                'password' => Hash::make($superPassword),
            ]
        );

        $provinceSlug = (string) config('services.demo_login.regional_admin.province_slug');
        $province = Province::query()->where('slug', $provinceSlug)->first()
            ?? Province::query()->orderBy('id')->first();

        if ($province) {
            $regionalEmail = (string) config('services.demo_login.regional_admin.email');
            $regionalPassword = (string) config('services.demo_login.regional_admin.password');

            User::updateOrCreate(
                ['email' => $regionalEmail],
                [
                    'name' => 'Admin Wilayah Demo (' . $province->name . ')',
                    'role' => User::ROLE_REGIONAL_ADMIN,
                    'province_id' => $province->id,
                    'password' => Hash::make($regionalPassword),
                ]
            );
        }

        $this->command?->info('Akun demo lokal (Super Admin & Admin Wilayah) berhasil disiapkan.');
    }
}
