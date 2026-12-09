<?php

namespace Tests\Feature;

use App\Models\Province;
use App\Models\User;
use Database\Seeders\DemoAdminSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AdminAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login_when_accessing_admin_dashboard(): void
    {
        $response = $this->get(route('admin.dashboard'));

        $response->assertRedirect(route('admin.login'));
        $response->assertSessionHas('status');
    }

    public function test_guest_is_redirected_to_login_when_accessing_any_admin_resource(): void
    {
        $this->get(route('admin.guides.index'))->assertRedirect(route('admin.login'));
        $this->get(route('admin.education.index'))->assertRedirect(route('admin.login'));
        $this->get(route('admin.announcements.index'))->assertRedirect(route('admin.login'));
    }

    public function test_non_admin_user_cannot_access_admin_area(): void
    {
        // Masyarakat tidak memiliki akun; bahkan bila terdapat akun non-admin, ia wajib ditolak.
        $user = User::factory()->superAdmin()->create(['role' => 'publik']);

        $response = $this->actingAs($user)->get(route('admin.dashboard'));

        $response->assertForbidden();
    }

    public function test_admin_can_view_login_page(): void
    {
        $response = $this->get(route('admin.login'));

        $response->assertOk();
        $response->assertSee('Masuk sebagai Admin');
        $response->assertSee('Email');
        $response->assertSee('Password');
    }

    public function test_authenticated_admin_is_redirected_away_from_login_page(): void
    {
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin)->get(route('admin.login'))
            ->assertRedirect(route('admin.dashboard'));
    }

    public function test_admin_can_login_with_valid_credentials(): void
    {
        $admin = User::factory()->superAdmin()->create([
            'email'    => 'admin@fireaware.id',
            'password' => 'super-secret-password',
        ]);

        $response = $this->post(route('admin.login'), [
            'email'    => 'admin@fireaware.id',
            'password' => 'super-secret-password',
        ]);

        $response->assertRedirect(route('admin.dashboard'));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_login_with_invalid_credentials_fails(): void
    {
        User::factory()->superAdmin()->create([
            'email'    => 'admin@fireaware.id',
            'password' => 'super-secret-password',
        ]);

        $response = $this->post(route('admin.login'), [
            'email'    => 'admin@fireaware.id',
            'password' => 'password-salah',
        ]);

        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_login_requires_valid_email_and_password(): void
    {
        $this->post(route('admin.login'), [
            'email'    => 'bukan-email',
            'password' => '',
        ])->assertSessionHasErrors(['email', 'password']);
    }

    public function test_login_is_rate_limited_after_repeated_failures(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->post(route('admin.login'), [
                'email'    => 'admin@fireaware.id',
                'password' => 'salah',
            ]);
        }

        $response = $this->post(route('admin.login'), [
            'email'    => 'admin@fireaware.id',
            'password' => 'salah',
        ]);

        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_admin_can_logout_securely(): void
    {
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin)->post(route('admin.logout'))
            ->assertRedirect(route('admin.login'));

        $this->assertGuest();
    }

    public function test_guest_cannot_logout(): void
    {
        $this->post(route('admin.logout'))->assertRedirect(route('admin.login'));
    }

    public function test_no_public_registration_route_exists(): void
    {
        $this->get('/register')->assertNotFound();
        $this->post('/register')->assertNotFound();
    }

    public function test_demo_login_accounts_are_hidden_outside_local_environment(): void
    {
        Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KALTENG']);
        $this->seed(DemoAdminSeeder::class);

        $response = $this->get(route('admin.login'));

        $response->assertOk();
        $response->assertInertia(
            fn (AssertableInertia $page) => $page
                ->component('Admin/Auth/Login')
                ->has('demoAccounts', 0)
        );
    }

    public function test_local_environment_exposes_seeded_demo_accounts_that_can_log_in(): void
    {
        Province::create(['name' => 'Kalimantan Tengah', 'slug' => 'kalimantan-tengah', 'code' => 'KALTENG']);
        $this->seed(DemoAdminSeeder::class);

        $originalEnv = app()->environment();
        app()->detectEnvironment(fn () => 'local');

        try {
            $response = $this->get(route('admin.login'));
            $response->assertOk();
            $response->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('Admin/Auth/Login')
                    ->has('demoAccounts', 2)
                    ->where('demoAccounts.0.key', 'super_admin')
                    ->where('demoAccounts.1.key', 'regional_admin')
            );
        } finally {
            app()->detectEnvironment(fn () => $originalEnv);
        }

        // Pastikan kredensial demo benar-benar dapat dipakai login untuk kedua peran
        $this->post(route('admin.login'), [
            'email' => config('services.demo_login.super_admin.email'),
            'password' => config('services.demo_login.super_admin.password'),
        ])->assertRedirect(route('admin.dashboard'));
        $this->assertTrue(auth()->user()->isSuperAdmin());
        $this->post(route('admin.logout'));

        $this->post(route('admin.login'), [
            'email' => config('services.demo_login.regional_admin.email'),
            'password' => config('services.demo_login.regional_admin.password'),
        ])->assertRedirect(route('admin.dashboard'));
        $this->assertTrue(auth()->user()->isRegionalAdmin());
    }

    public function test_inertia_login_returns_full_page_location_redirect_to_blade_admin(): void
    {
        $admin = User::factory()->superAdmin()->create([
            'email'    => 'inertia-admin@fireaware.id',
            'password' => 'super-secret-password',
        ]);

        $response = $this->withHeader('X-Inertia', 'true')
            ->post(route('admin.login'), [
                'email'    => 'inertia-admin@fireaware.id',
                'password' => 'super-secret-password',
            ]);

        $response->assertStatus(409);
        $response->assertHeader('X-Inertia-Location', route('admin.dashboard'));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_default_factory_user_is_non_admin_and_rejected_from_admin_login_and_area(): void
    {
        $defaultUser = User::factory()->create([
            'email'    => 'warga@fireaware.id',
            'password' => 'secret-password',
        ]);

        $this->assertSame(User::ROLE_USER, $defaultUser->role);
        $this->assertFalse($defaultUser->isAdmin());

        $this->post(route('admin.login'), [
            'email'    => 'warga@fireaware.id',
            'password' => 'secret-password',
        ])->assertSessionHasErrors('email');
        $this->assertGuest();

        $this->actingAs($defaultUser)
            ->get(route('admin.dashboard'))
            ->assertForbidden();
        $this->assertGuest();
    }

    public function test_authenticated_admin_inertia_request_to_login_returns_location_redirect(): void
    {
        $admin = User::factory()->superAdmin()->create();
        $inertiaVersion = $this->get(route('home'))->viewData('page')['version'] ?? '';

        $response = $this->actingAs($admin)
            ->withHeaders([
                'X-Inertia' => 'true',
                'X-Inertia-Version' => $inertiaVersion,
            ])
            ->get(route('admin.login'));

        $response->assertStatus(409);
        $response->assertHeader('X-Inertia-Location', route('admin.dashboard'));
    }
}
