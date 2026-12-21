{{-- Bagian Riwayat Pengiriman Notifikasi --}}
<div class="panel p-3 p-md-4 mb-0">
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div>
            <h2 id="notifications-history-heading" class="h5 fw-bold mb-1 text-dark d-flex align-items-center gap-2">
                <i class="bi bi-journal-text text-primary" aria-hidden="true"></i>
                <span>Riwayat Log Pengiriman Notifikasi</span>
            </h2>
            <p class="text-secondary small mb-0">Catatan pengiriman notifikasi, evaluasi ambang batas bahaya, dan penekanan anti-spam.</p>
        </div>
        <div class="d-flex align-items-center gap-2">
            <span class="badge bg-soft text-dark border border-soft small">
                <i class="bi bi-clock-history me-1 text-primary" aria-hidden="true"></i>Audit Trail Aktif
            </span>
        </div>
    </div>

    {{-- Toolbar Filter --}}
    <search class="d-block mb-3" aria-label="Filter riwayat pengiriman notifikasi">
        <form id="historyFilterForm" method="GET" action="{{ route('admin.notifications.index') }}" class="row g-2 align-items-center">
            <div class="col-md-3">
                <select name="kanal" class="form-select rounded-3 history-filter-select" style="min-height: 44px;" aria-label="Filter kanal pengiriman">
                    <option value="">Semua Kanal</option>
                    <option value="browser" {{ $channelFilter === 'browser' ? 'selected' : '' }}>Browser (Masyarakat)</option>
                    <option value="email" {{ $channelFilter === 'email' ? 'selected' : '' }}>Email Posko</option>
                    <option value="webhook" {{ $channelFilter === 'webhook' ? 'selected' : '' }}>Webhook Koordinasi</option>
                    <option value="system" {{ $channelFilter === 'system' ? 'selected' : '' }}>Sistem Internal</option>
                </select>
            </div>
            <div class="col-md-3">
                <select name="kategori" class="form-select rounded-3 history-filter-select" style="min-height: 44px;" aria-label="Filter kategori peringatan">
                    <option value="">Semua Kategori</option>
                    <option value="hotspot" {{ $categoryFilter === 'hotspot' ? 'selected' : '' }}>Titik Panas (Hotspot)</option>
                    <option value="air_quality" {{ $categoryFilter === 'air_quality' ? 'selected' : '' }}>Kualitas Udara (PM2.5)</option>
                    <option value="announcement" {{ $categoryFilter === 'announcement' ? 'selected' : '' }}>Pengumuman Resmi</option>
                    <option value="test" {{ $categoryFilter === 'test' ? 'selected' : '' }}>Uji Coba Pengiriman</option>
                </select>
            </div>
            <div class="col-md-3">
                <select name="status" class="form-select rounded-3 history-filter-select" style="min-height: 44px;" aria-label="Filter status pengiriman">
                    <option value="">Semua Status</option>
                    <option value="sent" {{ $statusFilter === 'sent' ? 'selected' : '' }}>Terkirim</option>
                    <option value="suppressed" {{ $statusFilter === 'suppressed' ? 'selected' : '' }}>Ditekan Anti-Spam</option>
                    <option value="failed" {{ $statusFilter === 'failed' ? 'selected' : '' }}>Gagal</option>
                </select>
            </div>
            <div class="col-md-3 d-flex gap-2">
                <button type="submit" class="btn btn-secondary btn-touch w-100 rounded-3">Filter Riwayat</button>
                @if ($channelFilter !== '' || $statusFilter !== '' || $categoryFilter !== '')
                    <a href="{{ route('admin.notifications.index', ['tab' => 'riwayat']) }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3" title="Reset filter" aria-label="Reset filter">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                    </a>
                @endif
            </div>
        </form>
    </search>

    {{-- Tabel Riwayat --}}
    <div tabindex="0" role="region" aria-labelledby="notifications-history-heading" class="table-responsive rounded-3 border border-soft">
        <table class="table align-middle mb-0">
            <thead>
                <tr>
                    <th scope="col" style="min-width: 170px;" class="ps-3">Waktu Kirim</th>
                    <th scope="col" style="min-width: 260px;">Judul &amp; Pesan</th>
                    <th scope="col" style="min-width: 140px;">Kategori</th>
                    <th scope="col" style="min-width: 150px;">Kanal</th>
                    <th scope="col" style="min-width: 140px;">Wilayah</th>
                    <th scope="col" class="text-center" style="width: 130px;">Status</th>
                    <th scope="col" style="min-width: 200px;" class="pe-3">Keterangan / Error</th>
                </tr>
            </thead>
            <tbody>
                @include('admin.notifications._history_rows')
            </tbody>
        </table>
    </div>

    @if ($logs->hasPages())
        <div class="p-3 border-top border-soft d-flex justify-content-center">
            {{ $logs->links('pagination::bootstrap-5') }}
        </div>
    @endif
</div>

