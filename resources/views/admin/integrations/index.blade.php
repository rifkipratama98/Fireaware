@extends('layouts.admin')

@section('title', 'Pemantauan Integrasi Data - Admin FireAware')
@section('page_title', 'Integrasi Data Eksternal')

@section('content')
    {{-- Header Pemantauan Infrastruktur Data --}}
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div>
            <div class="d-flex flex-wrap align-items-center gap-2 small text-secondary mb-1">
                <span>Pipeline Data Eksternal</span>
                <span class="text-muted" aria-hidden="true">&bull;</span>
                <span class="badge {{ $healthMetrics['success_rate'] >= 90 ? 'badge-infra-connected' : ($healthMetrics['success_rate'] >= 70 ? 'badge-infra-stale' : 'badge-infra-failed') }} d-inline-flex align-items-center gap-1">
                    <i class="bi {{ $healthMetrics['success_rate'] >= 90 ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill' }}" aria-hidden="true"></i>
                    <span>{{ $healthMetrics['success_rate'] }}% Tingkat Sukses</span>
                </span>
                <span class="text-muted" aria-hidden="true">&bull;</span>
                <span class="text-secondary small">Latensi Rata-Rata: <strong>{{ $healthMetrics['avg_duration_ms'] }} ms</strong></span>
            </div>
            <h1 class="h4 mb-1 fw-bold text-dark">Pemantauan Integrasi &amp; Pembaruan Data</h1>
            <p class="text-secondary small mb-0">
                Pengawasan konektivitas API NASA FIRMS, BMKG Karhutla, dan Kualitas Udara serta audit riwayat sinkronisasi.
            </p>
        </div>
        @php
            $hasConfiguredSource = collect($integrations)->contains(
                fn ($s) => $s['is_configured'] ?? (($s['connection_status'] ?? '') === 'Terkonfigurasi')
            );
        @endphp
        <div class="d-flex align-items-center gap-2">
            <button type="button"
                    class="btn {{ $hasConfiguredSource ? 'btn-primary' : 'btn-secondary' }} btn-touch px-3 d-inline-flex align-items-center gap-2 rounded-3"
                    data-sync-trigger
                    data-sync-key="all"
                    data-sync-name="Semua Sumber Data (NASA FIRMS, BMKG, Kualitas Udara)"
                    data-sync-provider="Penyedia Eksternal Gabungan"
                    data-sync-configured="{{ $hasConfiguredSource ? '1' : '0' }}"
                    @if (! $hasConfiguredSource) disabled aria-disabled="true" title="Belum ada sumber data eksternal yang terkonfigurasi di .env" @endif>
                <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
                <span>Sinkronkan Semua Sumber Data</span>
            </button>
        </div>
    </div>

    {{-- Ringkasan Metrik Inti (Maksimal 4 Kartu) --}}
    <div class="row g-3 mb-3">
        <div class="col-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-neutral fs-5" aria-hidden="true"><i class="bi bi-clock-history"></i></span>
                    <div>
                        <div class="stat-value">{{ number_format($stats['total']) }}</div>
                        <div class="stat-label">Total Eksekusi</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">Latensi rata-rata: {{ $healthMetrics['avg_duration_ms'] }} ms</div>
            </div>
        </div>
        <div class="col-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-aman fs-5" aria-hidden="true"><i class="bi bi-check-circle"></i></span>
                    <div>
                        <div class="stat-value text-success">{{ number_format($stats['success']) }}</div>
                        <div class="stat-label">Sukses Terhubung</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">Tingkat sukses: {{ $healthMetrics['success_rate'] }}%</div>
            </div>
        </div>
        <div class="col-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-darurat fs-5" aria-hidden="true"><i class="bi bi-exclamation-octagon"></i></span>
                    <div>
                        <div class="stat-value text-danger">{{ number_format($stats['failed'] + $stats['timeout']) }}</div>
                        <div class="stat-label">Gagal / Timeout</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">{{ number_format($stats['failed']) }} gagal &bull; {{ number_format($stats['timeout']) }} timeout</div>
            </div>
        </div>
        <div class="col-6 col-lg-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon stat-icon-waspada fs-5" aria-hidden="true"><i class="bi bi-gear"></i></span>
                    <div>
                        <div class="stat-value">{{ number_format($stats['not_configured']) }}</div>
                        <div class="stat-label">Belum Diatur</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 small">Parameter <code>.env</code> belum terisi</div>
            </div>
        </div>
    </div>

    {{-- Panduan Status Ringkas (Dapat Dibuka Saat Diperlukan) --}}
    <details class="panel px-3 py-2 mb-4 small">
        <summary class="fw-semibold text-dark d-flex align-items-center justify-content-between py-1" style="min-height: 36px;">
            <span class="d-inline-flex align-items-center gap-2">
                <i class="bi bi-info-circle text-primary" aria-hidden="true"></i>
                <span>Pedoman Arti Status Sumber Data</span>
            </span>
            <span class="text-secondary fw-normal" style="font-size: 0.78rem;">Klik untuk melihat definisi status</span>
        </summary>
        <div class="pt-2 pb-1 mt-1 border-top border-soft d-flex flex-wrap gap-3 text-secondary" style="font-size: 0.8rem;">
            <span><strong class="text-success">Connected:</strong> Kredensial valid &amp; data mutakhir &lt; 24 jam.</span>
            <span><strong class="text-warning">Stale:</strong> Terkonfigurasi namun belum diperbarui &gt; 24 jam.</span>
            <span><strong class="text-danger">Failed:</strong> Kendala HTTP, timeout, atau payload.</span>
            <span><strong class="text-dark">Disconnected:</strong> Kunci API/URL belum disetel di <code>.env</code>.</span>
        </div>
    </details>

    {{-- Kartu Integrasi Rinci Tiap Sumber --}}
    <div class="row g-4 mb-4">
        @foreach ($integrations as $src)
            <div class="col-lg-4">
                @include('admin.partials.integration-card', ['src' => $src])
            </div>
        @endforeach
    </div>

    {{-- Tab Switcher: Riwayat & Grafik vs Dokumentasi Scheduler CLI --}}
    <div class="panel p-0 overflow-hidden mb-4">
        <div class="px-3 px-md-4 pt-2 bg-white">
            <div class="admin-tablist" role="tablist" aria-label="Tampilan log dan dokumentasi integrasi">
                <button type="button"
                        class="admin-tab-btn"
                        role="tab"
                        id="tab-integration-logs"
                        aria-selected="true"
                        data-tab-target="panel-integration-logs">
                    <i class="bi bi-activity" aria-hidden="true"></i>
                    <span>Aktivitas &amp; Riwayat Log</span>
                </button>
                <button type="button"
                        class="admin-tab-btn"
                        role="tab"
                        id="tab-integration-docs"
                        aria-selected="false"
                        tabindex="-1"
                        data-tab-target="panel-integration-docs">
                    <i class="bi bi-terminal" aria-hidden="true"></i>
                    <span>Panduan Scheduler &amp; CLI</span>
                </button>
            </div>
        </div>

        <div id="panel-integration-logs" role="tabpanel" aria-labelledby="tab-integration-logs" tabindex="0">
            <div class="p-3 p-md-4">
                {{-- Visualisasi Aktivitas Sinkronisasi 7 Hari --}}
                <div class="pb-4 mb-4 border-bottom border-soft">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                        <div>
                            <h2 class="h6 fw-bold mb-0 text-dark">Aktivitas Sinkronisasi Telemetri (7 Hari Terakhir)</h2>
                            <p class="text-secondary small mb-0">Volume eksekusi penarikan data berkala dan rasio keberhasilan endpoint.</p>
                        </div>
                        <div class="d-flex align-items-center gap-2 small">
                            <span class="badge badge-infra-connected px-2 py-1">
                                <i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i>Sukses: {{ array_sum($chartData['success'] ?? []) }}
                            </span>
                            <span class="badge badge-infra-failed px-2 py-1">
                                <i class="bi bi-x-circle-fill me-1" aria-hidden="true"></i>Kendala: {{ array_sum($chartData['failed'] ?? []) }}
                            </span>
                        </div>
                    </div>
                    <div style="height: 220px; position: relative;">
                        <canvas id="syncActivityChart" aria-label="Grafik aktivitas sinkronisasi 7 hari terakhir" role="img"></canvas>
                    </div>
                </div>

                {{-- Bagian Riwayat Sinkronisasi Data --}}
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                    <div>
                        <h2 id="integration-logs-heading" class="h5 fw-bold mb-1 text-dark">Riwayat Log Sinkronisasi</h2>
                        <p class="text-secondary-soft small mb-0">Catatan eksekusi integrasi data eksternal, waktu observasi, dan rekaman yang diproses.</p>
                    </div>
                </div>

                {{-- Toolbar Filter Log --}}
                <search class="d-block mb-3" aria-label="Filter riwayat log sinkronisasi">
                    <form method="GET" action="{{ route('admin.integrations.index') }}" class="row g-2 align-items-center">
                        <div class="col-md-4">
                            <select name="sumber" class="form-select rounded-3" style="min-height: 44px;" aria-label="Filter sumber data">
                                <option value="">Semua Sumber Data</option>
                                <option value="nasa_firms" {{ $sourceFilter === 'nasa_firms' ? 'selected' : '' }}>NASA FIRMS (Titik Panas)</option>
                                <option value="bmkg_karhutla" {{ $sourceFilter === 'bmkg_karhutla' ? 'selected' : '' }}>BMKG Karhutla</option>
                                <option value="air_quality" {{ $sourceFilter === 'air_quality' ? 'selected' : '' }}>Kualitas Udara (OpenAQ/ISPU)</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <select name="status" class="form-select rounded-3" style="min-height: 44px;" aria-label="Filter status sinkronisasi">
                                <option value="">Semua Status</option>
                                <option value="success" {{ $statusFilter === 'success' ? 'selected' : '' }}>Berhasil</option>
                                <option value="failed" {{ $statusFilter === 'failed' ? 'selected' : '' }}>Gagal</option>
                                <option value="timeout" {{ $statusFilter === 'timeout' ? 'selected' : '' }}>Timeout</option>
                                <option value="not_configured" {{ $statusFilter === 'not_configured' ? 'selected' : '' }}>Belum Dikonfigurasi</option>
                            </select>
                        </div>
                        <div class="col-md-3 d-flex gap-2">
                            <button type="submit" class="btn btn-secondary btn-touch w-100 rounded-3">Filter Riwayat</button>
                            @if ($sourceFilter !== '' || $statusFilter !== '')
                                <a href="{{ route('admin.integrations.index') }}" class="btn btn-outline-secondary btn-touch px-3 rounded-3" title="Reset filter" aria-label="Reset filter">
                                    <i class="bi bi-x-lg" aria-hidden="true"></i>
                                </a>
                            @endif
                        </div>
                    </form>
                </search>

                {{-- Tabel Log Sinkronisasi --}}
                <div tabindex="0" role="region" aria-labelledby="integration-logs-heading" class="table-responsive rounded-3 border border-soft">
                    <table class="table align-middle mb-0">
                        <thead>
                            <tr>
                                <th scope="col" class="ps-3" style="min-width: 170px;">Waktu Eksekusi</th>
                                <th scope="col">Sumber Data</th>
                                <th scope="col" class="text-center">Status</th>
                                <th scope="col" class="text-center">Rekaman Diproses</th>
                                <th scope="col">Waktu Observasi</th>
                                <th scope="col">Durasi</th>
                                <th scope="col">Pemicu</th>
                                <th scope="col" class="pe-3" style="min-width: 200px;">Keterangan / Error</th>
                            </tr>
                        </thead>
                        <tbody>
                            @include('admin.integrations._logs_rows')
                        </tbody>
                    </table>
                </div>

                @if ($logs->hasPages())
                    <div class="pt-3 mt-3 border-top border-soft d-flex justify-content-center">
                        {{ $logs->links('pagination::bootstrap-5') }}
                    </div>
                @endif
            </div>
        </div>

        <div id="panel-integration-docs" role="tabpanel" aria-labelledby="tab-integration-docs" hidden>
            <div class="p-3 p-md-4">
                <h2 class="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                    <i class="bi bi-calendar-check text-primary" aria-hidden="true"></i>
                    <span>Dokumentasi Konfigurasi Scheduler &amp; Parameter Spasial</span>
                </h2>
                <div class="row g-4">
                    <div class="col-md-6">
                        <div class="small fw-semibold text-dark mb-2">Penjadwalan Otomatis (Cron Server)</div>
                        <p class="small text-secondary-soft mb-2">
                            Jadwalkan perintah Laravel Scheduler pada crontab server produksi dengan menambahkan baris:
                        </p>
                        <pre class="p-2 bg-soft rounded border border-soft text-dark small mb-3"><code>* * * * * cd /path/to/fireaware-project &amp;&amp; php artisan schedule:run &gt;&gt; /dev/null 2&gt;&amp;1</code></pre>
                        <div class="small text-secondary-soft">
                            <ul class="mb-0 ps-3">
                                <li><strong>NASA FIRMS:</strong> Dijalankan otomatis tiap 3 jam (<code>everyThreeHours</code>)</li>
                                <li><strong>BMKG Karhutla:</strong> Dijalankan otomatis tiap 4 jam (<code>everyFourHours</code>)</li>
                                <li><strong>Kualitas Udara:</strong> Dijalankan otomatis tiap 1 jam (<code>hourly</code>)</li>
                            </ul>
                        </div>
                    </div>

                    <div class="col-md-6">
                        <div class="small fw-semibold text-dark mb-2">Perintah Manual Artisan CLI</div>
                        <pre class="p-2 bg-soft rounded border border-soft text-dark small mb-3"><code># Sinkronkan seluruh sumber data:
php artisan fireaware:sync --all

# Sinkronkan sumber tertentu:
php artisan fireaware:sync firms
php artisan fireaware:sync bmkg
php artisan fireaware:sync airquality</code></pre>
                        <div class="small text-secondary-soft">
                            Batas wilayah ingesti telemetri (Indonesia Bounding Box):
                            <span class="font-monospace fw-semibold d-block mt-1">{{ config('services.firms.area') }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    {{-- Modal Konfirmasi Sinkronisasi Manual dengan State Loading --}}
    <div class="modal fade" id="syncConfirmModal" tabindex="-1" aria-labelledby="syncConfirmModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-sm">
                <div class="modal-header border-bottom-0 pb-0">
                    <h5 class="modal-title fw-semibold text-dark d-flex align-items-center gap-2" id="syncConfirmModalLabel">
                        <i class="bi bi-arrow-repeat text-primary"></i>
                        <span>Konfirmasi Sinkronisasi Manual</span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Batal"></button>
                </div>
                <div class="modal-body py-3">
                    <p class="mb-2 text-dark">
                        Apakah Anda ingin memulai sinkronisasi manual untuk:
                    </p>
                    <div class="p-3 bg-soft rounded-2 border border-soft mb-3">
                        <div class="fw-semibold text-dark" id="syncTargetName">-</div>
                        <div class="small text-secondary-soft" id="syncTargetProvider">-</div>
                    </div>
                    <div id="syncUnconfiguredWarning" class="alert alert-warning d-none py-2 px-3 small mb-3">
                        <i class="bi bi-exclamation-triangle-fill me-1 text-warning" aria-hidden="true"></i>
                        Sumber data ini belum dikonfigurasi pada file <code>.env</code> server. Silakan atur kredensial terlebih dahulu.
                    </div>
                    <div class="small text-secondary-soft">
                        <i class="bi bi-info-circle me-1" aria-hidden="true"></i> Proses ini akan langsung melakukan panggilan HTTP ke endpoint API penyedia eksternal dengan batas waktu dan proteksi duplikasi data.
                    </div>
                </div>
                <div class="modal-footer border-top-0 pt-0">
                    <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" id="btnCancelSync">
                        Batal
                    </button>
                    <form id="syncConfirmForm" method="POST" action="" class="d-inline">
                        @csrf
                        <button type="submit" class="btn btn-primary d-inline-flex align-items-center gap-2" id="btnSubmitSync">
                            <i class="bi bi-play-circle" id="syncIconNormal"></i>
                            <span class="spinner-border spinner-border-sm d-none" id="syncSpinner" role="status" aria-hidden="true"></span>
                            <span id="syncBtnText">Mulai Sinkronisasi</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>

    @push('scripts')
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            // Inisialisasi Grafik Aktivitas Sinkronisasi 7 Hari
            const chartCanvas = document.getElementById('syncActivityChart');
            if (chartCanvas && typeof Chart === 'undefined') {
                const wrapper = chartCanvas.parentElement;
                if (wrapper) {
                    wrapper.innerHTML = '<div class="d-flex flex-column align-items-center justify-content-center h-100 text-center text-secondary p-3 bg-light rounded-3 border border-soft"><i class="bi bi-bar-chart-line fs-3 mb-2" aria-hidden="true"></i><div class="small fw-semibold text-dark">Grafik aktivitas tidak dapat dimuat</div><div class="small">Pustaka Chart.js tidak tersedia. Periksa koneksi internet Anda.</div></div>';
                }
            } else if (chartCanvas && typeof Chart !== 'undefined') {
                const activityData = @json($chartData);
                new Chart(chartCanvas, {
                    type: 'bar',
                    data: {
                        labels: activityData.labels,
                        datasets: [
                            {
                                label: 'Sinkronisasi Sukses',
                                data: activityData.success,
                                backgroundColor: '#2A9D8F',
                                borderRadius: 4,
                                barPercentage: 0.6,
                            },
                            {
                                label: 'Kendala / Timeout / Gagal',
                                data: activityData.failed,
                                backgroundColor: '#E63946',
                                borderRadius: 4,
                                barPercentage: 0.6,
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                position: 'top',
                                labels: {
                                    boxWidth: 12,
                                    font: { family: 'Inter', size: 11 }
                                }
                            },
                            tooltip: {
                                backgroundColor: '#1E242B',
                                padding: 10,
                                callbacks: {
                                    label: function (ctx) {
                                        return `${ctx.dataset.label}: ${ctx.parsed.y} sesi eksekusi`;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: {
                                grid: { display: false },
                                ticks: { font: { family: 'Inter', size: 11 } }
                            },
                            y: {
                                beginAtZero: true,
                                ticks: { precision: 0, font: { family: 'Inter', size: 11 } },
                                grid: { color: 'rgba(0,0,0,0.05)' }
                            }
                        }
                    }
                });
            }
        });
    </script>

    <script>
        document.addEventListener('DOMContentLoaded', function () {
            const modalEl = document.getElementById('syncConfirmModal');
            if (!modalEl) return;

            const syncForm = document.getElementById('syncConfirmForm');
            const targetNameEl = document.getElementById('syncTargetName');
            const targetProviderEl = document.getElementById('syncTargetProvider');
            const btnSubmit = document.getElementById('btnSubmitSync');
            const btnCancel = document.getElementById('btnCancelSync');
            const syncSpinner = document.getElementById('syncSpinner');
            const syncIcon = document.getElementById('syncIconNormal');
            const syncBtnText = document.getElementById('syncBtnText');

            const syncUnconfiguredWarning = document.getElementById('syncUnconfiguredWarning');

            document.querySelectorAll('[data-sync-trigger]').forEach(function (button) {
                button.addEventListener('click', function () {
                    const key = this.getAttribute('data-sync-key');
                    const name = this.getAttribute('data-sync-name');
                    const provider = this.getAttribute('data-sync-provider');
                    const isConfigured = this.getAttribute('data-sync-configured') !== '0';

                    if (targetNameEl) targetNameEl.textContent = name;
                    if (targetProviderEl) targetProviderEl.textContent = provider;

                    const actionUrl = "{{ url('/admin/integrasi/sync') }}/" + key;
                    if (syncForm) syncForm.setAttribute('action', actionUrl);

                    if (syncUnconfiguredWarning) {
                        syncUnconfiguredWarning.classList.toggle('d-none', isConfigured);
                    }
                    if (btnSubmit) {
                        if (isConfigured) {
                            btnSubmit.removeAttribute('disabled');
                        } else {
                            btnSubmit.setAttribute('disabled', 'disabled');
                        }
                    }
                    if (btnCancel) btnCancel.removeAttribute('disabled');
                    if (syncSpinner) syncSpinner.classList.add('d-none');
                    if (syncIcon) syncIcon.classList.remove('d-none');
                    if (syncBtnText) syncBtnText.textContent = 'Mulai Sinkronisasi';

                    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                        const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
                        bsModal.show();
                    } else if (isConfigured) {
                        if (confirm('Jalankan sinkronisasi manual untuk ' + name + '?')) {
                            syncForm.submit();
                        }
                    }
                });
            });

            if (syncForm) {
                syncForm.addEventListener('submit', function () {
                    if (btnSubmit) {
                        btnSubmit.setAttribute('disabled', 'disabled');
                    }
                    if (btnCancel) {
                        btnCancel.setAttribute('disabled', 'disabled');
                    }
                    if (syncSpinner) syncSpinner.classList.remove('d-none');
                    if (syncIcon) syncIcon.classList.add('d-none');
                    if (syncBtnText) syncBtnText.textContent = 'Menghubungkan & Memproses...';
                });
            }
            const tabButtons = Array.from(document.querySelectorAll('[data-tab-target]'));
            tabButtons.forEach(function (tabBtn) {
                const activateTab = function (btn) {
                    const targetId = btn.getAttribute('data-tab-target');
                    tabButtons.forEach(function (other) {
                        const otherId = other.getAttribute('data-tab-target');
                        const isMatch = other === btn;
                        other.setAttribute('aria-selected', isMatch ? 'true' : 'false');
                        other.setAttribute('tabindex', isMatch ? '0' : '-1');
                        const panel = otherId ? document.getElementById(otherId) : null;
                        if (panel) {
                            panel.hidden = !isMatch;
                            if (isMatch) panel.setAttribute('tabindex', '0');
                            else panel.removeAttribute('tabindex');
                        }
                    });
                };

                tabBtn.addEventListener('click', function () {
                    activateTab(tabBtn);
                });

                tabBtn.addEventListener('keydown', function (e) {
                    const idx = tabButtons.indexOf(tabBtn);
                    let nextIdx = -1;
                    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
                    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
                    else if (e.key === 'Home') nextIdx = 0;
                    else if (e.key === 'End') nextIdx = tabButtons.length - 1;
                    if (nextIdx !== -1) {
                        e.preventDefault();
                        const nextTab = tabButtons[nextIdx];
                        nextTab.focus();
                        activateTab(nextTab);
                    }
                });
            });
        });
    </script>
    @endpush


@endsection

