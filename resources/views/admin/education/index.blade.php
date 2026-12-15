@extends('layouts.admin')

@section('title', 'Kelola Edukasi Karhutla - Admin FireAware')
@section('page_title', 'Edukasi Karhutla')

@section('content')
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
            <h1 class="h4 mb-1 fw-semibold">Kelola Artikel Edukasi Karhutla</h1>
            <p class="text-secondary-soft mb-0">
                Materi literasi sains, ekosistem gambut, dan pencegahan kebakaran hutan.
            </p>
        </div>
        <div>
            <a href="{{ route('admin.education.create') }}" class="btn btn-primary btn-touch px-3 rounded-3 d-inline-flex align-items-center gap-2">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                <span>Tambah Artikel Edukasi</span>
            </a>
        </div>
    </div>

    {{-- Statistik --}}
    <div class="row g-3 mb-4">
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-primary">
                        <i class="bi bi-book"></i>
                    </span>
                    <div>
                        <div class="stat-value">{{ $stats['total'] }}</div>
                        <div class="stat-label text-secondary-soft">Total Artikel</div>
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
                        <div class="stat-label text-secondary-soft">Published</div>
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

    {{-- Filter Toolbar --}}
    <search class="panel d-block p-3 mb-4" aria-label="Filter artikel edukasi">
        <form method="GET" action="{{ route('admin.education.index') }}" class="row g-2 align-items-center">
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
                           aria-label="Cari judul atau penulis artikel"
                           placeholder="Cari judul atau penulis...">
                </div>
            </div>

            <div class="col-md-3">
                <select name="kategori" class="form-select" style="min-height: 44px;" aria-label="Filter kategori edukasi" onchange="this.form.submit()">
                    <option value="">Semua Kategori</option>
                    @foreach ($categories as $slug => $meta)
                        <option value="{{ $slug }}" {{ $filterCategory === $slug ? 'selected' : '' }}>
                            {{ $meta['name'] }}
                        </option>
                    @endforeach
                </select>
            </div>

            <div class="col-md-3">
                <select name="status" class="form-select" style="min-height: 44px;" aria-label="Filter status edukasi" onchange="this.form.submit()">
                    <option value="">Semua Status</option>
                    <option value="published" {{ $filterStatus === 'published' ? 'selected' : '' }}>Published</option>
                    <option value="draft" {{ $filterStatus === 'draft' ? 'selected' : '' }}>Draft</option>
                </select>
            </div>

            <div class="col-md-2 d-flex gap-2">
                <button type="submit" class="btn btn-secondary btn-touch w-100 rounded-3">Filter</button>
                @if ($search !== '' || $filterCategory !== '' || $filterStatus !== '')
                    <a href="{{ route('admin.education.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3" title="Reset filter" aria-label="Reset filter">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                    </a>
                @endif
            </div>
        </form>
    </search>

    {{-- Tabel Artikel Edukasi --}}
    <div class="panel overflow-hidden">
        <div class="px-3 py-3 border-bottom border-soft d-flex align-items-center justify-content-between gap-2">
            <h2 id="education-table-heading" class="h6 fw-bold mb-0 text-dark">Daftar Artikel Edukasi Karhutla</h2>
            <span class="badge bg-mist text-primary border border-soft">{{ $articles->total() }} Artikel</span>
        </div>
        @if ($articles->isNotEmpty())
            <div tabindex="0" role="region" aria-labelledby="education-table-heading" class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead class="bg-soft">
                        <tr>
                            <th scope="col" style="width: 80px;" class="ps-3 text-center">Visual</th>
                            <th scope="col" style="min-width: 280px;">Judul &amp; Penulis</th>
                            <th scope="col" style="min-width: 160px;">Kategori</th>
                            <th scope="col" class="text-center" style="width: 120px;">Status</th>
                            <th scope="col" style="width: 130px;">Waktu Terbit</th>
                            <th scope="col" class="text-end pe-3" style="min-width: 156px;">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($articles as $art)
                            <tr>
                                <td class="ps-3 text-center">
                                    <img src="{{ $art->imageUrl() ?? $art->displayImageUrl() }}"
                                         alt="{{ $art->displayImageAlt() }}"
                                         width="64"
                                         height="44"
                                         class="content-table-thumb shadow-sm"
                                         loading="lazy">
                                </td>
                                <th scope="row" class="fw-normal">
                                    <a href="{{ route('admin.education.show', $art) }}" class="fw-semibold text-dark text-decoration-none d-block mb-1">
                                        {{ $art->title }}
                                        @if ($art->is_demo)
                                            <span class="badge-demo py-0 px-2 ms-1">DEMO</span>
                                        @endif
                                    </a>
                                    <div class="small text-secondary-soft">
                                        @if ($art->source_name)
                                            <span class="text-dark fw-medium">{{ $art->source_name }}</span>
                                            @if ($art->author)
                                                &bull; <span class="text-secondary-soft">{{ $art->author }}</span>
                                            @endif
                                        @else
                                            Oleh: {{ $art->author ?? 'Tim Redaksi' }}
                                        @endif
                                    </div>
                                </th>
                                <td>
                                    <span class="badge bg-light text-primary border border-soft fw-medium">
                                        <i class="bi {{ $art->categoryIcon() }} me-1"></i>
                                        {{ $art->categoryLabel() }}
                                    </span>
                                </td>
                                <td class="text-center">
                                    @if ($art->isScheduled())
                                        <span class="badge badge-status-scheduled d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-calendar-event" aria-hidden="true"></i>
                                            <span>Terjadwal</span>
                                        </span>
                                    @elseif ($art->isLivePublic())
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
                                        {{ $art->effectiveDate()->isoFormat('D MMM Y') }}
                                    </div>
                                    <div class="small text-muted" style="font-size: .75rem;">
                                        <i class="bi bi-clock me-1" aria-hidden="true"></i>{{ $art->reading_time_minutes }} mnt baca
                                    </div>
                                </td>
                                <td class="text-end pe-3">
                                    <div class="btn-action-group" role="group" aria-label="Aksi untuk {{ $art->title }}">
                                        <a href="{{ route('admin.education.show', $art) }}"
                                           class="btn-action btn-action-view"
                                           aria-label="Lihat detail artikel {{ $art->title }}"
                                           title="Lihat Detail Artikel">
                                            <i class="bi bi-eye" aria-hidden="true"></i>
                                        </a>
                                        <a href="{{ route('admin.education.edit', $art) }}"
                                           class="btn-action btn-action-edit"
                                           aria-label="Edit artikel {{ $art->title }}"
                                           title="Edit Artikel">
                                            <i class="bi bi-pencil" aria-hidden="true"></i>
                                        </a>
                                        <button type="button"
                                                class="btn-action btn-action-delete"
                                                data-delete-url="{{ route('admin.education.destroy', $art) }}"
                                                data-delete-title="{{ $art->title }}"
                                                data-delete-type="artikel edukasi"
                                                aria-label="Hapus artikel {{ $art->title }}"
                                                title="Hapus Artikel">
                                            <i class="bi bi-trash" aria-hidden="true"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>

            @if ($articles->hasPages())
                <div class="p-3 border-top border-soft d-flex justify-content-center">
                    {{ $articles->links('pagination::bootstrap-5') }}
                </div>
            @endif
        @else
            <div class="p-5 text-center">
                <i class="bi bi-book mb-2 text-secondary-soft" style="font-size: 2.2rem;"></i>
                <h3 class="h6 fw-semibold mb-1">Belum ada artikel edukasi</h3>
                <p class="text-secondary-soft small mb-3">
                    @if ($search !== '' || $filterCategory !== '' || $filterStatus !== '')
                        Tidak ada artikel yang cocok dengan filter yang Anda gunakan.
                    @else
                        Mulai tambahkan materi literasi karhutla dan ekosistem gambut.
                    @endif
                </p>
                <div class="d-flex justify-content-center flex-wrap gap-2">
                    @if ($search !== '' || $filterCategory !== '' || $filterStatus !== '')
                        <a href="{{ route('admin.education.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3">
                            <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i> Reset Filter
                        </a>
                    @endif
                    <a href="{{ route('admin.education.create') }}" class="btn btn-primary btn-touch px-3 rounded-3">
                        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Tambah Artikel Sekarang
                    </a>
                </div>
            </div>
        @endif
    </div>

    @include('admin.partials.delete-modal')
@endsection
