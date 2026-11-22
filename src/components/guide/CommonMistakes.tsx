import React, { useState } from 'react';
import { COMMON_MISTAKES } from '../../data/guideData';
import { ChevronDown, AlertTriangle, CheckCircle, Copy, Check } from 'lucide-react';

export const CommonMistakes: React.FC = () => {
  const [openId, setOpenId] = useState<string>(COMMON_MISTAKES[0]?.id || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? '' : id));
  };

  const handleCopyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  return (
    <section id="mistakes" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Defensive Integration
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          Common architectural mistakes (and how to fix them)
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          The four most frequent pitfalls frontend developers encounter when working with public APIs, with immediate copy-paste solutions.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-4">
        {COMMON_MISTAKES.map((item) => {
          const isOpen = openId === item.id;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden transition-colors"
            >
              <button
                type="button"
                onClick={() => toggle(item.id)}
                className="w-full p-5 sm:p-6 text-left flex items-start justify-between gap-4 hover:bg-[var(--surface-2)] transition-colors select-none"
              >
                <div className="flex items-start gap-3.5">
                  <span className="p-2 rounded-lg bg-amber-500/10 text-amber-500 mt-0.5 flex-shrink-0">
                    <AlertTriangle size={18} />
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-[var(--text)] tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <ChevronDown
                  size={18}
                  className={`text-[var(--text-muted)] flex-shrink-0 mt-1 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="p-5 sm:p-6 pt-0 border-t border-[var(--border)] flex flex-col gap-6">
                  <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed mt-4">
                    {item.explanation}
                  </p>

                  {/* Bad vs Good Code Comparison */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Bad code card */}
                    <div className="rounded-xl border border-red-500/20 bg-red-500/[0.03] p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono font-bold text-red-600 dark:text-red-400 mb-2.5">
                          <span className="w-2 h-2 rounded-full bg-red-500" />
                          <span>{item.badLabel}</span>
                        </div>
                        <pre className="text-xs font-mono text-[var(--text)] whitespace-pre overflow-x-auto leading-relaxed">
                          <code>{item.badCode}</code>
                        </pre>
                      </div>
                    </div>

                    {/* Good code card */}
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle size={14} className="text-emerald-500" />
                            <span>{item.goodLabel}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopyCode(item.goodCode, item.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--accent)]"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check size={12} className="text-emerald-500" />
                                <span className="text-emerald-500">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy Fix</span>
                              </>
                            )}
                          </button>
                        </div>

                        <pre className="text-xs font-mono text-[var(--text)] whitespace-pre overflow-x-auto leading-relaxed">
                          <code>{item.goodCode}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
