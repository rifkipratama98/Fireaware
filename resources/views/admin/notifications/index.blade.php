@extends('layouts.admin')

@section('title', 'Konfigurasi Notifikasi - Admin FireAware Indonesia')
@section('page_title', 'Konfigurasi Notifikasi')

@section('content')
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
            <h1 class="h4 mb-1 fw-semibold text-dark">Konfigurasi Notifikasi &amp; Peringatan Dini</h1>
            <p class="text-secondary-soft mb-0">
                Pengaturan sakelar kanal, kriteria informasi layak beritahu, wilayah pantauan, aturan frekuensi, dan riwayat pengiriman.
            </p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
            <button type="button"
                    class="btn btn-outline-secondary btn-touch px-3 d-inline-flex align-items-center gap-1 rounded-3"
                    id="btnOpenTestNotifyModal">
                <i class="bi bi-broadcast" aria-hidden="true"></i>
                <span>Kirim Notifikasi Uji Coba</span>
            </button>
            <button type="button" class="btn btn-primary btn-touch px-3 d-inline-flex align-items-center gap-1 rounded-3 shadow-sm" onclick="document.getElementById('btnOpenSaveConfirmModal')?.click()">
                <i class="bi bi-check-lg" aria-hidden="true"></i>
                <span>Simpan Konfigurasi</span>
            </button>
        </div>
    </div>

    {{-- Penjelasan Aturan Masyarakat Tanpa Login --}}
    <div class="alert alert-info py-2 px-3 small d-flex align-items-start gap-2 mb-4 rounded-3 border-info border-opacity-25 bg-soft" role="alert">
        <i class="bi bi-shield-check fs-5 text-primary mt-1 flex-shrink-0" aria-hidden="true"></i>
        <div class="lh-sm">
            <strong class="text-dark d-block mb-1">Prinsip Notifikasi Masyarakat:</strong>
            <span class="text-secondary">Pengguna publik (Masyarakat Indonesia) tidak memiliki akun login. Notifikasi publik disiarkan melalui peramban web (Web Notification API) saat membuka portal, tanpa menyimpan data pribadi warga di basis data.</span>
        </div>
    </div>

    {{-- Ringkasan Statistik Log Pengiriman --}}
    <div class="row g-3 mb-4">
        <div class="col-12 col-sm-6 col-md-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-mist text-primary fs-5" aria-hidden="true"><i class="bi bi-bell"></i></span>
                    <div>
                        <div class="stat-value">{{ number_format($stats['total']) }}</div>
                        <div class="stat-label">Total Evaluasi</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 text-muted small">Event peringatan diproses</div>
            </div>
        </div>
        <div class="col-12 col-sm-6 col-md-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-success bg-opacity-10 text-success fs-5" aria-hidden="true"><i class="bi bi-send-check"></i></span>
                    <div>
                        <div class="stat-value text-success">{{ number_format($stats['sent']) }}</div>
                        <div class="stat-label">Terkirim</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 text-muted small">Berhasil disiarkan ke kanal</div>
            </div>
        </div>
        <div class="col-12 col-sm-6 col-md-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-warning bg-opacity-10 text-warning fs-5" aria-hidden="true"><i class="bi bi-slash-circle"></i></span>
                    <div>
                        <div class="stat-value text-warning">{{ number_format($stats['suppressed']) }}</div>
                        <div class="stat-label">Ditekan Anti-Spam</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 text-muted small">Jeda cooldown / jam hening</div>
            </div>
        </div>
        <div class="col-12 col-sm-6 col-md-3">
            <div class="stat-card p-3 h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon bg-danger bg-opacity-10 text-danger fs-5" aria-hidden="true"><i class="bi bi-exclamation-octagon"></i></span>
                    <div>
                        <div class="stat-value text-danger">{{ number_format($stats['failed']) }}</div>
                        <div class="stat-label">Gagal Kirim</div>
                    </div>
                </div>
                <div class="stat-sub mt-2 text-muted small">Kendala SMTP atau webhook</div>
            </div>
        </div>
    </div>

    <div id="unsavedNotifyNotice" class="alert alert-warning d-none py-2 px-3 small mb-3 rounded-3 d-flex align-items-center justify-content-between gap-2" role="status">
        <div>
            <i class="bi bi-exclamation-triangle-fill me-1 text-warning" aria-hidden="true"></i>
            <strong>Perubahan belum disimpan:</strong> Terapkan konfigurasi sebelum memfilter riwayat atau meninggalkan halaman agar perubahan tidak hilang.
        </div>
        <button type="button" class="btn btn-sm btn-warning fw-semibold flex-shrink-0" onclick="document.getElementById('btnOpenSaveConfirmModal')?.click()">
            Simpan Sekarang
        </button>
    </div>

    {{-- Formulir Konfigurasi Notifikasi --}}
    <form id="notificationSettingForm" action="{{ route('admin.notifications.update') }}" method="POST">
        @csrf
        @method('PUT')

        <div class="row g-4 mb-4">
            <div class="col-lg-6">
                @include('admin.notifications._form_channels')
            </div>
            <div class="col-lg-6">
                @include('admin.notifications._form_thresholds')
            </div>
        </div>

        @include('admin.notifications._form_frequency_regions')
    </form>


    {{-- Bagian Riwayat Pengiriman Notifikasi --}}
    @include('admin.notifications._history_panel')

    {{-- Modal Konfirmasi Perubahan Konfigurasi Penting --}}
    <div class="modal fade" id="saveConfirmModal" tabindex="-1" aria-labelledby="saveConfirmModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-sm">
                <div class="modal-header border-bottom-0 pb-0">
                    <h5 class="modal-title fw-semibold text-dark d-flex align-items-center gap-2" id="saveConfirmModalLabel">
                        <i class="bi bi-shield-exclamation text-primary"></i>
                        <span>Konfirmasi Perubahan Konfigurasi Notifikasi</span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Batal"></button>
                </div>
                <div class="modal-body py-3">
                    <p class="mb-2 text-dark">
                        Apakah Anda yakin ingin menerapkan perubahan aturan notifikasi dan ambang batas keselamatan ini?
                    </p>
                    <div class="small text-secondary-soft p-3 bg-soft rounded-2 border border-soft">
                        <i class="bi bi-info-circle me-1"></i> Perubahan sakelar master, ambang batas pemicu, atau wilayah pantauan akan langsung berdampak pada siaran peringatan dini masyarakat dan koordinasi posko.
                    </div>
                </div>
                <div class="modal-footer border-top-0 pt-0">
                    <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">
                        Periksa Kembali
                    </button>
                    <button type="button" class="btn btn-primary d-inline-flex align-items-center gap-2" id="btnExecuteSave">
                        <i class="bi bi-check-lg"></i>
                        <span>Ya, Terapkan Konfigurasi</span>
                    </button>
                </div>
            </div>
        </div>
    </div>

    {{-- Modal Konfirmasi Kirim Notifikasi Uji Coba --}}
    <div class="modal fade" id="testNotifyConfirmModal" tabindex="-1" aria-labelledby="testNotifyConfirmModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-sm">
                <div class="modal-header border-bottom-0 pb-0">
                    <h5 class="modal-title fw-semibold text-dark d-flex align-items-center gap-2" id="testNotifyConfirmModalLabel">
                        <i class="bi bi-broadcast text-primary" aria-hidden="true"></i>
                        <span>Konfirmasi Notifikasi Uji Coba</span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Batal"></button>
                </div>
                <div class="modal-body py-3">
                    <p class="mb-2 text-dark">
                        Sistem akan menyiarkan pesan uji coba ke semua kanal notifikasi yang sedang aktif saat ini (Email Posko, Webhook, atau Peramban Web).
                    </p>
                    <div class="small text-secondary-soft p-3 bg-soft rounded-2 border border-soft">
                        <i class="bi bi-info-circle me-1" aria-hidden="true"></i> Pastikan Anda sudah menyimpan perubahan terbaru sebelum menguji, agar pengujian menggunakan konfigurasi tersimpan.
                    </div>
                </div>
                <div class="modal-footer border-top-0 pt-0">
                    <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Batal</button>
                    <form id="testNotifyForm" action="{{ route('admin.notifications.test') }}" method="POST" class="d-inline">
                        @csrf
                        <button type="submit" class="btn btn-primary d-inline-flex align-items-center gap-2" id="btnExecuteTestNotify">
                            <i class="bi bi-send" aria-hidden="true"></i>
                            <span>Ya, Kirim Uji Coba</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>

    @push('scripts')
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            const form = document.getElementById('notificationSettingForm');
            const openModalBtn = document.getElementById('btnOpenSaveConfirmModal');
            const executeSaveBtn = document.getElementById('btnExecuteSave');
            const modalEl = document.getElementById('saveConfirmModal');
            const openTestBtn = document.getElementById('btnOpenTestNotifyModal');
            const testModalEl = document.getElementById('testNotifyConfirmModal');
            const testForm = document.getElementById('testNotifyForm');
            const executeTestBtn = document.getElementById('btnExecuteTestNotify');
            const unsavedNotice = document.getElementById('unsavedNotifyNotice');
            let isFormDirty = false;

            const markFormDirty = function () {
                if (isFormDirty) return;
                isFormDirty = true;
                if (unsavedNotice) {
                    unsavedNotice.classList.remove('d-none');
                }
            };

            if (form) {
                form.addEventListener('change', markFormDirty);
                form.addEventListener('input', markFormDirty);
            }

            const masterSwitch = document.getElementById('is_enabled');
            const masterSwitchCard = document.getElementById('masterSwitchCard');
            const syncMasterSwitchUi = function () {
                if (!masterSwitch || !masterSwitchCard) return;
                masterSwitchCard.classList.toggle('is-active', masterSwitch.checked);
            };
            if (masterSwitch) {
                masterSwitch.addEventListener('change', syncMasterSwitchUi);
                syncMasterSwitchUi();
            }

            const emailSwitch = document.getElementById('email_enabled');
            const emailInput = document.getElementById('email_recipients');
            const emailStar = document.getElementById('emailRequiredStar');
            const webhookSwitch = document.getElementById('webhook_enabled');
            const webhookInput = document.getElementById('webhook_url');
            const webhookStar = document.getElementById('webhookRequiredStar');

            const syncChannelRequirements = function () {
                if (emailSwitch && emailInput) {
                    if (emailSwitch.checked) {
                        emailInput.setAttribute('required', 'required');
                    } else {
                        emailInput.removeAttribute('required');
                    }
                    if (emailStar) emailStar.classList.toggle('d-none', !emailSwitch.checked);
                }
                if (webhookSwitch && webhookInput) {
                    if (webhookSwitch.checked) {
                        webhookInput.setAttribute('required', 'required');
                    } else {
                        webhookInput.removeAttribute('required');
                    }
                    if (webhookStar) webhookStar.classList.toggle('d-none', !webhookSwitch.checked);
                }
            };
            if (emailSwitch) emailSwitch.addEventListener('change', syncChannelRequirements);
            if (webhookSwitch) webhookSwitch.addEventListener('change', syncChannelRequirements);
            syncChannelRequirements();

            if (openModalBtn && modalEl) {
                openModalBtn.addEventListener('click', function () {
                    if (form && typeof form.reportValidity === 'function' && !form.reportValidity()) {
                        return;
                    }
                    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                        const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
                        bsModal.show();
                    } else {
                        if (confirm('Terapkan perubahan konfigurasi notifikasi keselamatan?')) {
                            form.submit();
                        }
                    }
                });
            }

            if (openTestBtn && testModalEl) {
                openTestBtn.addEventListener('click', function () {
                    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                        const bsTestModal = bootstrap.Modal.getOrCreateInstance(testModalEl);
                        bsTestModal.show();
                    } else if (testForm && confirm('Kirim notifikasi uji coba ke kanal yang aktif?')) {
                        testForm.submit();
                    }
                });
            }

            if (testForm && executeTestBtn) {
                testForm.addEventListener('submit', function () {
                    executeTestBtn.setAttribute('disabled', 'disabled');
                    executeTestBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Mengirim...';
                });
            }

            if (executeSaveBtn && form) {
                executeSaveBtn.addEventListener('click', function () {
                    executeSaveBtn.setAttribute('disabled', 'disabled');
                    executeSaveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Menyimpan...';
                    form.submit();
                });
            }

            const historyFilterForm = document.getElementById('historyFilterForm');
            if (historyFilterForm) {
                historyFilterForm.querySelectorAll('.history-filter-select').forEach(function (sel) {
                    sel.addEventListener('change', function () {
                        if (isFormDirty && !confirm('Anda memiliki perubahan konfigurasi yang belum disimpan. Lanjutkan filter riwayat dan abaikan perubahan?')) {
                            return;
                        }
                        historyFilterForm.submit();
                    });
                });
            }

            const selectAllBtn = document.getElementById('btnSelectAllProvinces');
            const clearAllBtn = document.getElementById('btnClearAllProvinces');
            const provinceCheckboxes = Array.from(document.querySelectorAll('.province-checkbox'));

            const syncProvinceSelectionUi = function () {
                provinceCheckboxes.forEach(function (checkbox) {
                    const card = checkbox.closest('.notify-region-item');
                    if (card) {
                        card.classList.toggle('is-selected', checkbox.checked);
                    }
                });
            };

            if (selectAllBtn) {
                selectAllBtn.addEventListener('click', function () {
                    provinceCheckboxes.forEach(function (checkbox) {
                        checkbox.checked = true;
                    });
                    syncProvinceSelectionUi();
                });
            }

            if (clearAllBtn) {
                clearAllBtn.addEventListener('click', function () {
                    provinceCheckboxes.forEach(function (checkbox) {
                        checkbox.checked = false;
                    });
                    syncProvinceSelectionUi();
                });
            }

            provinceCheckboxes.forEach(function (checkbox) {
                checkbox.addEventListener('change', syncProvinceSelectionUi);
            });
        });
    </script>
    @endpush
@endsection
