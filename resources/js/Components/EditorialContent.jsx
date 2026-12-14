import React from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Memformat penekanan inline (**tebal** dan *miring*) secara aman sebagai React nodes
 * tanpa menyisipkan HTML mentah.
 */
function renderInlineFormatting(text) {
    if (!text) return null;

    const str = String(text);
    const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\s][^*]*?\*)/g;
    const parts = str.split(tokenRegex);

    return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
                <strong key={idx} className="font-semibold text-[#1E242B]">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <em key={idx} className="italic">
                    {part.slice(1, -1)}
                </em>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

function groupLinesIntoBlocks(lines) {
    const blocks = [];
    let currentParagraph = [];
    let currentList = null;
    let currentQuote = null;

    const flushParagraph = () => {
        if (currentParagraph.length > 0) {
            blocks.push({ type: 'paragraph', text: currentParagraph.join(' ') });
            currentParagraph = [];
        }
    };

    const flushList = () => {
        if (currentList && currentList.length > 0) {
            blocks.push({ type: 'list', items: currentList });
            currentList = null;
        }
    };

    const flushQuote = () => {
        if (currentQuote && currentQuote.length > 0) {
            blocks.push({ type: 'quote', lines: currentQuote });
            currentQuote = null;
        }
    };

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed) {
            flushParagraph();
            flushList();
            flushQuote();
            continue;
        }

        const nestedBulletMatch = rawLine.match(/^\s{2,}-\s+(.+)$/);
        const topBulletMatch = rawLine.match(/^-\s+(.+)$/);
        const quoteMatch = rawLine.match(/^>\s*(.+)$/);

        if (quoteMatch) {
            flushParagraph();
            flushList();
            if (!currentQuote) currentQuote = [];
            currentQuote.push(quoteMatch[1].trim());
            continue;
        }

        if (nestedBulletMatch) {
            flushParagraph();
            flushQuote();
            if (!currentList) currentList = [];
            if (currentList.length > 0) {
                currentList[currentList.length - 1].subItems.push(nestedBulletMatch[1].trim());
            } else {
                currentList.push({ text: nestedBulletMatch[1].trim(), subItems: [] });
            }
            continue;
        }

        if (topBulletMatch) {
            flushParagraph();
            flushQuote();
            if (!currentList) currentList = [];
            currentList.push({ text: topBulletMatch[1].trim(), subItems: [] });
            continue;
        }

        flushList();
        flushQuote();
        currentParagraph.push(trimmed);
    }

    flushParagraph();
    flushList();
    flushQuote();

    return blocks;
}

export function EditorialContent({
    paragraphs = [],
    headingMode = 'section',
    accentTone = 'green',
}) {
    let headingCounter = 0;
    const quoteBorderClass =
        accentTone === 'orange' ? 'border-l-[#B93F14]' : 'border-l-[#1B4332]';

    return (
        <div className="space-y-5 text-base text-[#374151] leading-relaxed max-w-prose text-pretty break-words">
            {paragraphs.map((block, pIdx) => {
                const rawLines = String(block).split(/\r?\n/);
                const firstLine = rawLines[0]?.trim() || '';
                const headingMatch = firstLine.match(/^(#{2,3})\s+(.+)$/);

                let headingNode = null;
                let contentLines = rawLines;

                if (headingMatch) {
                    headingCounter += 1;
                    const headingId =
                        headingMode === 'paragraph-index'
                            ? `bagian-${pIdx + 1}`
                            : `section-${headingCounter}`;

                    headingNode = (
                        <h2
                            id={headingId}
                            className="font-display text-lg sm:text-xl font-bold text-[#1E242B] pt-3 pb-1.5 border-b border-[#E5E7EB] tracking-tight scroll-mt-28 first:pt-0"
                        >
                            {headingMatch[2].trim()}
                        </h2>
                    );
                    contentLines = rawLines.slice(1);
                }

                const subBlocks = groupLinesIntoBlocks(contentLines);

                return (
                    <React.Fragment key={pIdx}>
                        {headingNode}
                        {subBlocks.map((sub, sIdx) => {
                            if (sub.type === 'list') {
                                return (
                                    <ul key={sIdx} className="space-y-2.5 pl-5 list-disc marker:text-[#4B5563]">
                                        {sub.items.map((item, itemIdx) => (
                                            <li key={itemIdx} className="leading-relaxed pl-1">
                                                <span>{renderInlineFormatting(item.text)}</span>
                                                {item.subItems.length > 0 && (
                                                    <ul className="mt-2 space-y-1.5 pl-5 list-disc marker:text-[#6B7280] text-sm sm:text-base">
                                                        {item.subItems.map((subText, subIdx) => (
                                                            <li key={subIdx} className="leading-relaxed pl-1">
                                                                {renderInlineFormatting(subText)}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                );
                            }

                            if (sub.type === 'quote') {
                                const combinedText = sub.lines.join(' ');
                                const isSafetyWarning = /jangan|dilarang|peringatan|bahaya|waspada/i.test(combinedText);

                                if (isSafetyWarning) {
                                    return (
                                        <div
                                            key={sIdx}
                                            className="p-4 sm:p-5 rounded-xl bg-[#FEF9C3] border border-[#FDE047] flex items-start gap-3 text-sm sm:text-base text-[#1E242B]"
                                        >
                                            <AlertTriangle className="w-5 h-5 text-[#854D0E] shrink-0 mt-0.5" aria-hidden="true" />
                                            <div className="space-y-1.5">
                                                {sub.lines.map((line, lIdx) => (
                                                    <p key={lIdx} className="leading-relaxed">
                                                        {renderInlineFormatting(line)}
                                                    </p>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                }

                                return (
                                    <blockquote
                                        key={sIdx}
                                        className={`p-4 sm:p-5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] border-l-4 ${quoteBorderClass} text-sm sm:text-base text-[#1E242B] space-y-1.5`}
                                    >
                                        {sub.lines.map((line, lIdx) => (
                                            <p key={lIdx} className="leading-relaxed">
                                                {renderInlineFormatting(line)}
                                            </p>
                                        ))}
                                    </blockquote>
                                );
                            }

                            return (
                                <p key={sIdx} className="leading-relaxed">
                                    {renderInlineFormatting(sub.text)}
                                </p>
                            );
                        })}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
