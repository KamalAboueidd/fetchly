import React from 'react';
import { Terminal, Trash2, X } from 'lucide-react';

export interface ConsoleLogItem {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error';
  message: string;
  timestamp: string;
}

interface IdeConsoleProps {
  isOpen: boolean;
  onClose: () => void;
  logs: ConsoleLogItem[];
  onClear: () => void;
  theme: 'dark' | 'light';
}

export const IdeConsole: React.FC<IdeConsoleProps> = ({
  isOpen,
  onClose,
  logs,
  onClear,
}) => {
  if (!isOpen) return null;

  return (
    <div className="h-44 border-t border-[var(--ide-border)] bg-[var(--ide-panel)] flex flex-col shrink-0 select-none font-mono text-xs">
      {/* Titlebar */}
      <div className="h-8 border-b border-[var(--ide-border)] bg-[var(--ide-surface)] px-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-[#fc4628]" strokeWidth={2.5} />
          <span className="font-bold text-[11px] tracking-wider uppercase text-[var(--ide-text)]">
            Console
          </span>
          <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-[var(--ide-bg)] text-[var(--ide-text-muted)] border border-[var(--ide-border)]">
            {logs.length}
          </span>
        </div>

        {/* Action Buttons (Backgroundless Icons) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onClear}
            title="Clear Console"
            className="p-1 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close Drawer"
            className="p-1 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Log Output Stream */}
      <div className="flex-1 overflow-auto p-2.5 space-y-1 font-mono text-[12px] leading-relaxed ide-scrollbar">
        {logs.length === 0 ? (
          <div className="py-4 text-center text-[var(--ide-text-muted)] font-mono text-xs">
            Console is clean. Run code to inspect logs and events.
          </div>
        ) : (
          logs.map((log) => {
            const isErr = log.level === 'error';
            const isWarn = log.level === 'warn';
            const isInfo = log.level === 'info';

            return (
              <div
                key={log.id}
                className={`flex items-start gap-2 py-0.5 px-2 rounded ${
                  isErr
                    ? 'bg-red-500/10 text-red-400'
                    : isWarn
                    ? 'bg-yellow-500/10 text-yellow-400'
                    : isInfo
                    ? 'bg-blue-500/10 text-blue-400'
                    : 'text-[var(--ide-text)] hover:bg-[var(--ide-surface)]'
                }`}
              >
                <span className="text-[10px] shrink-0 font-bold opacity-60">
                  {log.timestamp}
                </span>

                <span
                  className={`text-[9px] font-bold px-1 rounded uppercase tracking-wider shrink-0 ${
                    isErr
                      ? 'bg-red-500/20 text-red-300'
                      : isWarn
                      ? 'bg-yellow-500/20 text-yellow-300'
                      : isInfo
                      ? 'bg-blue-500/20 text-blue-300'
                      : 'bg-[var(--ide-border)] text-[var(--ide-text-muted)]'
                  }`}
                >
                  {log.level}
                </span>

                <pre className="flex-1 whitespace-pre-wrap break-all font-mono font-medium">
                  {log.message}
                </pre>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
