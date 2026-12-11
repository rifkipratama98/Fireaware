import React, { useState } from 'react';
import {
    ArrowLeft,
    ArrowRight,
    Award,
    Check,
    CheckCircle2,
    ChevronDown,
    RotateCcw,
    XCircle,
} from 'lucide-react';

export function VisualEducationSection() {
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
                'Karena suhu udara siang hari di Indonesia selalu di atas 45°C sepanjang tahun.',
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
            explanation: 'Partikel utama asap karhutla berukuran PM2.5 (<= 2,5 mikrometer). Hanya respirator standar N95/KN95 dengan efisiensi filtrasi minimal 95% yang mampu menahan partikel mikroskopis menembus alveolus paru-paru.',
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

    // Mitos vs Fakta (Non-exclusive <details> accordion agar tetap dapat dicari Find-in-Page)
    const myths = [
        {
            mitos: 'Hutan hujan tropis Indonesia dapat terbakar dengan sendirinya karena terik matahari.',
            fakta: 'Hutan hujan tropis primer memiliki iklim mikro yang sangat lembap dengan tutupan kanopi rapat. Lebih dari 99% kebakaran hutan dan lahan disulut oleh aktivitas manusia: pembersihan lahan dengan cara membakar, puntung rokok sembarangan, atau perapian liar.',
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
            referensi: 'Satgas Penanggulangan Karhutla BNPB & BPBD Daerah',
        },
    ];

    return (
        <div className="space-y-12">
            {/* 1. MITOS DAN FAKTA */}
            <section aria-labelledby="mitos-fakta-heading" className="bg-white border border-[#D1D5DB] rounded-2xl p-6 sm:p-8">
                <div className="mb-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
                        Klarifikasi Ilmiah
                    </p>
                    <h2 id="mitos-fakta-heading" className="font-display text-xl sm:text-2xl font-bold text-[#1E242B] tracking-tight">
                        Mitos dan Fakta Seputar Karhutla
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-prose leading-relaxed">
                        Klik pernyataan di bawah untuk membaca fakta ilmiah dan rujukan otoritas seputar kebakaran hutan dan lahan.
                    </p>
                </div>

                <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                    {myths.map((item, index) => (
                        <details key={index} open={index === 0} className="group py-2">
                            <summary className="list-none [&::-webkit-details-marker]:hidden min-h-[44px] py-2 flex items-start justify-between gap-4 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]">
                                <div className="flex items-start gap-2.5">
                                    <ChevronDown
                                        className="w-4 h-4 text-[#4B5563] transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180 shrink-0 mt-1"
                                        aria-hidden="true"
                                    />
                                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-2.5">
                                        <span className="inline-block w-fit text-[11px] font-bold text-[#9A3412] uppercase tracking-wide px-2 py-0.5 rounded bg-[#FFEDD5] border border-[#FDBA74] shrink-0">
                                            Mitos
                                        </span>
                                        <span className="text-sm sm:text-base font-semibold text-[#1E242B] group-hover:text-[#1B4332] leading-snug">
                                            &ldquo;{item.mitos}&rdquo;
                                        </span>
                                    </div>
                                </div>
                            </summary>

                            <div className="pb-3 pt-1 pl-6 sm:pl-9 pr-2 text-xs sm:text-sm text-[#374151] leading-relaxed max-w-prose">
                                <div className="flex items-start gap-2.5 mb-2">
                                    <span className="text-[11px] font-bold text-[#166534] uppercase tracking-wide px-2 py-0.5 rounded bg-[#DCFCE7] border border-[#86EFAC] shrink-0 mt-0.5">
                                        Fakta
                                    </span>
                                    <p className="leading-relaxed text-[#1E242B]">
                                        {item.fakta}
                                    </p>
                                </div>
                                <p className="text-xs text-[#4B5563] pl-12">
                                    Sumber rujukan: {item.referensi}
                                </p>
                            </div>
                        </details>
                    ))}
                </div>
            </section>

            {/* 2. KUIS EDUKASI */}
            <section aria-labelledby="quiz-heading" className="bg-white border border-[#D1D5DB] rounded-2xl p-6 sm:p-8">
                <div className="mb-6 pb-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                                Kuis Literasi
                            </span>
                            <span className="text-xs text-[#4B5563] font-medium tabular-nums">
                                • Pertanyaan {currentQuestionIndex + 1} dari {totalQuestions}
                            </span>
                        </div>
                        <h2 id="quiz-heading" className="font-display text-lg sm:text-xl font-bold text-[#1E242B]">
                            Uji Pemahaman Karhutla &amp; Gambut
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1E242B] bg-white border border-[#6B7280] hover:bg-stone-100 transition-colors self-start sm:self-auto cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                    >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mulai Ulang</span>
                    </button>
                </div>

                {!quizFinished ? (
                    <div>
                        {/* Progress Bar Ramping */}
                        <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden mb-6" aria-hidden="true">
                            <div
                                className="h-full bg-[#1B4332] transition-all duration-300 motion-reduce:transition-none"
                                style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
                            />
                        </div>

                        {/* Pertanyaan */}
                        <div className="mb-6">
                            <p className="text-base sm:text-lg font-bold text-[#1E242B] leading-snug mb-4 max-w-prose">
                                {currentQ.question}
                            </p>

                            {/* Opsi Jawaban */}
                            <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban kuis">
                                {currentQ.options.map((opt, optIndex) => {
                                    const isSelected = selectedOption === optIndex;
                                    const isCorrect = optIndex === currentQ.correct;

                                    let optionStyle = 'bg-[#F8F9FA] border-[#D1D5DB] text-[#1E242B] hover:bg-stone-100';

                                    if (isCurrentConfirmed) {
                                        if (isCorrect) {
                                            optionStyle = 'bg-[#DCFCE7] border-[#166534] text-[#166534] font-semibold';
                                        } else if (currentAnswerState.chosen === optIndex) {
                                            optionStyle = 'bg-[#FEE2E2] border-[#991B1B] text-[#991B1B]';
                                        } else {
                                            optionStyle = 'bg-stone-50 border-[#E5E7EB] text-[#4B5563] opacity-70';
                                        }
                                    } else if (isSelected) {
                                        optionStyle = 'bg-[#1E242B] border-[#1E242B] text-white font-medium';
                                    }

                                    return (
                                        <button
                                            key={optIndex}
                                            type="button"
                                            role="radio"
                                            aria-checked={isSelected}
                                            onClick={() => handleSelectOption(optIndex)}
                                            disabled={isCurrentConfirmed}
                                            className={`w-full min-h-[44px] text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-colors flex items-start gap-3 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${optionStyle}`}
                                        >
                                            <span
                                                className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                                                    isSelected && !isCurrentConfirmed
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-white border border-[#D1D5DB] text-[#1E242B]'
                                                }`}
                                            >
                                                {String.fromCharCode(65 + optIndex)}
                                            </span>
                                            <span className="flex-1 leading-relaxed">
                                                {opt}
                                            </span>
                                            {isCurrentConfirmed && isCorrect && (
                                                <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-1" aria-hidden="true" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Penjelasan Ringkas Setelah Dikonfirmasi */}
                        <div aria-live="polite">
                            {isCurrentConfirmed && (
                                <div
                                    className={`p-4 rounded-xl text-xs sm:text-sm leading-relaxed mb-6 border ${
                                        currentAnswerState.isCorrect
                                            ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#1E242B]'
                                            : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#1E242B]'
                                    }`}
                                >
                                    <div className="font-bold mb-1 flex items-center gap-1.5">
                                        {currentAnswerState.isCorrect ? (
                                            <>
                                                <CheckCircle2 className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                                                <span className="text-[#166534]">Jawaban tepat</span>
                                            </>
                                        ) : (
                                            <>
                                                <XCircle className="w-4 h-4 text-[#991B1B]" aria-hidden="true" />
                                                <span className="text-[#991B1B]">Jawaban kurang tepat</span>
                                            </>
                                        )}
                                    </div>
                                    <p className="text-[#1E242B] mb-2 leading-relaxed max-w-prose">
                                        {currentQ.explanation}
                                    </p>
                                    <p className="text-xs text-[#4B5563]">
                                        Rujukan: {currentQ.reference}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Tombol Navigasi Kuis */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E5E7EB]">
                            <button
                                type="button"
                                onClick={handlePrevQuestion}
                                disabled={currentQuestionIndex === 0}
                                className={`min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-3.5 rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                    currentQuestionIndex === 0
                                        ? 'border-[#E5E7EB] bg-stone-100 text-[#525866] cursor-not-allowed'
                                        : 'border-[#6B7280] bg-white text-[#1E242B] hover:bg-stone-100 cursor-pointer'
                                }`}
                            >
                                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                                <span>Sebelumnya</span>
                            </button>

                            {!isCurrentConfirmed ? (
                                <button
                                    type="button"
                                    onClick={handleConfirmAnswer}
                                    disabled={selectedOption === null}
                                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B] ${
                                        selectedOption === null
                                            ? 'bg-stone-200 text-[#4B5563] cursor-not-allowed'
                                            : 'bg-[#1B4332] text-white hover:bg-[#143326] cursor-pointer'
                                    }`}
                                >
                                    <Check className="w-4 h-4" aria-hidden="true" />
                                    <span>Periksa Jawaban</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleNextQuestion}
                                    className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#1B4332] text-white hover:bg-[#143326] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                                >
                                    <span>
                                        {currentQuestionIndex < totalQuestions - 1
                                            ? 'Pertanyaan Selanjutnya'
                                            : 'Lihat Hasil Akhir'}
                                    </span>
                                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Hasil Akhir Kuis */
                    <div className="py-6 text-center max-w-md mx-auto">
                        <div className="w-12 h-12 rounded-full bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] flex items-center justify-center mx-auto mb-3">
                            <Award className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#1E242B] mb-1">
                            Kuis Selesai
                        </h3>
                        <p className="text-sm text-[#374151] mb-3">
                            Anda menjawab benar <strong>{correctCount}</strong> dari {totalQuestions} pertanyaan ({scorePercentage}%).
                        </p>
                        <p className="text-xs text-[#4B5563] mb-6 leading-relaxed">
                            Pemahaman mengenai ekosistem gambut dan regulasi karhutla membantu membangun kewaspadaan bersama di Indonesia.
                        </p>
                        <button
                            type="button"
                            onClick={handleResetQuiz}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E242B]"
                        >
                            <RotateCcw className="w-4 h-4" aria-hidden="true" />
                            <span>Coba Kuis Lagi</span>
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}
