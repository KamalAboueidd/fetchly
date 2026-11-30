import React, { useEffect, useRef, useState } from 'react';
import { useSnapshot } from 'valtio';
import { SquareTerminal, Trash2, X, CheckCircle2, AlertCircle, Clock, CornerDownLeft } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

export const TerminalPanel: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const scrollRef = useRef<HTMLDivElement>(null);
  const [stdinInput, setStdinInput] = useState('');
  const [stdinWarning, setStdinWarning] = useState<string | null>(null);
  const [warnedValue, setWarnedValue] = useState<string | null>(null);
  const stdinInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [snap.logs.length, snap.isWaitingForStdin, stdinWarning]);

  useEffect(() => {
    if (snap.isWaitingForStdin) {
      setStdinWarning(null);
      setWarnedValue(null);
      if (stdinInputRef.current) stdinInputRef.current.focus();
    }
  }, [snap.isWaitingForStdin]);

  if (!snap.layout.terminalVisible) return null;

  const bg = isDark ? '#080808' : '#FAFAFA';
  const headerBg = isDark ? '#0A0A0A' : '#F0F0F0';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textMuted = isDark ? '#A1A1AA' : '#6B6B6B';
  const textFaint = isDark ? '#52525B' : '#999999';
  const text = isDark ? '#FFFFFF' : '#1A1A1A';

  const submitCurrentStdin = () => {
    const trimmed = stdinInput.trim();
    const minCount = snap.stdinMinCount || 0;
    const tokens = trimmed ? trimmed.split(/\s+/) : [];

    if (minCount > 1 && tokens.length < minCount && warnedValue !== trimmed) {
      const labelNote = snap.stdinLabels.length > 0 ? ` (${snap.stdinLabels.join(', ')})` : '';
      setStdinWarning(
        `This code expects ${minCount} inputs${labelNote}, but you entered ${tokens.length}. Enter all values separated by space or Shift+Enter (e.g. "2 2"), or press Enter again to run anyway.`
      );
      setWarnedValue(trimmed);
      if (stdinInputRef.current) stdinInputRef.current.focus();
      return;
    }

    setStdinWarning(null);
    setWarnedValue(null);
    ideActions.addLog('log', `> ${stdinInput}`);
    ideActions.submitStdin(stdinInput);
    setStdinInput('');
  };

  const handleStdinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCurrentStdin();
  };

  return (
    <div
      className="flex flex-col shrink-0 select-none text-xs"
      style={{ height: `${snap.layout.terminalHeight}px`, background: bg, borderTop: `1px solid ${border}`, fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}
    >
      <div className="h-8 px-3 flex items-center justify-between shrink-0" style={{ background: headerBg, borderBottom: `1px solid ${border}` }}>
        <div className="flex items-center gap-2.5">
          <SquareTerminal className="w-3.5 h-3.5 text-[#F2481B]" strokeWidth={1.75} />
          <span className="text-[11px] font-bold" style={{ color: textMuted, fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            Output
          </span>

          {/* Status badge in header: desktop only to keep mobile header clean & uncluttered */}
          <div className="hidden md:flex items-center gap-1.5 ml-2 text-[11px] truncate" style={{ color: textMuted }}>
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
          <button type="button" onClick={ideActions.clearLogs} title="Clear Output" aria-label="Clear Output" className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer" style={{ color: textMuted }}>
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" onClick={() => ideActions.togglePanel('terminal')} title="Hide Output Panel" aria-label="Hide Output Panel" className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer" style={{ color: textMuted }}>
            <X className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-auto p-3 space-y-0.5 leading-relaxed ide-scrollbar">
        {snap.logs.length === 0 && !snap.isWaitingForStdin ? (
          <div className="py-2" style={{ color: textFaint, fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
            Output ready. Click Run (Ctrl+Enter) to execute.
          </div>
        ) : (
          snap.logs.map((log) => {
            const isError = log.level === 'error';
            const isWarn = log.level === 'warn';
            const isSystem = log.level === 'system' || log.level === 'info';

            return (
              <div
                key={log.id}
                className="flex items-start gap-2 py-0.5 px-1.5"
                style={{
                  color: isError ? '#EF4444' : isWarn ? '#F59E0B' : isSystem ? '#22C55E' : text,
                }}
              >
                <span className="text-[10px] shrink-0 opacity-60 font-mono" style={{ color: textFaint }}>{log.timestamp}</span>
                <pre className={`flex-1 font-mono ${isError || isWarn || isSystem ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'}`}>{log.message}</pre>
                {log.executionTimeMs !== undefined && (
                  <span className="text-[10px] shrink-0 flex items-center gap-0.5 opacity-60 font-mono" style={{ color: textFaint }}>
                    <Clock className="w-2.5 h-2.5" />
                    <span>{log.executionTimeMs}ms</span>
                  </span>
                )}
              </div>
            );
          })
        )}

        {/* Interactive stdin prompt */}
        {snap.isWaitingForStdin && (
          <div className="mt-1 space-y-1">
            <form onSubmit={handleStdinSubmit} className="flex items-start gap-2 py-1.5 px-2 bg-[#F2481B]/10 border border-[#F2481B]/30 rounded">
              <span className="text-[#F2481B] font-bold font-mono pt-0.5">&gt;</span>
              {snap.stdinPrompt && (
                <span className="font-mono text-xs shrink-0 pt-0.5" style={{ color: text }}>
                  {snap.stdinPrompt}
                </span>
              )}
              <textarea
                ref={stdinInputRef}
                rows={1}
                value={stdinInput}
                onChange={(e) => {
                  setStdinInput(e.target.value);
                  if (stdinWarning) setStdinWarning(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitCurrentStdin();
                  }
                }}
                placeholder={
                  snap.stdinMinCount > 1
                    ? `Enter ${snap.stdinMinCount} values separated by space (e.g. 2 2) and press Enter...`
                    : 'Enter program input and press Enter (Shift+Enter for new line)...'
                }
                className="flex-1 bg-transparent border-none outline-none font-mono text-xs resize-none leading-relaxed"
                style={{ color: text }}
              />
              <button type="submit" className="text-xs px-2 py-0.5 bg-[#F2481B] text-white flex items-center gap-1 font-mono shrink-0 cursor-pointer">
                <CornerDownLeft className="w-3 h-3" />
                <span>Send</span>
              </button>
            </form>
            {stdinWarning && (
              <div className="px-2 py-1 text-[11px] font-mono text-amber-500 bg-amber-500/10 border border-amber-500/30 rounded">
                {stdinWarning}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
