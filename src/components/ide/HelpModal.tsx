import React, { useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { X, BookOpen, Keyboard, Sparkles, ExternalLink, HelpCircle, Code2, ShieldAlert } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenShortcuts: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, onOpenShortcuts }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const bg = isDark ? '#0D0D0D' : '#FFFFFF';
  const itemBg = isDark ? '#141414' : '#F4F4F5';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="Help and Documentation"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col font-sans"
        style={{ background: bg, borderColor: border }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b shrink-0"
          style={{ borderColor: border }}
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-[#F2481B]" />
            <h2 className="text-sm font-bold tracking-tight" style={{ color: text }}>
              Help &amp; Reference
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-4 space-y-2.5 text-xs">
          {/* Link 1: Full Documentation */}
          <a
            href="/ide/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 p-3.5 rounded-xl border transition-all group no-underline"
            style={{ background: itemBg, borderColor: border }}
          >
            <div className="p-2 rounded-lg bg-[#F2481B]/10 text-[#F2481B] shrink-0 mt-0.5">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-sm tracking-tight" style={{ color: text }}>
                  IDE Documentation &amp; Manual
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#F2481B] transition-colors shrink-0" />
              </div>
              <p className="mt-1 leading-relaxed" style={{ color: textMuted }}>
                Architecture, remote compilers for C, C++, and Rust, Pyodide WASM, and sandbox security model.
              </p>
            </div>
          </a>

          {/* Link 2: Keyboard Shortcuts */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShortcuts();
            }}
            className="w-full flex items-start gap-3 p-3.5 rounded-xl border transition-all group text-left cursor-pointer"
            style={{ background: itemBg, borderColor: border }}
          >
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0 mt-0.5">
              <Keyboard className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-sm tracking-tight" style={{ color: text }}>
                  Keyboard Shortcuts
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-500/15 text-zinc-400 border border-zinc-500/20">
                  Ctrl + /
                </span>
              </div>
              <p className="mt-1 leading-relaxed" style={{ color: textMuted }}>
                Speed up your workflow with hotkeys for execution, navigation, and editing.
              </p>
            </div>
          </button>

          {/* Link 3: Fetchly API Library */}
          <button
            type="button"
            onClick={() => {
              onClose();
              ideActions.toggleApiLibrary(true);
            }}
            className="w-full flex items-start gap-3 p-3.5 rounded-xl border transition-all group text-left cursor-pointer"
            style={{ background: itemBg, borderColor: border }}
          >
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-sm tracking-tight" style={{ color: text }}>
                  Fetchly API Library
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/20">
                  Insert Code
                </span>
              </div>
              <p className="mt-1 leading-relaxed" style={{ color: textMuted }}>
                Browse curated public APIs and insert ready-to-execute fetch snippets directly into your file.
              </p>
            </div>
          </button>

          {/* Link 4: Report Issue on GitHub */}
          <a
            href="https://github.com/KamalAboueidd/fetchly/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 p-3 rounded-xl border transition-all group no-underline"
            style={{ background: itemBg, borderColor: border }}
          >
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 shrink-0 mt-0.5">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-xs tracking-tight" style={{ color: text }}>
                  GitHub Issues &amp; Feedback
                </span>
                <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-purple-400 transition-colors shrink-0" />
              </div>
              <p className="mt-0.5 leading-snug text-[11px]" style={{ color: textMuted }}>
                Report compiler bugs or suggest new features.
              </p>
            </div>
          </a>
        </div>

        {/* Footer */}
        <div
          className="px-5 py-3 border-t flex items-center justify-between text-[11px] font-mono shrink-0"
          style={{ borderColor: border, color: textMuted }}
        >
          <span>Fetchly IDE v1.0</span>
          <span>Powered by kamalaboueidd.site</span>
        </div>
      </div>
    </div>
  );
};
