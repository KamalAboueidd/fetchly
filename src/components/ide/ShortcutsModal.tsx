import React from 'react';
import { useSnapshot } from 'valtio';
import { X, Keyboard } from 'lucide-react';
import { ideStore } from './store/ideStore';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  if (!isOpen) return null;

  const bg = isDark ? '#080808' : '#FFFFFF';
  const headerBg = isDark ? '#0D0D0D' : '#F8F8F8';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const kbdBg = isDark ? '#1A1A1A' : '#E4E4E7';

  const shortcuts = [
    { key: 'Ctrl + Enter', desc: 'Run / Execute active project' },
    { key: 'Ctrl + S', desc: 'Save & validate project files' },
    { key: 'Ctrl + P', desc: 'Quick Open: search and switch files' },
    { key: 'Ctrl + Shift + P', desc: 'Command Palette: trigger all actions' },
    { key: 'Ctrl + \\', desc: 'Split Editor Window side-by-side' },
    { key: 'Shift + Alt + F', desc: 'Format active document' },
    { key: 'Ctrl + B', desc: 'Toggle File Explorer sidebar' },
    { key: 'Ctrl + J', desc: 'Toggle Output Panel' },
    { key: 'Ctrl + F', desc: 'Find in active file' },
    { key: 'Ctrl + H', desc: 'Replace in active file' },
    { key: 'Ctrl + /', desc: 'Toggle comment on current line' },
    { key: 'Tab / Shift + Tab', desc: 'Indent / Outdent selected lines' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all"
        style={{ background: bg, border: `1px solid ${border}`, color: text }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-11 px-5 flex items-center justify-between"
          style={{ background: headerBg, borderBottom: `1px solid ${border}` }}
        >
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-[#F2481B]" />
            <span className="text-xs font-mono font-bold tracking-tight">Keyboard Shortcuts</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
            style={{ color: textMuted }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 space-y-2.5 font-mono text-xs max-h-80 overflow-y-auto ide-scrollbar">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between py-1.5"
              style={{ borderBottom: `1px solid ${border}` }}
            >
              <span style={{ color: textMuted }}>{s.desc}</span>
              <kbd
                className="px-2 py-0.5 text-[11px] font-mono rounded"
                style={{ background: kbdBg, border: `1px solid ${border}`, color: text }}
              >
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
