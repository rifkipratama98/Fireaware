<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminUserRequest;
use App\Models\Province;
use App\Models\User;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): View
    {
        $roleFilter = trim((string) $request->query('peran', ''));
        $provinceFilter = trim((string) $request->query('provinsi_id', ''));
        $search = trim((string) $request->query('q', ''));

        $query = User::query()
            ->with('province')
            ->whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_REGIONAL_ADMIN, User::ROLE_LEGACY_ADMIN]);

        if ($roleFilter === User::ROLE_SUPER_ADMIN) {
            $query->whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_LEGACY_ADMIN]);
        } elseif ($roleFilter === User::ROLE_REGIONAL_ADMIN) {
            $query->where('role', User::ROLE_REGIONAL_ADMIN);
        }

        if ($provinceFilter !== '') {
            $query->where('province_id', (int) $provinceFilter);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $query->orderByRaw("CASE WHEN role IN ('super_admin', 'admin') THEN 0 ELSE 1 END")
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString();

        $provinces = Province::query()->orderBy('name')->get();

        $stats = [
            'total' => User::whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_REGIONAL_ADMIN, User::ROLE_LEGACY_ADMIN])->count(),
            'super_admin' => User::whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_LEGACY_ADMIN])->count(),
            'regional_admin' => User::where('role', User::ROLE_REGIONAL_ADMIN)->count(),
        ];

        return view('admin.users.index', [
            'users' => $users,
            'provinces' => $provinces,
            'roles' => User::ROLES,
            'stats' => $stats,
            'roleFilter' => $roleFilter,
            'provinceFilter' => $provinceFilter,
            'search' => $search,
        ]);
    }

    public function create(): View
    {
        $user = new User([
            'role' => User::ROLE_REGIONAL_ADMIN,
        ]);

        return view('admin.users.create', [
            'targetUser' => $user,
            'provinces' => Province::query()->orderBy('name')->get(),
            'roles' => User::ROLES,
            'isEdit' => false,
        ]);
    }

    public function store(AdminUserRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $isSuper = $validated['role'] === User::ROLE_SUPER_ADMIN;

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'role' => $validated['role'],
            'province_id' => $isSuper ? null : (int) $validated['province_id'],
            'password' => $validated['password'],
        ]);

        return redirect()->route('admin.users.index')
            ->with('success', 'Akun admin "' . e($user->name) . '" berhasil ditambahkan.');
    }

    public function edit(User $user): View
    {
        return view('admin.users.edit', [
            'targetUser' => $user,
            'provinces' => Province::query()->orderBy('name')->get(),
            'roles' => User::ROLES,
            'isEdit' => true,
        ]);
    }

    public function update(AdminUserRequest $request, User $user): RedirectResponse
    {
        $validated = $request->validated();
        $isSelf = (int) $user->id === (int) auth()->id();

        if ($isSelf && $validated['role'] !== User::ROLE_SUPER_ADMIN) {
            return back()->withInput()->with('error', 'Anda tidak dapat menurunkan peran akun Super Admin Anda sendiri.');
        }

        if ($user->isSuperAdmin() && $validated['role'] !== User::ROLE_SUPER_ADMIN && $this->superAdminCount() <= 1) {
            return back()->withInput()->with('error', 'Minimal harus terdapat satu akun Super Admin aktif di sistem.');
        }

        $isSuper = $validated['role'] === User::ROLE_SUPER_ADMIN;
        $payload = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'role' => $validated['role'],
            'province_id' => $isSuper ? null : (int) $validated['province_id'],
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = $validated['password'];
        }

        $user->update($payload);

        return redirect()->route('admin.users.index')
            ->with('success', 'Data akun admin "' . e($user->name) . '" berhasil diperbarui.');
    }

    public function destroy(User $user): RedirectResponse
    {
        if ((int) $user->id === (int) auth()->id()) {
            return back()->with('error', 'Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif.');
        }

        if ($user->isSuperAdmin() && $this->superAdminCount() <= 1) {
            return back()->with('error', 'Minimal harus terdapat satu akun Super Admin aktif di sistem.');
        }

        $name = $user->name;
        $user->delete();

        return redirect()->route('admin.users.index')
            ->with('success', 'Akun admin "' . e($name) . '" berhasil dihapus.');
    }

    private function superAdminCount(): int
    {
        return User::whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_LEGACY_ADMIN])->count();
    }
}
