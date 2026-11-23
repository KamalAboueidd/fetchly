import React from 'react';
import { useSnapshot } from 'valtio';
import { X, Settings as SettingsIcon } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  if (!isOpen) return null;

  const bg = isDark ? '#080808' : '#FFFFFF';
  const headerBg = isDark ? '#0D0D0D' : '#F8F8F8';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const selectBg = isDark ? '#141414' : '#F4F4F5';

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
            <SettingsIcon className="w-4 h-4 text-[#F2481B]" />
            <span className="text-xs font-mono font-bold tracking-tight">Editor Settings</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
            style={{ color: textMuted }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 space-y-4 font-mono text-xs">
          {/* Font Size */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Font Size</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Desktop code editor font size</span>
            </div>
            <select
              value={snap.settings.fontSize}
              onChange={(e) => ideActions.updateSettings('fontSize', Number(e.target.value))}
              className="rounded-lg px-2.5 py-1 text-xs outline-none"
              style={{ background: selectBg, border: `1px solid ${border}`, color: text }}
            >
              {[12, 13, 14, 15, 16, 18, 20].map((s) => (
                <option key={s} value={s} style={{ background: isDark ? '#111' : '#FFF', color: isDark ? '#FFF' : '#111' }}>
                  {s}px
                </option>
              ))}
            </select>
          </div>

          {/* Tab Size */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Tab Indentation</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Spaces per indentation level</span>
            </div>
            <select
              value={snap.settings.tabSize}
              onChange={(e) => ideActions.updateSettings('tabSize', Number(e.target.value))}
              className="rounded-lg px-2.5 py-1 text-xs outline-none"
              style={{ background: selectBg, border: `1px solid ${border}`, color: text }}
            >
              <option value={2} style={{ background: isDark ? '#111' : '#FFF', color: isDark ? '#FFF' : '#111' }}>2 spaces</option>
              <option value={4} style={{ background: isDark ? '#111' : '#FFF', color: isDark ? '#FFF' : '#111' }}>4 spaces</option>
            </select>
          </div>

          {/* Minimap */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Minimap</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Show code minimap outline</span>
            </div>
            <input
              type="checkbox"
              checked={snap.settings.minimap}
              onChange={(e) => ideActions.updateSettings('minimap', e.target.checked)}
              className="accent-[#F2481B] w-4 h-4 cursor-pointer"
            />
          </div>

          {/* Word Wrap */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Word Wrap</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Wrap long code lines</span>
            </div>
            <input
              type="checkbox"
              checked={snap.settings.wordWrap === 'on'}
              onChange={(e) =>
                ideActions.updateSettings('wordWrap', e.target.checked ? 'on' : 'off')
              }
              className="accent-[#F2481B] w-4 h-4 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
