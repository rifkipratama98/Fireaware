import React, { useEffect, useRef } from 'react';
import { Link } from '@inertiajs/react';
import { X, Bell, Shield, Trees, ChevronRight, LogIn } from 'lucide-react';

export function MobileNavigation({
    isOpen,
    onClose,
    navLinks,
    currentUrl,
    onOpenAlertModal,
    user,
}) {
    const isAdminUser = Boolean(user && (user.is_super_admin || user.is_regional_admin));
    const dialogRef = useRef(null);
    const closeBtnRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (isOpen) {
            if (!dialog.open) {
                dialog.showModal();
            }
            closeBtnRef.current?.focus({ preventScroll: true });
        } else if (dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const handleCancel = (e) => {
            e.preventDefault();
            onClose();
        };

        dialog.addEventListener('cancel', handleCancel);
        return () => dialog.removeEventListener('cancel', handleCancel);
    }, [onClose]);

    const handleBackdropClick = (e) => {
        if (e.target === dialogRef.current) {
            onClose();
        }
    };

    return (
        <dialog
            ref={dialogRef}
            id="mobile-nav-drawer"
            aria-label="Navigasi utama"
            onClick={handleBackdropClick}
            className="mobile-nav-dialog lg:hidden"
        >
            <div className="mobile-nav-sheet bg-[#1E242B] text-[#F8F9FA] shadow-2xl border-l border-white/15 p-5 flex flex-col justify-between">
                <div>
                    {/* Header */}
                    <div className="flex items-center justify-between pb-5 border-b border-white/15">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E05A2B] to-[#D94E34] text-white flex items-center justify-center">
                                <Trees className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                            </div>
                            <div>
                                <div className="font-extrabold text-base leading-none tracking-tight font-display text-[#F8F9FA]">
                                    FireAware
                                </div>
                                <div className="text-[10px] tracking-widest text-[#F4A261] uppercase font-bold mt-0.5">
                                    Indonesia
                                </div>
                            </div>
                        </div>
                        <button
                            ref={closeBtnRef}
                            type="button"
                            onClick={onClose}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#E5E7EB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
                            aria-label="Tutup menu navigasi"
                        >
                            <X className="w-5 h-5" aria-hidden="true" />
                        </button>
                    </div>

                    {/* Daftar Navigasi */}
                    <nav className="mt-5 flex flex-col gap-1.5" aria-label="Menu Mobile">
                        {navLinks.map((item) => {
                            const isActive = item.matchPrefixes
                                ? item.matchPrefixes.some((prefix) => currentUrl.startsWith(prefix))
                                : item.href === '/'
                                    ? currentUrl === '/'
                                    : currentUrl.startsWith(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onClose}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={`flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                                        isActive
                                            ? 'bg-[#C2410C] text-white'
                                            : 'text-[#E5E7EB] hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span>{item.label}</span>
                                    {isActive && (
                                        <ChevronRight className="w-4 h-4 text-white" aria-hidden="true" />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Tombol Aksi Bawah */}
                <div className="pt-5 border-t border-white/15 flex flex-col gap-2.5">
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            if (onOpenAlertModal) onOpenAlertModal();
                        }}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/10 text-white hover:bg-white/15 border border-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
                    >
                        <Bell className="w-4 h-4 text-[#F4A261]" aria-hidden="true" />
                        <span>Peringatan Bahaya</span>
                    </button>

                    {isAdminUser ? (
                        <a
                            href="/admin"
                            onClick={onClose}
                            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#2B303A] text-white hover:bg-black/40 border border-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-white"
                        >
                            <Shield className="w-4 h-4 text-[#52B788]" aria-hidden="true" />
                            <span>Dashboard Admin</span>
                        </a>
                    ) : (
                        <Link
                            href="/admin/login"
                            onClick={onClose}
                            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/10 text-white hover:bg-white/15 border border-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-white"
                        >
                            <LogIn className="w-4 h-4 text-[#F8F9FA]" aria-hidden="true" />
                            <span>Login Admin</span>
                        </Link>
                    )}
                </div>
            </div>
        </dialog>
    );
}
