import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    CheckCircle2,
    RotateCcw,
    ChevronDown,
    Check,
    AlertOctagon,
    PhoneCall,
    Shield,
    HeartPulse,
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
            desc: 'Memiliki persediaan respirator N95/KN95/KF94 minimal untuk kebutuhan 7–14 hari bagi seluruh anggota keluarga.',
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
        } catch (e) {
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
        } catch (e) {
            // fallback
        }
    };

    const handleResetChecklist = () => {
        setCheckedItems({});
        try {
            localStorage.removeItem('fireaware_safety_checklist');
        } catch (e) {
            // fallback
        }
    };

    const checkedCount = Object.values(checkedItems).filter(Boolean).length;
    const progressPercent = Math.round((checkedCount / initialChecklist.length) * 100);

    // 3. STATE FAQ ACCORDION
    const [openFaq, setOpenFaq] = useState(0);

    const faqs = [
        {
            question: 'Apa tindakan pertama yang harus diambil jika melihat indikasi kebakaran di dekat permukiman?',
            answer: 'Amankan keselamatan diri dan keluarga terlebih dahulu ke lokasi yang tidak terpapar arah angin asap. Jangan mendekati titik api atau mencoba memadamkan kebakaran gambut secara mandiri karena tanah gambut berpori dapat runtuh membara di bawahnya. Segera catat patokan lokasi aman dan hubungi layanan darurat 112 atau posko BPBD terdekat.',
            source: 'Prosedur Tetap BPBD & Balai PPIKHL KLHK Kalimantan',
        },
        {
            question: 'Mengapa masker kain atau masker bedah biasa kurang efektif untuk kabut asap karhutla?',
            answer: 'Asap karhutla didominasi oleh partikel mikroskopis PM2.5 (≤ 2.5 µm). Masker kain dan masker bedah longgar hanya menahan debu kasar dan memiliki celah samping. Gunakan respirator bersertifikasi N95, KN95, atau KF94 dengan segel rapat pada wajah agar partikel berbahaya tidak menembus paru-paru.',
            source: 'Kementerian Kesehatan RI & World Health Organization (WHO)',
        },
        {
            question: 'Bagaimana cara membuat Ruang Bersih (Clean Air Room) sederhana di rumah?',
            answer: 'Pilih satu ruangan tengah dengan ventilasi atau jendela paling sedikit. Tutup rapat celah kusen jendela dan bagian bawah pintu menggunakan kain basah atau lakban tebal. Hindari menyalakan lilin, obat nyamuk bakar, atau memasak di dalam ruangan tersebut, serta bersihkan lantai dengan kain pel lembap.',
            source: 'Pedoman Sanitasi Bencana Asap Kemenkes RI',
        },
        {
            question: 'Siapakah kelompok yang paling rentan terhadap paparan asap karhutla?',
            answer: 'Kelompok rentan meliputi bayi, anak balita, lansia di atas 60 tahun, ibu hamil, serta individu dengan riwayat asma, bronkitis kronis, atau penyakit jantung. Kelompok ini harus membatasi aktivitas luar ruang sepenuhnya ketika kualitas udara berada pada kategori Tidak Sehat.',
            source: 'Perhimpunan Dokter Paru Indonesia (PDPI)',
        },
        {
            question: 'Kapan warga harus segera mencari pertolongan medis ke Puskesmas atau IGD?',
            answer: 'Segera periksakan diri bila timbul sesak napas berat yang tidak membaik dalam 30 menit, nyeri dada saat bernapas, bibir atau kuku kebiruan, pusing berlebihan, atau penderita asma yang tidak membaik setelah menggunakan inhaler darurat.',
            source: 'Protokol Kesehatan Darurat Kabut Asap Kemenkes RI',
        },
    ];

    // Data Langkah Keselamatan per Fase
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
        <div className="space-y-16">
            {/* D. LANGKAH KESELAMATAN BERURUTAN */}
            <section aria-labelledby="langkah-heading">
                <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332] mb-1">
                        Instruksi Tindakan Berurutan
                    </p>
                    <h2 id="langkah-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1C2526] tracking-tight">
                        Langkah Keselamatan Karhutla &amp; Paparan Asap
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 mt-1 max-w-2xl leading-relaxed">
                        Tindakan berurutan yang perlu dilakukan sebelum ancaman karhutla muncul, saat terjadi kabut asap, dan setelah situasi mereda.
                    </p>
                </div>

                {/* Tabs Fase Tindakan */}
                <div className="flex items-center gap-1 border-b border-stone-200 pb-2 mb-6">
                    <button
                        type="button"
                        onClick={() => setActivePhase('sebelum')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            activePhase === 'sebelum'
                                ? 'bg-[#1B4332] text-white'
                                : 'text-stone-600 hover:text-[#1C2526] hover:bg-stone-100'
                        }`}
                    >
                        Sebelum Terjadi Kebakaran
                    </button>
                    <button
                        type="button"
                        onClick={() => setActivePhase('saat')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            activePhase === 'saat'
                                ? 'bg-[#E05A2B] text-white'
                                : 'text-stone-600 hover:text-[#1C2526] hover:bg-stone-100'
                        }`}
                    >
                        Saat Terjadi Kebakaran
                    </button>
                    <button
                        type="button"
                        onClick={() => setActivePhase('setelah')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            activePhase === 'setelah'
                                ? 'bg-[#2A9D8F] text-white'
                                : 'text-stone-600 hover:text-[#1C2526] hover:bg-stone-100'
                        }`}
                    >
                        Setelah Kebakaran Mereda
                    </button>
                </div>

                {/* Peringatan Bahaya Titik Api (hanya saat fase saat kebakaran) */}
                {activePhase === 'saat' && (
                    <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs sm:text-sm text-stone-800">
                        <AlertOctagon className="w-5 h-5 text-[#E05A2B] flex-shrink-0 mt-0.5" />
                        <div>
                            <strong className="block font-bold text-[#1C2526] mb-0.5">
                                Peringatan: Jangan Mendekati Lokasi Kebakaran Lahan
                            </strong>
                            <p className="leading-relaxed text-stone-700">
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
                            className="p-4 sm:p-5 rounded-xl bg-white border border-stone-200 flex items-start gap-3.5"
                        >
                            <span className="w-7 h-7 rounded-lg bg-stone-100 text-[#1C2526] flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {step.num}
                            </span>
                            <div>
                                <h3 className="font-bold text-sm text-[#1C2526] mb-1">
                                    {step.title}
                                </h3>
                                <p className="text-xs text-stone-600 leading-relaxed">
                                    {step.desc}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Nomor Kontak Darurat Resmi */}
                <div className="mt-8 p-4 rounded-xl bg-[#F6F5F2] border border-stone-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 text-stone-700">
                            <PhoneCall className="w-4 h-4 text-[#E05A2B] flex-shrink-0" />
                            <span>
                                <strong>Kanal Darurat Resmi:</strong> Hubungi <strong>112</strong> (Bebas Pulsa Nasional), <strong>113</strong> (Damkar), atau Posko Siaga BPBD terdekat.
                            </span>
                        </div>
                        <span className="text-[11px] text-stone-500 italic">
                            Catat patokan lokasi aman saat melapor
                        </span>
                    </div>
                </div>
            </section>

            {/* E. CHECKLIST KESELAMATAN KELUARGA */}
            <section aria-labelledby="checklist-heading" className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-stone-200">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#52B788] mb-1">
                            Kesiapsiagaan Mandiri
                        </p>
                        <h2 id="checklist-heading" className="font-display text-lg sm:text-xl font-bold text-[#1C2526]">
                            Checklist Kesiapsiagaan Keluarga
                        </h2>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="text-xs text-stone-500 font-medium">
                            {checkedCount} dari {initialChecklist.length} terpenuhi ({progressPercent}%)
                        </span>
                        <button
                            type="button"
                            onClick={handleResetChecklist}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors cursor-pointer"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Atur Ulang</span>
                        </button>
                    </div>
                </div>

                {/* Progress Bar Ramping */}
                <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden mb-6">
                    <div
                        className="h-full bg-[#1B4332] transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>

                {/* Daftar Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {initialChecklist.map((item) => {
                        const isChecked = Boolean(checkedItems[item.id]);
                        return (
                            <div
                                key={item.id}
                                onClick={() => handleToggleCheck(item.id)}
                                className={`p-3.5 rounded-xl border text-xs transition-colors cursor-pointer flex items-start gap-3 select-none ${
                                    isChecked
                                        ? 'bg-[#52B788]/10 border-[#52B788]/40 text-[#1B4332]'
                                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                                }`}
                            >
                                <span className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border flex-shrink-0 transition-colors ${
                                    isChecked
                                        ? 'bg-[#1B4332] border-[#1B4332] text-white'
                                        : 'bg-white border-stone-300'
                                }`}>
                                    {isChecked && <Check className="w-3 h-3" />}
                                </span>
                                <div className="flex-1">
                                    <strong className="block font-bold text-[#1C2526] mb-0.5">
                                        {item.title}
                                    </strong>
                                    <span className="text-stone-600 leading-relaxed block text-[11px]">
                                        {item.desc}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* F. FAQ ACCORDION SEDERHANA */}
            <section aria-labelledby="faq-heading">
                <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332] mb-1">
                        Tanya Jawab Singkat
                    </p>
                    <h2 id="faq-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1C2526] tracking-tight">
                        Pertanyaan Umum Keselamatan (FAQ)
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 mt-1 max-w-2xl leading-relaxed">
                        Jawaban praktis berbasis pedoman resmi Kementerian Kesehatan RI, WHO, dan Badan Nasional Penanggulangan Bencana.
                    </p>
                </div>

                <div className="divide-y divide-stone-200 border-y border-stone-200">
                    {faqs.map((faq, index) => {
                        const isOpen = openFaq === index;
                        return (
                            <div key={index} className="py-4">
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : index)}
                                    className="w-full text-left flex items-start justify-between gap-4 group cursor-pointer"
                                    aria-expanded={isOpen}
                                >
                                    <h3 className="text-sm sm:text-base font-semibold text-[#1C2526] group-hover:text-[#1B4332] transition-colors leading-snug">
                                        {faq.question}
                                    </h3>
                                    <ChevronDown
                                        className={`w-4 h-4 text-stone-400 group-hover:text-[#1C2526] transition-transform duration-200 flex-shrink-0 mt-1 ${
                                            isOpen ? 'rotate-180 text-[#1B4332]' : ''
                                        }`}
                                    />
                                </button>

                                <AnimatePresence initial={false}>
                                    {isOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="pt-2 text-xs sm:text-sm text-stone-700 leading-relaxed pr-6">
                                                <p className="mb-2 text-stone-700 leading-relaxed">
                                                    {faq.answer}
                                                </p>
                                                <p className="text-[11px] text-stone-500">
                                                    Sumber: {faq.source}
                                                </p>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
