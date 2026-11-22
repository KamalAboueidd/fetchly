import React, { useState } from 'react';
import { GUIDE_FAQS } from '../../data/guideData';
import { ChevronDown, ArrowRight, HelpCircle } from 'lucide-react';

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section id="faq" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Questions & Answers
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          Frequently asked questions
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          Everything you need to know about Fetchly data sources, rate policies, and open-source contributions.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        {GUIDE_FAQS.map((faq, idx) => {
          const isOpen = openIndex === idx;

          return (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
                className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 hover:bg-[var(--surface-2)] transition-colors select-none"
              >
                <div className="flex items-center gap-3">
                  <HelpCircle size={16} className="text-[var(--accent)] flex-shrink-0" />
                  <span className="text-sm sm:text-base font-semibold text-[var(--text)]">
                    {faq.question}
                  </span>
                </div>

                <ChevronDown
                  size={16}
                  className={`text-[var(--text-muted)] flex-shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed border-t border-[var(--border)] mt-1">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Final Callout Banner */}
      <div className="mt-14 p-8 sm:p-10 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-center flex flex-col items-center">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Start Building Today
        </span>
        <h3 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          Explore 231+ tested, free public endpoints
        </h3>
        <p className="mt-3 text-sm sm:text-base text-[var(--text-muted)] max-w-xl leading-relaxed">
          Zero login barriers. Real edge telemetry. Complete code generators for React, Flutter, and Next.js.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/explorer"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F2481B] hover:bg-[#d63b12] text-white text-sm font-semibold tracking-[-0.01em] transition-colors"
          >
            <span>Open API Explorer</span>
            <ArrowRight size={15} />
          </a>
          <a
            href="/collections"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] text-sm font-medium transition-colors"
          >
            <span>Browse Starter Stacks</span>
          </a>
        </div>
      </div>
    </section>
  );
};
