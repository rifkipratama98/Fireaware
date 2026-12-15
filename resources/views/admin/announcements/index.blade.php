@extends('layouts.admin')

@section('title', 'Kelola Pengumuman & Peringatan - Admin FireAware')
@section('page_title', 'Pengumuman')

@section('content')
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
            @if ($isRegionalAdmin ?? false)
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <span class="badge bg-mist text-primary border border-soft px-2 py-1 fw-semibold">
                        <i class="bi bi-geo-alt-fill text-danger me-1" aria-hidden="true"></i>
                        Posko Wilayah: {{ $provinces->first()?->name ?? 'Provinsi Anda' }}
                    </span>
                </div>
            @endif
            <h1 class="h4 mb-1 fw-semibold">Kelola Pengumuman &amp; Peringatan Dini</h1>
            <p class="text-secondary-soft mb-0">
                @if ($isRegionalAdmin ?? false)
                    Pemberitahuan resmi kebencanaan khusus wilayah {{ $provinces->first()?->name ?? 'Provinsi Anda' }}.
                @else
                    Pemberitahuan resmi kebencanaan, status kedaruratan karhutla, dan peringatan cuaca.
                @endif
            </p>
        </div>
        <div>
            <a href="{{ route('admin.announcements.create') }}" class="btn btn-primary btn-touch px-3 rounded-3 d-inline-flex align-items-center gap-2">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                <span>Tambah Pengumuman Baru</span>
            </a>
        </div>
    </div>

    {{-- Statistik --}}
    <div class="row g-3 mb-4">
        <div class="col-sm-4">
            <div class="stat-card p-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-primary">
                        <i class="bi bi-megaphone"></i>
                    </span>
                    <div>
                        <div class="stat-value">{{ $stats['total'] }}</div>
                        <div class="stat-label text-secondary-soft">Total Pengumuman</div>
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
    <search class="panel d-block p-3 mb-4" aria-label="Filter pengumuman">
        <form method="GET" action="{{ route('admin.announcements.index') }}" class="row g-2 align-items-center">
            <div class="{{ ($isRegionalAdmin ?? false) ? 'col-md-4' : 'col-md-3' }}">
                <div class="input-group">
                    <span class="input-group-text bg-white border-end-0 text-secondary-soft" style="min-height: 44px;">
                        <i class="bi bi-search" aria-hidden="true"></i>
                    </span>
                    <input type="search"
                           name="q"
                           value="{{ $search }}"
                           class="form-control border-start-0 ps-0"
                           style="min-height: 44px;"
                           aria-label="Cari pengumuman"
                           placeholder="Cari pengumuman...">
                </div>
            </div>

            @if (! ($isRegionalAdmin ?? false))
                <div class="col-md-3">
                    <select name="provinsi_id" class="form-select" style="min-height: 44px;" aria-label="Filter wilayah provinsi" onchange="this.form.submit()">
                        <option value="">Semua Wilayah</option>
                        <option value="nasional" {{ (string)$filterProvince === 'nasional' ? 'selected' : '' }}>
                            Seluruh Wilayah Indonesia (Nasional)
                        </option>
                        @foreach ($provinces as $prov)
                            <option value="{{ $prov->id }}" {{ (string)$filterProvince === (string)$prov->id ? 'selected' : '' }}>
                                {{ $prov->name }}
                            </option>
                        @endforeach
                    </select>
                </div>
            @endif

            <div class="{{ ($isRegionalAdmin ?? false) ? 'col-md-3' : 'col-md-2' }}">
                <select name="level" class="form-select" style="min-height: 44px;" aria-label="Filter tingkat peringatan" onchange="this.form.submit()">
                    <option value="">Semua Level</option>
                    @foreach ($levels as $lvlKey => $meta)
                        <option value="{{ $lvlKey }}" {{ (string)$filterLevel === (string)$lvlKey ? 'selected' : '' }}>
                            {{ $meta['label'] }}
                        </option>
                    @endforeach
                </select>
            </div>

            <div class="{{ ($isRegionalAdmin ?? false) ? 'col-md-3' : 'col-md-2' }}">
                <select name="status" class="form-select" style="min-height: 44px;" aria-label="Filter status publikasi" onchange="this.form.submit()">
                    <option value="">Semua Status</option>
                    <option value="published" {{ $filterStatus === 'published' ? 'selected' : '' }}>Published</option>
                    <option value="draft" {{ $filterStatus === 'draft' ? 'selected' : '' }}>Draft</option>
                </select>
            </div>

            <div class="col-md-2 d-flex gap-2">
                <button type="submit" class="btn btn-secondary btn-touch w-100 rounded-3">Filter</button>
                @if ($search !== '' || $filterProvince || $filterLevel || $filterStatus !== '')
                    <a href="{{ route('admin.announcements.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3" title="Reset filter" aria-label="Reset filter">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                    </a>
                @endif
            </div>
        </form>
    </search>

    {{-- Tabel Pengumuman --}}
    <div class="panel overflow-hidden">
        <div class="px-3 py-3 border-bottom border-soft d-flex align-items-center justify-content-between gap-2">
            <h2 id="announcements-table-heading" class="h6 fw-bold mb-0 text-dark">Daftar Warta &amp; Peringatan Dini</h2>
            <span class="badge bg-mist text-primary border border-soft">{{ $announcements->total() }} Warta</span>
        </div>
        @if ($announcements->isNotEmpty())
            <div tabindex="0" role="region" aria-labelledby="announcements-table-heading" class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead class="bg-soft">
                        <tr>
                            <th scope="col" style="min-width: 280px;" class="ps-3">Warta &amp; Ringkasan</th>
                            <th scope="col" style="width: 120px;">Tingkat</th>
                            @if (! ($isRegionalAdmin ?? false))
                                <th scope="col" style="min-width: 160px;">Wilayah</th>
                            @endif
                            <th scope="col" style="min-width: 160px;">Penerbit Resmi</th>
                            <th scope="col" class="text-center" style="width: 120px;">Status</th>
                            <th scope="col" style="width: 130px;">Waktu Rilis</th>
                            <th scope="col" class="text-end pe-3" style="min-width: 156px;">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($announcements as $ann)
                            <tr>
                                <th scope="row" class="ps-3 fw-normal">
                                    <a href="{{ route('admin.announcements.show', $ann) }}" class="fw-semibold text-dark text-decoration-none d-block mb-1">
                                        {{ $ann->title }}
                                        @if ($ann->is_demo)
                                            <span class="badge-demo py-0 px-2 ms-1">DEMO</span>
                                        @endif
                                    </a>
                                    <div class="small text-secondary-soft text-truncate" style="max-width: 340px;">
                                        {{ $ann->excerpt(100) }}
                                    </div>
                                </th>
                                <td>
                                    <span class="badge {{ $ann->levelBadgeClass() }} px-2 py-1 d-inline-flex align-items-center gap-1">
                                        <i class="bi {{ $ann->levelIcon() }}" aria-hidden="true"></i>
                                        <span>{{ $ann->levelLabel() }}</span>
                                    </span>
                                </td>
                                @if (! ($isRegionalAdmin ?? false))
                                    <td>
                                        @if ($ann->province)
                                            <span class="small fw-medium text-dark d-inline-flex align-items-center gap-1">
                                                <i class="bi bi-geo-alt-fill text-danger" style="font-size: 0.8rem;" aria-hidden="true"></i>
                                                <span>{{ $ann->province->name }}</span>
                                            </span>
                                        @else
                                            <span class="small text-secondary-soft">Seluruh Indonesia</span>
                                        @endif
                                    </td>
                                @endif
                                <td>
                                    <div class="small fw-medium text-dark">{{ $ann->source_name ?? '-' }}</div>
                                    @if ($ann->source_url)
                                        <a href="{{ $ann->source_url }}" target="_blank" rel="noopener noreferrer" class="small text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                                            <i class="bi bi-box-arrow-up-right" style="font-size: 0.75rem;" aria-hidden="true"></i>
                                            <span>Rujukan</span>
                                        </a>
                                    @endif
                                </td>
                                <td class="text-center">
                                    @if ($ann->isScheduled())
                                        <span class="badge badge-status-scheduled d-inline-flex align-items-center gap-1 px-2 py-1">
                                            <i class="bi bi-calendar-event" aria-hidden="true"></i>
                                            <span>Terjadwal</span>
                                        </span>
                                    @elseif ($ann->isLivePublic())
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
                                        {{ $ann->effectiveDate()->isoFormat('D MMM Y') }}
                                    </div>
                                    <div class="small text-muted" style="font-size: .75rem;">
                                        {{ $ann->effectiveDate()->format('H:i') }} WIB
                                    </div>
                                </td>
                                <td class="text-end pe-3">
                                    <div class="btn-action-group" role="group" aria-label="Aksi untuk {{ $ann->title }}">
                                        <a href="{{ route('admin.announcements.show', $ann) }}"
                                           class="btn-action btn-action-view"
                                           aria-label="Lihat detail pengumuman {{ $ann->title }}"
                                           title="Lihat Detail Pengumuman">
                                            <i class="bi bi-eye" aria-hidden="true"></i>
                                        </a>
                                        <a href="{{ route('admin.announcements.edit', $ann) }}"
                                           class="btn-action btn-action-edit"
                                           aria-label="Edit pengumuman {{ $ann->title }}"
                                           title="Edit Pengumuman">
                                            <i class="bi bi-pencil" aria-hidden="true"></i>
                                        </a>
                                        <button type="button"
                                                class="btn-action btn-action-delete"
                                                data-delete-url="{{ route('admin.announcements.destroy', $ann) }}"
                                                data-delete-title="{{ $ann->title }}"
                                                data-delete-type="pengumuman resmi"
                                                aria-label="Hapus pengumuman {{ $ann->title }}"
                                                title="Hapus Pengumuman">
                                            <i class="bi bi-trash" aria-hidden="true"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>

            @if ($announcements->hasPages())
                <div class="p-3 border-top border-soft d-flex justify-content-center">
                    {{ $announcements->links('pagination::bootstrap-5') }}
                </div>
            @endif
        @else
            <div class="p-5 text-center">
                <i class="bi bi-megaphone mb-2 text-secondary-soft" style="font-size: 2.2rem;"></i>
                <h3 class="h6 fw-semibold mb-1">Belum ada pengumuman</h3>
                <p class="text-secondary-soft small mb-3">
                    @if ($search !== '' || $filterProvince || $filterLevel || $filterStatus !== '')
                        Tidak ada pengumuman yang cocok dengan filter yang Anda gunakan.
                    @else
                        Mulai terbitkan warta resmi atau status kewaspadaan karhutla.
                    @endif
                </p>
                <div class="d-flex justify-content-center flex-wrap gap-2">
                    @if ($search !== '' || $filterProvince || $filterLevel || $filterStatus !== '')
                        <a href="{{ route('admin.announcements.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3">
                            <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i> Reset Filter
                        </a>
                    @endif
                    <a href="{{ route('admin.announcements.create') }}" class="btn btn-primary btn-touch px-3 rounded-3">
                        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i> Tambah Pengumuman Sekarang
                    </a>
                </div>
            </div>
        @endif
    </div>

    @include('admin.partials.delete-modal')
@endsection
