import React, { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Bell, BellOff, Info, CheckCircle2, ArrowRight } from 'lucide-react';

const PREF_KEY = 'fireaware_browser_notify_pref';

export function BrowserNotificationModal({ isOpen, onClose }) {
    const [permission, setPermission] = useState('default');
    const [enabledPref, setEnabledPref] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            const currentPerm = Notification.permission;
            setPermission(currentPerm);
            const savedPref = localStorage.getItem(PREF_KEY);
            setEnabledPref(currentPerm === 'granted' && savedPref === 'granted');
        }
    }, [isOpen]);

    const notifyLayout = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('fireaware:notify-pref-changed'));
        }
    };

    const requestPermission = async () => {
        if (!('Notification' in window)) {
            return;
        }

        try {
            const result = Notification.permission === 'granted'
                ? 'granted'
                : await Notification.requestPermission();

            setPermission(result);
            if (result === 'granted') {
                localStorage.setItem(PREF_KEY, 'granted');
                setEnabledPref(true);
                new Notification('FireAware Indonesia', {
                    body: 'Peringatan dini peramban aktif. Anda akan menerima pemberitahuan saat ada lonjakan titik panas atau status bahaya ISPU.',
                    icon: '/favicon.ico',
                });
                notifyLayout();
            } else {
                localStorage.setItem(PREF_KEY, 'denied');
                setEnabledPref(false);
                notifyLayout();
            }
        } catch (err) {
            console.error('Gagal meminta izin notifikasi:', err);
        }
    };

    const disableNotifications = () => {
        localStorage.setItem(PREF_KEY, 'denied');
        setEnabledPref(false);
        notifyLayout();
    };

    const unsupported = typeof window !== 'undefined' && !('Notification' in window);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Peringatan Dini Peramban Web"
            description="Dapatkan pemberitahuan langsung di peramban saat terjadi lonjakan titik panas atau peningkatan bahaya kualitas udara (ISPU) di seluruh Indonesia."
            footer={
                <>
                    {enabledPref && (
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={disableNotifications}
                            className="mr-auto min-h-[40px]"
                        >
                            <BellOff className="w-4 h-4 mr-1.5" aria-hidden="true" />
                            Nonaktifkan
                        </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={onClose} className="min-h-[40px]">
                        Tutup
                    </Button>
                    <Link
                        href="/peringatan-dini"
                        onClick={onClose}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold text-[#B93F14] bg-[#B93F14]/10 hover:bg-[#B93F14]/15 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E242B]"
                    >
                        <span>Lihat Peringatan Dini</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    {!unsupported && !enabledPref && permission !== 'denied' && (
                        <Button variant="primary" size="sm" onClick={requestPermission} className="min-h-[40px]">
                            <Bell className="w-4 h-4 mr-1.5" aria-hidden="true" />
                            Aktifkan Notifikasi
                        </Button>
                    )}
                </>
            }
        >
            <div className="space-y-4">
                {unsupported && (
                    <div className="p-3 rounded-lg bg-[#FEF9C3] border border-[#FDE047] text-xs text-[#854D0E]">
                        Peramban Anda tidak mendukung Web Notification API. Pantau rilis terbaru melalui halaman Peringatan Dini.
                    </div>
                )}

                <div className="p-4 rounded-xl bg-[#F8F9FA] border border-black/10 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-[#374151]">Status Izin Peramban:</span>
                        <span
                            className={`font-bold px-2.5 py-0.5 rounded-full ${
                                permission === 'granted'
                                    ? 'bg-[#DCFCE7] text-[#166534]'
                                    : permission === 'denied'
                                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                                    : 'bg-[#FEF9C3] text-[#854D0E]'
                            }`}
                        >
                            {permission === 'granted'
                                ? 'Diizinkan'
                                : permission === 'denied'
                                ? 'Diblokir Peramban'
                                : 'Perlu Konfirmasi'}
                        </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                        <span className="text-[#374151]">Status Pemantauan Tab:</span>
                        <span className="font-bold text-[#1E242B]">
                            {enabledPref ? 'Aktif (cek otomatis tiap 2 menit)' : 'Belum Diaktifkan'}
                        </span>
                    </div>
                </div>

                {permission === 'denied' && (
                    <p className="text-xs text-[#991B1B] leading-relaxed">
                        Izin notifikasi sedang diblokir di pengaturan situs peramban Anda. Buka ikon pengaturan di bilah alamat browser lalu izinkan Notifikasi untuk mengaktifkannya kembali.
                    </p>
                )}

                <div className="p-3.5 rounded-xl bg-[#F6F5F2] border border-[#2B303A]/10 text-xs text-[#374151] space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-[#B93F14]">
                        <Info className="w-4 h-4" aria-hidden="true" />
                        <span>Informasi Privasi &amp; Teknis:</span>
                    </div>
                    <div className="space-y-1.5 pt-1">
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>Tidak memerlukan akun atau pengisian data pribadi.</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>Menggunakan Web Notification API bawaan peramban yang terhubung ke feed peringatan aktif FireAware.</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>Pemberitahuan otomatis diperiksa saat tab FireAware terbuka.</span>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
