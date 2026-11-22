import React, { useState } from 'react';
import { JOURNEY_STAGES } from '../../data/guideData';
import { Globe, ShieldCheck, Server, Database, Code2, ArrowDown } from 'lucide-react';

const STAGE_ICONS = [
  <Globe key="1" className="w-5 h-5 text-blue-500" />,
  <ShieldCheck key="2" className="w-5 h-5 text-amber-500" />,
  <Server key="3" className="w-5 h-5 text-purple-500" />,
  <Database key="4" className="w-5 h-5 text-emerald-500" />,
  <Code2 key="5" className="w-5 h-5 text-[var(--accent)]" />,
];

export const RequestJourney: React.FC = () => {
  const [activeStage, setActiveStage] = useState(0);

  return (
    <section id="journey" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Behind The Request
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          What happens when you press Run
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          From your local JavaScript engine through browser security policies to edge servers and back. Here is the lifecycle of an authentic public API call.
        </p>
      </div>

      {/* Desktop / Tablet Interactive Stage Pipeline */}
      <div className="mt-10 hidden md:block">
        {/* Stage Timeline Navigation */}
        <div className="grid grid-cols-5 gap-2 border-b border-[var(--border)] pb-4">
          {JOURNEY_STAGES.map((stage, idx) => {
            const isActive = activeStage === idx;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveStage(idx)}
                className={`text-left p-3 rounded-xl border transition-all text-xs font-mono ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--surface-2)] shadow-sm'
                    : 'border-transparent bg-transparent hover:bg-[var(--surface-2)] text-[var(--text-muted)]'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                      isActive
                        ? 'bg-[#F2481B] text-white'
                        : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                    }`}
                  >
                    {stage.step}
                  </span>
                  <span className="font-semibold text-[var(--text)] truncate">
                    {stage.id.toUpperCase()}
                  </span>
                </div>
                <p className="text-[11px] truncate text-[var(--text-muted)]">{stage.title}</p>
              </button>
            );
          })}
        </div>

        {/* Detailed Stage Showcase Card */}
        <div className="mt-6 p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-shrink-0">
              {STAGE_ICONS[activeStage]}
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)]">
                  {JOURNEY_STAGES[activeStage].badge}
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Step {activeStage + 1} of 5
                </span>
              </div>

              <h3 className="mt-2 text-xl font-semibold text-[var(--text)]">
                {JOURNEY_STAGES[activeStage].title}
              </h3>
              <p className="text-sm font-medium text-[var(--accent)] mt-0.5">
                {JOURNEY_STAGES[activeStage].subtitle}
              </p>

              <p className="mt-3 text-base text-[var(--text-muted)] leading-relaxed max-w-[65ch]">
                {JOURNEY_STAGES[activeStage].description}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Stack (Degrades gracefully to clear vertical sequence) */}
      <div className="mt-8 flex flex-col gap-4 md:hidden">
        {JOURNEY_STAGES.map((stage, idx) => (
          <div
            key={stage.id}
            className="p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-[var(--accent)]">
                {stage.badge}
              </span>
              <span className="w-5 h-5 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)] text-[11px] font-mono flex items-center justify-center">
                {stage.step}
              </span>
            </div>

            <h3 className="text-base font-semibold text-[var(--text)]">{stage.title}</h3>
            <p className="text-xs font-medium text-[var(--accent)]">{stage.subtitle}</p>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed mt-1">
              {stage.description}
            </p>

            {idx < JOURNEY_STAGES.length - 1 && (
              <div className="flex justify-center pt-2">
                <ArrowDown size={14} className="text-[var(--text-muted)] opacity-50" />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
