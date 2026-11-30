import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    CheckCircle2,
    XCircle,
    ArrowRight,
    ArrowLeft,
    RotateCcw,
    ChevronDown,
    Check,
    Award,
    HelpCircle,
    BookOpen,
} from 'lucide-react';

export function VisualEducationSection() {
    const [openFaq, setOpenFaq] = useState(0);

    // KUIS INTERAKTIF STATE
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [userAnswers, setUserAnswers] = useState({});
    const [quizFinished, setQuizFinished] = useState(false);

    // 5 Soal Kuis Ilmiah
    const quizQuestions = [
        {
            id: 1,
            question: 'Mengapa kebakaran pada lahan gambut (ground fire) jauh lebih sulit dipadamkan dibanding kebakaran hutan tanah mineral?',
            options: [
                'Karena api membakar tajuk pohon yang terlalu tinggi untuk dijangkau regu darat.',
                'Karena bara api merambat lambat di kedalaman tanah tanpa nyala terbuka (smoldering) di bawah permukaan.',
                'Karena air di hutan tropis tidak dapat membasahi daun-daunan secara merata.',
                'Karena suhu udara siang hari di Kalimantan selalu di atas 45°C sepanjang tahun.',
            ],
            correct: 1,
            explanation: 'Lahan gambut tersusun dari timbunan bahan organik ribuan tahun. Saat mengering, bara merambat di kedalaman 50 cm hingga beberapa meter di bawah permukaan (ground fire). Siraman water bombing hanya membasahi permukaan atas, sehingga bara di dalam tanah tetap menyala.',
            reference: 'Badan Restorasi Gambut dan Mangrove (BRGM) & Puslitbang KLHK',
        },
        {
            id: 2,
            question: 'Berapakah batas ambang kedalaman muka air tanah gambut yang aman untuk mencegah kerentanan karhutla menurut regulasi?',
            options: [
                'Maksimal 40 cm di bawah permukaan tanah (-0,4 meter).',
                'Minimal 2 meter di bawah permukaan tanah.',
                'Harus kering total tanpa genangan air agar akar pohon leluasa bernapas.',
                'Maksimal 150 cm di bawah permukaan tanah.',
            ],
            correct: 0,
            explanation: 'Berdasarkan PP No. 71/2014 jo. PP No. 57/2016, parameter hidrologis ekosistem gambut dinyatakan rusak apabila muka air tanah lebih dalam dari 0,4 meter (40 cm) di bawah permukaan tanah. Jika air turun melewati batas ini, gambut mengering dan rentan tersulut.',
            reference: 'Peraturan Pemerintah No. 71 Tahun 2014 & Standar Teknis BRGM',
        },
        {
            id: 3,
            question: 'Bagaimana peran sekat kanal (canal blocking) dalam mencegah kebakaran di kawasan rawa gambut?',
            options: [
                'Untuk mengalirkan air gambut secepat-cepatnya menuju muara laut.',
                'Membendung aliran air drainase agar kubah gambut tetap jenuh air dan basah sepanjang tahun.',
                'Sebagai jembatan penyeberangan hewan liar saat terjadi kebakaran hutan.',
                'Sebagai tempat penampungan abu sisa kebakaran lahan.',
            ],
            correct: 1,
            explanation: 'Kanal drainase buatan menyebabkan air kubah gambut terkuras habis. Sekat kanal dibangun untuk membendung aliran keluar dan mempertahankan kelembapan gambut di atas titik jenuh api.',
            reference: 'Pedoman Restorasi Hidrologis BRGM & Pusat Studi Bencana IPB',
        },
        {
            id: 4,
            question: 'Masker jenis apa yang secara klinis efektif menyaring partikel mikroskopis PM2.5 dari kabut asap karhutla?',
            options: [
                'Masker kain katun tipis 1 lapis.',
                'Masker bedah (surgical mask) longgar.',
                'Respirator standar N95 / KN95 dengan segel rapat pada kontur wajah.',
                'Syal atau bandana kain basah.',
            ],
            correct: 2,
            explanation: 'Partikel utama asap karhutla berukuran PM2.5 (≤ 2,5 mikrometer). Hanya respirator standar N95/KN95 dengan efisiensi filtrasi minimal 95% yang mampu menahan partikel mikroskopis menembus alveolus paru-paru.',
            reference: 'World Health Organization (WHO) & Perhimpunan Dokter Paru Indonesia (PDPI)',
        },
        {
            id: 5,
            question: 'Bagaimana ketentuan hukum dan sanksi pidana bagi pelaku pembakaran hutan dan lahan di Indonesia?',
            options: [
                'Tidak ada sanksi hukum selama pembakaran dilakukan di lahan milik pribadi.',
                'Diancam pidana penjara hingga 15 tahun dan denda Rp 5 miliar, serta korporasi konsesi dikenakan tanggung jawab mutlak (strict liability).',
                'Hanya dikenakan teguran lisan administratif oleh aparat desa.',
                'Hanya diwajibkan menanam 1 bibit pohon pengganti di lokasi bekas bakaran.',
            ],
            correct: 1,
            explanation: 'Berdasarkan Pasal 69 dan Pasal 108 UU No. 32 Tahun 2009 (PPLH) serta UU Kehutanan No. 41/1999, pembakaran hutan dan lahan diancam pidana penjara paling lama 15 tahun dan denda hingga Rp 5 miliar.',
            reference: 'UU No. 32 Tahun 2009 (PPLH) & Ditjen Gakkum KLHK',
        },
    ];

    const currentQ = quizQuestions[currentQuestionIndex];
    const currentAnswerState = userAnswers[currentQ?.id];
    const isCurrentConfirmed = currentAnswerState?.isConfirmed;

    const handleSelectOption = (index) => {
        if (isCurrentConfirmed) return;
        setSelectedOption(index);
    };

    const handleConfirmAnswer = () => {
        if (selectedOption === null || isCurrentConfirmed) return;
        setUserAnswers((prev) => ({
            ...prev,
            [currentQ.id]: {
                chosen: selectedOption,
                isConfirmed: true,
                isCorrect: selectedOption === currentQ.correct,
            },
        }));
    };

    const handleNextQuestion = () => {
        if (currentQuestionIndex < quizQuestions.length - 1) {
            const nextIdx = currentQuestionIndex + 1;
            setCurrentQuestionIndex(nextIdx);
            setSelectedOption(userAnswers[quizQuestions[nextIdx].id]?.chosen ?? null);
        } else {
            setQuizFinished(true);
        }
    };

    const handlePrevQuestion = () => {
        if (currentQuestionIndex > 0) {
            const prevIdx = currentQuestionIndex - 1;
            setCurrentQuestionIndex(prevIdx);
            setSelectedOption(userAnswers[quizQuestions[prevIdx].id]?.chosen ?? null);
        }
    };

    const handleResetQuiz = () => {
        setCurrentQuestionIndex(0);
        setSelectedOption(null);
        setUserAnswers({});
        setQuizFinished(false);
    };

    const totalQuestions = quizQuestions.length;
    const correctCount = quizQuestions.filter((q) => userAnswers[q.id]?.isCorrect).length;
    const scorePercentage = Math.round((correctCount / totalQuestions) * 100);

    // Mitos vs Fakta
    const faqs = [
        {
            mitos: 'Hutan hujan tropis Kalimantan dapat terbakar dengan sendirinya karena terik matahari.',
            fakta: 'Hutan hujan tropis primer memiliki iklim mikro yang sangat lembap dengan tutupan kanopi rapat. Lebih dari 99% kebakaran di Kalimantan disulut oleh aktivitas manusia: pembersihan lahan dengan cara membakar, puntung rokok sembarangan, atau perapian liar.',
            referensi: 'Pusat Riset Kebencanaan Geologis BRIN & Puslitbang KLHK',
        },
        {
            mitos: 'Jika kobaran api di permukaan tanah sudah padam, berarti kebakaran gambut sudah selesai.',
            fakta: 'Permukaan tanah sering kali tampak padam, namun bara api (smoldering ground fire) tetap merayap aktif di kedalaman tanah. Angin kencang atau cuaca kering dapat menyulut kembali api ke permukaan sewaktu-waktu.',
            referensi: 'Badan Restorasi Gambut dan Mangrove (BRGM) & Manggala Agni',
        },
        {
            mitos: 'Membakar lahan gambut sebelum bercocok tanam membuat tanah subur permanen.',
            fakta: 'Abu bakaran hanya menaikkan pH sesaat, namun mematikan mikroorganisme tanah penting dan melenyapkan lapisan kubah gambut yang butuh ribuan tahun terbentuk, memicu amblasnya tanah (subsidence) dan banjir menahun.',
            referensi: 'Balai Penelitian Tanah Kementan & Pusat Studi Gambut IPB',
        },
        {
            mitos: 'Helikopter water bombing dari udara cukup untuk menuntaskan pemadaman karhutla gambut.',
            fakta: 'Water bombing efektif menahan laju api permukaan agar tidak menjalar ke pemukiman. Namun pemadaman tuntas bara gambut bawah tanah memerlukan injeksi air nosel tanah, sumur bor, dan pemulihan sekat kanal.',
            referensi: 'Satgas Penanggulangan Karhutla BNPB & BPBD Kalteng',
        },
    ];

    return (
        <div className="space-y-16">
            {/* 1. MITOS DAN FAKTA: FORMAT SEDERHANA & INTERAKTIF */}
            <section aria-labelledby="mitos-fakta-heading">
                <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332] mb-1">
                        Klarifikasi Ilmiah
                    </p>
                    <h2 id="mitos-fakta-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1C2526] tracking-tight">
                        Mitos dan Fakta Seputar Karhutla
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 mt-1 max-w-2xl leading-relaxed">
                        Fakta penting dan rujukan otoritas untuk meluruskan pemahaman yang sering keliru seputar kebakaran hutan dan lahan.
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
                                    <div className="flex items-start gap-2.5">
                                        <span className="text-[11px] font-bold text-[#E05A2B] uppercase tracking-wide px-2 py-0.5 rounded bg-[#E05A2B]/10 flex-shrink-0 mt-0.5">
                                            Mitos
                                        </span>
                                        <h3 className="text-sm sm:text-base font-semibold text-[#1C2526] group-hover:text-[#1B4332] transition-colors leading-snug">
                                            &ldquo;{faq.mitos}&rdquo;
                                        </h3>
                                    </div>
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
                                            <div className="pt-3 pl-14 pr-4 text-xs sm:text-sm text-stone-700 leading-relaxed">
                                                <div className="flex items-start gap-2 mb-2">
                                                    <span className="text-[11px] font-bold text-[#1B4332] uppercase tracking-wide px-2 py-0.5 rounded bg-[#52B788]/20 flex-shrink-0">
                                                        Fakta
                                                    </span>
                                                    <p className="leading-relaxed text-stone-700">
                                                        {faq.fakta}
                                                    </p>
                                                </div>
                                                <p className="text-[11px] text-stone-500 pt-1">
                                                    Sumber rujukan: {faq.referensi}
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

            {/* 2. KUIS EDUKASI: RINGKAS, ELEGAN, DAN INFORMATIF */}
            <section aria-labelledby="quiz-heading" className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
                <div className="mb-6 pb-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#52B788]">
                                Kuis Literasi
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="text-xs text-stone-500 font-medium">
                                Pertanyaan {currentQuestionIndex + 1} dari {totalQuestions}
                            </span>
                        </div>
                        <h2 id="quiz-heading" className="font-display text-lg sm:text-xl font-bold text-[#1C2526]">
                            Uji Pemahaman Karhutla &amp; Gambut
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 transition-colors self-start sm:self-auto cursor-pointer"
                    >
                        <RotateCcw className="w-3 h-3" />
                        <span>Mulai Ulang</span>
                    </button>
                </div>

                {!quizFinished ? (
                    <div>
                        {/* Progress Bar Ramping */}
                        <div className="w-full bg-stone-100 h-1.5 rounded-full overflow-hidden mb-6">
                            <div
                                className="h-full bg-[#1B4332] transition-all duration-300"
                                style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
                            />
                        </div>

                        {/* Pertanyaan */}
                        <div className="mb-6">
                            <p className="text-base sm:text-lg font-bold text-[#1C2526] leading-snug mb-4">
                                {currentQ.question}
                            </p>

                            {/* Opsi Jawaban */}
                            <div className="space-y-2">
                                {currentQ.options.map((opt, optIndex) => {
                                    const isSelected = selectedOption === optIndex;
                                    const isCorrect = optIndex === currentQ.correct;

                                    let optionStyle = 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100';

                                    if (isCurrentConfirmed) {
                                        if (isCorrect) {
                                            optionStyle = 'bg-[#52B788]/15 border-[#52B788] text-[#1B4332] font-semibold';
                                        } else if (currentAnswerState.chosen === optIndex) {
                                            optionStyle = 'bg-rose-50 border-rose-300 text-rose-700';
                                        } else {
                                            optionStyle = 'bg-stone-50/50 border-stone-200 text-stone-400 opacity-60';
                                        }
                                    } else if (isSelected) {
                                        optionStyle = 'bg-[#1C2526] border-[#1C2526] text-white font-medium';
                                    }

                                    return (
                                        <button
                                            key={optIndex}
                                            type="button"
                                            onClick={() => handleSelectOption(optIndex)}
                                            disabled={isCurrentConfirmed}
                                            className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-colors flex items-start gap-3 cursor-pointer ${optionStyle}`}
                                        >
                                            <span className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
                                                isSelected && !isCurrentConfirmed ? 'bg-white/20 text-white' : 'bg-stone-200/80 text-stone-700'
                                            }`}>
                                                {String.fromCharCode(65 + optIndex)}
                                            </span>
                                            <span className="flex-1 leading-relaxed">
                                                {opt}
                                            </span>
                                            {isCurrentConfirmed && isCorrect && (
                                                <CheckCircle2 className="w-4 h-4 text-[#2A9D8F] flex-shrink-0 mt-0.5" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Penjelasan Ringkas Setelah Dikonfirmasi */}
                        {isCurrentConfirmed && (
                            <div className={`p-4 rounded-xl text-xs sm:text-sm leading-relaxed mb-6 border ${
                                currentAnswerState.isCorrect
                                    ? 'bg-[#52B788]/10 border-[#52B788]/30 text-[#1B4332]'
                                    : 'bg-stone-50 border-stone-200 text-stone-700'
                            }`}>
                                <div className="font-semibold mb-1 flex items-center gap-1.5">
                                    {currentAnswerState.isCorrect ? (
                                        <>
                                            <CheckCircle2 className="w-4 h-4 text-[#2A9D8F]" />
                                            <span>Jawaban tepat</span>
                                        </>
                                    ) : (
                                        <>
                                            <XCircle className="w-4 h-4 text-[#E05A2B]" />
                                            <span>Jawaban kurang tepat</span>
                                        </>
                                    )}
                                </div>
                                <p className="text-stone-700 mb-2 leading-relaxed">
                                    {currentQ.explanation}
                                </p>
                                <p className="text-[11px] text-stone-500">
                                    Rujukan: {currentQ.reference}
                                </p>
                            </div>
                        )}

                        {/* Tombol Navigasi Kuis */}
                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-stone-200">
                            <button
                                type="button"
                                onClick={handlePrevQuestion}
                                disabled={currentQuestionIndex === 0}
                                className={`inline-flex items-center gap-1 text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors ${
                                    currentQuestionIndex === 0
                                        ? 'opacity-40 text-stone-400 cursor-not-allowed'
                                        : 'text-stone-600 hover:text-[#1C2526] hover:bg-stone-100'
                                }`}
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>Sebelumnya</span>
                            </button>

                            {!isCurrentConfirmed ? (
                                <button
                                    type="button"
                                    onClick={handleConfirmAnswer}
                                    disabled={selectedOption === null}
                                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                        selectedOption === null
                                            ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                                            : 'bg-[#1C2526] text-white hover:bg-[#E05A2B]'
                                    }`}
                                >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Periksa Jawaban</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleNextQuestion}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1C2526] text-white hover:bg-[#E05A2B] transition-colors"
                                >
                                    <span>
                                        {currentQuestionIndex < totalQuestions - 1
                                            ? 'Pertanyaan Selanjutnya'
                                            : 'Lihat Hasil Akhir'}
                                    </span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Hasil Akhir Kuis */
                    <div className="py-6 text-center max-w-md mx-auto">
                        <div className="w-12 h-12 rounded-full bg-[#52B788]/20 text-[#1B4332] flex items-center justify-center mx-auto mb-3">
                            <Award className="w-6 h-6 text-[#1B4332]" />
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#1C2526] mb-1">
                            Kuis Selesai
                        </h3>
                        <p className="text-xs text-stone-600 mb-4">
                            Kamu menjawab benar <strong>{correctCount}</strong> dari {totalQuestions} pertanyaan ({scorePercentage}%).
                        </p>
                        <p className="text-xs text-stone-500 mb-6 leading-relaxed">
                            Pemahaman yang kuat mengenai ekosistem gambut dan regulasi karhutla sangat penting untuk membangun kewaspadaan bersama di Kalimantan.
                        </p>
                        <button
                            type="button"
                            onClick={handleResetQuiz}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2526] text-white text-xs font-semibold hover:bg-[#E05A2B] transition-colors"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Coba Kuis Lagi</span>
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}
