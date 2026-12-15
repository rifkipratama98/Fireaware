import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Eye,
    EyeOff,
    Loader2,
    Mail,
    MapPin,
    ShieldAlert,
    ShieldCheck,
    Trees,
} from 'lucide-react';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({
    title = 'Masuk sebagai Admin',
    status,
    demoAccounts = [],
}) {
    const [showPassword, setShowPassword] = useState(false);
    const [selectedDemoKey, setSelectedDemoKey] = useState(null);
    const [autofillFlash, setAutofillFlash] = useState(false);
    const [touched, setTouched] = useState({ email: false, password: false });
    const [clientErrors, setClientErrors] = useState({ email: '', password: '' });
    const [liveAnnouncement, setLiveAnnouncement] = useState('');

    const emailRef = useRef(null);
    const passwordRef = useRef(null);
    const flashTimerRef = useRef(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    useEffect(() => {
        return () => {
            if (flashTimerRef.current) {
                window.clearTimeout(flashTimerRef.current);
            }
        };
    }, []);

    const validateField = (field, value) => {
        const trimmed = String(value ?? '').trim();
        if (field === 'email') {
            if (trimmed === '') {
                return 'Masukkan alamat email pengelola.';
            }
            if (!EMAIL_PATTERN.test(trimmed)) {
                return 'Masukkan format email yang valid, misalnya nama@fireaware.id.';
            }
            return '';
        }

        if (field === 'password') {
            if (String(value ?? '') === '') {
                return 'Masukkan kata sandi akun pengelola.';
            }
            return '';
        }

        return '';
    };

    const handleFieldChange = (field, value) => {
        setData(field, value);
        clearErrors(field);
        setSelectedDemoKey(null);

        if (clientErrors[field]) {
            const nextError = validateField(field, value);
            setClientErrors((prev) => ({
                ...prev,
                [field]: nextError,
            }));
            if (!nextError) {
                setLiveAnnouncement('');
            }
        }
    };

    const handleFieldBlur = (field) => {
        const currentValue = data[field];
        // Defer validation until the user leaves a field they already edited.
        if (String(currentValue ?? '').trim() === '' && !touched[field]) {
            return;
        }

        setTouched((prev) => ({ ...prev, [field]: true }));
        const nextError = validateField(field, currentValue);
        setClientErrors((prev) => ({ ...prev, [field]: nextError }));

        if (nextError) {
            const fieldLabel = field === 'email' ? 'Email' : 'Password';
            setLiveAnnouncement(`${fieldLabel}: ${nextError}`);
        }
    };

    const handleFillDemoAccount = (account) => {
        setData({
            ...data,
            email: account.email,
            password: account.password,
        });
        clearErrors('email', 'password');
        setClientErrors({ email: '', password: '' });
        setTouched({ email: false, password: false });
        setSelectedDemoKey(account.key);
        setLiveAnnouncement(
            `Kredensial ${account.label} untuk wilayah ${account.scope} telah diisi ke formulir.`
        );

        if (flashTimerRef.current) {
            window.clearTimeout(flashTimerRef.current);
        }
        setAutofillFlash(true);
        flashTimerRef.current = window.setTimeout(() => {
            setAutofillFlash(false);
        }, 450);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const emailMsg = validateField('email', data.email);
        const passwordMsg = validateField('password', data.password);

        if (emailMsg || passwordMsg) {
            setTouched({ email: true, password: true });
            setClientErrors({ email: emailMsg, password: passwordMsg });

            if (emailMsg) {
                emailRef.current?.focus();
            } else if (passwordMsg) {
                passwordRef.current?.focus();
            }
            return;
        }

        setClientErrors({ email: '', password: '' });
        post('/admin/login', {
            onError: () => setSelectedDemoKey(null),
            onFinish: () => reset('password'),
        });
    };

    const hasDemoAccounts = Array.isArray(demoAccounts) && demoAccounts.length > 0;
    const emailErrorText = clientErrors.email || errors.email || '';
    const passwordErrorText = clientErrors.password || errors.password || '';
    const hasEmailFieldError = Boolean(clientErrors.email);
    const hasServerAuthError = Boolean(errors.email) && !clientErrors.email;

    // Only include error IDs in aria-describedby while the corresponding message is visible.
    const emailDescribedBy = clientErrors.email
        ? 'login-email-error'
        : hasServerAuthError
            ? 'login-auth-error'
            : undefined;
    const passwordDescribedBy = passwordErrorText ? 'login-password-error' : undefined;

    return (
        <>
            <Head title={title}>
                <meta
                    name="description"
                    content="Portal otentikasi pengelola pemantauan kebakaran hutan dan lahan FireAware Indonesia."
                />
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="relative min-h-dvh w-full bg-white text-[#1C2822] overflow-x-hidden grid grid-cols-1 lg:grid-cols-12">
                {/* Left panel hosts the full-width artwork on desktop so the right-side smoke aligns seamlessly behind the form column. */}
                <aside
                    aria-label="Ilustrasi Tim Pemadam Karhutla FireAware Indonesia"
                    className="relative lg:col-span-6 h-56 sm:h-64 md:h-72 lg:h-auto lg:min-h-dvh overflow-hidden lg:overflow-visible border-b border-[#DCE4DC] lg:border-b-0"
                    style={{
                        background:
                            'linear-gradient(to right, #919DA9 0%, #939395 50%, #949597 100%)',
                    }}
                >
                    <img
                        src="/images/admin-login-bg_20261215_093940_0000.webp"
                        alt="Ilustrasi tim pemadam kebakaran hutan dan mobil pemadam FireAware Indonesia di depan kawasan terbakar"
                        width={1366}
                        height={768}
                        fetchPriority="high"
                        decoding="async"
                        className="admin-login-bg-artwork select-none pointer-events-none"
                    />

                    <div className="relative z-10 p-4 sm:p-6 lg:p-8 inline-flex items-center">
                        <div className="inline-flex items-center gap-2.5 rounded-xl bg-[#1E242B]/92 border border-white/15 px-3.5 py-2 select-none">
                            <span
                                className="w-8 h-8 rounded-lg bg-[#C2410C] text-white flex items-center justify-center shrink-0"
                                aria-hidden="true"
                            >
                                <Trees className="w-4 h-4 stroke-[2.2]" />
                            </span>
                            <div className="flex flex-col leading-none">
                                <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-white">
                                    FireAware
                                </span>
                                <span className="mt-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.16em] text-[#F4A261]">
                                    Indonesia
                                </span>
                            </div>
                        </div>
                    </div>
                </aside>

                <main
                    id="main-content"
                    aria-labelledby="admin-login-heading"
                    className="relative z-10 lg:col-span-6 flex flex-col justify-center lg:justify-start items-center lg:items-start px-6 py-6 sm:px-10 sm:py-8 lg:pt-6 xl:pt-12 lg:pb-4 lg:pl-12 xl:pl-20 lg:pr-8"
                >
                    <div className="w-full max-w-[340px] mx-auto lg:mx-0 bg-transparent">
                        <header className="text-center mb-3.5">
                            <h1
                                id="admin-login-heading"
                                className="font-display text-[clamp(1.45rem,2.1vw,1.75rem)] font-bold tracking-[-0.02em] text-[#1C2822] leading-tight"
                            >
                                {title}
                            </h1>
                            <p className="mt-1 text-xs text-[#516257]">
                                Portal Super Admin Pusat dan Admin Wilayah Provinsi
                            </p>
                        </header>

                        <div className="visually-hidden" aria-live="polite">
                            {liveAnnouncement}
                        </div>

                        {status && (
                            <div
                                className="mb-4 p-3 rounded-[10px] bg-[#FEF3C7] border border-[#D99227]/60 text-[#9A3412] text-xs font-medium flex items-start gap-2 leading-relaxed"
                                role="status"
                            >
                                <AlertTriangle className="w-4 h-4 shrink-0 text-[#9A3412] mt-0.5" aria-hidden="true" />
                                <div>{status}</div>
                            </div>
                        )}

                        {hasServerAuthError && (
                            <div
                                id="login-auth-error"
                                className="mb-4 p-3 rounded-[10px] bg-[#FEF2F2] border border-[#B91C1C]/45 text-[#B91C1C] text-xs font-medium flex items-start gap-2 leading-relaxed"
                                role="alert"
                            >
                                <ShieldAlert className="w-4 h-4 shrink-0 text-[#B91C1C] mt-0.5" aria-hidden="true" />
                                <div>{errors.email}</div>
                            </div>
                        )}

                        <form method="post" action="/admin/login" onSubmit={handleSubmit} noValidate className="space-y-2.5">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-xs font-semibold text-[#1C2822] mb-1"
                                >
                                    Email
                                </label>
                                <div className="relative">
                                    <input
                                        ref={emailRef}
                                        type="email"
                                        id="email"
                                        name="email"
                                        value={data.email}
                                        onChange={(e) => handleFieldChange('email', e.target.value)}
                                        onBlur={() => handleFieldBlur('email')}
                                        placeholder="nama@fireaware.id"
                                        autoComplete="username"
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="next"
                                        required
                                        aria-invalid={emailErrorText ? 'true' : 'false'}
                                        aria-describedby={emailDescribedBy}
                                        disabled={processing}
                                        className={`admin-login-input w-full min-h-[44px] pl-3.5 pr-11 py-2 text-base text-[#1C2822] rounded-[10px] border transition-colors duration-150 placeholder:text-[#64746A] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${
                                            autofillFlash ? 'bg-[#FFF7ED]' : 'bg-white/75'
                                        } ${
                                            emailErrorText
                                                ? 'border-[#B91C1C] focus-visible:outline-[#B91C1C]'
                                                : 'border-[#859188] hover:border-[#1C2822] focus:border-[#C2410C] focus-visible:outline-[#C2410C]'
                                        }`}
                                    />
                                    <span
                                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#516257]"
                                        aria-hidden="true"
                                    >
                                        <Mail className="w-4 h-4" />
                                    </span>
                                </div>
                                {hasEmailFieldError && (
                                    <p
                                        id="login-email-error"
                                        role="alert"
                                        className="mt-1.5 text-xs font-medium text-[#B91C1C] flex items-center gap-1.5"
                                    >
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        <span>{clientErrors.email}</span>
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="block text-xs font-semibold text-[#1C2822] mb-1"
                                >
                                    Password
                                </label>
                                <div className="relative">
                                    <input
                                        ref={passwordRef}
                                        type={showPassword ? 'text' : 'password'}
                                        id="password"
                                        name="password"
                                        value={data.password}
                                        onChange={(e) => handleFieldChange('password', e.target.value)}
                                        onBlur={() => handleFieldBlur('password')}
                                        placeholder="Masukkan kata sandi"
                                        autoComplete="current-password"
                                        enterKeyHint="go"
                                        required
                                        aria-invalid={passwordErrorText ? 'true' : 'false'}
                                        aria-describedby={passwordDescribedBy}
                                        disabled={processing}
                                        className={`admin-login-input w-full min-h-[44px] pl-3.5 pr-12 py-2 text-base text-[#1C2822] rounded-[10px] border transition-colors duration-150 placeholder:text-[#64746A] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${
                                            autofillFlash ? 'bg-[#FFF7ED]' : 'bg-white/75'
                                        } ${
                                            passwordErrorText
                                                ? 'border-[#B91C1C] focus-visible:outline-[#B91C1C]'
                                                : 'border-[#859188] hover:border-[#1C2822] focus:border-[#C2410C] focus-visible:outline-[#C2410C]'
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        disabled={processing}
                                        aria-pressed={showPassword}
                                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                        aria-describedby="toggle-password-hint"
                                        className="absolute inset-y-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-r-[10px] text-[#516257] hover:text-[#1C2822] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                                        ) : (
                                            <Eye className="w-4 h-4" aria-hidden="true" />
                                        )}
                                    </button>
                                    <span id="toggle-password-hint" className="visually-hidden">
                                        Menampilkan karakter password pada layar.
                                    </span>
                                </div>

                                {passwordErrorText && (
                                    <p
                                        id="login-password-error"
                                        role="alert"
                                        className="mt-1.5 text-xs font-medium text-[#B91C1C] flex items-center gap-1.5"
                                    >
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        <span>{passwordErrorText}</span>
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label
                                    htmlFor="remember"
                                    className="inline-flex items-center gap-2 min-h-[44px] py-1 text-xs text-[#1C2822] font-medium select-none"
                                >
                                    <input
                                        type="checkbox"
                                        id="remember"
                                        name="remember"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                        disabled={processing}
                                        className="w-4 h-4 rounded border-[#859188] text-[#C2410C] accent-[#C2410C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
                                    />
                                    <span>Ingat saya</span>
                                </label>

                                <Link
                                    href="/"
                                    className="inline-flex items-center min-h-[44px] px-1 text-xs font-semibold text-[#9A3412] hover:text-[#7C2D12] hover:underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C] rounded"
                                >
                                    Kembali ke Beranda
                                </Link>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] active:bg-[#7C2D12] transition-colors duration-150 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#17392D] disabled:opacity-65"
                            >
                                {processing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 motion-safe:animate-spin text-white" aria-hidden="true" />
                                        <span>Memverifikasi Kredensial...</span>
                                    </>
                                ) : (
                                    <span>Masuk ke Panel Admin</span>
                                )}
                            </button>
                        </form>

                        {hasDemoAccounts ? (
                            <section
                                aria-labelledby="demo-accounts-heading"
                                className="mt-3.5"
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="flex-1 h-px bg-[#DCE4DC]" aria-hidden="true" />
                                    <h2
                                        id="demo-accounts-heading"
                                        className="text-[11px] font-medium text-[#516257] shrink-0"
                                    >
                                        Atau isi akun uji lokal
                                    </h2>
                                    <span className="flex-1 h-px bg-[#DCE4DC]" aria-hidden="true" />
                                </div>

                                <div className="space-y-2">
                                    {demoAccounts.map((account) => {
                                        const isSuper = account.key === 'super_admin';
                                        const isSelected = selectedDemoKey === account.key;
                                        return (
                                            <button
                                                key={account.key}
                                                type="button"
                                                disabled={processing}
                                                aria-pressed={isSelected}
                                                onClick={() => handleFillDemoAccount(account)}
                                                className={`w-full min-h-[44px] px-4 py-2 rounded-[10px] border flex items-center justify-center gap-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C] disabled:opacity-60 ${
                                                    isSelected
                                                        ? 'bg-[#FFF7ED] border-[#C2410C] text-[#9A3412]'
                                                        : 'bg-white/75 border-[#859188] text-[#1C2822] hover:border-[#1C2822] hover:bg-white'
                                                }`}
                                            >
                                                {isSuper ? (
                                                    <ShieldCheck
                                                        className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#C2410C]' : 'text-[#516257]'}`}
                                                        aria-hidden="true"
                                                    />
                                                ) : (
                                                    <MapPin
                                                        className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#C2410C]' : 'text-[#516257]'}`}
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                <span className="truncate">
                                                    {account.label} ({account.scope})
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        ) : (
                            <div className="mt-3.5">
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="flex-1 h-px bg-[#DCE4DC]" aria-hidden="true" />
                                    <span className="text-[11px] font-medium text-[#516257] shrink-0">
                                        Akses Khusus Pengelola
                                    </span>
                                    <span className="flex-1 h-px bg-[#DCE4DC]" aria-hidden="true" />
                                </div>
                                <p className="text-[11px] text-center text-[#516257] leading-relaxed">
                                    Portal ini khusus untuk pengelola resmi dengan pembatasan frekuensi percobaan login.
                                </p>
                            </div>
                        )}

                        <p className="mt-3 pt-2.5 border-t border-[#DCE4DC]/70 text-center text-[11px] text-[#516257]">
                            &copy; {new Date().getFullYear()} FireAware Indonesia
                        </p>
                    </div>
                </main>
            </div>
        </>
    );
}
