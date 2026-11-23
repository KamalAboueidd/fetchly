import React from 'react';
import { ArrowLeft, Play, RotateCcw, Monitor, Tablet, Smartphone, Sun, Moon, Terminal, Plus } from 'lucide-react';

export type SandboxMode = 'web' | 'js' | 'dart';

interface IdeHeaderProps {
  mode: SandboxMode;
  onChangeMode: (mode: SandboxMode) => void;
  onRun: () => void;
  onReset: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  previewDevice: 'desktop' | 'tablet' | 'mobile';
  onSelectDevice: (device: 'desktop' | 'tablet' | 'mobile') => void;
  isConsoleOpen: boolean;
  onToggleConsole: () => void;
  logsCount: number;
  onOpenSnippets: () => void;
}

export const IdeHeader: React.FC<IdeHeaderProps> = ({
  mode,
  onChangeMode,
  onRun,
  onReset,
  theme,
  onToggleTheme,
  previewDevice,
  onSelectDevice,
  isConsoleOpen,
  onToggleConsole,
  logsCount,
  onOpenSnippets,
}) => {
  const isDark = theme === 'dark';

  return (
    <header className="h-[44px] px-3 sm:px-4 flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-panel)] flex-shrink-0 select-none z-20">
      {/* Left: Back to Home + Brand + Mode Switcher */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Back Link */}
        <a
          href="/"
          aria-label="Back to home"
          className="inline-flex items-center gap-1.5 py-1 px-1.5 text-xs font-bold text-[var(--ide-text)] hover:text-[var(--ide-accent)] no-underline transition-colors duration-150 rounded"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <img src="/favicon.svg" alt="" className="w-4 h-4 object-contain" />
          <span className="tracking-tight font-sans font-bold">Fetchly</span>
        </a>

        <span className="text-[var(--ide-border)] font-bold" aria-hidden="true">/</span>
        <span className="text-xs font-mono font-bold text-[var(--ide-text)]">IDE</span>

        <div className="h-3.5 w-px bg-[var(--ide-border)] mx-1 hidden sm:block" />

        {/* Environment Mode Switcher — Crisp Explorer-style inline tabs */}
        <div className="flex items-center border border-[var(--ide-border)] bg-[var(--ide-surface)] rounded-none text-xs font-mono font-semibold">
          <button
            type="button"
            onClick={() => onChangeMode('web')}
            className={`px-2.5 py-1 transition-colors border-r border-[var(--ide-border)] ${
              mode === 'web'
                ? 'bg-[var(--ide-accent)] text-white font-bold'
                : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            Web
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('js')}
            className={`px-2.5 py-1 transition-colors border-r border-[var(--ide-border)] ${
              mode === 'js'
                ? 'bg-[var(--ide-accent)] text-white font-bold'
                : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            JavaScript
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('dart')}
            className={`px-2.5 py-1 transition-colors ${
              mode === 'dart'
                ? 'bg-[var(--ide-accent)] text-white font-bold'
                : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            Dart
          </button>
        </div>
      </div>

      {/* Center: Device Viewport Switcher */}
      {mode === 'web' && (
        <div className="hidden lg:flex items-center gap-1 border border-[var(--ide-border)] bg-[var(--ide-surface)] px-1 py-0.5">
          <button
            type="button"
            onClick={() => onSelectDevice('desktop')}
            title="Desktop View (100%)"
            className={`p-1 transition-colors ${
              previewDevice === 'desktop'
                ? 'text-[var(--ide-accent)]'
                : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" strokeWidth={previewDevice === 'desktop' ? 2.5 : 2} />
          </button>
          <button
            type="button"
            onClick={() => onSelectDevice('tablet')}
            title="Tablet View (768px)"
            className={`p-1 transition-colors ${
              previewDevice === 'tablet'
                ? 'text-[var(--ide-accent)]'
                : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" strokeWidth={previewDevice === 'tablet' ? 2.5 : 2} />
          </button>
          <button
            type="button"
            onClick={() => onSelectDevice('mobile')}
            title="Mobile View (375px)"
            className={`p-1 transition-colors ${
              previewDevice === 'mobile'
                ? 'text-[var(--ide-accent)]'
                : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" strokeWidth={previewDevice === 'mobile' ? 2.5 : 2} />
          </button>
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Insert API Snippet */}
        <button
          type="button"
          onClick={onOpenSnippets}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-bold border border-[var(--ide-border)] bg-[var(--ide-surface)] text-[var(--ide-text)] hover:border-[var(--ide-accent)] transition-colors"
          title="Insert fetch snippet from Fetchly catalog"
        >
          <Plus className="w-3 h-3 text-[var(--ide-accent)]" />
          <span>Insert API</span>
        </button>

        {/* Run Button */}
        <button
          type="button"
          onClick={onRun}
          title="Run Code (Ctrl+Enter)"
          className="flex items-center gap-1.5 bg-[var(--ide-accent)] hover:opacity-90 text-white px-3 py-1 text-xs font-bold tracking-tight shadow-sm transition-all active:scale-95"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Run</span>
        </button>

        {/* Reset Button (Backgroundless Icon) */}
        <button
          type="button"
          onClick={onReset}
          title="Reset Code"
          className="p-1.5 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
        </button>

        {/* Console Toggle (Backgroundless Icon) */}
        <button
          type="button"
          onClick={onToggleConsole}
          title={isConsoleOpen ? 'Hide Console Drawer' : 'Show Console Drawer'}
          className={`relative p-1.5 transition-colors ${
            isConsoleOpen
              ? 'text-[var(--ide-accent)]'
              : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" strokeWidth={2} />
          {logsCount > 0 && (
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[var(--ide-accent)]" />
          )}
        </button>

        {/* Theme Switcher (Backgroundless Icon) */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-1.5 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" strokeWidth={2} /> : <Moon className="w-3.5 h-3.5" strokeWidth={2} />}
        </button>
      </div>
    </header>
  );
};
