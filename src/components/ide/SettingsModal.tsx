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

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#111111] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#FFFFFF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-11 px-5 border-b border-white/10 flex items-center justify-between bg-[#161616]">
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-4 h-4 text-[#F2481B]" />
            <span className="text-xs font-mono font-bold tracking-tight">Editor Settings</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5 space-y-4 font-mono text-xs">
          {/* Font Size */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block text-[#FFFFFF]">Font Size</span>
              <span className="text-[11px] text-[#71717A]">Desktop code editor font size</span>
            </div>
            <select
              value={snap.settings.fontSize}
              onChange={(e) => ideActions.updateSettings('fontSize', Number(e.target.value))}
              className="bg-[#1C1C1C] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-[#FFFFFF] outline-none"
            >
              {[12, 13, 14, 15, 16, 18, 20].map((s) => (
                <option key={s} value={s}>
                  {s}px
                </option>
              ))}
            </select>
          </div>

          {/* Tab Size */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block text-[#FFFFFF]">Tab Indentation</span>
              <span className="text-[11px] text-[#71717A]">Spaces per indentation level</span>
            </div>
            <select
              value={snap.settings.tabSize}
              onChange={(e) => ideActions.updateSettings('tabSize', Number(e.target.value))}
              className="bg-[#1C1C1C] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-[#FFFFFF] outline-none"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
            </select>
          </div>

          {/* Minimap */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block text-[#FFFFFF]">Minimap</span>
              <span className="text-[11px] text-[#71717A]">Show code minimap outline</span>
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
              <span className="font-semibold block text-[#FFFFFF]">Word Wrap</span>
              <span className="text-[11px] text-[#71717A]">Wrap long code lines</span>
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
