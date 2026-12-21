@extends('layouts.admin')

@section('title', 'Dashboard - Admin FireAware Indonesia')
@section('page_title', 'Dashboard')

@section('content')
    @if ($isSuperAdmin ?? true)
        {{-- Hero Status Bar: Pusat Komando Nasional (Charcoal Ash + Burnt Orange) --}}
        <section class="command-hero-national mb-4" aria-labelledby="dashboard-hero-title">
            <div class="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3">
                <div class="min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                        <span class="command-status-pill is-accent">
                            <i class="bi bi-broadcast" aria-hidden="true"></i>
                            <span>Pusat Komando Nasional</span>
                        </span>
                        <span class="command-status-pill">
                            <i class="bi bi-globe-asia-australia" aria-hidden="true"></i>
                            <span>{{ $regionStats['provinces'] }} Provinsi Terpantau</span>
                        </span>
                    </div>
                    <h1 id="dashboard-hero-title" class="h3 mb-1 fw-bold text-white">Dashboard Pengelola</h1>
                    <p class="mb-0 small" style="color: rgba(248, 249, 250, 0.85);">
                        Ringkasan pemantauan nasional, distribusi titik panas Indonesia, publikasi konten, dan status telemetri API.
                    </p>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
                    <a href="{{ route('home') }}" class="btn btn-outline-light btn-touch px-3 rounded-3" target="_blank" rel="noopener">
                        <i class="bi bi-box-arrow-up-right me-1" aria-hidden="true"></i>
                        <span>Portal Publik</span>
                    </a>
                    <a href="{{ route('admin.users.create') }}" class="btn btn-primary btn-touch px-3 rounded-3 fw-semibold">
                        <i class="bi bi-person-plus-fill me-1" aria-hidden="true"></i>
                        <span>Tambah Akun Admin</span>
                    </a>
                </div>
            </div>

            {{-- Strip Kesehatan Integrasi Cepat --}}
            <div class="d-flex flex-wrap gap-2 mt-3 pt-3" style="border-top: 1px solid rgba(255, 255, 255, 0.14);">
                @foreach ($integrations as $src)
                    @php
                        $isConfigured = $src['is_configured'] ?? ($src['connection_status'] === 'Terkonfigurasi');
                        $lastLog = $src['last_log'] ?? null;
                        $hasErr = $lastLog && in_array($lastLog->status, [\App\Models\SyncLog::STATUS_FAILED, \App\Models\SyncLog::STATUS_TIMEOUT]);
                        $dotColor = ! $isConfigured ? '#94A3B8' : ($hasErr ? '#E63946' : '#2A9D8F');
                    @endphp
                    <a href="{{ route('admin.integrations.index', ['sumber' => $src['key']]) }}" class="command-status-pill text-decoration-none">
                        <span class="rounded-circle d-inline-block" style="width: 8px; height: 8px; background-color: {{ $dotColor }};" aria-hidden="true"></span>
                        <span>{{ $src['name'] }}:</span>
                        <span class="fw-bold">{{ $src['sync_status'] ?? 'Siap' }}</span>
                    </a>
                @endforeach
            </div>
        </section>

        {{-- KPI Baris Utama (Maksimal 4 Kartu Paling Penting) --}}
        <div class="row g-3 mb-4">
            <div class="col-sm-6 col-xl-3">
                <a href="{{ route('admin.regions.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-darurat" aria-hidden="true"><i class="bi bi-fire"></i></span>
                            <div>
                                <div class="stat-value text-danger">{{ number_format($regionStats['hotspots']['recent']) }}</div>
                                <div class="stat-label">Hotspot (7 Hari Nasional)</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small">Arsip total: {{ number_format($regionStats['hotspots']['total']) }} titik</div>
                    </div>
                </a>
            </div>

            <div class="col-sm-6 col-xl-3">
                <a href="{{ route('admin.announcements.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-ember" aria-hidden="true"><i class="bi bi-megaphone"></i></span>
                            <div>
                                <div class="stat-value">{{ $contentStats['announcements']['active'] }}</div>
                                <div class="stat-label">Pengumuman Aktif</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small {{ $contentStats['announcements']['draft'] > 0 ? 'text-warning fw-medium' : '' }}">
                            {{ $contentStats['announcements']['draft'] > 0 ? $contentStats['announcements']['draft'] . ' draf menunggu terbit' : 'Seluruh siaran terkini aktif' }}
                        </div>
                    </div>
                </a>
            </div>

            <div class="col-sm-6 col-xl-3">
                <a href="{{ route('admin.integrations.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-aman" aria-hidden="true"><i class="bi bi-wind"></i></span>
                            <div>
                                <div class="stat-value">{{ $regionStats['stations'] }}</div>
                                <div class="stat-label">Stasiun Sensor Aktif</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small">Pemantauan ISPU &amp; PM2.5 nasional</div>
                    </div>
                </a>
            </div>

            <div class="col-sm-6 col-xl-3">
                <a href="{{ route('admin.users.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-neutral" aria-hidden="true"><i class="bi bi-people"></i></span>
                            <div>
                                <div class="stat-value">{{ $adminStats['total'] ?? 0 }}</div>
                                <div class="stat-label">Akun Pengelola Admin</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small">
                            {{ $adminStats['super_admin'] ?? 0 }} Super Admin &bull; {{ $adminStats['regional_admin'] ?? 0 }} Wilayah
                        </div>
                    </div>
                </a>
            </div>
        </div>

        {{-- Workspace Nasional: Grafik Tren & Peringkat Provinsi Hotspot --}}
        <div class="row g-3 mb-4">
            <div class="col-lg-8">
                <div class="panel p-3 p-md-4 h-100">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                        <div>
                            <h2 class="h6 fw-bold mb-0 text-dark">Tren Titik Panas (7 Hari Terakhir)</h2>
                            <span class="small text-secondary">Aktivitas deteksi satelit NASA FIRMS &amp; BMKG di seluruh Indonesia</span>
                        </div>
                        <span class="badge bg-soft text-dark border border-soft px-2 py-1 small">
                            <i class="bi bi-database-check me-1 text-primary" aria-hidden="true"></i>Basis Data Aktual
                        </span>
                    </div>
                    <div style="height: 270px; position: relative;">
                        <canvas id="hotspotTrendChart" aria-label="Grafik tren titik panas 7 hari terakhir" role="img"></canvas>
                    </div>
                </div>
            </div>

            <div class="col-lg-4">
                <div class="panel p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                    <div>
                        <div class="d-flex align-items-center justify-content-between mb-3">
                            <h2 class="h6 fw-bold mb-0 text-dark">Peringkat Provinsi Hotspot</h2>
                            <span class="badge bg-soft text-secondary border border-soft small">7 Hari</span>
                        </div>

                        <ul class="list-group list-group-flush small mb-3">
                            <li class="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                                <span class="text-secondary">Cakupan Provinsi</span>
                                <span class="fw-bold text-dark">{{ $regionStats['provinces'] }} Provinsi</span>
                            </li>
                            <li class="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                                <span class="text-secondary">Titik Panas (7 Hari)</span>
                                <span class="fw-bold text-danger">{{ number_format($regionStats['hotspots']['recent']) }} titik</span>
                            </li>
                        </ul>

                        @if ($provinceHotspots->isNotEmpty())
                            <div class="border-top border-soft pt-2">
                                <div class="text-secondary small fw-semibold mb-2">Sebaran Hotspot per Wilayah:</div>
                                <div class="admin-top-provinces-scroll">
                                    @foreach ($provinceHotspots as $prov)
                                        <div class="mb-2">
                                            <div class="d-flex justify-content-between small mb-1 gap-2">
                                                <span class="text-dark text-truncate">{{ $prov->name }}</span>
                                                <span class="fw-semibold flex-shrink-0 {{ $prov->hotspots_count > 0 ? 'text-danger' : 'text-secondary' }}">
                                                    {{ number_format($prov->hotspots_count) }} titik
                                                </span>
                                            </div>
                                            <div class="progress bg-soft" style="height: 5px;">
                                                @php
                                                    $pct = $regionStats['hotspots']['recent'] > 0
                                                        ? min(100, round(($prov->hotspots_count / $regionStats['hotspots']['recent']) * 100))
                                                        : 0;
                                                @endphp
                                                <div class="progress-bar" role="progressbar" style="width: {{ $pct }}%; background-color: #E05A2B;" aria-label="{{ $prov->name }}: {{ number_format($prov->hotspots_count) }} titik" aria-valuenow="{{ $pct }}" aria-valuemin="0" aria-valuemax="100"></div>
                                            </div>
                                        </div>
                                    @endforeach
                                </div>
                            </div>
                        @endif
                    </div>
                    <div class="pt-3 border-top border-soft mt-3">
                        <a href="{{ route('admin.regions.index') }}" class="btn btn-outline-primary btn-touch w-100 d-flex align-items-center justify-content-center gap-1 rounded-3">
                            <span>Lihat Distribusi Wilayah Lengkap</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>

        {{-- Ringkasan Sekunder: Publikasi Konten Edukasi & Panduan --}}
        <div class="panel p-3 p-md-4 mb-4">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                    <h2 class="h6 fw-bold mb-0 text-dark">Publikasi Konten Nasional</h2>
                    <span class="small text-secondary">Status materi keselamatan dan literasi yang tayang di portal publik</span>
                </div>
            </div>
            <div class="row g-3">
                <div class="col-md-6">
                    <a href="{{ route('admin.guides.index') }}" class="d-flex align-items-center justify-content-between gap-3 p-3 rounded-3 bg-soft border border-soft text-decoration-none text-dark">
                        <div class="d-flex align-items-center gap-3">
                            <span class="d-grid place-items-center rounded-3 bg-white border border-soft text-primary" style="width: 2.5rem; height: 2.5rem; display: grid; place-items: center;" aria-hidden="true">
                                <i class="bi bi-shield-check fs-5"></i>
                            </span>
                            <div>
                                <div class="fw-bold text-dark">Panduan Published: {{ $contentStats['guides']['published'] }}</div>
                                <div class="small text-secondary">Prosedur keselamatan masyarakat</div>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-2">
                            @if ($contentStats['guides']['draft'] > 0)
                                <span class="badge badge-soft-draft px-2 py-1">{{ $contentStats['guides']['draft'] }} draf</span>
                            @else
                                <span class="badge badge-soft-active px-2 py-1">Semua Terbit</span>
                            @endif
                            <i class="bi bi-chevron-right text-secondary" aria-hidden="true"></i>
                        </div>
                    </a>
                </div>
                <div class="col-md-6">
                    <a href="{{ route('admin.education.index') }}" class="d-flex align-items-center justify-content-between gap-3 p-3 rounded-3 bg-soft border border-soft text-decoration-none text-dark">
                        <div class="d-flex align-items-center gap-3">
                            <span class="d-grid place-items-center rounded-3 bg-white border border-soft text-info" style="width: 2.5rem; height: 2.5rem; display: grid; place-items: center;" aria-hidden="true">
                                <i class="bi bi-mortarboard fs-5"></i>
                            </span>
                            <div>
                                <div class="fw-bold text-dark">Artikel Edukasi: {{ $contentStats['education']['published'] }}</div>
                                <div class="small text-secondary">Literasi sains &amp; pencegahan karhutla</div>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-2">
                            @if ($contentStats['education']['draft'] > 0)
                                <span class="badge badge-soft-draft px-2 py-1">{{ $contentStats['education']['draft'] }} draf</span>
                            @else
                                <span class="badge badge-soft-active px-2 py-1">Semua Terbit</span>
                            @endif
                            <i class="bi bi-chevron-right text-secondary" aria-hidden="true"></i>
                        </div>
                    </a>
                </div>
            </div>
        </div>

        {{-- Status Integrasi Sumber Data --}}
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
                <h2 class="h5 fw-bold mb-0 text-dark">Status Integrasi Sumber Data</h2>
                <p class="text-secondary small mb-0">
                    Membedakan status koneksi, ketepatan sinkronisasi, dan ketersediaan data aktual di basis data.
                </p>
            </div>
            <a href="{{ route('admin.integrations.index') }}" class="btn btn-outline-secondary btn-touch d-none d-sm-inline-flex align-items-center gap-1 rounded-3 px-3">
                <span>Rincian Integrasi</span>
                <i class="bi bi-chevron-right" aria-hidden="true"></i>
            </a>
        </div>

        <div class="row g-3 mb-4">
            @foreach ($integrations as $src)
                <div class="col-lg-4">
                    @include('admin.partials.integration-card', ['src' => $src, 'showSyncTrigger' => false])
                </div>
            @endforeach
        </div>

        {{-- Aktivitas Sinkronisasi & Telemetri Terbaru --}}
        <div class="panel p-3 p-md-4 mb-4">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                    <h2 id="dashboard-sync-heading" class="h6 fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                        <i class="bi bi-activity text-primary" aria-hidden="true"></i>
                        <span>Aktivitas Sinkronisasi &amp; Telemetri Terbaru</span>
                    </h2>
                    <p class="text-secondary small mb-0">
                        Rekaman audit proses pertukaran data API NASA FIRMS, BMKG Karhutla, ISPU Net KLHK, dan OpenAQ ke dalam sistem.
                    </p>
                </div>
                <a href="{{ route('admin.integrations.index') }}" class="btn btn-outline-secondary btn-touch d-inline-flex align-items-center gap-1 rounded-3 px-3">
                    <i class="bi bi-list-ul" aria-hidden="true"></i>
                    <span>Lihat Seluruh Log</span>
                </a>
            </div>

            @include('admin.partials.dashboard-sync-table')
        </div>
    @else
        {{-- Hero Status Bar: Posko Wilayah (Deep Pine) --}}
        <section class="command-hero-regional mb-4" aria-labelledby="regional-hero-title">
            <div class="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3">
                <div class="min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                        <span class="badge badge-role-regional px-2 py-1">
                            <i class="bi bi-geo-alt-fill me-1" aria-hidden="true"></i>Posko Wilayah {{ $assignedProvince?->name ?? 'Provinsi' }}
                        </span>
                        <span class="badge bg-soft text-dark border border-soft px-2 py-1 fw-bold">
                            Wilayah: {{ $assignedProvince?->name ?? 'Provinsi' }} ({{ $assignedProvince?->code ?? 'PROV' }})
                        </span>
                    </div>
                    <h1 id="regional-hero-title" class="h3 mb-1 fw-bold text-dark">Dashboard Pengelola</h1>
                    <p class="text-secondary small mb-0">
                        Pemantauan titik panas, kualitas udara, koordinat posko, dan pengumuman resmi untuk {{ $assignedProvince?->name ?? 'Provinsi Anda' }}.
                        @if ($assignedProvince?->center_lat && $assignedProvince?->center_lng)
                            <span class="d-inline-block ms-sm-2 text-dark fw-medium">
                                <i class="bi bi-crosshair me-1 text-info" aria-hidden="true"></i>Titik Pusat: {{ $assignedProvince->center_lat }}, {{ $assignedProvince->center_lng }}
                            </span>
                        @endif
                    </p>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
                    <a href="{{ route('admin.announcements.create') }}" class="btn btn-primary btn-touch px-3 rounded-3">
                        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>
                        <span>Terbitkan Pengumuman Wilayah</span>
                    </a>
                    <a href="{{ route('admin.regions.index') }}" class="btn btn-outline-pine btn-touch px-3 rounded-3">
                        <i class="bi bi-geo-alt me-1" aria-hidden="true"></i>
                        <span>Perbarui Koordinat Wilayah</span>
                    </a>
                </div>
            </div>
        </section>

        {{-- Baris KPI Provinsi (Maksimal 4 Kartu) --}}
        <div class="row g-3 mb-4">
            <div class="col-sm-6 col-lg-3">
                <a href="{{ route('admin.regions.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-darurat" aria-hidden="true"><i class="bi bi-fire"></i></span>
                            <div>
                                <div class="stat-value text-danger">{{ number_format($regionStats['hotspots']['recent']) }}</div>
                                <div class="stat-label">Hotspot 7 Hari Provinsi</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small">Arsip wilayah: {{ number_format($regionStats['hotspots']['total']) }} titik</div>
                    </div>
                </a>
            </div>

            <div class="col-sm-6 col-lg-3">
                <a href="{{ route('admin.announcements.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-ember" aria-hidden="true"><i class="bi bi-megaphone"></i></span>
                            <div>
                                <div class="stat-value">{{ $contentStats['announcements']['active'] }}</div>
                                <div class="stat-label">Pengumuman Aktif</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small {{ $contentStats['announcements']['draft'] > 0 ? 'text-warning fw-medium' : '' }}">
                            {{ $contentStats['announcements']['draft'] > 0 ? $contentStats['announcements']['draft'] . ' draf wilayah' : 'Publikasi wilayah mutakhir' }}
                        </div>
                    </div>
                </a>
            </div>

            <div class="col-sm-6 col-lg-3">
                <a href="{{ route('admin.regions.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-aman" aria-hidden="true"><i class="bi bi-wind"></i></span>
                            <div>
                                <div class="stat-value">{{ $regionStats['stations'] }}</div>
                                <div class="stat-label">Stasiun Sensor Aktif</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small">Pemantauan ISPU &amp; PM2.5 provinsi</div>
                    </div>
                </a>
            </div>

            <div class="col-sm-6 col-lg-3">
                <a href="{{ route('admin.regions.index') }}" class="dash-stat-link h-100">
                    <div class="stat-card p-3 h-100">
                        @php
                            $hasCenter = ! empty($assignedProvince?->center_lat) && ! empty($assignedProvince?->center_lng);
                        @endphp
                        <div class="d-flex align-items-center gap-3">
                            <span class="stat-icon stat-icon-pine" aria-hidden="true"><i class="bi bi-crosshair"></i></span>
                            <div>
                                <div class="stat-value fs-5">{{ $hasCenter ? 'Terkalibrasi' : 'Perlu Atur' }}</div>
                                <div class="stat-label">Status Koordinat Wilayah</div>
                            </div>
                        </div>
                        <div class="stat-sub mt-2 small">
                            {{ $hasCenter ? $assignedProvince->center_lat . ', ' . $assignedProvince->center_lng : 'Belum diatur pada peta posko' }}
                        </div>
                    </div>
                </a>
            </div>
        </div>

        {{-- Workspace Wilayah: Grafik Tren & Pengumuman Terbaru Provinsi Ini --}}
        <div class="row g-3 mb-4">
            <div class="col-lg-7">
                <div class="panel p-3 p-md-4 h-100">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                        <div>
                            <h2 class="h6 fw-bold mb-0 text-dark">Tren Titik Panas (7 Hari Terakhir)</h2>
                            <span class="small text-secondary">Deteksi satelit NASA FIRMS &amp; BMKG di {{ $assignedProvince?->name ?? 'Provinsi Anda' }}</span>
                        </div>
                        <span class="badge badge-role-regional px-2 py-1 small">
                            <i class="bi bi-database-check me-1" aria-hidden="true"></i>Data Wilayah
                        </span>
                    </div>
                    <div style="height: 270px; position: relative;">
                        <canvas id="hotspotTrendChart" aria-label="Grafik tren titik panas provinsi 7 hari terakhir" role="img"></canvas>
                    </div>
                </div>
            </div>

            <div class="col-lg-5">
                <div class="panel p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                    <div>
                        <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                            <div>
                                <h2 class="h6 fw-bold mb-0 text-dark">Pengumuman Terbaru Provinsi Ini</h2>
                                <span class="small text-secondary">Siaran status dan imbauan untuk {{ $assignedProvince?->name ?? 'provinsi Anda' }}</span>
                            </div>
                            <a href="{{ route('admin.announcements.index') }}" class="btn btn-sm btn-outline-secondary rounded-3">
                                Semua
                            </a>
                        </div>

                        <div class="list-group list-group-flush">
                            @forelse (($recentAnnouncements ?? collect()) as $ann)
                                <a href="{{ route('admin.announcements.show', $ann) }}"
                                   class="list-group-item list-group-item-action px-0 py-3 border-soft d-flex align-items-start justify-content-between gap-2">
                                    <div class="min-w-0">
                                        <div class="fw-semibold text-dark small text-truncate">{{ $ann->title }}</div>
                                        <div class="d-flex flex-wrap align-items-center gap-2 mt-1">
                                            <span class="badge {{ $ann->levelBadgeClass() }}" style="font-size: 0.7rem;">
                                                {{ $ann->levelLabel() }}
                                            </span>
                                            <span class="text-secondary" style="font-size: 0.75rem;">
                                                {{ $ann->effectiveDate()->isoFormat('D MMM Y, HH:mm') }} WIB
                                            </span>
                                        </div>
                                    </div>
                                    <span class="badge flex-shrink-0 {{ $ann->status === 'published' ? 'badge-status-published' : 'badge-status-draft' }}">
                                        {{ $ann->status === 'published' ? 'Published' : 'Draft' }}
                                    </span>
                                </a>
                            @empty
                                <div class="text-center py-4 px-2 bg-soft rounded-3 border border-soft">
                                    <i class="bi bi-megaphone fs-4 text-secondary d-block mb-2" aria-hidden="true"></i>
                                    <p class="small text-secondary mb-3">Belum ada pengumuman yang dibuat untuk provinsi ini.</p>
                                    <a href="{{ route('admin.announcements.create') }}" class="btn btn-primary btn-sm btn-touch px-3 rounded-3">
                                        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Buat Pengumuman Pertama
                                    </a>
                                </div>
                            @endforelse
                        </div>
                    </div>

                    <div class="pt-3 border-top border-soft mt-3 d-flex flex-column gap-2">
                        @if ($assignedProvince?->slug)
                            <a href="{{ route('hotspot.map', ['provinsi' => $assignedProvince->slug]) }}" target="_blank" rel="noopener"
                               class="btn btn-outline-pine btn-touch w-100 d-flex align-items-center justify-content-center gap-2 rounded-3">
                                <i class="bi bi-map" aria-hidden="true"></i>
                                <span>Lihat Peta Publik {{ $assignedProvince->name }}</span>
                                <i class="bi bi-box-arrow-up-right small" aria-hidden="true"></i>
                            </a>
                        @endif
                    </div>
                </div>
            </div>
        </div>

        {{-- Koordinasi Pusat & Riwayat Peringatan Dini Provinsi (Baca-Saja) --}}
        <div class="row g-3 mb-4">
            <div class="col-lg-6">
                <div class="panel p-3 p-md-4 h-100">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                        <div>
                            <h2 class="h6 fw-bold mb-0 text-dark">Siaran Nasional Pusat</h2>
                            <span class="small text-secondary">Peringatan umum tingkat nasional dari pusat (baca-saja)</span>
                        </div>
                        <a href="{{ route('announcements.index') }}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-secondary rounded-3">
                            Portal Rilis
                        </a>
                    </div>

                    <div class="list-group list-group-flush">
                        @forelse (($nationalAnnouncements ?? collect()) as $natAnn)
                            <a href="{{ route('announcements.show', $natAnn->slug) }}"
                               target="_blank"
                               rel="noopener"
                               class="list-group-item list-group-item-action px-0 py-3 border-soft d-flex align-items-start justify-content-between gap-2">
                                <div class="min-w-0">
                                    <div class="fw-semibold text-dark small text-truncate">{{ $natAnn->title }}</div>
                                    <div class="d-flex flex-wrap align-items-center gap-2 mt-1">
                                        <span class="badge {{ $natAnn->levelBadgeClass() }}" style="font-size: 0.7rem;">
                                            {{ $natAnn->levelLabel() }}
                                        </span>
                                        <span class="text-secondary" style="font-size: 0.75rem;">
                                            {{ $natAnn->effectiveDate()->isoFormat('D MMM Y') }}
                                        </span>
                                    </div>
                                </div>
                                <i class="bi bi-box-arrow-up-right text-secondary small flex-shrink-0 mt-1" aria-hidden="true"></i>
                            </a>
                        @empty
                            <div class="text-center py-4 px-2 bg-soft rounded-3 border border-soft">
                                <i class="bi bi-globe-asia-australia fs-4 text-secondary d-block mb-2" aria-hidden="true"></i>
                                <p class="small text-secondary mb-0">Belum ada siaran nasional aktif saat ini.</p>
                            </div>
                        @endforelse
                    </div>
                </div>
            </div>

            <div class="col-lg-6">
                <div class="panel p-3 p-md-4 h-100">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                        <div>
                            <h2 class="h6 fw-bold mb-0 text-dark">Riwayat Peringatan Dini Provinsi</h2>
                            <span class="small text-secondary">Catatan siaran peringatan otomatis untuk {{ $assignedProvince?->name ?? 'provinsi Anda' }}</span>
                        </div>
                        <span class="badge bg-soft text-secondary border border-soft small">Baca-Saja</span>
                    </div>

                    <div class="list-group list-group-flush">
                        @forelse (($recentProvinceNotifications ?? collect()) as $notif)
                            <div class="list-group-item px-0 py-3 border-soft d-flex align-items-start justify-content-between gap-2">
                                <div class="min-w-0">
                                    <div class="fw-semibold text-dark small text-truncate">{{ $notif->title }}</div>
                                    <div class="d-flex flex-wrap align-items-center gap-2 mt-1 small text-secondary">
                                        <span>{{ $notif->channelLabel() }}</span>
                                        <span>&bull;</span>
                                        <span>{{ $notif->created_at?->diffForHumans() }}</span>
                                    </div>
                                </div>
                                <span class="badge flex-shrink-0 {{ $notif->statusBadgeClass() }}">
                                    {{ $notif->statusLabel() }}
                                </span>
                            </div>
                        @empty
                            <div class="text-center py-4 px-2 bg-soft rounded-3 border border-soft">
                                <i class="bi bi-bell-slash fs-4 text-secondary d-block mb-2" aria-hidden="true"></i>
                                <p class="small text-secondary mb-0">Belum ada riwayat pengiriman peringatan otomatis untuk provinsi ini.</p>
                            </div>
                        @endforelse
                    </div>
                </div>
            </div>
        </div>
    @endif
@endsection

@push('scripts')
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
<script>
    document.addEventListener('DOMContentLoaded', function () {
        const ctx = document.getElementById('hotspotTrendChart');
        if (!ctx) return;

        if (typeof Chart === 'undefined') {
            const wrapper = ctx.parentElement;
            if (wrapper) {
                wrapper.innerHTML = '<div class="d-flex flex-column align-items-center justify-content-center h-100 text-center text-secondary p-3 bg-soft rounded-3 border border-soft"><i class="bi bi-bar-chart-line fs-3 mb-2" aria-hidden="true"></i><div class="small fw-semibold text-dark">Grafik tren tidak dapat dimuat</div><div class="small">Pustaka grafik tidak tersedia. Periksa koneksi internet lalu muat ulang halaman.</div></div>';
            }
            return;
        }

        const trendData = @json($trendChart);

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: trendData.labels,
                datasets: [{
                    label: 'Jumlah Titik Panas',
                    data: trendData.values,
                    borderColor: '#E05A2B',
                    backgroundColor: 'rgba(224, 90, 43, 0.10)',
                    fill: true,
                    tension: 0.3,
                    borderWidth: 2.5,
                    pointBackgroundColor: '#C2410C',
                    pointRadius: 4,
                    pointHoverRadius: 6,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1E242B',
                        padding: 10,
                        callbacks: {
                            label: (context) => `${context.parsed.y} titik panas`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0,
                            font: { size: 11, family: 'Inter' }
                        },
                        grid: { color: 'rgba(30, 36, 43, 0.06)' }
                    },
                    x: {
                        ticks: {
                            font: { size: 11, family: 'Inter' }
                        },
                        grid: { display: false }
                    }
                }
            }
        });
    });
</script>
@endpush