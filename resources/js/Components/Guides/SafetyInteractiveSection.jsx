import React, { useEffect, useState } from 'react';
import {
    AlertOctagon,
    Check,
    ChevronDown,
    PhoneCall,
    RotateCcw,
} from 'lucide-react';

export function SafetyInteractiveSection() {
    // 1. STATE PROTOKOL TAHAPAN TINDAKAN (Sebelum, Saat, Setelah)
    const [activePhase, setActivePhase] = useState('sebelum');

    // 2. STATE CHECKLIST KESELAMATAN (Disimpan di localStorage)
    const initialChecklist = [
        {
            id: 'info_resmi',
            title: 'Memantau Data ISPU & Hotspot Resmi',
            desc: 'Rutin memantau stasiun pemantau kualitas udara dan sebaran titik panas di FireAware setiap hari.',
        },
        {
            id: 'stok_masker',
            title: 'Persediaan Masker Standar N95 / KN95',
            desc: 'Memiliki persediaan respirator N95/KN95/KF94 minimal untuk kebutuhan 7-14 hari bagi seluruh anggota keluarga.',
        },
        {
            id: 'obat_rutin',
            title: 'Kotak P3K & Obat Gangguan Pernapasan',
            desc: 'Menyiapkan inhaler darurat bagi penderita asma, obat tetes mata steril, dan cairan pembersih hidung.',
        },
        {
            id: 'clean_room',
            title: 'Menyiapkan Ruang Bersih (Clean Room)',
            desc: 'Menentukan 1 kamar tengah minim ventilasi dan menyiapkan kain/lakban penutup celah pintu.',
        },
        {
            id: 'kontak_darurat',
            title: 'Menyimpan Nomor Kontak Darurat 112 & Puskesmas',
            desc: 'Menyimpan nomor darurat bebas pulsa 112, posko BPBD daerah, dan faskes terdekat di ponsel keluarga.',
        },
        {
            id: 'rute_evakuasi',
            title: 'Memahami Rute Aman Evakuasi',
            desc: 'Mengetahui jalur jalan poros utama menjauhi lahan rawa gambut jika aparat menginstruksikan evakuasi.',
        },
    ];

    const [checkedItems, setCheckedItems] = useState({});

    useEffect(() => {
        try {
            const saved = localStorage.getItem('fireaware_safety_checklist');
            if (saved) {
                setCheckedItems(JSON.parse(saved));
            }
        } catch {
            // Local storage access error fallback
        }
    }, []);

    const handleToggleCheck = (id) => {
        const updated = {
            ...checkedItems,
            [id]: !checkedItems[id],
        };
        setCheckedItems(updated);
        try {
            localStorage.setItem('fireaware_safety_checklist', JSON.stringify(updated));
        } catch {
            // fallback
        }
    };

    const handleResetChecklist = () => {
        setCheckedItems({});
        try {
            localStorage.removeItem('fireaware_safety_checklist');
        } catch {
            // fallback
        }
    };

    const checkedCount = Object.values(checkedItems).filter(Boolean).length;
    const progressPercent = Math.round((checkedCount / initialChecklist.length) * 100);

    const faqs = [
        {
            question: 'Apa tindakan pertama yang harus diambil jika melihat indikasi kebakaran di dekat permukiman?',
            answer: 'Amankan keselamatan diri dan keluarga terlebih dahulu ke lokasi yang tidak terpapar arah angin asap. Jangan mendekati titik api atau mencoba memadamkan kebakaran gambut secara mandiri karena tanah gambut berpori dapat runtuh membara di bawahnya. Segera catat patokan lokasi aman dan hubungi layanan darurat 112 atau posko BPBD terdekat.',
            source: 'Prosedur Tetap BPBD & Ditjen PPI KLHK',
        },
        {
            question: 'Mengapa masker kain atau masker bedah biasa kurang efektif untuk kabut asap karhutla?',
            answer: 'Partikel kabut asap karhutla didominasi oleh PM2.5 (<= 2,5 mikrometer) yang dapat menembus pori masker kain dan celah masker bedah. Respirator standar N95, KN95, atau KF94 dengan segel wajah rapat menyaring setidaknya 95% partikel asap halus tersebut.',
            source: 'WHO & Perhimpunan Dokter Paru Indonesia (PDPI)',
        },
        {
            question: 'Bagaimana menjaga kualitas udara di dalam rumah saat ISPU berada di kategori Tidak Sehat atau Berbahaya?',
            answer: 'Tutup seluruh jendela, ventilasi, dan lubang angin. Gunakan kain lembap untuk menyumbat celah bawah pintu, jalankan AC pada mode resirkulasi internal (tidak menarik udara luar), dan hidrasi cukup menggunakan air putih agar saluran tenggorokan tidak iritasi.',
            source: 'Kementerian Kesehatan RI (Ditjen P2P)',
        },
        {
            question: 'Bagaimana cara menyikapi anak-anak, lansia, dan penderita asma saat paparan asap pekat?',
            answer: 'Kelompok rentan tidak diperkenankan beraktivitas di luar ruangan sama sekali ketika ISPU melewati angka 100. Pastikan penderita asma membawa inhaler pelega napas setiap saat. Segera kunjungi posko layanan kesehatan atau puskesmas apabila muncul sesak napas atau mengi.',
            source: 'Ikatan Dokter Anak Indonesia (IDAI) & Kemenkes RI',
        },
        {
            question: 'Ke mana masyarakat bisa melaporkan adanya pembukaan lahan dengan cara membakar?',
            answer: 'Masyarakat dapat menghubungi layanan panggilan darurat nasional 112 (bebas pulsa) atau 113 (Pemadam Kebakaran), melapor ke kantor desa/kelurahan terdekat, atau melalui posko siaga darurat karhutla BPBD Provinsi maupun Kabupaten/Kota.',
            source: 'Badan Nasional Penanggulangan Bencana (BNPB)',
        },
    ];

    const phaseSteps = {
        sebelum: [
            {
                num: '01',
                title: 'Pantau Indeks Kualitas Udara (ISPU)',
                desc: 'Periksa stasiun pemantauan terdekat di FireAware setiap pagi sebelum memulai aktivitas luar ruangan.',
            },
            {
                num: '02',
                title: 'Sediakan Masker Respirator N95',
                desc: 'Siapkan persediaan respirator standar N95/KN95 untuk seluruh anggota keluarga sebelum kemarau memuncak.',
            },
            {
                num: '03',
                title: 'Siapkan Obat dan Kotak P3K',
                desc: 'Pastikan ketersediaan inhaler darurat, obat tetes mata steril, dan obat rutin bagi keluarga dengan riwayat asma.',
            },
            {
                num: '04',
                title: 'Rencanakan Ruang Bersih Hunian',
                desc: 'Tentukan satu kamar tengah rumah yang minim celah luar sebagai tempat berlindung saat kabut asap pekat melanda.',
            },
        ],
        saat: [
            {
                num: '01',
                title: 'Tutup Rapat Bukaan Rumah',
                desc: 'Rapatkan jendela dan pintu. Sumpal celah bawah pintu dengan kain lembap untuk menahan masuknya partikel asap.',
            },
            {
                num: '02',
                title: 'Gunakan Masker N95 di Luar Ruang',
                desc: 'Bila mendesak harus keluar rumah, kenakan respirator N95 dengan segel hidung rapat dan batasi durasi kegiatan.',
            },
            {
                num: '03',
                title: 'Dilarang Mendekati Titik Kebakaran',
                desc: 'Jangan dekati api atau mencoba memadamkan gambut tanpa perlengkapan memadai. Utamakan evakuasi jika asap pekat.',
            },
            {
                num: '04',
                title: 'Laporkan ke Posko Darurat 112',
                desc: 'Segera hubungi nomor darurat 112 atau posko BPBD setempat dari jarak aman dengan menyebutkan patokan lokasi jelas.',
            },
        ],
        setelah: [
            {
                num: '01',
                title: 'Tunggu Konfirmasi Aman Petugas',
                desc: 'Jangan memasuki area bekas bakaran sebelum aparat BPBD atau satgas menyatakan kawasan telah aman dari pohon rapuh dan gas sisa.',
            },
            {
                num: '02',
                title: 'Bersihkan Abu dengan Lap Basah',
                desc: 'Gunakan kain pel dan lap basah untuk membersihkan jelaga. Hindari sapu kering agar abu mikro tidak beterbangan kembali ke udara.',
            },
            {
                num: '03',
                title: 'Pemeriksaan Kesehatan Pascabencana',
                desc: 'Bawa anak atau lansia ke faskes terdekat jika mengalami batuk berkepanjangan atau keluhan saluran pernapasan.',
            },
            {
                num: '04',
                title: 'Perbarui Stok Logistik Darurat',
                desc: 'Ganti filter penyaring udara yang telah kotor dan isi kembali persediaan masker serta obat darurat untuk kesiapsiagaan masa depan.',
            },
        ],
    };

    return (
        <div className="space-y-12">
            {/* D. LANGKAH KESELAMATAN BERURUTAN */}
            <section aria-labelledby="langkah-heading" className="bg-white border border-[#D1D5DB] rounded-2xl p-6 sm:p-8">
                <div className="mb-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412] mb-1">
                        Instruksi Tindakan Berurutan
                    </p>
                    <h2 id="langkah-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1E242B] tracking-tight">
                        Langkah Keselamatan Karhutla &amp; Paparan Asap
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-prose leading-relaxed">
                        Tindakan berurutan yang perlu dilakukan sebelum ancaman karhutla muncul, saat terjadi kabut asap, dan setelah situasi mereda.
                    </p>
                </div>

                {/* Tabs Fase Tindakan */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] pb-4 mb-6" role="group" aria-label="Pilih fase kejadian kebakaran">
                    <button
                        type="button"
                        aria-pressed={activePhase === 'sebelum'}
                        onClick={() => setActivePhase('sebelum')}
                        className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                            activePhase === 'sebelum'
                                ? 'bg-[#1B4332] border-[#1B4332] text-white'
                                : 'bg-[#F8F9FA] border-[#D1D5DB] text-[#374151] hover:bg-stone-100 hover:text-[#1E242B]'
                        }`}
                    >
                        Sebelum Terjadi Kebakaran
                    </button>
                    <button
                        type="button"
                        aria-pressed={activePhase === 'saat'}
                        onClick={() => setActivePhase('saat')}
                        className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                            activePhase === 'saat'
                                ? 'bg-[#B93F14] border-[#B93F14] text-white'
                                : 'bg-[#F8F9FA] border-[#D1D5DB] text-[#374151] hover:bg-stone-100 hover:text-[#1E242B]'
                        }`}
                    >
                        Saat Terjadi Kebakaran
                    </button>
                    <button
                        type="button"
                        aria-pressed={activePhase === 'setelah'}
                        onClick={() => setActivePhase('setelah')}
                        className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                            activePhase === 'setelah'
                                ? 'bg-[#1E242B] border-[#1E242B] text-white'
                                : 'bg-[#F8F9FA] border-[#D1D5DB] text-[#374151] hover:bg-stone-100 hover:text-[#1E242B]'
                        }`}
                    >
                        Setelah Kebakaran Mereda
                    </button>
                </div>

                {/* Peringatan Bahaya Titik Api */}
                {activePhase === 'saat' && (
                    <div className="mb-6 p-4 rounded-xl bg-[#FEF9C3] border border-[#FDE047] flex items-start gap-3 text-xs sm:text-sm text-[#1E242B]">
                        <AlertOctagon className="w-5 h-5 text-[#854D0E] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                            <strong className="block font-bold text-[#854D0E] mb-0.5">
                                Peringatan: Jangan Mendekati Lokasi Kebakaran Lahan
                            </strong>
                            <p className="leading-relaxed text-[#1E242B]">
                                Dilarang mendekati titik api untuk menonton atau mendokumentasikan. Kebakaran gambut merambat di bawah permukaan tanah yang rapuh dan menghasilkan gas beracun. Utamakan evakuasi dan segera hubungi posko darurat.
                            </p>
                        </div>
                    </div>
                )}

                {/* Grid Langkah Berurutan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {phaseSteps[activePhase]?.map((step) => (
                        <div
                            key={step.num}
                            className="p-4 sm:p-5 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] flex items-start gap-3.5"
                        >
                            <span className="w-8 h-8 rounded-lg bg-white border border-[#D1D5DB] text-[#1E242B] flex items-center justify-center font-bold text-xs shrink-0 tabular-nums">
                                {step.num}
                            </span>
                            <div>
                                <h3 className="font-bold text-sm text-[#1E242B] mb-1">
                                    {step.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                                    {step.desc}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Nomor Kontak Darurat Resmi */}
                <div className="mt-6 p-4 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
                        <div className="flex items-center gap-2 text-[#1E242B]">
                            <PhoneCall className="w-4 h-4 text-[#991B1B] shrink-0" aria-hidden="true" />
                            <span>
                                <strong>Kanal Darurat Resmi:</strong> Hubungi <strong>112</strong> (Bebas Pulsa Nasional), <strong>113</strong> (Damkar), atau Posko Siaga BPBD terdekat.
                            </span>
                        </div>
                        <span className="text-xs text-[#4B5563]">
                            Catat patokan lokasi aman saat melapor
                        </span>
                    </div>
                </div>
            </section>

            {/* E. CHECKLIST KESELAMATAN KELUARGA */}
            <section aria-labelledby="checklist-heading" className="bg-white border border-[#D1D5DB] rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[#E5E7EB]">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                            Kesiapsiagaan Mandiri
                        </p>
                        <h2 id="checklist-heading" className="font-display text-lg sm:text-xl font-bold text-[#1E242B]">
                            Checklist Kesiapsiagaan Keluarga
                        </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs sm:text-sm text-[#374151] font-medium tabular-nums" aria-live="polite">
                            {checkedCount} dari {initialChecklist.length} terpenuhi ({progressPercent}%)
                        </span>
                        <button
                            type="button"
                            onClick={handleResetChecklist}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-stone-100 rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                        >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Atur Ulang</span>
                        </button>
                    </div>
                </div>

                {/* Progress Bar Ramping */}
                <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden mb-6" aria-hidden="true">
                    <div
                        className="h-full bg-[#1B4332] transition-all duration-300 motion-reduce:transition-none"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>

                {/* Daftar Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {initialChecklist.map((item) => {
                        const isChecked = Boolean(checkedItems[item.id]);
                        return (
                            <button
                                key={item.id}
                                type="button"
                                role="checkbox"
                                aria-checked={isChecked}
                                onClick={() => handleToggleCheck(item.id)}
                                className={`min-h-[44px] text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                    isChecked
                                        ? 'bg-[#DCFCE7] border-[#166534] text-[#1E242B]'
                                        : 'bg-[#F8F9FA] border-[#D1D5DB] text-[#1E242B] hover:bg-stone-100'
                                }`}
                            >
                                <span
                                    className={`w-5 h-5 rounded mt-0.5 flex items-center justify-center border shrink-0 transition-colors ${
                                        isChecked
                                            ? 'bg-[#1B4332] border-[#1B4332] text-white'
                                            : 'bg-white border-[#6B7280]'
                                    }`}
                                    aria-hidden="true"
                                >
                                    {isChecked && <Check className="w-3.5 h-3.5" />}
                                </span>
                                <span className="flex-1">
                                    <strong className="block font-bold text-sm text-[#1E242B] mb-0.5">
                                        {item.title}
                                    </strong>
                                    <span className="text-xs text-[#374151] leading-relaxed block">
                                        {item.desc}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* F. FAQ ACCORDION */}
            <section aria-labelledby="faq-heading" className="bg-white border border-[#D1D5DB] rounded-2xl p-6 sm:p-8">
                <div className="mb-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                        Tanya Jawab Singkat
                    </p>
                    <h2 id="faq-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1E242B] tracking-tight">
                        Pertanyaan Umum Keselamatan (FAQ)
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-prose leading-relaxed">
                        Jawaban praktis berbasis pedoman resmi Kementerian Kesehatan RI, WHO, dan Badan Nasional Penanggulangan Bencana.
                    </p>
                </div>

                <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                    {faqs.map((faq, index) => (
                        <details key={index} open={index === 0} className="group py-2">
                            <summary className="list-none [&::-webkit-details-marker]:hidden min-h-[44px] py-2 flex items-start gap-3 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]">
                                <ChevronDown
                                    className="w-4 h-4 text-[#4B5563] transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180 shrink-0 mt-1"
                                    aria-hidden="true"
                                />
                                <span className="text-sm sm:text-base font-semibold text-[#1E242B] group-hover:text-[#1B4332] leading-snug">
                                    {faq.question}
                                </span>
                            </summary>

                            <div className="pb-3 pt-1 pl-7 pr-2 text-xs sm:text-sm text-[#374151] leading-relaxed max-w-prose">
                                <p className="mb-2 leading-relaxed">
                                    {faq.answer}
                                </p>
                                <p className="text-xs text-[#4B5563]">
                                    Sumber: {faq.source}
                                </p>
                            </div>
                        </details>
                    ))}
                </div>
            </section>
        </div>
    );
}
