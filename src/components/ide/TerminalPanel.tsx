import React, { useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { Terminal, Trash2, X, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

export const TerminalPanel: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [snap.logs.length]);

  if (!snap.layout.terminalVisible) return null;

  const bg = isDark ? '#080808' : '#FAFAFA';
  const headerBg = isDark ? '#0A0A0A' : '#F0F0F0';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textMuted = isDark ? '#A1A1AA' : '#6B6B6B';
  const textFaint = isDark ? '#52525B' : '#999999';
  const text = isDark ? '#FFFFFF' : '#1A1A1A';

  return (
    <div
      className="flex flex-col shrink-0 select-none text-xs"
      style={{ height: `${snap.layout.terminalHeight}px`, background: bg, borderTop: `1px solid ${border}`, fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}
    >
      <div className="h-8 px-3 flex items-center justify-between shrink-0" style={{ background: headerBg, borderBottom: `1px solid ${border}` }}>
        <div className="flex items-center gap-2.5">
          <Terminal className="w-3.5 h-3.5 text-[#F2481B]" strokeWidth={2} />
          <span className="text-[11px] uppercase tracking-wider font-bold" style={{ color: textMuted, fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            Sandbox Console
          </span>

          <div className="flex items-center gap-1.5 ml-2 text-[11px]" style={{ color: textMuted }}>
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
          <button type="button" onClick={ideActions.clearLogs} title="Clear" className="p-1 transition-colors" style={{ color: textMuted }}>
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" onClick={() => ideActions.togglePanel('terminal')} title="Hide" className="p-1 transition-colors" style={{ color: textMuted }}>
            <X className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-auto p-3 space-y-0.5 leading-relaxed ide-scrollbar">
        {snap.logs.length === 0 ? (
          <div className="py-2" style={{ color: textFaint, fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            Terminal ready. Click Run (Ctrl+Enter) to execute.
          </div>
        ) : (
          snap.logs.map((log) => {
            const isError = log.level === 'error';
            const isWarn = log.level === 'warn';
            const isSystem = log.level === 'system';

            return (
              <div
                key={log.id}
                className="flex items-start gap-2 py-0.5 px-1.5"
                style={{
                  color: isError ? '#E06C75' : isWarn ? '#E5C07B' : isSystem ? '#61AFEF' : text,
                  background: isError ? (isDark ? 'rgba(220,38,38,0.08)' : 'rgba(220,38,38,0.05)') : isWarn ? (isDark ? 'rgba(234,179,8,0.08)' : 'rgba(234,179,8,0.05)') : 'transparent',
                }}
              >
                <span className="text-[10px] shrink-0" style={{ color: textFaint }}>{log.timestamp}</span>
                <span
                  className="text-[9px] font-bold uppercase tracking-wider px-1 shrink-0"
                  style={{
                    color: isError ? '#E06C75' : isWarn ? '#E5C07B' : isSystem ? '#61AFEF' : textMuted,
                    border: `1px solid ${isError ? 'rgba(224,108,117,0.3)' : isWarn ? 'rgba(229,192,123,0.3)' : isSystem ? 'rgba(97,175,239,0.3)' : border}`,
                  }}
                >
                  {log.level}
                </span>
                <pre className="flex-1 whitespace-pre-wrap break-all">{log.message}</pre>
                {log.executionTimeMs !== undefined && (
                  <span className="text-[10px] shrink-0 flex items-center gap-0.5" style={{ color: textFaint }}>
                    <Clock className="w-2.5 h-2.5" />{log.executionTimeMs}ms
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
