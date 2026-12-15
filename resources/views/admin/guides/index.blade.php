@extends('layouts.admin')

@section('title', 'Kelola Panduan Keselamatan - Admin FireAware')
@section('page_title', 'Panduan Keselamatan')

@section('content')
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
            <h1 class="h4 mb-1 fw-semibold">Kelola Panduan Keselamatan</h1>
            <p class="text-secondary-soft mb-0">
                Kelola artikel edukasi mitigasi asap dan protokol keselamatan masyarakat Indonesia.
            </p>
        </div>
        <div>
            <a href="{{ route('admin.guides.create') }}" class="btn btn-primary btn-touch px-3 rounded-3 d-inline-flex align-items-center gap-2">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                <span>Tambah Panduan Baru</span>
            </a>
        </div>
    </div>

    {{-- Statistik Ringkas --}}
    <div class="row g-3 mb-4">
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-primary">
                        <i class="bi bi-journal-text"></i>
                    </span>
                    <div>
                        <div class="stat-value">{{ $stats['total'] }}</div>
                        <div class="stat-label text-secondary-soft">Total Panduan</div>
                    </div>
                </div>
            </div>
        </div>
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-success">
                        <i class="bi bi-check-circle"></i>
                    </span>
                    <div>
                        <div class="stat-value text-success">{{ $stats['published'] }}</div>
                        <div class="stat-label text-secondary-soft">Published (Tayang)</div>
                    </div>
                </div>
            </div>
        </div>
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-warning">
                        <i class="bi bi-pencil-square"></i>
                    </span>
                    <div>
                        <div class="stat-value text-warning">{{ $stats['draft'] }}</div>
                        <div class="stat-label text-secondary-soft">Draft</div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    {{-- Filter & Pencarian Admin --}}
    <search class="panel d-block p-3 mb-4" aria-label="Filter panduan keselamatan">
        <form method="GET" action="{{ route('admin.guides.index') }}" class="row g-2 align-items-center">
            <div class="col-md-4">
                <div class="input-group">
                    <span class="input-group-text bg-white border-end-0 text-secondary-soft" style="min-height: 44px;">
                        <i class="bi bi-search" aria-hidden="true"></i>
                    </span>
                    <input type="search"
                           name="q"
                           value="{{ $search }}"
                           class="form-control border-start-0 ps-0"
                           style="min-height: 44px;"
                           aria-label="Cari judul atau sumber panduan"
                           placeholder="Cari judul atau sumber...">
                </div>
            </div>

            <div class="col-md-3">
                <select name="kategori" class="form-select" style="min-height: 44px;" aria-label="Filter kategori panduan" onchange="this.form.submit()">
                    <option value="">Semua Kategori</option>
                    @foreach ($categories as $slug => $meta)
                        <option value="{{ $slug }}" {{ $filterCategory === $slug ? 'selected' : '' }}>
                            {{ $meta['name'] }}
                        </option>
                    @endforeach
                </select>
            </div>

            <div class="col-md-3">
                <select name="status" class="form-select" style="min-height: 44px;" aria-label="Filter status panduan" onchange="this.form.submit()">
                    <option value="">Semua Status</option>
                    <option value="published" {{ $filterStatus === 'published' ? 'selected' : '' }}>Published</option>
                    <option value="draft" {{ $filterStatus === 'draft' ? 'selected' : '' }}>Draft</option>
                </select>
            </div>

            <div class="col-md-2 d-flex gap-2">
                <button type="submit" class="btn btn-secondary btn-touch w-100 rounded-3">Filter</button>
                @if ($search !== '' || $filterCategory !== '' || $filterStatus !== '')
                    <a href="{{ route('admin.guides.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3" title="Reset filter" aria-label="Reset filter">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                    </a>
                @endif
            </div>
        </form>
    </search>

    {{-- Tabel Daftar Panduan --}}
    <div class="panel overflow-hidden">
        <div class="px-3 py-3 border-bottom border-soft d-flex align-items-center justify-content-between gap-2">
            <h2 id="guides-table-heading" class="h6 fw-bold mb-0 text-dark">Daftar Panduan Keselamatan</h2>
            <span class="badge bg-mist text-primary border border-soft">{{ $guides->total() }} Panduan</span>
        </div>
        @if ($guides->isNotEmpty())
            <div tabindex="0" role="region" aria-labelledby="guides-table-heading" class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead class="bg-soft">
                        <tr>
                            <th scope="col" style="width: 80px;" class="ps-3 text-center">Visual</th>
                            <th scope="col" style="min-width: 280px;">Judul &amp; Ringkasan</th>
                            <th scope="col" style="min-width: 160px;">Kategori</th>
                            <th scope="col" style="min-width: 160px;">Sumber Rujukan</th>
                            <th scope="col" class="text-center" style="width: 120px;">Status</th>
                            <th scope="col" style="width: 130px;">Waktu Terbit</th>
                            <th scope="col" class="text-end pe-3" style="min-width: 156px;">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($guides as $guide)
                            <tr>
                                <td class="ps-3 text-center">
                                    <img src="{{ $guide->thumbnailImage() }}"
                                         alt="{{ $guide->thumbnailAlt() }}"
                                         width="64"
                                         height="44"
                                         class="content-table-thumb shadow-sm"
                                         loading="lazy">
                                </td>
                                <th scope="row" class="fw-normal">
                                    <a href="{{ route('admin.guides.show', $guide) }}" class="fw-semibold text-dark text-decoration-none d-block mb-1">
                                        {{ $guide->title }}
                                    </a>
                                    <div class="small text-secondary-soft text-truncate" style="max-width: 360px;">
                                        {{ $guide->summary }}
                                    </div>
                                </th>
                                <td>
                                    <span class="badge bg-light text-primary border border-soft fw-medium">
                                        <i class="bi {{ $guide->categoryIcon() }} me-1"></i>
                                        {{ $guide->categoryLabel() }}
                                    </span>
                                </td>
                                <td>
                                    <div class="small fw-medium text-dark">{{ $guide->source_name }}</div>
                                    @if ($guide->source_url)
                                        <a href="{{ $guide->source_url }}" target="_blank" rel="noopener noreferrer" class="small text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                            <i class="bi bi-box-arrow-up-right" style="font-size: 0.75rem;"></i>
                                            <span>Rujukan</span>
                                        </a>
                                    @endif
                                </td>
                                <td class="text-center">
                                    @if ($guide->isScheduled())
                                        <span class="badge badge-status-scheduled d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-calendar-event" aria-hidden="true"></i>
                                            <span>Terjadwal</span>
                                        </span>
                                    @elseif ($guide->isLivePublic())
                                        <span class="badge badge-status-published d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-check-circle-fill" aria-hidden="true"></i>
                                            <span>Published</span>
                                        </span>
                                    @else
                                        <span class="badge badge-status-draft d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-clock" aria-hidden="true"></i>
                                            <span>Draft</span>
                                        </span>
                                    @endif
                                </td>
                                <td>
                                    <div class="small text-secondary-soft fw-medium">
                                        {{ $guide->effectiveDate()->isoFormat('D MMM Y') }}
                                    </div>
                                    <div class="small text-muted" style="font-size: .75rem;">
                                        <i class="bi bi-clock me-1" aria-hidden="true"></i>{{ $guide->reading_time_minutes }} mnt baca
                                    </div>
                                </td>
                                <td class="text-end pe-3">
                                    <div class="btn-action-group" role="group" aria-label="Aksi untuk {{ $guide->title }}">
                                        <a href="{{ route('admin.guides.show', $guide) }}"
                                           class="btn-action btn-action-view"
                                           aria-label="Lihat detail panduan {{ $guide->title }}"
                                           title="Lihat Detail Panduan">
                                            <i class="bi bi-eye" aria-hidden="true"></i>
                                        </a>
                                        <a href="{{ route('admin.guides.edit', $guide) }}"
                                           class="btn-action btn-action-edit"
                                           aria-label="Edit panduan {{ $guide->title }}"
                                           title="Edit Panduan">
                                            <i class="bi bi-pencil" aria-hidden="true"></i>
                                        </a>
                                        <button type="button"
                                                class="btn-action btn-action-delete"
                                                data-delete-url="{{ route('admin.guides.destroy', $guide) }}"
                                                data-delete-title="{{ $guide->title }}"
                                                data-delete-type="panduan keselamatan"
                                                aria-label="Hapus panduan {{ $guide->title }}"
                                                title="Hapus Panduan">
                                            <i class="bi bi-trash" aria-hidden="true"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>

            @if ($guides->hasPages())
                <div class="p-3 border-top border-soft d-flex justify-content-center">
                    {{ $guides->links('pagination::bootstrap-5') }}
                </div>
            @endif
        @else
            <div class="p-5 text-center">
                <i class="bi bi-journal-x mb-2 text-secondary-soft" style="font-size: 2.2rem;"></i>
                <h3 class="h6 fw-semibold mb-1">Belum ada panduan keselamatan</h3>
                <p class="text-secondary-soft small mb-3">
                    @if ($search !== '' || $filterCategory !== '' || $filterStatus !== '')
                        Tidak ada panduan yang cocok dengan filter yang Anda gunakan.
                    @else
                        Mulai tambahkan panduan edukasi keselamatan masyarakat.
                    @endif
                </p>
                <div class="d-flex justify-content-center flex-wrap gap-2">
                    @if ($search !== '' || $filterCategory !== '' || $filterStatus !== '')
                        <a href="{{ route('admin.guides.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3">
                            <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i> Reset Filter
                        </a>
                    @endif
                    <a href="{{ route('admin.guides.create') }}" class="btn btn-primary btn-touch px-3 rounded-3">
                        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Tambah Panduan Sekarang
                    </a>
                </div>
            </div>
        @endif
    </div>

    @include('admin.partials.delete-modal')
@endsection
