import React from 'react';
import { ShieldAlert, AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/Lib/utils';

export const ALERT_LEVEL_STYLES = {
    3: {
        label: 'Siaga Darurat',
        badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
        calloutClass: 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D]',
        featuredBoxClass: 'bg-[#FEF2F2] border-[#FCA5A5]',
        hintBoxClass: 'bg-white border-[#FCA5A5] text-[#1E242B]',
        hintLabelClass: 'text-[#991B1B]',
        chipActiveClass: 'bg-[#991B1B] text-white border-[#991B1B]',
        chipIdleClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FCA5A5] hover:bg-[#FEE2E2]',
        Icon: ShieldAlert,
    },
    2: {
        label: 'Waspada',
        badgeClass: 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]',
        calloutClass: 'bg-[#FFFBEB] border-[#FCD34D] text-[#78350F]',
        featuredBoxClass: 'bg-[#FFFBEB] border-[#FCD34D]',
        hintBoxClass: 'bg-white border-[#FCD34D] text-[#1E242B]',
        hintLabelClass: 'text-[#854D0E]',
        chipActiveClass: 'bg-[#854D0E] text-white border-[#854D0E]',
        chipIdleClass: 'bg-[#FFFBEB] text-[#854D0E] border-[#FCD34D] hover:bg-[#FEF9C3]',
        Icon: AlertTriangle,
    },
    1: {
        label: 'Informasi',
        badgeClass: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
        calloutClass: 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D]',
        featuredBoxClass: 'bg-[#F0FDF4] border-[#86EFAC]',
        hintBoxClass: 'bg-white border-[#86EFAC] text-[#1E242B]',
        hintLabelClass: 'text-[#166534]',
        chipActiveClass: 'bg-[#166534] text-white border-[#166534]',
        chipIdleClass: 'bg-[#F0FDF4] text-[#166534] border-[#86EFAC] hover:bg-[#DCFCE7]',
        Icon: Info,
    },
};

export function getAlertLevelStyle(level) {
    return ALERT_LEVEL_STYLES[Number(level)] || ALERT_LEVEL_STYLES[1];
}

/**
 * Lencana tingkat kewaspadaan peringatan dini dengan ikon semantik dan teks kontras WCAG AA.
 */
export function AlertStatusTag({ level, label }) {
    const style = getAlertLevelStyle(level);
    const IconComp = style.Icon;
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold border',
                style.badgeClass
            )}
        >
            <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{label || style.label}</span>
        </span>
    );
}

/**
 * Penanda jujur ketika rilis berstatus simulasi / Data Demo.
 */
export function AlertDemoTag() {
    return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F3F4F6] text-[#374151] border border-[#9CA3AF]">
            Data Demo
        </span>
    );
}

/**
 * Pemberitahuan terbuka untuk data simulasi agar tidak disalahartikan sebagai kejadian nyata.
 */
export function AlertDemoNotice({ scope = 'list' }) {
    const text =
        scope === 'detail'
            ? 'Peringatan ini bertanda Data Demo untuk pengujian alur informasi sistem, bukan kondisi kedaruratan lapangan saat ini.'
            : 'Peringatan bertanda Data Demo merupakan data contoh untuk pengujian sistem, bukan laporan kedaruratan lapangan saat ini.';

    return (
        <div className="mb-6 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs sm:text-sm text-[#78350F] flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#854D0E]" aria-hidden="true" />
            <p className="leading-relaxed">
                <strong className="font-bold">Catatan Data Simulasi:</strong> {text}
            </p>
        </div>
    );
}
