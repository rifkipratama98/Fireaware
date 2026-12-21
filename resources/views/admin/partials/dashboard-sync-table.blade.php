{{-- Ringkasan Status Sinkronisasi Telemetri (Inline Strip) --}}
<div class="d-flex flex-wrap align-items-center gap-2 gap-md-3 px-3 py-2 rounded-3 bg-soft border border-soft mb-3 small">
    <span class="text-secondary-soft">
        Total: <strong class="text-dark">{{ number_format($syncStats['total']) }}</strong>
    </span>
    <span class="text-muted" aria-hidden="true">&bull;</span>
    <span class="text-success fw-medium">
        <i class="bi bi-check-circle me-1" aria-hidden="true"></i>Berhasil: <strong>{{ number_format($syncStats['success']) }}</strong>
    </span>
    <span class="text-muted" aria-hidden="true">&bull;</span>
    <span class="{{ $syncStats['failed'] > 0 ? 'text-danger fw-medium' : 'text-secondary-soft' }}">
        <i class="bi bi-exclamation-octagon me-1" aria-hidden="true"></i>Kendala: <strong>{{ number_format($syncStats['failed']) }}</strong>
    </span>
    @if ($syncStats['not_configured'] > 0)
        <span class="text-muted" aria-hidden="true">&bull;</span>
        <span class="text-secondary-soft">
            Belum Dikonfigurasi: <strong>{{ number_format($syncStats['not_configured']) }}</strong>
        </span>
    @endif
</div>

{{-- Tabel Aktivitas Terbaru Sinkronisasi --}}
<div tabindex="0" role="region" aria-labelledby="dashboard-sync-heading" class="table-responsive rounded-3 border border-soft">
    <table class="table table-hover align-middle mb-0" style="font-size: 0.875rem;">
        <thead class="text-secondary text-uppercase" style="font-size: 0.725rem; letter-spacing: 0.04em;">
            <tr>
                <th scope="col" class="ps-3 py-2">Waktu Sinkronisasi</th>
                <th scope="col" class="py-2">Sumber Data</th>
                <th scope="col" class="py-2">Status</th>
                <th scope="col" class="py-2">Hasil Rekaman</th>
                <th scope="col" class="py-2">Durasi</th>
                <th scope="col" class="pe-3 py-2 text-end">Pemicu</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($recentSyncLogs as $log)
                <tr>
                    <th scope="row" class="ps-3 py-3 fw-normal">
                        <div class="fw-semibold text-dark">{{ $log->created_at->translatedFormat('d M Y, H:i') }}</div>
                        <div class="text-secondary small">{{ $log->created_at->diffForHumans() }}</div>
                    </th>
                    <td class="py-3">
                        <span class="badge bg-soft text-dark border border-soft me-1">{{ strtoupper($log->source_key) }}</span>
                        <span class="fw-medium text-dark">{{ $log->source_name }}</span>
                    </td>
                    <td class="py-3">
                        <span class="badge {{ $log->statusBadgeClass() }} d-inline-flex align-items-center gap-1 px-2 py-1">
                            <i class="bi {{ $log->statusIcon() }}" aria-hidden="true"></i>
                            <span>{{ $log->statusLabel() }}</span>
                        </span>
                    </td>
                    <td class="py-3">
                        @if ($log->status === \App\Models\SyncLog::STATUS_SUCCESS)
                            <span class="text-success fw-semibold">+{{ number_format($log->records_added) }} baru</span>
                            <span class="text-muted">&bull;</span>
                            <span class="text-secondary">{{ number_format($log->records_updated) }} diperbarui</span>
                        @elseif ($log->error_message)
                            @if (\Illuminate\Support\Str::length($log->error_message) > 45)
                                <details class="small text-danger">
                                    <summary class="fw-medium" style="cursor: pointer;">
                                        <i class="bi bi-info-circle me-1" aria-hidden="true"></i>{{ \Illuminate\Support\Str::limit($log->error_message, 45) }}
                                    </summary>
                                    <div class="mt-1 p-2 rounded-2 bg-danger bg-opacity-10 border border-danger border-opacity-25 text-break">
                                        {{ $log->error_message }}
                                    </div>
                                </details>
                            @else
                                <span class="text-danger small">
                                    <i class="bi bi-info-circle me-1" aria-hidden="true"></i>{{ $log->error_message }}
                                </span>
                            @endif
                        @else
                            <span class="text-secondary-soft small fst-italic">Tidak ada penambahan data</span>
                        @endif
                    </td>
                    <td class="py-3 text-secondary">{{ $log->durationFormatted() }}</td>
                    <td class="pe-3 py-3 text-end">
                        <span class="badge {{ $log->trigger === 'manual' ? 'bg-light text-dark border border-soft' : 'bg-mist text-info border border-soft' }}">
                            {{ $log->trigger === 'manual' ? 'Manual' : 'Otomatis' }}
                        </span>
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" class="text-center py-4 text-secondary">
                        <i class="bi bi-clock-history fs-4 d-block mb-1 text-secondary-soft" aria-hidden="true"></i>
                        <span>Belum ada riwayat aktivitas sinkronisasi yang tercatat di basis data.</span>
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>
</div>