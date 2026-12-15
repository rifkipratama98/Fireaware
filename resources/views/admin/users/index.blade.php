@extends('layouts.admin')

@section('title', 'Kelola Akun Admin - Admin FireAware Indonesia')
@section('page_title', 'Kelola Akun Admin')

@section('content')
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
            <h1 class="h4 mb-1 fw-semibold text-dark">Kelola Akun Pengelola Admin</h1>
            <p class="text-secondary-soft mb-0">
                Pengaturan akun Super Admin (cakupan nasional) dan Admin Wilayah per provinsi Indonesia.
            </p>
        </div>
        <div>
            <a href="{{ route('admin.users.create') }}" class="btn btn-primary d-inline-flex align-items-center gap-2" style="min-height: 44px;">
                <i class="bi bi-person-plus" aria-hidden="true"></i>
                <span>Tambah Akun Admin</span>
            </a>
        </div>
    </div>

    {{-- Ringkasan Statistik Akun --}}
    <div class="row g-3 mb-4">
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-primary" aria-hidden="true">
                        <i class="bi bi-people"></i>
                    </span>
                    <div>
                        <div class="stat-value">{{ $stats['total'] }}</div>
                        <div class="stat-label text-secondary-soft">Total Akun Admin</div>
                    </div>
                </div>
            </div>
        </div>
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-success" aria-hidden="true">
                        <i class="bi bi-shield-check"></i>
                    </span>
                    <div>
                        <div class="stat-value text-success">{{ $stats['super_admin'] }}</div>
                        <div class="stat-label text-secondary-soft">Super Admin (Nasional)</div>
                    </div>
                </div>
            </div>
        </div>
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-warning" aria-hidden="true">
                        <i class="bi bi-geo-alt"></i>
                    </span>
                    <div>
                        <div class="stat-value text-dark">{{ $stats['regional_admin'] }}</div>
                        <div class="stat-label text-secondary-soft">Admin Wilayah (Provinsi)</div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    {{-- Filter Toolbar --}}
    <div class="panel p-3 mb-4">
        <search>
            <form method="GET" action="{{ route('admin.users.index') }}" class="row g-2 align-items-end" aria-label="Filter daftar akun admin">
                <div class="col-md-4">
                    <label for="filter_q" class="form-label small fw-semibold mb-1">Cari Nama atau Email</label>
                    <input type="search"
                           id="filter_q"
                           name="q"
                           value="{{ $search }}"
                           class="form-control"
                           style="min-height: 44px;"
                           placeholder="Nama petugas atau email...">
                </div>
                <div class="col-md-3">
                    <label for="filter_role" class="form-label small fw-semibold mb-1">Peran Admin</label>
                    <select id="filter_role" name="peran" class="form-select" style="min-height: 44px;" onchange="this.form.submit()">
                        <option value="">Semua Peran</option>
                        @foreach ($roles as $roleKey => $meta)
                            <option value="{{ $roleKey }}" {{ $roleFilter === $roleKey ? 'selected' : '' }}>
                                {{ $meta['label'] }}
                            </option>
                        @endforeach
                    </select>
                </div>
                <div class="col-md-3">
                    <label for="filter_province" class="form-label small fw-semibold mb-1">Provinsi Wilayah</label>
                    <select id="filter_province" name="provinsi_id" class="form-select" style="min-height: 44px;" onchange="this.form.submit()">
                        <option value="">Semua Provinsi</option>
                        @foreach ($provinces as $prov)
                            <option value="{{ $prov->id }}" {{ (string) $provinceFilter === (string) $prov->id ? 'selected' : '' }}>
                                {{ $prov->name }}
                            </option>
                        @endforeach
                    </select>
                </div>
                <div class="col-md-2 d-flex gap-2">
                    <button type="submit" class="btn btn-primary flex-grow-1" style="min-height: 44px;">Filter</button>
                    @if ($search !== '' || $roleFilter !== '' || $provinceFilter !== '')
                        <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center" style="min-height: 44px; min-width: 44px;" title="Reset Filter" aria-label="Reset filter">
                            <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                        </a>
                    @endif
                </div>
            </form>
        </search>
    </div>

    {{-- Tabel Daftar Akun Admin --}}
    <div class="panel overflow-hidden">
        <div class="p-3 border-bottom border-soft d-flex align-items-center justify-content-between">
            <h2 id="users-table-heading" class="h6 fw-semibold mb-0 text-dark">Daftar Akun Pengelola</h2>
            <span class="small text-secondary-soft">{{ $users->total() }} akun ditemukan</span>
        </div>

        @if ($users->count() > 0)
            <div tabindex="0" role="region" aria-labelledby="users-table-heading" class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                    <thead class="bg-soft">
                        <tr>
                            <th scope="col" class="ps-3 py-3">Nama &amp; Email</th>
                            <th scope="col" class="py-3">Peran</th>
                            <th scope="col" class="py-3">Cakupan Provinsi</th>
                            <th scope="col" class="py-3">Terdaftar</th>
                            <th scope="col" class="pe-3 py-3 text-end" style="min-width: 140px;">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($users as $account)
                            @php
                                $isCurrentUser = (int) $account->id === (int) auth()->id();
                            @endphp
                            <tr>
                                <th scope="row" class="ps-3 fw-normal">
                                    <div class="d-flex align-items-center gap-2">
                                        <span class="fw-semibold text-dark">{{ $account->name }}</span>
                                        @if ($isCurrentUser)
                                            <span class="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25">Akun Anda</span>
                                        @endif
                                    </div>
                                    <div class="small text-secondary-soft">{{ $account->email }}</div>
                                </th>
                                <td>
                                    @if ($account->isSuperAdmin())
                                        <span class="badge badge-status-published d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-shield-check" aria-hidden="true"></i>
                                            <span>Super Admin</span>
                                        </span>
                                    @elseif ($account->isRegionalAdmin())
                                        <span class="badge bg-warning bg-opacity-10 text-dark border border-warning border-opacity-50 d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-geo-alt" aria-hidden="true"></i>
                                            <span>Admin Wilayah</span>
                                        </span>
                                    @else
                                        <span class="badge bg-secondary bg-opacity-10 text-secondary border border-soft px-2 py-1">
                                            {{ $account->roleLabel() }}
                                        </span>
                                    @endif
                                </td>
                                <td>
                                    @if ($account->isSuperAdmin())
                                        <span class="small fw-medium text-dark">Seluruh Indonesia</span>
                                    @elseif ($account->province)
                                        <span class="small fw-semibold text-dark d-inline-flex align-items-center gap-1">
                                            <i class="bi bi-geo-alt-fill text-danger" aria-hidden="true"></i>
                                            <span>{{ $account->province->name }}</span>
                                        </span>
                                    @else
                                        <span class="badge bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25 d-inline-flex align-items-center gap-1">
                                            <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
                                            <span>Belum Ditugaskan (Perlu Provinsi)</span>
                                        </span>
                                    @endif
                                </td>
                                <td class="small text-secondary-soft">
                                    {{ $account->created_at?->translatedFormat('d M Y') ?? '-' }}
                                </td>
                                <td class="pe-3 text-end">
                                    <div class="btn-action-group" role="group" aria-label="Aksi akun {{ $account->name }}">
                                        <a href="{{ route('admin.users.edit', $account) }}"
                                           class="btn-action btn-action-edit"
                                           title="Edit Akun Admin"
                                           aria-label="Edit akun {{ $account->name }}">
                                            <i class="bi bi-pencil" aria-hidden="true"></i>
                                        </a>
                                        @if (! $isCurrentUser)
                                            <button type="button"
                                                    class="btn-action btn-action-delete"
                                                    data-delete-url="{{ route('admin.users.destroy', $account) }}"
                                                    data-delete-title="{{ $account->name }} ({{ $account->email }})"
                                                    data-delete-type="akun admin"
                                                    title="Hapus Akun Admin"
                                                    aria-label="Hapus akun {{ $account->name }}">
                                                <i class="bi bi-trash" aria-hidden="true"></i>
                                            </button>
                                        @endif
                                    </div>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>

            @if ($users->hasPages())
                <div class="p-3 border-top border-soft d-flex justify-content-center">
                    {{ $users->links('pagination::bootstrap-5') }}
                </div>
            @endif
        @else
            <div class="p-5 text-center">
                <i class="bi bi-people mb-2 text-secondary-soft" style="font-size: 2.2rem;" aria-hidden="true"></i>
                <h3 class="h6 fw-semibold mb-1">Tidak ada akun admin yang sesuai</h3>
                <p class="text-secondary-soft small mb-3">
                    Tidak ditemukan akun pengelola dengan kriteria pencarian atau filter saat ini.
                </p>
                <div class="d-flex justify-content-center gap-2">
                    <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary btn-sm">Reset Filter</a>
                    <a href="{{ route('admin.users.create') }}" class="btn btn-primary btn-sm">Tambah Akun Admin</a>
                </div>
            </div>
        @endif
    </div>

    @include('admin.partials.delete-modal')
@endsection
