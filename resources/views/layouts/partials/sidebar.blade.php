@php
    $sidebarUser = auth()->user();
    $isSuperAdminSidebar = $sidebarUser?->isSuperAdmin() ?? false;
    $sidebarProvince = $sidebarUser?->province;
@endphp

<div class="d-flex flex-column h-100">

    {{-- Header Sidebar & Branding --}}
    <div class="sidebar-brand-header px-3 pt-3 pb-2 border-bottom border-white border-opacity-10 d-flex align-items-center justify-content-between">
        <a class="brand sidebar-brand text-decoration-none d-flex align-items-center gap-2" href="{{ route('admin.dashboard') }}">
            <span class="brand-mark bg-primary text-white d-inline-flex align-items-center justify-content-center rounded-3 p-2 shadow-sm" aria-hidden="true" style="width: 2.5rem; height: 2.5rem;">
                <i class="bi bi-tree-fill fs-5"></i>
            </span>
            <span class="brand-text d-flex flex-column lh-1">
                <span id="adminSidebarLabel" class="brand-name text-white fw-bold fs-6">FireAware</span>
                <span class="brand-sub small">
                    {{ $isSuperAdminSidebar ? 'Command Center' : 'Posko Wilayah' }}
                </span>
            </span>
        </a>
        <button type="button"
                class="btn-close btn-close-white d-lg-none"
                style="min-width: 44px; min-height: 44px;"
                data-bs-dismiss="offcanvas"
                data-bs-target="#adminSidebar"
                aria-label="Tutup menu navigasi"></button>
    </div>

    {{-- Kartu Identitas Peran & Cakupan --}}
    <div class="admin-role-card {{ $isSuperAdminSidebar ? '' : 'is-regional' }}">
        <div class="admin-role-chip">
            <i class="bi {{ $isSuperAdminSidebar ? 'bi-globe-asia-australia' : 'bi-geo-alt-fill text-warning' }}"
               @if ($isSuperAdminSidebar) style="color: #A3D9B1;" @endif
               aria-hidden="true"></i>
            <span>{{ $isSuperAdminSidebar ? 'Super Admin • Nasional' : 'Admin Wilayah • ' . ($sidebarProvince?->code ?? 'PROV') }}</span>
        </div>
        <div class="admin-role-scope text-truncate">
            {{ $isSuperAdminSidebar ? 'Seluruh Provinsi Indonesia' : ($sidebarProvince?->name ?? 'Provinsi Tugas') }}
        </div>
    </div>

    {{-- Menu Navigasi Sidebar --}}
    <nav class="flex-grow-1 px-3 py-2" style="overflow-y:auto" aria-label="Menu navigasi admin">
        @if ($isSuperAdminSidebar)
            <div class="sidebar-section-title">Monitoring Utama</div>
            <div class="nav flex-column mb-3">
                <a class="nav-link {{ request()->routeIs('admin.dashboard') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.dashboard')) aria-current="page" @endif
                   href="{{ route('admin.dashboard') }}">
                    <i class="bi bi-speedometer2" aria-hidden="true"></i>
                    <span>Dashboard</span>
                </a>
            </div>

            <div class="sidebar-section-title">Publikasi Konten</div>
            <div class="nav flex-column mb-3">
                <a class="nav-link {{ request()->routeIs('admin.guides.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.guides.*')) aria-current="page" @endif
                   href="{{ route('admin.guides.index') }}">
                    <i class="bi bi-shield-check" aria-hidden="true"></i>
                    <span>Panduan Keselamatan</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.education.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.education.*')) aria-current="page" @endif
                   href="{{ route('admin.education.index') }}">
                    <i class="bi bi-mortarboard" aria-hidden="true"></i>
                    <span>Artikel Edukasi</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.announcements.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.announcements.*')) aria-current="page" @endif
                   href="{{ route('admin.announcements.index') }}">
                    <i class="bi bi-megaphone" aria-hidden="true"></i>
                    <span>Pengumuman</span>
                </a>
            </div>

            <div class="sidebar-section-title">Sistem &amp; Wilayah</div>
            <div class="nav flex-column mb-3">
                <a class="nav-link {{ request()->routeIs('admin.regions.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.regions.*')) aria-current="page" @endif
                   href="{{ route('admin.regions.index') }}">
                    <i class="bi bi-geo-alt" aria-hidden="true"></i>
                    <span>Informasi Wilayah</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.integrations.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.integrations.*')) aria-current="page" @endif
                   href="{{ route('admin.integrations.index') }}">
                    <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
                    <span>Integrasi Data API</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.notifications.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.notifications.*')) aria-current="page" @endif
                   href="{{ route('admin.notifications.index') }}">
                    <i class="bi bi-bell" aria-hidden="true"></i>
                    <span>Konfigurasi Notifikasi</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.users.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.users.*')) aria-current="page" @endif
                   href="{{ route('admin.users.index') }}">
                    <i class="bi bi-people" aria-hidden="true"></i>
                    <span>Kelola Akun Admin</span>
                </a>
            </div>
        @else
            <div class="sidebar-section-title">Posko Provinsi</div>
            <div class="nav flex-column mb-3">
                <a class="nav-link {{ request()->routeIs('admin.dashboard') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.dashboard')) aria-current="page" @endif
                   href="{{ route('admin.dashboard') }}">
                    <i class="bi bi-speedometer2" aria-hidden="true"></i>
                    <span>Dashboard Wilayah</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.announcements.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.announcements.*')) aria-current="page" @endif
                   href="{{ route('admin.announcements.index') }}">
                    <i class="bi bi-megaphone" aria-hidden="true"></i>
                    <span>Pengumuman Wilayah</span>
                </a>
                <a class="nav-link {{ request()->routeIs('admin.regions.*') ? 'active' : '' }}"
                   @if (request()->routeIs('admin.regions.*')) aria-current="page" @endif
                   href="{{ route('admin.regions.index') }}">
                    <i class="bi bi-geo-alt" aria-hidden="true"></i>
                    <span>Data &amp; Koordinat Wilayah</span>
                </a>
            </div>
        @endif

        <div class="sidebar-section-title">Akses Luar</div>
        <div class="nav flex-column">
            <a class="nav-link" href="{{ route('home') }}" target="_blank" rel="noopener">
                <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                <span>Portal Publik</span>
            </a>
        </div>
    </nav>

    {{-- Footer Akun Pengguna Administrator --}}
    <div class="sidebar-user p-3 border-top border-white border-opacity-10">
        <div class="d-flex align-items-start gap-2 px-1 mb-2">
            <span class="avatar flex-shrink-0 mt-1" aria-hidden="true">
                {{ strtoupper(substr($sidebarUser->name ?? 'AD', 0, 2)) }}
            </span>
            <div class="lh-sm flex-grow-1 min-w-0">
                <div class="small text-white fw-semibold text-truncate">
                    {{ $sidebarUser->name ?? 'Administrator' }}
                </div>
                <div class="small text-white opacity-75 text-truncate" style="font-size: 0.72rem;">
                    {{ $sidebarUser->email ?? '' }}
                </div>
                <div class="mt-1">
                    <span class="badge {{ $isSuperAdminSidebar ? 'bg-light bg-opacity-10 text-white border border-white border-opacity-25' : 'bg-warning text-dark fw-semibold' }}" style="font-size: 0.65rem;">
                        {{ $sidebarUser?->roleLabel() ?? 'Admin' }}
                    </span>
                </div>
            </div>
        </div>
        <form method="POST" action="{{ route('admin.logout') }}" id="sidebar-logout-form">
            @csrf
            <button type="submit"
                    class="btn btn-sm w-100 sidebar-logout-btn d-flex align-items-center justify-content-center gap-1"
                    style="min-height: 44px;"
                    id="btn-sidebar-logout">
                <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
                <span>Keluar dari Sesi</span>
            </button>
        </form>
    </div>

</div>
