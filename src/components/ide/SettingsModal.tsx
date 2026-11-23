import React, { useState, useRef, useEffect } from 'react';
import { useSnapshot } from 'valtio';
import { X, Settings as SettingsIcon, ChevronDown, Check } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const [fontSizeOpen, setFontSizeOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setFontSizeOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const bg = isDark ? '#080808' : '#FFFFFF';
  const headerBg = isDark ? '#0D0D0D' : '#F8F8F8';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const buttonBg = isDark ? '#141414' : '#F4F4F5';
  const menuBg = isDark ? '#111111' : '#FFFFFF';
  const hoverBg = isDark ? '#1E1E1E' : '#F4F4F5';

  const fontSizes = [12, 13, 14, 15, 16, 18, 20];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl shadow-2xl flex flex-col overflow-visible transition-all"
        style={{
          background: bg,
          border: `1px solid ${border}`,
          color: text,
          fontFamily: "'Inter Tight', system-ui, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="h-11 px-5 flex items-center justify-between rounded-t-2xl"
          style={{ background: headerBg, borderBottom: `1px solid ${border}` }}
        >
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-4 h-4 text-[#F2481B]" />
            <span className="text-xs font-semibold tracking-tight">Editor Settings</span>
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

        {/* Settings Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* Font Size Custom Dropdown */}
          <div className="flex items-center justify-between relative" ref={dropdownRef}>
            <div>
              <span className="font-semibold block" style={{ color: text }}>Font Size</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Desktop code editor font size</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFontSizeOpen(!fontSizeOpen)}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer"
                style={{
                  background: buttonBg,
                  border: `1px solid ${fontSizeOpen ? '#F2481B' : border}`,
                  color: text,
                  minWidth: '82px',
                }}
              >
                <span>{snap.settings.fontSize}px</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${fontSizeOpen ? 'rotate-180 text-[#F2481B]' : ''}`} style={{ color: fontSizeOpen ? '#F2481B' : textMuted }} />
              </button>

              {fontSizeOpen && (
                <div
                  className="absolute right-0 top-full mt-1.5 w-28 rounded-xl shadow-2xl p-1 z-50 animate-fadeIn"
                  style={{
                    background: menuBg,
                    border: `1px solid ${border}`,
                    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.8)' : '0 10px 30px rgba(0,0,0,0.12)',
                  }}
                >
                  {fontSizes.map((size) => {
                    const isSelected = snap.settings.fontSize === size;
                    return (
                      <div
                        key={size}
                        onClick={() => {
                          ideActions.updateSettings('fontSize', size);
                          setFontSizeOpen(false);
                        }}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer text-xs font-mono transition-colors"
                        style={{
                          background: isSelected ? (isDark ? 'rgba(242,72,27,0.12)' : 'rgba(242,72,27,0.08)') : 'transparent',
                          color: isSelected ? '#F2481B' : text,
                          fontWeight: isSelected ? 700 : 500,
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) e.currentTarget.style.background = hoverBg;
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <span>{size}px</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#F2481B]" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Tab Indentation Segmented Switch */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Tab Indentation</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Spaces per indentation level</span>
            </div>

            <div
              className="flex items-center p-1 rounded-lg gap-1"
              style={{ background: buttonBg, border: `1px solid ${border}` }}
            >
              {[2, 4].map((spaces) => {
                const isActive = snap.settings.tabSize === spaces;
                return (
                  <button
                    key={spaces}
                    type="button"
                    onClick={() => ideActions.updateSettings('tabSize', spaces)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all cursor-pointer"
                    style={{
                      background: isActive ? '#F2481B' : 'transparent',
                      color: isActive ? '#FFFFFF' : textMuted,
                      fontWeight: isActive ? 700 : 500,
                    }}
                  >
                    {spaces} spaces
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minimap Smooth Pill Switch */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Minimap</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Show code minimap outline</span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={snap.settings.minimap}
              onClick={() => ideActions.updateSettings('minimap', !snap.settings.minimap)}
              className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
              style={{
                background: snap.settings.minimap ? '#F2481B' : (isDark ? '#27272A' : '#D4D4D8'),
              }}
            >
              <span
                className="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out"
                style={{
                  transform: snap.settings.minimap ? 'translateX(16px)' : 'translateX(0)',
                }}
              />
            </button>
          </div>

          {/* Word Wrap Smooth Pill Switch */}
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold block" style={{ color: text }}>Word Wrap</span>
              <span className="text-[11px]" style={{ color: textMuted }}>Wrap long code lines</span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={snap.settings.wordWrap === 'on'}
              onClick={() =>
                ideActions.updateSettings('wordWrap', snap.settings.wordWrap === 'on' ? 'off' : 'on')
              }
              className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
              style={{
                background: snap.settings.wordWrap === 'on' ? '#F2481B' : (isDark ? '#27272A' : '#D4D4D8'),
              }}
            >
              <span
                className="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out"
                style={{
                  transform: snap.settings.wordWrap === 'on' ? 'translateX(16px)' : 'translateX(0)',
                }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
