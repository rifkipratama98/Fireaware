@php
    $topbarUser = auth()->user();
    $isTopbarSuper = $topbarUser?->isSuperAdmin() ?? false;
    $topbarProvince = $topbarUser?->province;
@endphp

<header class="topbar d-flex align-items-center gap-2 gap-md-3 px-3 px-md-4 py-2 bg-white border-bottom border-soft sticky-top">

    {{-- Tombol Buka Menu Mobile (Offcanvas) --}}
    <button class="btn btn-outline-secondary d-lg-none px-2 py-2 rounded-3 border-soft d-inline-flex align-items-center justify-content-center gap-1"
            style="min-width: 44px; min-height: 44px;"
            type="button" data-bs-toggle="offcanvas" data-bs-target="#adminSidebar"
            aria-controls="adminSidebar" aria-label="Buka menu navigasi">
        <i class="bi bi-list fs-5 lh-1" aria-hidden="true"></i>
        <span class="d-none d-sm-inline small fw-semibold">Menu</span>
    </button>

    {{-- Tombol Ciutkan Sidebar Desktop --}}
    <button class="btn btn-light d-none d-lg-inline-flex p-2 align-items-center justify-content-center rounded-3 border border-soft text-secondary"
            style="min-width: 44px; min-height: 44px;"
            type="button" id="sidebarCollapseBtn" aria-label="Sembunyikan sidebar" aria-expanded="true"
            title="Sembunyikan Sidebar">
        <i class="bi bi-layout-sidebar-inset fs-5 lh-1" aria-hidden="true"></i>
    </button>

    {{-- Breadcrumb Ringkas & Judul Halaman --}}
    <div class="me-auto min-w-0">
        <nav class="admin-breadcrumb" aria-label="Breadcrumbs">
            <ol class="flex-wrap">
                <li>
                    <a href="{{ route('admin.dashboard') }}">
                        {{ $isTopbarSuper ? 'Pusat Nasional' : 'Posko ' . ($topbarProvince?->code ?? 'Wilayah') }}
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
        <div class="topbar-page-title text-truncate">@yield('page_title', 'Dashboard')</div>
    </div>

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
        <button type="button"
                class="btn d-flex align-items-center gap-2 dropdown-toggle px-2 py-1 rounded-3 border border-soft bg-soft pe-3"
                style="min-height: 44px;"
                data-bs-toggle="dropdown" aria-expanded="false"
                id="topbar-user-menu" aria-haspopup="true">
            <span class="avatar avatar-sm" aria-hidden="true">
                {{ strtoupper(substr($topbarUser->name ?? 'AD', 0, 2)) }}
            </span>
            <span class="d-none d-sm-inline small fw-semibold text-dark text-truncate" style="max-width: 140px;">
                {{ $topbarUser->name ?? 'Administrator' }}
            </span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm border border-soft mt-1 py-2" aria-labelledby="topbar-user-menu" style="min-width: 240px;">
            <li class="px-3 py-2 border-bottom border-soft mb-1">
                <div class="fw-bold text-dark small text-truncate">{{ $topbarUser->name ?? 'Administrator' }}</div>
                <div class="text-secondary-soft text-truncate" style="font-size: 0.75rem;">{{ $topbarUser->email ?? '' }}</div>
                <div class="small mt-1 fw-semibold {{ $isTopbarSuper ? 'text-primary' : 'text-info' }}" style="font-size: 0.72rem;">
                    {{ $topbarUser?->roleLabel() ?? 'Administrator' }} &bull; {{ $topbarUser?->scopeLabel() ?? 'Indonesia' }}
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
                        <i class="bi bi-megaphone text-info" aria-hidden="true"></i>
                        <span>Pengumuman Wilayah</span>
                    </a>
                </li>
                <li>
                    <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('admin.regions.index') }}">
                        <i class="bi bi-geo-alt text-info" aria-hidden="true"></i>
                        <span>Data &amp; Koordinat Wilayah</span>
                    </a>
                </li>
            @endif
            <li>
                <a class="dropdown-item small py-2 d-flex align-items-center gap-2" href="{{ route('home') }}" target="_blank" rel="noopener">
                    <i class="bi bi-box-arrow-up-right text-secondary" aria-hidden="true"></i>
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
