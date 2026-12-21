@extends('layouts.admin')

@section('title', 'Informasi Wilayah - Admin FireAware Indonesia')
@section('page_title', 'Informasi Wilayah')

@section('content')
    {{-- 1. Header Halaman yang Informatif --}}
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
            <div class="d-flex align-items-center gap-2 small text-secondary mb-1">
                <span>Cakupan Pemantauan Terpadu</span>
                <span class="text-muted">&bull;</span>
                <span class="badge {{ ($isRegionalAdmin ?? false) ? 'badge-role-regional' : 'badge-status-published' }} d-inline-flex align-items-center gap-1">
                    <i class="bi bi-shield-check" aria-hidden="true"></i>
                    @if ($isRegionalAdmin ?? false)
                        <span>Wilayah Tugas: {{ $provinces->first()?->name ?? 'Provinsi' }}</span>
                    @else
                        <span>{{ $provinces->count() }} Provinsi Aktif Dipantau</span>
                    @endif
                </span>
            </div>
            <h1 class="h4 mb-1 fw-bold text-dark">
                {{ ($isRegionalAdmin ?? false) ? 'Pengelolaan Wilayah & Telemetri Provinsi' : 'Pengelolaan Wilayah & Telemetri Indonesia' }}
            </h1>
            <p class="text-secondary small mb-0">
                @if ($isRegionalAdmin ?? false)
                    Pusat data wilayah provinsi Anda untuk pemantauan titik panas karhutla, jaringan sensor ISPU, dan pembaruan koordinat pusat wilayah.
                @else
                    Pusat data cakupan {{ $provinces->count() }} provinsi Indonesia untuk pengawasan titik panas karhutla, jaringan sensor ISPU, dan rilis kebencanaan terpadu.
                @endif
            </p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
            @if (! ($isRegionalAdmin ?? false))
                <button type="button" class="btn btn-primary btn-touch px-3 d-inline-flex align-items-center gap-1 rounded-3" data-bs-toggle="modal" data-bs-target="#createRegionModal">
                    <i class="bi bi-plus-lg" aria-hidden="true"></i>
                    <span>Tambah Wilayah Baru</span>
                </button>
            @endif
            <a href="{{ route('hotspot.map', ($isRegionalAdmin ?? false) && $provinces->first()?->slug ? ['provinsi' => $provinces->first()->slug] : []) }}"
               class="btn {{ ($isRegionalAdmin ?? false) ? 'btn-outline-pine' : 'btn-outline-secondary' }} btn-touch px-3 d-inline-flex align-items-center gap-1 rounded-3" target="_blank" rel="noopener">
                <i class="bi bi-map" aria-hidden="true"></i>
                <span>Peta Spasial Publik</span>
            </a>
        </div>
    </div>

    {{-- 2. Ringkasan Statistik Spasial (4 Kartu) --}}
    <div class="row g-3 mb-4">
        <div class="col-sm-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-pine fs-5" aria-hidden="true"><i class="bi bi-geo-alt"></i></span>
                    <div>
                        <div class="stat-value">{{ $totals['provinces'] }}</div>
                        <div class="stat-label">{{ ($isRegionalAdmin ?? false) ? 'Wilayah Tugas Aktif' : 'Provinsi Terdaftar' }}</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">
                    {{ ($isRegionalAdmin ?? false) ? 'Wilayah tugas ' . ($provinces->first()?->name ?? 'Provinsi') : 'Cakupan nasional seluruh Indonesia' }}
                </div>
            </div>
        </div>
        <div class="col-sm-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-darurat fs-5" aria-hidden="true"><i class="bi bi-fire"></i></span>
                    <div>
                        <div class="stat-value text-danger">{{ number_format($totals['hotspots_7d']) }}</div>
                        <div class="stat-label">Titik Panas (7 Hari)</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">Deteksi anomali satelit NASA FIRMS</div>
            </div>
        </div>
        <div class="col-sm-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-neutral fs-5" aria-hidden="true"><i class="bi bi-database"></i></span>
                    <div>
                        <div class="stat-value">{{ number_format($totals['hotspots_total']) }}</div>
                        <div class="stat-label">Total Arsip Hotspot</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">Basis data historis titik panas</div>
            </div>
        </div>
        <div class="col-sm-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-aman fs-5" aria-hidden="true"><i class="bi bi-wind"></i></span>
                    <div>
                        <div class="stat-value">{{ $totals['stations'] }}</div>
                        <div class="stat-label">Stasiun Sensor ISPU</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">Stasiun pemantau aktif PM2.5</div>
            </div>
        </div>
    </div>

    {{-- 3. Tata Letak Terstruktur Provinsi Cakupan --}}
    @if ($isRegionalAdmin ?? false)
        @foreach ($provinces as $prov)
            <div class="command-hero-regional mb-4">
                <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
                    <div>
                        <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                            <span class="region-code-badge">{{ $prov->code ?? 'KOD' }}</span>
                            <span class="badge badge-role-regional px-2 py-1">Posko Wilayah</span>
                            <span class="badge badge-status-published d-inline-flex align-items-center gap-1">
                                <i class="bi bi-check-circle-fill" aria-hidden="true"></i> Aktif Terpantau
                            </span>
                        </div>
                        <h2 class="h4 fw-bold text-dark mb-1">{{ $prov->name }}</h2>
                        <p class="small text-secondary mb-0">
                            Koordinat Pusat Geografis:
                            <span class="region-coord-chip ms-1">
                                {{ $prov->center_lat ?? '-' }}, {{ $prov->center_lng ?? '-' }}
                            </span>
                        </p>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2 flex-shrink-0">
                        <button type="button" class="btn btn-primary btn-touch px-3 rounded-3"
                                data-edit-trigger
                                data-id="{{ $prov->id }}"
                                data-name="{{ $prov->name }}"
                                data-code="{{ $prov->code }}"
                                data-lat="{{ $prov->center_lat }}"
                                data-lng="{{ $prov->center_lng }}"
                                data-update-url="{{ route('admin.regions.update', $prov) }}">
                            <i class="bi bi-pencil-square me-1" aria-hidden="true"></i>
                            <span>Perbarui Koordinat Wilayah</span>
                        </button>
                        <button type="button" class="btn btn-outline-pine btn-touch px-3 rounded-3"
                                data-detail-trigger
                                data-id="{{ $prov->id }}"
                                data-name="{{ $prov->name }}"
                                data-code="{{ $prov->code }}"
                                data-slug="{{ $prov->slug }}"
                                data-lat="{{ $prov->center_lat }}"
                                data-lng="{{ $prov->center_lng }}"
                                data-hotspots-7d="{{ $prov->hotspots_7d_count }}"
                                data-hotspots-total="{{ $prov->hotspots_total_count }}"
                                data-stations="{{ $prov->stations_count }}"
                                data-announcements="{{ $prov->active_announcements_count }}">
                            <i class="bi bi-eye me-1" aria-hidden="true"></i>
                            <span>Detail Wilayah</span>
                        </button>
                    </div>
                </div>
            </div>
        @endforeach
    @else
        {{-- Pencarian & Pemilih Mode Tampilan (Tabel vs Kartu, agar tidak menggandakan daftar provinsi) --}}
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
                <h2 class="h5 fw-bold mb-0 text-dark">Daftar Provinsi Cakupan Sistem FireAware</h2>
                <p class="text-secondary small mb-0">Jangkar geospasial observasi dan pengawasan karhutla di seluruh Indonesia.</p>
            </div>
            <div class="d-flex flex-wrap align-items-center gap-2">
                <span id="regionMatchCount" class="badge bg-soft text-dark border border-soft px-3 py-2 small" aria-live="polite">
                    Menampilkan {{ $provinces->count() }} dari {{ $provinces->count() }} provinsi
                </span>
                <div class="btn-group" role="group" aria-label="Pilih tampilan daftar provinsi">
                    <button type="button" class="btn btn-sm btn-primary btn-touch px-3" data-region-view-btn="table" aria-pressed="true">
                        <i class="bi bi-table me-1" aria-hidden="true"></i>Tabel
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary btn-touch px-3" data-region-view-btn="grid" aria-pressed="false">
                        <i class="bi bi-grid me-1" aria-hidden="true"></i>Kartu
                    </button>
                </div>
            </div>
        </div>

        <search class="panel d-block p-3 mb-3" aria-label="Cari provinsi cakupan">
            <div class="row g-2 align-items-center">
                <div class="col-md-9">
                    <div class="input-group">
                        <span class="input-group-text bg-white border-end-0 text-secondary" style="min-height: 44px;">
                            <i class="bi bi-search" aria-hidden="true"></i>
                        </span>
                        <input type="search"
                               id="regionSearchInput"
                               class="form-control border-start-0 ps-0"
                               style="min-height: 44px;"
                               aria-label="Cari provinsi berdasarkan nama atau kode"
                               placeholder="Cari provinsi berdasarkan nama atau kode (mis. Riau, KALBAR)...">
                    </div>
                </div>
                <div class="col-md-3">
                    <button type="button" id="clearRegionSearch" class="btn btn-outline-secondary btn-touch w-100 rounded-3">
                        <i class="bi bi-x-circle me-1" aria-hidden="true"></i>Reset Pencarian
                    </button>
                </div>
            </div>
        </search>

        <div id="regionFilterEmpty" class="panel p-4 text-center mb-4 d-none" aria-live="polite">
            <i class="bi bi-search fs-4 text-secondary d-block mb-2" aria-hidden="true"></i>
            <p class="small text-secondary mb-0">Tidak ada provinsi yang cocok dengan kata kunci pencarian Anda.</p>
        </div>

        <div class="row g-3 mb-4 d-none" id="regionCardGrid">
            @foreach ($provinces as $prov)
                <div class="col-sm-6 col-lg-4 col-xl-3"
                     data-region-card
                     data-search-name="{{ strtolower($prov->name) }}"
                     data-search-code="{{ strtolower($prov->code ?? '') }}">
                    <div class="region-card">
                        <div>
                            <div class="d-flex align-items-center justify-content-between mb-2">
                                <span class="region-code-badge">{{ $prov->code ?? 'KOD' }}</span>
                                <span class="badge badge-status-published d-inline-flex align-items-center gap-1" style="font-size: 0.68rem;">
                                    <i class="bi bi-check-circle-fill" aria-hidden="true"></i> Aktif
                                </span>
                            </div>
                            <h3 class="h6 fw-bold text-dark mb-2">{{ $prov->name }}</h3>

                            <div class="d-flex flex-column gap-1 small mb-3">
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="text-secondary">Hotspot 7 Hari:</span>
                                    <span class="fw-bold {{ $prov->hotspots_7d_count > 0 ? 'text-danger' : 'text-dark' }}">
                                        {{ number_format($prov->hotspots_7d_count) }} titik
                                    </span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="text-secondary">Stasiun Udara:</span>
                                    <span class="fw-semibold text-dark">{{ $prov->stations_count }} unit</span>
                                </div>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="text-secondary">Warta Aktif:</span>
                                    <span class="fw-semibold text-dark">{{ $prov->active_announcements_count }} rilis</span>
                                </div>
                            </div>
                        </div>

                        <div class="pt-2 border-top border-soft">
                            <div class="d-flex justify-content-between align-items-center gap-2">
                                <span class="region-coord-chip" title="Koordinat Titik Tengah Wilayah">
                                    {{ ($prov->center_lat !== null && $prov->center_lng !== null) ? number_format((float)$prov->center_lat, 2) . ', ' . number_format((float)$prov->center_lng, 2) : '-' }}
                                </span>
                                <div class="btn-action-group">
                                    <button type="button" class="btn-action btn-action-view"
                                            title="Detail Wilayah {{ $prov->name }}"
                                            aria-label="Detail Wilayah {{ $prov->name }}"
                                            data-detail-trigger
                                            data-id="{{ $prov->id }}"
                                            data-name="{{ $prov->name }}"
                                            data-code="{{ $prov->code }}"
                                            data-slug="{{ $prov->slug }}"
                                            data-lat="{{ $prov->center_lat }}"
                                            data-lng="{{ $prov->center_lng }}"
                                            data-hotspots-7d="{{ $prov->hotspots_7d_count }}"
                                            data-hotspots-total="{{ $prov->hotspots_total_count }}"
                                            data-stations="{{ $prov->stations_count }}"
                                            data-announcements="{{ $prov->active_announcements_count }}">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </button>
                                    <button type="button" class="btn-action btn-action-edit"
                                            title="Edit Koordinat Wilayah {{ $prov->name }}"
                                            aria-label="Edit Koordinat Wilayah {{ $prov->name }}"
                                            data-edit-trigger
                                            data-id="{{ $prov->id }}"
                                            data-name="{{ $prov->name }}"
                                            data-code="{{ $prov->code }}"
                                            data-lat="{{ $prov->center_lat }}"
                                            data-lng="{{ $prov->center_lng }}"
                                            data-update-url="{{ route('admin.regions.update', $prov) }}">
                                        <i class="bi bi-pencil" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            @endforeach
        </div>
    @endif


    {{-- 4. Tabel Wilayah & Metrik Terkait (Default untuk Super Admin & Ringkasan Wilayah) --}}
    <div id="regionTablePanel" class="panel p-0 overflow-hidden mb-4">
        <div class="p-3 border-bottom border-soft d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
                <h2 id="regions-table-heading" class="h6 fw-bold mb-0 text-dark">
                    {{ ($isRegionalAdmin ?? false) ? 'Ringkasan Data Spasial & Metrik Wilayah' : 'Daftar Provinsi & Metrik Terkait' }}
                </h2>
                <span class="small text-secondary">Data spasial, telemetri satelit, dan stasiun pengukuran ISPU</span>
            </div>
            <span class="badge bg-soft text-dark border border-soft px-2 py-1 small">
                <i class="bi bi-check2-circle me-1 text-success" aria-hidden="true"></i>Data Spasial Aktual
            </span>
        </div>
        <div tabindex="0" role="region" aria-labelledby="regions-table-heading" class="table-responsive">
            <table class="table table-hover mb-0 align-middle">
                <thead>
                    <tr>
                        <th scope="col" class="ps-3 py-3" style="min-width: 220px;">Provinsi</th>
                        <th scope="col" class="py-3" style="width: 130px;">Status</th>
                        <th scope="col" class="py-3" style="width: 150px;">Hotspot (7 Hari)</th>
                        <th scope="col" class="py-3" style="width: 140px;">Total Arsip</th>
                        <th scope="col" class="py-3" style="width: 130px;">Stasiun ISPU</th>
                        <th scope="col" class="py-3" style="width: 130px;">Warta Aktif</th>
                        <th scope="col" class="py-3" style="min-width: 160px;">Koordinat Pusat</th>
                        <th scope="col" class="py-3 pe-3 text-end" style="min-width: 156px;">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($provinces as $prov)
                        <tr data-region-row
                            data-search-name="{{ strtolower($prov->name) }}"
                            data-search-code="{{ strtolower($prov->code ?? '') }}">
                            <th scope="row" class="ps-3 fw-normal">
                                <div class="d-flex align-items-center gap-2">
                                    <span class="badge bg-mist text-info border border-soft fw-bold" style="font-size: 0.72rem;">
                                        {{ $prov->code ?? '-' }}
                                    </span>
                                    <span class="fw-semibold text-dark">{{ $prov->name }}</span>
                                </div>
                            </th>
                            <td>
                                <span class="badge badge-status-published d-inline-flex align-items-center gap-1">
                                    <i class="bi bi-check-circle-fill" aria-hidden="true"></i> Aktif Terpantau
                                </span>
                            </td>
                            <td>
                                @if ($prov->hotspots_7d_count > 0)
                                    <span class="fw-bold text-danger">{{ number_format($prov->hotspots_7d_count) }} titik</span>
                                @else
                                    <span class="text-secondary small">0 titik</span>
                                @endif
                            </td>
                            <td class="text-secondary fw-medium">{{ number_format($prov->hotspots_total_count) }}</td>
                            <td>
                                @if ($prov->stations_count > 0)
                                    <span class="badge badge-status-published">
                                        {{ $prov->stations_count }} Stasiun
                                    </span>
                                @else
                                    <span class="text-secondary-soft small fst-italic">0 Stasiun</span>
                                @endif
                            </td>
                            <td>
                                @if ($prov->active_announcements_count > 0)
                                    <span class="badge badge-status-draft">
                                        {{ $prov->active_announcements_count }} Rilis
                                    </span>
                                @else
                                    <span class="text-secondary-soft small fst-italic">0 Rilis</span>
                                @endif
                            </td>
                            <td>
                                <span class="region-coord-chip">
                                    {{ $prov->center_lat ?? '-' }}, {{ $prov->center_lng ?? '-' }}
                                </span>
                            </td>
                            <td class="pe-3 text-end">
                                <div class="btn-action-group">
                                    <button type="button" class="btn-action btn-action-view"
                                            title="Detail Wilayah {{ $prov->name }}"
                                            aria-label="Detail Wilayah {{ $prov->name }}"
                                            data-detail-trigger
                                            data-id="{{ $prov->id }}"
                                            data-name="{{ $prov->name }}"
                                            data-code="{{ $prov->code }}"
                                            data-slug="{{ $prov->slug }}"
                                            data-lat="{{ $prov->center_lat }}"
                                            data-lng="{{ $prov->center_lng }}"
                                            data-hotspots-7d="{{ $prov->hotspots_7d_count }}"
                                            data-hotspots-total="{{ $prov->hotspots_total_count }}"
                                            data-stations="{{ $prov->stations_count }}"
                                            data-announcements="{{ $prov->active_announcements_count }}">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </button>
                                    <button type="button" class="btn-action btn-action-edit"
                                            title="Edit Koordinat Wilayah {{ $prov->name }}"
                                            aria-label="Edit Koordinat Wilayah {{ $prov->name }}"
                                            data-edit-trigger
                                            data-id="{{ $prov->id }}"
                                            data-name="{{ $prov->name }}"
                                            data-code="{{ $prov->code }}"
                                            data-lat="{{ $prov->center_lat }}"
                                            data-lng="{{ $prov->center_lng }}"
                                            data-update-url="{{ route('admin.regions.update', $prov) }}">
                                        <i class="bi bi-pencil" aria-hidden="true"></i>
                                    </button>
                                    <a href="{{ route('hotspot.map', ['provinsi' => $prov->slug]) }}"
                                       class="btn-action"
                                       title="Buka Peta Hotspot {{ $prov->name }}"
                                       aria-label="Buka Peta Hotspot {{ $prov->name }}"
                                       target="_blank" rel="noopener">
                                        <i class="bi bi-map" aria-hidden="true"></i>
                                    </a>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="8" class="text-center py-4 text-secondary">Belum ada data provinsi yang terdaftar.</td>
                        </tr>
                    @endforelse
                    <tr id="regionTableNoMatch" class="d-none">
                        <td colspan="8" class="text-center py-4 text-secondary">
                            Tidak ada provinsi yang cocok dengan kata kunci pencarian Anda.
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    {{-- 5. Visual Peta Spasial Nasional Indonesia --}}
    <div class="panel p-3 p-md-4 mb-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
                <h2 class="h6 fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                    <i class="bi bi-map text-info" aria-hidden="true"></i>
                    <span>
                        {{ ($isRegionalAdmin ?? false) ? 'Peta Jangkar Geospasial Provinsi ' . ($provinces->first()?->name ?? '') : 'Peta Jangkar Geospasial Provinsi Indonesia' }}
                    </span>
                </h2>
                <p class="text-secondary small mb-0">
                    Titik koordinat pusat geografis yang menjadi referensi agregasi data spasial titik panas satelit NASA FIRMS dan stasiun sensor kualitas udara.
                </p>
            </div>
            <span class="badge badge-status-published px-2 py-1 small">
                <i class="bi bi-broadcast me-1" aria-hidden="true"></i>Observasi Aktif
            </span>
        </div>
        <div id="indonesiaRegionMap" class="regional-map-container"></div>
    </div>

    {{-- Modal Edit Wilayah --}}
    <div class="modal fade" id="editRegionModal" tabindex="-1" aria-labelledby="editRegionModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-sm">
                <form id="editRegionForm" method="POST" action="{{ old('region_form_mode') === 'edit' ? old('edit_action_url', '') : '' }}">
                    @csrf
                    @method('PUT')
                    <input type="hidden" name="region_form_mode" value="edit">
                    <input type="hidden" name="edit_action_url" id="edit_action_url" value="{{ old('region_form_mode') === 'edit' ? old('edit_action_url') : '' }}">
                    <div class="modal-header border-bottom border-soft pb-3">
                        <h5 class="modal-title h6 fw-bold text-dark d-flex align-items-center gap-2 mb-0" id="editRegionModalLabel">
                            <i class="bi bi-pencil-square text-primary" aria-hidden="true"></i>
                            <span>Edit Koordinat &amp; Informasi Wilayah</span>
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
                    </div>
                    <div class="modal-body py-3">
                        <div class="alert alert-warning border-warning border-opacity-25 bg-soft py-2 px-3 small mb-3">
                            <i class="bi bi-exclamation-triangle-fill me-1 text-warning" aria-hidden="true"></i>
                            <strong>Dampak Spasial:</strong> Perubahan koordinat pusat langsung memengaruhi pengelompokan otomatis titik panas NASA FIRMS ke wilayah provinsi ini.
                        </div>

                        @if (old('region_form_mode') === 'edit' && $errors->any())
                            <div class="alert alert-danger py-2 px-3 small mb-3" role="alert">
                                <ul class="mb-0 ps-3">
                                    @foreach ($errors->all() as $error)
                                        <li>{{ $error }}</li>
                                    @endforeach
                                </ul>
                            </div>
                        @endif

                        <div class="mb-3">
                            <label for="edit_name" class="form-label small fw-semibold">Nama Provinsi @if (! ($isRegionalAdmin ?? false))<span class="text-danger">*</span>@endif</label>
                            <input type="text"
                                   @if (! ($isRegionalAdmin ?? false)) name="name" required @else readonly disabled @endif
                                   id="edit_name"
                                   value="{{ old('region_form_mode') === 'edit' ? old('name') : '' }}"
                                   class="form-control @if ($isRegionalAdmin ?? false) bg-light @endif @if (old('region_form_mode') === 'edit' && $errors->has('name')) is-invalid @endif"
                                   style="min-height: 44px;">
                            @if (old('region_form_mode') === 'edit')
                                @error('name')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            @endif
                        </div>

                        <div class="mb-3">
                            <label for="edit_code" class="form-label small fw-semibold">Kode Singkatan Wilayah <small class="text-muted fw-normal">(Maks. 10 karakter)</small></label>
                            <input type="text"
                                   @if (! ($isRegionalAdmin ?? false)) name="code" @else readonly disabled @endif
                                   id="edit_code"
                                   value="{{ old('region_form_mode') === 'edit' ? old('code') : '' }}"
                                   class="form-control @if ($isRegionalAdmin ?? false) bg-light @endif @if (old('region_form_mode') === 'edit' && $errors->has('code')) is-invalid @endif"
                                   style="min-height: 44px;"
                                   placeholder="Contoh: KALBAR"
                                   maxlength="10">
                            @if (old('region_form_mode') === 'edit')
                                @error('code')
                                    <div class="invalid-feedback">{{ $message }}</div>
                                @enderror
                            @endif
                            @if ($isRegionalAdmin ?? false)
                                <div class="form-text small">Nama dan kode master provinsi dikunci untuk Admin Wilayah.</div>
                            @endif
                        </div>

                        <div class="row g-2 mb-2">
                            <div class="col-sm-6">
                                <label for="edit_lat" class="form-label small fw-semibold">Garis Lintang (Latitude)</label>
                                <input type="number" step="any" min="-11.5" max="7.0" name="center_lat" id="edit_lat"
                                       value="{{ old('region_form_mode') === 'edit' ? old('center_lat') : '' }}"
                                       class="form-control font-monospace small @if (old('region_form_mode') === 'edit' && $errors->has('center_lat')) is-invalid @endif"
                                       style="min-height: 44px;" placeholder="-1.500000">
                                @if (old('region_form_mode') === 'edit')
                                    @error('center_lat')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                @endif
                            </div>
                            <div class="col-sm-6">
                                <label for="edit_lng" class="form-label small fw-semibold">Garis Bujur (Longitude)</label>
                                <input type="number" step="any" min="94.0" max="142.0" name="center_lng" id="edit_lng"
                                       value="{{ old('region_form_mode') === 'edit' ? old('center_lng') : '' }}"
                                       class="form-control font-monospace small @if (old('region_form_mode') === 'edit' && $errors->has('center_lng')) is-invalid @endif"
                                       style="min-height: 44px;" placeholder="113.000000">
                                @if (old('region_form_mode') === 'edit')
                                    @error('center_lng')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                @endif
                            </div>
                        </div>
                        <div class="form-text small">Rentang wilayah Indonesia: Lintang -11.5 s/d 7.0 dan Bujur 94.0 s/d 142.0 (harus berpasangan jika diisi).</div>
                    </div>
                    <div class="modal-footer border-top border-soft pt-2">
                        <button type="button" class="btn btn-outline-secondary btn-touch px-3 rounded-3" data-bs-dismiss="modal">Batal</button>
                        <button type="submit" class="btn btn-primary btn-touch px-3 rounded-3 d-inline-flex align-items-center gap-1">
                            <i class="bi bi-check-lg" aria-hidden="true"></i>
                            <span>Simpan Perubahan</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    @if (! ($isRegionalAdmin ?? false))
        {{-- Modal Tambah Wilayah Baru --}}
        <div class="modal fade" id="createRegionModal" tabindex="-1" aria-labelledby="createRegionModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content border-0 shadow-sm">
                    <form method="POST" action="{{ route('admin.regions.store') }}">
                        @csrf
                        <input type="hidden" name="region_form_mode" value="create">
                        <div class="modal-header border-bottom border-soft pb-3">
                            <h5 class="modal-title h6 fw-bold text-dark d-flex align-items-center gap-2 mb-0" id="createRegionModalLabel">
                                <i class="bi bi-plus-circle text-primary" aria-hidden="true"></i>
                                <span>Tambah Wilayah Pemantauan Baru</span>
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
                        </div>
                        <div class="modal-body py-3">
                            @if (old('region_form_mode') === 'create' && $errors->any())
                                <div class="alert alert-danger py-2 px-3 small mb-3" role="alert">
                                    <ul class="mb-0 ps-3">
                                        @foreach ($errors->all() as $error)
                                            <li>{{ $error }}</li>
                                        @endforeach
                                    </ul>
                                </div>
                            @endif

                            <div class="mb-3">
                                <label for="create_name" class="form-label small fw-semibold">Nama Wilayah / Provinsi <span class="text-danger">*</span></label>
                                <input type="text" name="name" id="create_name"
                                       value="{{ old('region_form_mode') === 'create' ? old('name') : '' }}"
                                       class="form-control @if (old('region_form_mode') === 'create' && $errors->has('name')) is-invalid @endif"
                                       style="min-height: 44px;" placeholder="Contoh: Riau" required>
                                @if (old('region_form_mode') === 'create')
                                    @error('name')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                @endif
                            </div>

                            <div class="mb-3">
                                <label for="create_code" class="form-label small fw-semibold">Kode Singkatan</label>
                                <input type="text" name="code" id="create_code"
                                       value="{{ old('region_form_mode') === 'create' ? old('code') : '' }}"
                                       class="form-control @if (old('region_form_mode') === 'create' && $errors->has('code')) is-invalid @endif"
                                       style="min-height: 44px;" placeholder="Contoh: RIAU" maxlength="10">
                                @if (old('region_form_mode') === 'create')
                                    @error('code')
                                        <div class="invalid-feedback">{{ $message }}</div>
                                    @enderror
                                @endif
                            </div>

                            <div class="row g-2 mb-2">
                                <div class="col-sm-6">
                                    <label for="create_lat" class="form-label small fw-semibold">Latitude</label>
                                    <input type="number" step="any" min="-11.5" max="7.0" name="center_lat" id="create_lat"
                                           value="{{ old('region_form_mode') === 'create' ? old('center_lat') : '' }}"
                                           class="form-control font-monospace small @if (old('region_form_mode') === 'create' && $errors->has('center_lat')) is-invalid @endif"
                                           style="min-height: 44px;" placeholder="0.000000">
                                    @if (old('region_form_mode') === 'create')
                                        @error('center_lat')
                                            <div class="invalid-feedback">{{ $message }}</div>
                                        @enderror
                                    @endif
                                </div>
                                <div class="col-sm-6">
                                    <label for="create_lng" class="form-label small fw-semibold">Longitude</label>
                                    <input type="number" step="any" min="94.0" max="142.0" name="center_lng" id="create_lng"
                                           value="{{ old('region_form_mode') === 'create' ? old('center_lng') : '' }}"
                                           class="form-control font-monospace small @if (old('region_form_mode') === 'create' && $errors->has('center_lng')) is-invalid @endif"
                                           style="min-height: 44px;" placeholder="114.000000">
                                    @if (old('region_form_mode') === 'create')
                                        @error('center_lng')
                                            <div class="invalid-feedback">{{ $message }}</div>
                                        @enderror
                                    @endif
                                </div>
                            </div>
                            <div class="form-text small">Rentang wilayah Indonesia: Lintang -11.5 s/d 7.0 dan Bujur 94.0 s/d 142.0 (harus berpasangan jika diisi).</div>
                        </div>
                        <div class="modal-footer border-top border-soft pt-2">
                            <button type="button" class="btn btn-outline-secondary btn-touch px-3 rounded-3" data-bs-dismiss="modal">Batal</button>
                            <button type="submit" class="btn btn-primary btn-touch px-3 rounded-3 d-inline-flex align-items-center gap-1">
                                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                                <span>Simpan Wilayah</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    @endif

    {{-- Modal Detail Wilayah Spasial --}}
    <div class="modal fade" id="detailRegionModal" tabindex="-1" aria-labelledby="detailRegionModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-sm">
                <div class="modal-header border-bottom border-soft pb-3">
                    <h5 class="modal-title h6 fw-bold text-dark d-flex align-items-center gap-2 mb-0" id="detailRegionModalLabel">
                        <i class="bi bi-geo-alt text-info" aria-hidden="true"></i>
                        <span id="detailRegionTitle">Detail Wilayah</span>
                        <span class="badge badge-role-regional ms-1" id="detailRegionCode"></span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
                </div>
                <div class="modal-body py-3">
                    <div class="d-flex align-items-center justify-content-between p-2 rounded-2 bg-soft border border-soft mb-3">
                        <span class="small text-secondary">Status Pemantauan Sistem:</span>
                        <span class="badge badge-status-published d-inline-flex align-items-center gap-1">
                            <i class="bi bi-check-circle-fill"></i> Aktif Terpantau
                        </span>
                    </div>

                    <div class="row g-2 text-center mb-3">
                        <div class="col-6">
                            <div class="p-2 border border-soft rounded-2 bg-light">
                                <div class="h5 fw-bold text-danger mb-0" id="detailHotspots7d">0</div>
                                <div class="small text-secondary" style="font-size: 0.75rem;">Hotspot (7 Hari)</div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="p-2 border border-soft rounded-2 bg-light">
                                <div class="h5 fw-bold text-dark mb-0" id="detailHotspotsTotal">0</div>
                                <div class="small text-secondary" style="font-size: 0.75rem;">Total Arsip Hotspot</div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="p-2 border border-soft rounded-2 bg-light">
                                <div class="h5 fw-bold text-success mb-0" id="detailStations">0</div>
                                <div class="small text-secondary" style="font-size: 0.75rem;">Stasiun Udara Aktif</div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="p-2 border border-soft rounded-2 bg-light">
                                <div class="h5 fw-bold text-warning mb-0" id="detailAnnouncements">0</div>
                                <div class="small text-secondary" style="font-size: 0.75rem;">Pengumuman Aktif</div>
                            </div>
                        </div>
                    </div>

                    <div class="small text-secondary mb-3">
                        <div class="d-flex justify-content-between py-1 border-bottom border-soft">
                            <span>Titik Pusat (Latitude, Longitude):</span>
                            <span class="font-monospace fw-semibold text-dark" id="detailCoordinates">-</span>
                        </div>
                    </div>

                    <div class="d-grid gap-2">
                        <a href="#" id="detailMapLink" target="_blank" rel="noopener noreferrer" class="btn btn-outline-pine btn-touch px-3 rounded-3 d-flex align-items-center justify-content-center gap-1">
                            <i class="bi bi-map" aria-hidden="true"></i>
                            <span>Buka Hotspot Wilayah Ini di Peta Spasial</span>
                        </a>
                        <a href="#" id="detailAirQualityLink" target="_blank" rel="noopener noreferrer" class="btn btn-outline-secondary btn-touch px-3 rounded-3 d-flex align-items-center justify-content-center gap-1">
                            <i class="bi bi-wind" aria-hidden="true"></i>
                            <span>Pantau Kualitas Udara Wilayah Ini</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </div>


@endsection

@push('scripts')
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
    document.addEventListener('DOMContentLoaded', function () {
        // 1. Inisialisasi Peta Spasial Provinsi Indonesia
        const mapEl = document.getElementById('indonesiaRegionMap');
        if (mapEl && typeof L === 'undefined') {
            mapEl.innerHTML = '<div class="d-flex flex-column align-items-center justify-content-center h-100 text-center text-secondary p-4"><i class="bi bi-map fs-2 mb-2" aria-hidden="true"></i><div class="small fw-semibold text-dark">Peta tidak dapat dimuat</div><div class="small">Pustaka peta Leaflet sedang tidak tersedia. Periksa koneksi internet Anda.</div></div>';
        } else if (mapEl && typeof L !== 'undefined') {
            const map = L.map('indonesiaRegionMap', {
                scrollWheelZoom: false,
            }).setView([-2.2, 118.0], 4.5);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 18,
                attribution: '&copy; OpenStreetMap contributors | FireAware Indonesia'
            }).addTo(map);

            const provincesData = @json($provinces);
            const bounds = [];

            const buildRegionPopup = function (prov, lat, lng) {
                const wrapper = document.createElement('div');
                wrapper.style.fontFamily = 'Inter, sans-serif';
                wrapper.style.minWidth = '180px';
                wrapper.style.padding = '2px';

                const header = document.createElement('div');
                header.style.fontWeight = '700';
                header.style.color = '#1E242B';
                header.style.fontSize = '13px';
                header.style.marginBottom = '3px';
                header.textContent = (prov.name || '-') + ' ';

                const codeBadge = document.createElement('span');
                codeBadge.style.background = '#EBF3EE';
                codeBadge.style.color = '#1B4332';
                codeBadge.style.fontSize = '10px';
                codeBadge.style.padding = '1px 5px';
                codeBadge.style.borderRadius = '3px';
                codeBadge.textContent = prov.code || '-';
                header.appendChild(codeBadge);
                wrapper.appendChild(header);

                const coord = document.createElement('div');
                coord.style.fontSize = '11px';
                coord.style.color = '#525C68';
                coord.style.marginBottom = '6px';
                coord.textContent = `Koordinat: ${lat.toFixed(2)}, ${lng.toFixed(2)}`;
                wrapper.appendChild(coord);

                const stats = document.createElement('div');
                stats.style.fontSize = '11px';
                stats.style.marginBottom = '8px';

                const hotspotSpan = document.createElement('span');
                hotspotSpan.style.color = '#B91C1C';
                hotspotSpan.style.fontWeight = '600';
                hotspotSpan.textContent = `${Number(prov.hotspots_7d_count || 0)} Hotspot`;
                stats.appendChild(hotspotSpan);
                stats.appendChild(document.createTextNode(' (7 hari)'));
                stats.appendChild(document.createElement('br'));

                const stationSpan = document.createElement('span');
                stationSpan.style.color = '#1A6B61';
                stationSpan.style.fontWeight = '600';
                stationSpan.textContent = `${Number(prov.stations_count || 0)} Stasiun Udara`;
                stats.appendChild(stationSpan);
                stats.appendChild(document.createTextNode(' \u2022 '));

                const announcementSpan = document.createElement('span');
                announcementSpan.style.color = '#9A3412';
                announcementSpan.style.fontWeight = '600';
                announcementSpan.textContent = `${Number(prov.active_announcements_count || 0)} Warta`;
                stats.appendChild(announcementSpan);
                wrapper.appendChild(stats);

                const link = document.createElement('a');
                link.href = '/peta-hotspot?provinsi=' + encodeURIComponent(prov.slug || '');
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.style.display = 'inline-block';
                link.style.fontSize = '11px';
                link.style.fontWeight = '600';
                link.style.background = '#C2410C';
                link.style.color = '#fff';
                link.style.padding = '5px 10px';
                link.style.borderRadius = '4px';
                link.style.textDecoration = 'none';
                link.textContent = 'Buka di Peta Publik';
                wrapper.appendChild(link);

                return wrapper;
            };

            provincesData.forEach(function (prov) {
                const lat = parseFloat(prov.center_lat);
                const lng = parseFloat(prov.center_lng);
                if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
                    bounds.push([lat, lng]);
                    const hasHotspots = Number(prov.hotspots_7d_count || 0) > 0;
                    const marker = L.circleMarker([lat, lng], {
                        radius: 8,
                        fillColor: hasHotspots ? '#E05A2B' : '#1B4332',
                        color: '#ffffff',
                        weight: 2,
                        opacity: 1,
                        fillOpacity: 0.92
                    }).addTo(map);

                    marker.bindPopup(buildRegionPopup(prov, lat, lng));
                }
            });

            if (bounds.length > 1) {
                map.fitBounds(bounds, { padding: [24, 24], maxZoom: 6 });
            } else if (bounds.length === 1) {
                map.setView(bounds[0], 6);
            }
        }
        // 2. Modal Handler: Edit Wilayah
        const editModalEl = document.getElementById('editRegionModal');
        const editForm = document.getElementById('editRegionForm');
        const editActionUrlInput = document.getElementById('edit_action_url');
        const editName = document.getElementById('edit_name');
        const editCode = document.getElementById('edit_code');
        const editLat = document.getElementById('edit_lat');
        const editLng = document.getElementById('edit_lng');

        document.querySelectorAll('[data-edit-trigger]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const url = this.getAttribute('data-update-url');
                const name = this.getAttribute('data-name');
                const code = this.getAttribute('data-code');
                const lat = this.getAttribute('data-lat');
                const lng = this.getAttribute('data-lng');

                if (editForm) editForm.action = url;
                if (editActionUrlInput) editActionUrlInput.value = url || '';
                if (editName) editName.value = name || '';
                if (editCode) editCode.value = code || '';
                if (editLat) editLat.value = lat || '';
                if (editLng) editLng.value = lng || '';

                if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                    const bsModal = bootstrap.Modal.getOrCreateInstance(editModalEl);
                    bsModal.show();
                }
            });
        });

        @if ($errors->any() && old('region_form_mode') === 'edit')
            if (editModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                bootstrap.Modal.getOrCreateInstance(editModalEl).show();
            }
        @elseif ($errors->any() && old('region_form_mode') === 'create')
            const createModalEl = document.getElementById('createRegionModal');
            if (createModalEl && typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                bootstrap.Modal.getOrCreateInstance(createModalEl).show();
            }
        @endif

        // 3. Modal Handler: Detail Wilayah
        const detailModalEl = document.getElementById('detailRegionModal');
        const detailTitle = document.getElementById('detailRegionTitle');
        const detailCode = document.getElementById('detailRegionCode');
        const detailHotspots7d = document.getElementById('detailHotspots7d');
        const detailHotspotsTotal = document.getElementById('detailHotspotsTotal');
        const detailStations = document.getElementById('detailStations');
        const detailAnnouncements = document.getElementById('detailAnnouncements');
        const detailCoordinates = document.getElementById('detailCoordinates');
        const detailMapLink = document.getElementById('detailMapLink');
        const detailAirQualityLink = document.getElementById('detailAirQualityLink');

        document.querySelectorAll('[data-detail-trigger]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const name = this.getAttribute('data-name');
                const code = this.getAttribute('data-code') || '-';
                const slug = this.getAttribute('data-slug');
                const lat = this.getAttribute('data-lat') || '-';
                const lng = this.getAttribute('data-lng') || '-';
                const h7d = this.getAttribute('data-hotspots-7d') || '0';
                const hTot = this.getAttribute('data-hotspots-total') || '0';
                const st = this.getAttribute('data-stations') || '0';
                const ann = this.getAttribute('data-announcements') || '0';

                if (detailTitle) detailTitle.textContent = name;
                if (detailCode) detailCode.textContent = code;
                if (detailHotspots7d) detailHotspots7d.textContent = Number(h7d).toLocaleString();
                if (detailHotspotsTotal) detailHotspotsTotal.textContent = Number(hTot).toLocaleString();
                if (detailStations) detailStations.textContent = st + ' Stasiun';
                if (detailAnnouncements) detailAnnouncements.textContent = ann + ' Rilis';
                if (detailCoordinates) detailCoordinates.textContent = lat + ', ' + lng;

                if (detailMapLink) detailMapLink.href = '/peta-hotspot?provinsi=' + encodeURIComponent(slug || '');
                if (detailAirQualityLink) detailAirQualityLink.href = '/kualitas-udara?provinsi=' + encodeURIComponent(slug || '');

                if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                    const bsModal = bootstrap.Modal.getOrCreateInstance(detailModalEl);
                    bsModal.show();
                }
            });
        });

        // 4. Filter Pencarian Cepat Provinsi & Toggle Tabel/Kartu (Super Admin)
        const regionSearchInput = document.getElementById('regionSearchInput');
        const clearRegionSearch = document.getElementById('clearRegionSearch');
        const regionMatchCount = document.getElementById('regionMatchCount');
        const regionFilterEmpty = document.getElementById('regionFilterEmpty');
        const regionTableNoMatch = document.getElementById('regionTableNoMatch');
        const regionTablePanel = document.getElementById('regionTablePanel');
        const regionCardGrid = document.getElementById('regionCardGrid');
        const viewButtons = Array.from(document.querySelectorAll('[data-region-view-btn]'));
        const regionCards = Array.from(document.querySelectorAll('[data-region-card]'));
        const regionRows = Array.from(document.querySelectorAll('[data-region-row]'));

        if (viewButtons.length > 0 && regionTablePanel && regionCardGrid) {
            const setRegionView = function (mode) {
                const isGrid = mode === 'grid';
                regionCardGrid.classList.toggle('d-none', !isGrid);
                regionTablePanel.classList.toggle('d-none', isGrid);

                viewButtons.forEach(function (btn) {
                    const active = btn.getAttribute('data-region-view-btn') === mode;
                    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                    btn.classList.toggle('btn-primary', active);
                    btn.classList.toggle('btn-outline-secondary', !active);
                });

                if (regionFilterEmpty && regionSearchInput) {
                    const term = regionSearchInput.value.trim().toLowerCase();
                    const visibleCards = regionCards.filter(function (c) { return !c.classList.contains('d-none'); }).length;
                    regionFilterEmpty.classList.toggle('d-none', !isGrid || term === '' || visibleCards > 0);
                }
            };

            viewButtons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    setRegionView(this.getAttribute('data-region-view-btn'));
                });
            });
        }

        if (regionSearchInput) {
            const totalRegions = regionRows.length || regionCards.length;
            const applyRegionFilter = function () {
                const term = regionSearchInput.value.trim().toLowerCase();
                let visibleCardCount = 0;
                let visibleRowCount = 0;

                regionCards.forEach(function (card) {
                    const name = card.getAttribute('data-search-name') || '';
                    const code = card.getAttribute('data-search-code') || '';
                    const matched = term === '' || name.includes(term) || code.includes(term);
                    card.classList.toggle('d-none', !matched);
                    if (matched) visibleCardCount += 1;
                });

                regionRows.forEach(function (row) {
                    const name = row.getAttribute('data-search-name') || '';
                    const code = row.getAttribute('data-search-code') || '';
                    const matched = term === '' || name.includes(term) || code.includes(term);
                    row.classList.toggle('d-none', !matched);
                    if (matched) visibleRowCount += 1;
                });

                const visibleCount = regionRows.length > 0 ? visibleRowCount : visibleCardCount;

                if (regionMatchCount) {
                    regionMatchCount.textContent = `Menampilkan ${visibleCount} dari ${totalRegions} provinsi`;
                }
                if (regionFilterEmpty) {
                    const isGridActive = regionCardGrid && !regionCardGrid.classList.contains('d-none');
                    regionFilterEmpty.classList.toggle('d-none', !isGridActive || visibleCount > 0);
                }
                if (regionTableNoMatch) {
                    regionTableNoMatch.classList.toggle('d-none', visibleRowCount > 0 || regionRows.length === 0);
                }
            };

            regionSearchInput.addEventListener('input', applyRegionFilter);
            if (clearRegionSearch) {
                clearRegionSearch.addEventListener('click', function () {
                    regionSearchInput.value = '';
                    applyRegionFilter();
                    regionSearchInput.focus();
                });
            }
        }

    });
</script>
@endpush

