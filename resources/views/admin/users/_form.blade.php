<div class="row g-4">
    {{-- Kolom Kiri: Identitas & Keamanan Akun --}}
    <div class="col-lg-7">
        <div class="panel p-4 mb-4">
            <h2 class="h6 fw-semibold mb-3 pb-2 border-bottom border-soft">Identitas &amp; Kredensial Masuk</h2>

            <div class="mb-3">
                <label for="name" class="form-label fw-semibold">
                    Nama Lengkap / Instansi <span class="text-danger" aria-hidden="true">*</span>
                </label>
                <input type="text"
                       name="name"
                       id="name"
                       autocomplete="name"
                       class="form-control @error('name') is-invalid @enderror"
                       style="min-height: 44px;"
                       value="{{ old('name', $targetUser->name) }}"
                       placeholder="Contoh: Operator BPBD Kalimantan Tengah"
                       aria-describedby="name-help"
                       required
                       minlength="3"
                       maxlength="120">
                <div id="name-help" class="form-text small">Gunakan nama petugas atau unit pengelola resmi (minimal 3 karakter).</div>
                @error('name')
                    <div class="invalid-feedback">{{ $message }}</div>
                @enderror
            </div>

            <div class="mb-3">
                <label for="email" class="form-label fw-semibold">
                    Alamat Email Login <span class="text-danger" aria-hidden="true">*</span>
                </label>
                <input type="email"
                       name="email"
                       id="email"
                       autocomplete="email"
                       autocorrect="off"
                       autocapitalize="none"
                       spellcheck="false"
                       class="form-control @error('email') is-invalid @enderror"
                       style="min-height: 44px;"
                       value="{{ old('email', $targetUser->email) }}"
                       placeholder="operator.kalteng@fireaware.id"
                       required
                       maxlength="160">
                @error('email')
                    <div class="invalid-feedback">{{ $message }}</div>
                @enderror
            </div>

            <div class="row g-3">
                <div class="col-md-6">
                    <label for="password" class="form-label fw-semibold">
                        Kata Sandi
                        @if (! $isEdit)
                            <span class="text-danger" aria-hidden="true">*</span>
                        @else
                            <small class="text-muted fw-normal">(Opsional saat edit)</small>
                        @endif
                    </label>
                    <div class="input-group">
                        <input type="password"
                               name="password"
                               id="password"
                               autocomplete="new-password"
                               class="form-control @error('password') is-invalid @enderror"
                               style="min-height: 44px;"
                               aria-describedby="password-help"
                               minlength="8"
                               @if (! $isEdit) required @endif>
                        <button type="button"
                                class="btn btn-outline-secondary"
                                id="togglePasswordVisibility"
                                style="min-width: 44px; min-height: 44px;"
                                aria-pressed="false"
                                aria-label="Tampilkan kata sandi">
                            <i class="bi bi-eye" aria-hidden="true"></i>
                        </button>
                        @error('password')
                            <div class="invalid-feedback">{{ $message }}</div>
                        @enderror
                    </div>
                    <div id="password-help" class="form-text small">
                        @if ($isEdit)
                            Biarkan kosong jika tidak ingin mengganti kata sandi. Minimal 8 karakter jika diisi.
                        @else
                            Minimal 8 karakter dengan kombinasi huruf dan angka.
                        @endif
                    </div>
                </div>

                <div class="col-md-6">
                    <label for="password_confirmation" class="form-label fw-semibold">
                        Konfirmasi Kata Sandi
                        @if (! $isEdit)
                            <span class="text-danger" aria-hidden="true">*</span>
                        @endif
                    </label>
                    <input type="password"
                           name="password_confirmation"
                           id="password_confirmation"
                           autocomplete="new-password"
                           class="form-control"
                           style="min-height: 44px;"
                           minlength="8"
                           @if (! $isEdit) required @endif>
                </div>
            </div>
        </div>
    </div>

    {{-- Kolom Kanan: Peran & Cakupan Provinsi --}}
    <div class="col-lg-5">
        <div class="panel p-4 mb-4">
            <h2 class="h6 fw-semibold mb-3 pb-2 border-bottom border-soft">Peran &amp; Cakupan Wilayah</h2>

            @php
                $selectedRole = old('role', $targetUser->role === \App\Models\User::ROLE_LEGACY_ADMIN ? \App\Models\User::ROLE_SUPER_ADMIN : ($targetUser->role ?? \App\Models\User::ROLE_REGIONAL_ADMIN));
            @endphp

            <fieldset class="mb-3">
                <legend class="form-label fw-semibold fs-6 mb-2">
                    Tingkat Wewenang Admin <span class="text-danger" aria-hidden="true">*</span>
                </legend>

                <div class="d-flex flex-column gap-2">
                    @foreach ($roles as $roleKey => $meta)
                        <label for="role_{{ $roleKey }}"
                               class="border rounded-3 p-3 d-block {{ $selectedRole === $roleKey ? 'border-primary bg-ember-soft' : 'border-soft bg-white' }}"
                               style="cursor: pointer;"
                               data-role-card="{{ $roleKey }}">
                            <div class="form-check mb-1">
                                <input class="form-check-input"
                                       type="radio"
                                       name="role"
                                       id="role_{{ $roleKey }}"
                                       value="{{ $roleKey }}"
                                       {{ $selectedRole === $roleKey ? 'checked' : '' }}
                                       required>
                                <span class="form-check-label fw-semibold text-dark d-block">
                                    {{ $meta['label'] }}
                                </span>
                            </div>
                            <p class="small text-secondary mb-0 ps-4">{{ $meta['description'] }}</p>
                        </label>
                    @endforeach
                </div>
                @error('role')
                    <div class="text-danger small mt-1">{{ $message }}</div>
                @enderror
            </fieldset>

            <div id="provinceScopeGroup" class="mb-3 {{ $selectedRole === \App\Models\User::ROLE_SUPER_ADMIN ? 'd-none' : '' }}">
                <label for="province_id" class="form-label fw-semibold">
                    Provinsi Wilayah Tugas <span class="text-danger" aria-hidden="true">*</span>
                </label>
                <select name="province_id"
                        id="province_id"
                        class="form-select @error('province_id') is-invalid @enderror"
                        style="min-height: 44px;"
                        aria-describedby="province-help"
                        @if ($selectedRole === \App\Models\User::ROLE_REGIONAL_ADMIN) required @endif>
                    <option value="">Pilih provinsi wilayah...</option>
                    @foreach ($provinces as $prov)
                        <option value="{{ $prov->id }}" {{ (string) old('province_id', $targetUser->province_id) === (string) $prov->id ? 'selected' : '' }}>
                            {{ $prov->name }} ({{ $prov->code ?? '-' }})
                        </option>
                    @endforeach
                </select>
                <div id="province-help" class="form-text small">
                    Admin Wilayah hanya dapat melihat dan mengelola pengumuman serta data wilayah untuk provinsi ini.
                </div>
                @error('province_id')
                    <div class="invalid-feedback">{{ $message }}</div>
                @enderror
            </div>

            <div id="superAdminScopeNote" class="alert alert-info py-2 px-3 small mb-0 border-info border-opacity-25 bg-soft {{ $selectedRole === \App\Models\User::ROLE_SUPER_ADMIN ? '' : 'd-none' }}">
                <i class="bi bi-globe-asia-australia me-1" aria-hidden="true"></i>
                Super Admin otomatis memiliki hak akses penuh untuk seluruh wilayah Indonesia dan konfigurasi sistem.
            </div>
        </div>

        <div class="d-grid gap-2">
            <button type="submit" class="btn btn-primary d-inline-flex align-items-center justify-content-center gap-2" id="submitUserBtn" style="min-height: 44px;">
                <i class="bi bi-check-lg" aria-hidden="true"></i>
                <span>{{ $isEdit ? 'Simpan Perubahan Akun' : 'Buat Akun Admin' }}</span>
            </button>
            <a href="{{ route('admin.users.index') }}" class="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center" style="min-height: 44px;">
                Batal
            </a>
        </div>
    </div>
</div>

@push('scripts')
<script>
    document.addEventListener('DOMContentLoaded', function () {
        const roleInputs = Array.from(document.querySelectorAll('input[name="role"]'));
        const provinceGroup = document.getElementById('provinceScopeGroup');
        const provinceSelect = document.getElementById('province_id');
        const superNote = document.getElementById('superAdminScopeNote');
        const roleCards = Array.from(document.querySelectorAll('[data-role-card]'));

        const syncRoleScope = function () {
            const activeInput = roleInputs.find(function (r) { return r.checked; });
            const isSuper = activeInput && activeInput.value === @json(\App\Models\User::ROLE_SUPER_ADMIN);

            roleCards.forEach(function (card) {
                const isCardActive = activeInput && card.getAttribute('data-role-card') === activeInput.value;
                card.classList.toggle('border-primary', isCardActive);
                card.classList.toggle('bg-ember-soft', isCardActive);
                card.classList.toggle('border-soft', !isCardActive);
                card.classList.toggle('bg-white', !isCardActive);
            });

            if (provinceGroup && provinceSelect && superNote) {
                provinceGroup.classList.toggle('d-none', isSuper);
                superNote.classList.toggle('d-none', !isSuper);
                if (isSuper) {
                    provinceSelect.removeAttribute('required');
                } else {
                    provinceSelect.setAttribute('required', 'required');
                }
            }
        };

        roleInputs.forEach(function (radio) {
            radio.addEventListener('change', syncRoleScope);
        });
        syncRoleScope();

        const togglePwdBtn = document.getElementById('togglePasswordVisibility');
        const pwdInput = document.getElementById('password');
        const pwdConfirmInput = document.getElementById('password_confirmation');

        if (togglePwdBtn && pwdInput) {
            togglePwdBtn.addEventListener('click', function () {
                const isHidden = pwdInput.type === 'password';
                pwdInput.type = isHidden ? 'text' : 'password';
                if (pwdConfirmInput) {
                    pwdConfirmInput.type = isHidden ? 'text' : 'password';
                }
                togglePwdBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
                togglePwdBtn.setAttribute('aria-label', isHidden ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
                const icon = togglePwdBtn.querySelector('i');
                if (icon) {
                    icon.className = isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
                }
            });
        }

        const userForm = document.getElementById('adminUserForm');
        const submitBtn = document.getElementById('submitUserBtn');
        if (userForm && submitBtn) {
            userForm.addEventListener('submit', function () {
                submitBtn.setAttribute('disabled', 'disabled');
                submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><span>Menyimpan Akun...</span>';
            });
        }
    });
</script>
@endpush
