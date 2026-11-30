import React, { useState, useEffect, useCallback } from 'react';
import { Head } from '@inertiajs/react';
import { LiquidGlassNavbar } from '@/Components/LiquidGlassNavbar';
import { Footer } from '@/Components/Footer';
import { ToastNotification } from '@/Components/ToastNotification';
import { BrowserNotificationModal } from '@/Components/BrowserNotificationModal';

const PREF_KEY = 'fireaware_browser_notify_pref';
const SEEN_ALERTS_KEY = 'fireaware_seen_alert_ids';
const POLL_INTERVAL_MS = 120000;

export function PublicLayout({ children, title }) {
    const [alertModalOpen, setAlertModalOpen] = useState(false);

    const pollPublicAlerts = useCallback(async (signal) => {
        if (typeof window === 'undefined' || !('Notification' in window)) return;
        if (Notification.permission !== 'granted') return;
        if (localStorage.getItem(PREF_KEY) !== 'granted') return;
        if (document.visibilityState === 'hidden') return;

        try {
            const res = await fetch('/api/notifications/active', {
                headers: { Accept: 'application/json' },
                signal,
            });
            if (!res.ok) return;

            const payload = await res.json();
            const items = Array.isArray(payload?.data) ? payload.data : [];
            if (items.length === 0) return;

            let seenIds = [];
            try {
                const raw = localStorage.getItem(SEEN_ALERTS_KEY);
                seenIds = raw ? JSON.parse(raw) : [];
                if (!Array.isArray(seenIds)) seenIds = [];
            } catch {
                seenIds = [];
            }

            const seenSet = new Set(seenIds);
            let updated = false;

            items.forEach((item) => {
                if (!item?.id || seenSet.has(item.id)) return;
                seenSet.add(item.id);
                updated = true;

                try {
                    const region = item.province ? `[${item.province}] ` : '';
                    new Notification(item.title || 'Peringatan Dini FireAware Indonesia', {
                        body: `${region}${item.message || ''}`.trim(),
                        icon: '/favicon.ico',
                        tag: `fireaware-alert-${item.id}`,
                    });
                } catch {
                    // Abaikan bila peramban membatasi konstruktor Notification.
                }
            });

            if (updated) {
                const trimmed = Array.from(seenSet).slice(-50);
                localStorage.setItem(SEEN_ALERTS_KEY, JSON.stringify(trimmed));
            }
        } catch (err) {
            if (err?.name !== 'AbortError') {
                // Jangan mengganggu antarmuka bila polling gagal sementara.
            }
        }
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const controller = new AbortController();
        pollPublicAlerts(controller.signal);

        const intervalId = window.setInterval(() => {
            pollPublicAlerts(controller.signal);
        }, POLL_INTERVAL_MS);

        const handlePrefChanged = () => {
            pollPublicAlerts(controller.signal);
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                pollPublicAlerts(controller.signal);
            }
        };

        window.addEventListener('fireaware:notify-pref-changed', handlePrefChanged);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            controller.abort();
            window.clearInterval(intervalId);
            window.removeEventListener('fireaware:notify-pref-changed', handlePrefChanged);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [pollPublicAlerts]);

    return (
        <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#1E242B] selection:bg-[#E05A2B]/20 selection:text-[#B93F14]">
            {title && <Head title={title} />}

            <a href="#main-content" className="visually-hidden skip-link">
                Lewati ke konten utama
            </a>

            <LiquidGlassNavbar onOpenAlertModal={() => setAlertModalOpen(true)} />

            <main id="main-content" tabIndex={-1} className="flex-1 w-full focus:outline-none">
                {children}
            </main>

            <ToastNotification />

            <BrowserNotificationModal
                isOpen={alertModalOpen}
                onClose={() => setAlertModalOpen(false)}
            />

            <Footer />
        </div>
    );
}

export default PublicLayout;
