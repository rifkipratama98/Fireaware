/**
 * Standar Resmi Indeks Standar Pencemar Udara (ISPU)
 * Permen LHK RI Nomor 14 Tahun 2020 (5 kategori resmi).
 * Seluruh kombinasi warna latar/teks telah diverifikasi lulus kontras WCAG AA (>= 4.5:1).
 */

export const ISPU_LEVELS = [
    {
        key: 'good',
        label: 'Baik',
        officialColor: 'Hijau',
        minIspu: 0,
        maxIspu: 50,
        ispuRange: '0 - 50',
        pm25Range: '0 - 15.5 µg/m³',
        pinBg: '#15803D',
        pinText: '#FFFFFF',
        bgHex: '#DCFCE7',
        textHex: '#166534',
        borderHex: '#86EFAC',
        rgb: '21, 128, 61',
        advice: 'Aman untuk seluruh aktivitas luar ruangan, termasuk olahraga dan kegiatan anak-anak.',
    },
    {
        key: 'moderate',
        label: 'Sedang',
        officialColor: 'Biru',
        minIspu: 51,
        maxIspu: 100,
        ispuRange: '51 - 100',
        pm25Range: '15.6 - 55.4 µg/m³',
        pinBg: '#1D4ED8',
        pinText: '#FFFFFF',
        bgHex: '#DBEAFE',
        textHex: '#1E40AF',
        borderHex: '#93C5FD',
        rgb: '29, 78, 216',
        advice: 'Aktivitas luar ruangan masih dapat dilakukan. Kelompok sensitif sebaiknya membatasi aktivitas fisik berat.',
    },
    {
        key: 'unhealthy',
        label: 'Tidak Sehat',
        officialColor: 'Kuning',
        minIspu: 101,
        maxIspu: 200,
        ispuRange: '101 - 200',
        pm25Range: '55.5 - 150.4 µg/m³',
        pinBg: '#EAB308',
        pinText: '#1E242B',
        bgHex: '#FEF9C3',
        textHex: '#854D0E',
        borderHex: '#FDE047',
        rgb: '234, 179, 8',
        advice: 'Kurangi aktivitas di luar ruangan. Gunakan masker respirator (N95/KN95/KF94), terutama bagi anak-anak, lansia, ibu hamil, dan penderita asma.',
    },
    {
        key: 'very_unhealthy',
        label: 'Sangat Tidak Sehat',
        officialColor: 'Merah',
        minIspu: 201,
        maxIspu: 300,
        ispuRange: '201 - 300',
        pm25Range: '150.5 - 250.4 µg/m³',
        pinBg: '#B91C1C',
        pinText: '#FFFFFF',
        bgHex: '#FEE2E2',
        textHex: '#991B1B',
        borderHex: '#FCA5A5',
        rgb: '185, 28, 28',
        advice: 'Hindari aktivitas di luar rumah, tutup pintu dan jendela rapat, serta wajib kenakan masker respirator N95/KN95 bila harus keluar.',
    },
    {
        key: 'hazardous',
        label: 'Berbahaya',
        officialColor: 'Hitam',
        minIspu: 301,
        maxIspu: 500,
        ispuRange: '301 - 500',
        pm25Range: '>= 250.5 µg/m³',
        pinBg: '#1E242B',
        pinText: '#FFFFFF',
        bgHex: '#E5E7EB',
        textHex: '#1E242B',
        borderHex: '#9CA3AF',
        rgb: '30, 36, 43',
        advice: 'Tetap berada di dalam ruangan tertutup, nyalakan pembersih udara bila ada, ikuti arahan posko kebencanaan, dan segera ke fasilitas kesehatan bila sesak napas.',
    },
];

export const NO_DATA_STYLE = {
    key: 'no_data',
    label: 'Belum Ada Data',
    officialColor: 'Netral',
    pinBg: '#525866',
    pinText: '#FFFFFF',
    bgHex: '#F3F4F6',
    textHex: '#374151',
    borderHex: '#D1D5DB',
    rgb: '82, 88, 102',
    advice: 'Stasiun ini belum mengirimkan hasil pengukuran terbaru.',
};

export function getIspuCategory(ispu) {
    if (ispu === null || ispu === undefined || ispu === '' || Number.isNaN(Number(ispu))) {
        return null;
    }

    const val = Number(ispu);
    for (const level of ISPU_LEVELS) {
        if (val <= level.maxIspu) {
            return level;
        }
    }

    return ISPU_LEVELS[ISPU_LEVELS.length - 1];
}

export function getIspuCategoryByLabel(label) {
    if (!label) return null;
    const normalized = String(label).trim().toLowerCase();
    return ISPU_LEVELS.find((l) => l.label.toLowerCase() === normalized) || null;
}

/**
 * Format stempel waktu ISO ke zona waktu lokal perangkat pengguna
 * dengan label eksplisit WIB / WITA / WIT untuk wilayah Indonesia.
 */
export function formatIndonesiaDateTime(isoString) {
    if (!isoString) return '-';
    try {
        const d = new Date(isoString);
        if (Number.isNaN(d.getTime())) return '-';

        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const tzMap = {
            'Asia/Jakarta': 'WIB',
            'Asia/Pontianak': 'WIB',
            'Asia/Makassar': 'WITA',
            'Asia/Ujung_Pandang': 'WITA',
            'Asia/Jayapura': 'WIT',
        };

        const formatted = d.toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });

        const shortZone = tzMap[tz];
        if (shortZone) {
            return `${formatted} ${shortZone}`;
        }

        const withZone = d.toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZoneName: 'short',
        });

        return withZone;
    } catch {
        return '-';
    }
}

export function getConfidenceLevel(confidence) {
    const val = Number(confidence);
    if (confidence === null || confidence === undefined || confidence === '' || Number.isNaN(val)) {
        return { label: 'Tidak diketahui', badgeClass: 'bg-white/10 text-gray-200' };
    }
    if (val >= 80) {
        return { label: 'Tinggi', badgeClass: 'bg-[#FEE2E2] text-[#991B1B]' };
    }
    if (val >= 60) {
        return { label: 'Sedang', badgeClass: 'bg-[#FEF9C3] text-[#854D0E]' };
    }
    return { label: 'Rendah', badgeClass: 'bg-[#DCFCE7] text-[#166534]' };
}
