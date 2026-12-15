@php
    $topbarUser = auth()->user();
    $isTopbarSuper = $topbarUser?->isSuperAdmin() ?? false;
    $topbarProvince = $topbarUser?->province;
@endphp

<header class="topbar d-flex align-items-center gap-2 gap-md-3 px-3 px-md-4 py-2 bg-white border-bottom border-soft shadow-sm sticky-top">

    {{-- Tombol Buka Menu Mobile (Offcanvas) --}}
    <button class="btn btn-outline-secondary d-lg-none p-2 rounded-3 border-soft d-inline-flex align-items-center justify-content-center"
            style="min-width: 44px; min-height: 44px;"
            type="button" data-bs-toggle="offcanvas" data-bs-target="#adminSidebar"
            aria-controls="adminSidebar" aria-label="Buka menu navigasi">
        <i class="bi bi-list fs-5 lh-1" aria-hidden="true"></i>
    </button>

    {{-- Tombol Ciutkan Sidebar Desktop --}}
    <button class="btn btn-light d-none d-lg-inline-flex p-2 align-items-center justify-content-center rounded-3 border border-soft text-secondary"
            style="min-width: 44px; min-height: 44px;"
            type="button" id="sidebarCollapseBtn" aria-label="Sembunyikan sidebar" aria-expanded="true"
            title="Sembunyikan Sidebar">
        <i class="bi bi-layout-sidebar-inset fs-5 lh-1" aria-hidden="true"></i>
    </button>

    {{-- Breadcrumb Kontekstual & Judul Halaman --}}
    <div class="me-auto min-w-0">
        <nav class="admin-breadcrumb" aria-label="Breadcrumbs">
            <ol class="flex-wrap">
                <li>
                    <a href="{{ route('admin.dashboard') }}">
                        {{ $isTopbarSuper ? 'Super Admin' : 'Posko ' . ($topbarProvince?->code ?? 'Wilayah') }}
                    </a>
                </li>
                @hasSection('breadcrumbs')
                    @yield('breadcrumbs')
                @elseif (! request()->routeIs('admin.dashboard'))
                    <li>
                        <a href="{{ url()->current() }}" aria-current="page">@yield('page_title', 'Panel')</a>
                    </li>
                @else
                    <li>
                        <a href="{{ route('admin.dashboard') }}" aria-current="page">Dashboard</a>
                    </li>
                @endif
            </ol>
        </nav>
        <div class="h6 mb-0 fw-bold text-dark text-truncate">@yield('page_title', 'Dashboard')</div>
    </div>

    {{-- Status Pill Peran (Desktop XL) --}}
    <div class="d-none d-xl-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-mist border border-soft text-primary small">
        <i class="bi {{ $isTopbarSuper ? 'bi-globe-asia-australia' : 'bi-geo-alt-fill' }}" aria-hidden="true"></i>
        <span class="fw-semibold">
            {{ $isTopbarSuper ? 'Cakupan: Seluruh Indonesia' : 'Fokus: ' . ($topbarProvince?->name ?? 'Provinsi') }}
        </span>
    </div>

    {{-- Badge Scope Ringkas untuk Mobile & Tablet --}}
    <span class="d-inline-flex d-xl-none align-items-center gap-1 px-2 py-1 rounded-pill bg-mist border border-soft text-primary fw-semibold flex-shrink-0" style="font-size: 0.72rem;">
        <i class="bi {{ $isTopbarSuper ? 'bi-globe2' : 'bi-geo-alt-fill' }}" aria-hidden="true"></i>
        <span class="d-none d-sm-inline">{{ $isTopbarSuper ? 'Nasional' : ($topbarProvince?->code ?? 'Wilayah') }}</span>
        <span class="d-sm-none">{{ $isTopbarSuper ? 'Pusat' : ($topbarProvince?->code ?? 'Wilayah') }}</span>
    </span>

    {{-- Quick-Action CTA Sesuai Peran --}}
    @if ($isTopbarSuper)
        <a href="{{ route('admin.integrations.index') }}"
           class="btn btn-outline-primary btn-sm d-none d-md-inline-flex align-items-center gap-1 rounded-3 px-3"
           style="min-height: 44px;">
            <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
            <span>Integrasi Data</span>
        </a>
    @else
        <a href="{{ route('admin.announcements.create') }}"
           class="btn btn-primary btn-sm d-none d-md-inline-flex align-items-center gap-1 rounded-3 px-3"
           style="min-height: 44px;">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            <span>Terbitkan Pengumuman</span>
        </a>
    @endif

    {{-- Dropdown Informasi Akun Admin --}}
    <div class="dropdown">
        <a href="#" class="d-flex align-items-center gap-2 text-decoration-none dropdown-toggle px-2 py-1 rounded-pill border border-soft bg-light pe-3"
           style="min-height: 44px;"
           role="button" data-bs-toggle="dropdown" aria-expanded="false"
           id="topbar-user-menu" aria-haspopup="true">
            <span class="avatar avatar-sm shadow-sm" aria-hidden="true">
                {{ strtoupper(substr($topbarUser->name ?? 'AD', 0, 2)) }}
            </span>
            <span class="d-none d-sm-inline small fw-semibold text-dark text-truncate" style="max-width: 140px;">
                {{ $topbarUser->name ?? 'Administrator' }}
            </span>
        </a>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm border border-soft mt-1 py-2" aria-labelledby="topbar-user-menu" style="min-width: 240px;">
            <li class="px-3 py-2 border-bottom border-soft mb-1">
                <div class="fw-bold text-dark small text-truncate">{{ $topbarUser->name ?? 'Administrator' }}</div>
                <div class="text-muted text-truncate" style="font-size: 0.75rem;">{{ $topbarUser->email ?? '' }}</div>
                <div class="d-flex flex-wrap gap-1 mt-1">
                    <span class="badge bg-primary bg-opacity-10 text-primary" style="font-size: 0.65rem;">
                        {{ $topbarUser?->roleLabel() ?? 'Administrator' }}
                    </span>
                    <span class="badge bg-light text-secondary border border-soft" style="font-size: 0.65rem;">
                        {{ $topbarUser?->scopeLabel() ?? 'Indonesia' }}
                    </span>
                </div>
            </li>
            @if ($isTopbarSuper)
                <li>
                    <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('admin.integrations.index') }}">
                        <i class="bi bi-arrow-repeat text-primary" aria-hidden="true"></i>
                        <span>Status Integrasi API</span>
                    </a>
                </li>
                <li>
                    <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('admin.notifications.index') }}">
                        <i class="bi bi-bell text-primary" aria-hidden="true"></i>
                        <span>Pengaturan Notifikasi</span>
                    </a>
                </li>
                <li>
                    <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('admin.users.index') }}">
                        <i class="bi bi-people text-primary" aria-hidden="true"></i>
                        <span>Kelola Akun Admin</span>
                    </a>
                </li>
            @else
                <li>
                    <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('admin.announcements.index') }}">
                        <i class="bi bi-megaphone text-primary" aria-hidden="true"></i>
                        <span>Pengumuman Wilayah</span>
                    </a>
                </li>
                <li>
                    <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('admin.regions.index') }}">
                        <i class="bi bi-geo-alt text-primary" aria-hidden="true"></i>
                        <span>Data &amp; Koordinat Wilayah</span>
                    </a>
                </li>
            @endif
            <li>
                <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('home') }}" target="_blank" rel="noopener">
                    <i class="bi bi-box-arrow-up-right text-primary" aria-hidden="true"></i>
                    <span>Buka Portal Publik</span>
                </a>
            </li>
            <li><hr class="dropdown-divider my-1"></li>
            <li>
                <form method="POST" action="{{ route('admin.logout') }}" id="topbar-logout-form">
                    @csrf
                    <button type="submit" class="dropdown-item text-danger small fw-semibold py-2 d-flex align-items-center gap-2" id="btn-logout">
                        <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
                        <span>Keluar dari Sistem</span>
                    </button>
                </form>
            </li>
        </ul>
    </div>

</header>
