import React, { useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { X, BookOpen, Keyboard, Globe, ExternalLink, HelpCircle, Code2 } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenShortcuts: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, onOpenShortcuts }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const bg = isDark ? '#080808' : '#FFFFFF';
  const itemBg = isDark ? '#050505' : '#FAFAFA';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';

  return (
    <>
      {/* Light Backdrop (click outside to dismiss) */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs animate-fadeIn"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Popover anchored higher up above the '?' icon and footer */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="true"
        aria-label="Help and Documentation"
        className="fixed z-50 bottom-20 left-2 sm:bottom-16 sm:left-14 w-[330px] max-w-[calc(100vw-16px)] rounded-2xl border shadow-2xl overflow-hidden flex flex-col font-sans animate-scaleIn select-none"
        style={{
          background: bg,
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
          boxShadow: isDark ? '0 20px 40px -10px rgba(0,0,0,0.8), 0 0 1px 1px rgba(255,255,255,0.05)' : '0 20px 40px -10px rgba(0,0,0,0.2)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b shrink-0"
          style={{ borderColor: border, background: isDark ? '#050505' : '#F9F9F9' }}
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#F2481B]" />
            <h2 className="text-xs font-bold tracking-tight uppercase tracking-wider" style={{ color: text }}>
              Help &amp; Reference
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content list - Borderless list items separated by clean divider lines */}
        <div className="flex flex-col text-xs py-1">
          {/* Item 1: Full Documentation */}
          <a
            href="/ide/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 px-4 py-3 transition-colors group no-underline"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <BookOpen className="w-4 h-4 text-[#F2481B] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-xs tracking-tight" style={{ color: text }}>
                  IDE Documentation
                </span>
                <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-[#F2481B] transition-colors shrink-0" />
              </div>
              <p className="mt-0.5 leading-snug text-[11px]" style={{ color: textMuted }}>
                Compilers guide, runtimes, and execution matrix.
              </p>
            </div>
          </a>

          {/* Divider */}
          <div className="h-px mx-4" style={{ background: border }} />

          {/* Item 2: Keyboard Shortcuts */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShortcuts();
            }}
            className="w-full flex items-start gap-3 px-4 py-3 transition-colors group text-left cursor-pointer"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <Keyboard className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-xs tracking-tight" style={{ color: text }}>
                  Keyboard Shortcuts
                </span>
                <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-zinc-500/15 text-zinc-400 border border-zinc-500/20">
                  Ctrl+/
                </span>
              </div>
              <p className="mt-0.5 leading-snug text-[11px]" style={{ color: textMuted }}>
                Hotkeys for run, split window, and search.
              </p>
            </div>
          </button>

          {/* Divider */}
          <div className="h-px mx-4" style={{ background: border }} />

          {/* Item 3: API Explorer Directory */}
          <a
            href="/explorer"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full flex items-start gap-3 px-4 py-3 transition-colors group text-left cursor-pointer no-underline"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <Globe className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-xs tracking-tight" style={{ color: text }}>
                  Browse 230+ APIs
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-blue-500/15 text-blue-400 border border-blue-500/20">
                    Explorer
                  </span>
                  <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-[#F2481B] transition-colors" />
                </div>
              </div>
              <p className="mt-0.5 leading-snug text-[11px]" style={{ color: textMuted }}>
                Explore 230+ free public APIs in the Explorer directory with live documentation.
              </p>
            </div>
          </a>

          {/* Divider */}
          <div className="h-px mx-4" style={{ background: border }} />

          {/* Item 4: Report Issue on GitHub */}
          <a
            href="https://github.com/KamalAboueidd/fetchly/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 px-4 py-3 transition-colors group no-underline"
            style={{ background: 'transparent' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <Code2 className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-xs tracking-tight" style={{ color: text }}>
                  GitHub Issues
                </span>
                <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-purple-400 transition-colors shrink-0" />
              </div>
              <p className="mt-0.5 leading-snug text-[11px]" style={{ color: textMuted }}>
                Report bugs or request compiler features.
              </p>
            </div>
          </a>
        </div>

        {/* Footer */}
        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[10px] font-mono shrink-0"
          style={{ borderColor: border, color: textMuted, background: isDark ? '#050505' : '#F9F9F9' }}
        >
          <span>Fetchly IDE</span>
          <a
            href="https://kamalaboueidd.site"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden max-sm:inline sm:hidden hover:text-[#F2481B] transition-colors underline decoration-dotted underline-offset-2 cursor-pointer"
          >
            kamalaboueidd.site
          </a>
        </div>
      </div>
    </>
  );
};
