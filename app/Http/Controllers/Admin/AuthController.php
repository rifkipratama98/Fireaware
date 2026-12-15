<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class AuthController extends Controller
{
    public function showLoginForm(): Response|RedirectResponse|SymfonyResponse
    {
        if (Auth::check()) {
            return Inertia::location(route('admin.dashboard'));
        }

        return Inertia::render('Admin/Auth/Login', [
            'title'  => 'Masuk sebagai Admin',
            'status' => session('status'),
            'fields' => ['Email', 'Password'],
            'demoAccounts' => $this->resolveLocalDemoAccounts(),
        ]);
    }

    /**
     * Sediakan preset akun demo hanya di environment lokal ketika akun demo benar-benar ada di DB.
     * Di production, selalu mengembalikan array kosong agar kredensial tidak pernah terekspos.
     *
     * @return array<int, array<string, string>>
     */
    private function resolveLocalDemoAccounts(): array
    {
        if (! app()->isLocal() || ! config('services.demo_login.enabled', false)) {
            return [];
        }

        $presets = [];

        $superEmail = (string) config('services.demo_login.super_admin.email');
        $superPassword = (string) config('services.demo_login.super_admin.password');
        if ($superEmail !== '' && $superPassword !== '' && User::query()->where('email', $superEmail)->exists()) {
            $presets[] = [
                'key' => 'super_admin',
                'label' => 'Super Admin',
                'scope' => 'Seluruh Indonesia',
                'email' => $superEmail,
                'password' => $superPassword,
            ];
        }

        $regionalEmail = (string) config('services.demo_login.regional_admin.email');
        $regionalPassword = (string) config('services.demo_login.regional_admin.password');
        $regionalUser = $regionalEmail !== '' && $regionalPassword !== ''
            ? User::query()->with('province:id,name')->where('email', $regionalEmail)->first()
            : null;

        if ($regionalUser && $regionalUser->isRegionalAdmin()) {
            $presets[] = [
                'key' => 'regional_admin',
                'label' => 'Admin Wilayah',
                'scope' => $regionalUser->province?->name ?? 'Provinsi',
                'email' => $regionalEmail,
                'password' => $regionalPassword,
            ];
        }

        return $presets;
    }

    public function login(Request $request): RedirectResponse|SymfonyResponse
    {
        $this->ensureNotRateLimited($request);

        $credentials = $request->validate([
            'email'    => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            RateLimiter::hit($this->throttleKey($request), 60);

            throw ValidationException::withMessages([
                'email' => 'Email atau password tidak sesuai.',
            ]);
        }

        if (! $request->user()?->isAdmin()) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            RateLimiter::hit($this->throttleKey($request), 60);

            throw ValidationException::withMessages([
                'email' => 'Akun ini tidak memiliki hak akses administrator.',
            ]);
        }

        RateLimiter::clear($this->throttleKey($request));

        $request->session()->regenerate();

        return Inertia::location(redirect()->intended(route('admin.dashboard')));
    }

    public function logout(Request $request): RedirectResponse|SymfonyResponse
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Inertia::location(redirect()->route('admin.login'));
    }

    private function throttleKey(Request $request): string
    {
        return Str::transliterate(Str::lower($request->string('email')).'|'.$request->ip());
    }

    private function ensureNotRateLimited(Request $request): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey($request), 5)) {
            return;
        }

        $seconds = RateLimiter::availableIn($this->throttleKey($request));

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }
}
