@php
    $flashVariants = ['success' => 'success', 'info' => 'info', 'warning' => 'warning', 'error' => 'danger'];
    $flashIcons = ['success' => 'check-circle', 'error' => 'x-circle', 'warning' => 'exclamation-triangle', 'info' => 'info-circle'];
    $flashKey = collect(['success', 'error', 'warning', 'info'])->first(fn ($key) => session()->has($key));
@endphp

@if ($flashKey)
    @php
        $variant = $flashVariants[$flashKey] ?? 'info';
        $icon = $flashIcons[$flashKey] ?? 'info-circle';
        $plainFlash = html_entity_decode(strip_tags((string) session($flashKey)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    @endphp
    <div class="alert alert-{{ $variant }} d-flex align-items-start gap-2 mb-3" role="alert">
        <i class="bi bi-{{ $icon }} mt-1" aria-hidden="true"></i>
        <div class="flex-grow-1">{{ $plainFlash }}</div>
        <button type="button" class="btn-close ms-2" data-bs-dismiss="alert" aria-label="Tutup"></button>
    </div>
@endif

@if ($errors->any())
    <div class="alert alert-danger d-flex align-items-start gap-2 mb-3" role="alert">
        <i class="bi bi-x-circle mt-1" aria-hidden="true"></i>
        <div class="flex-grow-1">
            <strong class="d-block mb-1">Mohon perbaiki masalah berikut:</strong>
            <ul class="mb-0 ms-3">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        </div>
        <button type="button" class="btn-close ms-2" data-bs-dismiss="alert" aria-label="Tutup"></button>
    </div>
@endif
