import React from 'react';
import { GUIDE_FEATURES } from '../../data/guideData';
import { ArrowRight, Link as LinkIcon } from 'lucide-react';

export const FeaturesList: React.FC = () => {
  return (
    <section id="features" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Platform Capabilities
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          Everything built into Fetchly
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          Seven developer utilities designed to eliminate integration friction, CORS barriers, and untested API dependencies.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-10">
        {GUIDE_FEATURES.map((feat) => (
          <div
            key={feat.id}
            id={feat.id}
            className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40 transition-colors scroll-mt-24"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
              <div>
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--accent)]">
                  {feat.badge}
                </span>
                <div className="flex items-center gap-2 mt-2 group">
                  <h3 className="text-xl sm:text-2xl font-semibold text-[var(--text)] tracking-tight">
                    {feat.title}
                  </h3>
                  <a
                    href={`#${feat.id}`}
                    aria-label={`Copy anchor link to ${feat.title}`}
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-muted)] hover:text-[var(--accent)]"
                  >
                    <LinkIcon size={16} />
                  </a>
                </div>
              </div>

              <a
                href={feat.href}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#F2481B] hover:bg-[#d63b12] text-white text-xs font-semibold tracking-[-0.01em] transition-colors self-start sm:self-auto flex-shrink-0"
              >
                <span>{feat.actionText}</span>
                <ArrowRight size={14} />
              </a>
            </div>

            {/* 3-Part Structured Breakdown */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)] mb-1">
                  1. What it is
                </span>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {feat.whatItIs}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-500 mb-1">
                  2. When to use it
                </span>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {feat.whenToUseIt}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-500 mb-1">
                  3. How to use it
                </span>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {feat.howToUseIt}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
