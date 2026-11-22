import React from 'react';
import { QUICK_START_STEPS } from '../../data/guideData';

interface QuickStartProps {
  stepScreenshots: Record<string, string>; // mapping from step1.webp to imported url
}

export const QuickStart: React.FC<QuickStartProps> = ({ stepScreenshots }) => {
  return (
    <section id="quickstart" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Four-Step Workflow
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          Quick start: from discovery to production
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          How to integrate any public endpoint into your application in under two minutes with zero friction.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-12 sm:gap-16">
        {QUICK_START_STEPS.map((item) => {
          const imgUrl = stepScreenshots[item.screenshot];

          return (
            <div
              key={item.step}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center"
            >
              {/* Text & Callouts */}
              <div className="lg:col-span-5 flex flex-col items-start">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 rounded-full bg-[#F2481B] text-white text-xs font-mono font-bold flex items-center justify-center">
                    {item.step}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider">
                    Step {item.step} of 4
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-semibold text-[var(--text)] tracking-tight">
                  {item.title}
                </h3>
                <p className="text-sm font-medium text-[var(--accent)] mt-1">
                  {item.tagline}
                </p>
                <p className="mt-3 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
                  {item.description}
                </p>

                {/* Numbered Callout Points */}
                <div className="mt-5 flex flex-col gap-2.5 w-full">
                  {item.callouts.map((callout, cIdx) => (
                    <div
                      key={cIdx}
                      className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] flex items-start gap-3"
                    >
                      <span className="w-5 h-5 rounded-full bg-[var(--accent)]/10 text-[var(--accent)] text-xs font-mono font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                        {cIdx + 1}
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-[var(--text)] block">
                          {callout.label}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] mt-0.5 block">
                          {callout.text}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Minimal Browser Frame Screenshot */}
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-md overflow-hidden">
                  {/* Browser Window Header */}
                  <div className="flex items-center px-3 py-2 border-b border-[var(--border)] bg-[var(--surface-2)] gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="ml-2 text-[11px] font-mono text-[var(--text-muted)] truncate">
                      fetchly.io/app/{item.title.toLowerCase().replace(/\s+/g, '-')}
                    </span>
                  </div>

                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={`Fetchly ${item.title} interface`}
                      width={1280}
                      height={720}
                      loading={item.step === 1 ? 'eager' : 'lazy'}
                      className="w-full h-auto object-cover select-none"
                    />
                  ) : (
                    <div className="h-64 flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
                      Screenshot preview unavailable
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
