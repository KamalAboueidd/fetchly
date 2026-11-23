import React, { useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { Terminal, Trash2, X, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

export const TerminalPanel: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs appear
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [snap.logs.length]);

  if (!snap.layout.terminalVisible) return null;

  return (
    <div
      className="border-t border-white/10 bg-[#080808] flex flex-col shrink-0 select-none text-xs"
      style={{ height: `${snap.layout.terminalHeight}px`, fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}
    >
      {/* Titlebar */}
      <div className="h-8 border-b border-white/10 bg-[#0A0A0A] px-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-3.5 h-3.5 text-[#F2481B]" strokeWidth={2} />
          <span className="text-[11px] uppercase tracking-wider font-bold text-[#A1A1AA]" style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            Sandbox Console
          </span>
          <span className="text-[10px] text-[#52525B]" style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            {snap.logs.length} items
          </span>

          {/* Status */}
          <div className="flex items-center gap-1.5 ml-2 text-[11px] text-[#A1A1AA]">
            {snap.runtimeStatus === 'running' && (
              <span className="flex items-center gap-1 text-[#F2481B]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F2481B] animate-ping" />
                <span>Running...</span>
              </span>
            )}
            {snap.runtimeStatus === 'success' && (
              <span className="flex items-center gap-1 text-[#22C55E]">
                <CheckCircle2 className="w-3 h-3" />
                <span>{snap.runtimeMessage}</span>
              </span>
            )}
            {snap.runtimeStatus === 'error' && (
              <span className="flex items-center gap-1 text-[#E06C75]">
                <AlertCircle className="w-3 h-3" />
                <span>{snap.runtimeMessage}</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={ideActions.clearLogs}
            title="Clear Console"
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => ideActions.togglePanel('terminal')}
            title="Hide Terminal"
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Output Stream */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-3 space-y-0.5 leading-relaxed ide-scrollbar">
        {snap.logs.length === 0 ? (
          <div className="text-[#52525B] py-2" style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            Terminal ready. Click Run (Ctrl+Enter) to execute your program.
          </div>
        ) : (
          snap.logs.map((log) => {
            const isError = log.level === 'error';
            const isWarn = log.level === 'warn';
            const isSystem = log.level === 'system';

            return (
              <div
                key={log.id}
                className={`flex items-start gap-2 py-0.5 px-1.5 ${
                  isError
                    ? 'text-[#E06C75] bg-red-950/20'
                    : isWarn
                    ? 'text-[#E5C07B] bg-yellow-950/20'
                    : isSystem
                    ? 'text-[#61AFEF]'
                    : 'text-[#FFFFFF]'
                }`}
              >
                <span className="text-[10px] text-[#52525B] shrink-0">
                  {log.timestamp}
                </span>

                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1 shrink-0 ${
                    isError
                      ? 'text-[#E06C75] border border-[#E06C75]/30'
                      : isWarn
                      ? 'text-[#E5C07B] border border-[#E5C07B]/30'
                      : isSystem
                      ? 'text-[#61AFEF] border border-[#61AFEF]/30'
                      : 'text-[#A1A1AA] border border-white/10'
                  }`}
                >
                  {log.level}
                </span>

                <pre className="flex-1 whitespace-pre-wrap break-all">
                  {log.message}
                </pre>

                {log.executionTimeMs !== undefined && (
                  <span className="text-[10px] text-[#52525B] shrink-0 flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {log.executionTimeMs}ms
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
