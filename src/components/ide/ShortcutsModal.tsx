import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Ctrl + Enter', desc: 'Run / Execute active project' },
    { key: 'Ctrl + S', desc: 'Save & validate project files' },
    { key: 'Ctrl + P', desc: 'Quick Open: search and switch files' },
    { key: 'Ctrl + Shift + P', desc: 'Command Palette: trigger all actions' },
    { key: 'Ctrl + B', desc: 'Toggle File Explorer sidebar' },
    { key: 'Ctrl + J', desc: 'Toggle Integrated Terminal' },
    { key: 'Ctrl + F', desc: 'Find in active file' },
    { key: 'Ctrl + H', desc: 'Replace in active file' },
    { key: 'Ctrl + /', desc: 'Toggle comment on current line' },
    { key: 'Tab / Shift + Tab', desc: 'Indent / Outdent selected lines' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0E0E0E] border border-white/15 shadow-2xl flex flex-col overflow-hidden text-[#FFFFFF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-10 px-4 border-b border-white/10 flex items-center justify-between bg-[#141414]">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#F2481B]" />
            <span className="text-xs font-mono font-bold tracking-tight">Keyboard Shortcuts</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5 font-mono text-xs max-h-80 overflow-y-auto ide-scrollbar">
          {shortcuts.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between py-1 border-b border-white/5">
              <span className="text-[#A1A1AA]">{s.desc}</span>
              <kbd className="bg-[#1C1C1C] border border-white/15 px-2 py-0.5 text-[11px] text-[#FFFFFF] font-mono">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
