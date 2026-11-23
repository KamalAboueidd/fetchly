import React from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';
import { FolderTree, Eye, Terminal } from 'lucide-react';
import type { SupportedLanguage } from './types';

// Crisp inline SVGs for all languages - perfectly visible on dark and light!
function LanguageLogo({ lang, isActive, isDark }: { lang: SupportedLanguage; isActive: boolean; isDark: boolean }) {
  const opacity = isActive ? 1 : isDark ? 0.45 : 0.55;
  const filter = isActive ? 'none' : 'grayscale(100%)';

  switch (lang) {
    case 'javascript':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#F7DF1E" d="M1.5 1.5h125v125H1.5z" />
          <path fill="#000000" d="M30 100.8l13.9-8.4c3.3 5.4 6.7 9.8 13.8 9.8 7.3 0 12-3.7 12-14.7V37.7h17v49.8c0 20.3-11.9 29.5-28.5 29.5-13 0-21.7-6.8-28.2-16.2zm58.5-2.2l13.8-8c3.9 6.2 9.1 10.7 17.5 10.7 7.4 0 12.2-3.7 12.2-8.9 0-6.1-5-8.3-13.8-12.1l-4.7-2c-13.6-5.8-22.6-13.2-22.6-28.8 0-16.2 12.5-28.5 30.8-28.5 13.3 0 22.8 4.7 29.2 16.2l-13.1 8.4c-3.1-5.4-6.8-7.7-14.4-7.7-6.4 0-10.4 3.7-10.4 8.1 0 5.4 4.1 7.6 12.3 11.1l4.7 2c16 6.9 24.3 14.1 24.3 29.8 0 17.1-13.4 29.1-33.8 29.1-18.7 0-30.8-9.1-36.9-21.4z" />
        </svg>
      );
    case 'html':
      return (
        <svg viewBox="0 0 512 512" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#E44D26" d="M107.6 461l-33-370h362.8l-33 370.2L255.7 504 107.6 461z" />
          <path fill="#F16529" d="M256 472.5l121.2-35.3 27.8-311.6H256v346.9z" />
          <path fill="#EBEBEB" d="M256 208.2h-60.6l-4.2-46.8H256v-46.2H140.8l12.4 139.1H256v-46.1zm0 137.9l-.4.1-51.2-13.8-3.3-36.6h-46.4l6.4 72 94.5 26.2.4-.1v-47.8z" />
          <path fill="#FFFFFF" d="M255.8 208.2v46.1h56.4l-5.3 59.4-51.1 13.8v47.9l94.4-26.2 13-141H255.8zm0-92.9v46.2h111.4l-4.2-46.2H255.8z" />
        </svg>
      );
    case 'python':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#3776AB" d="M63.5 8C38.6 8 40.2 18.8 40.2 18.8l.1 11.2h23.8v3.4H30.7S15 31.6 15 56.4c0 24.8 13.7 23.9 13.7 23.9h8.2v-11.7s-.4-13.8 13.5-13.8h23.2s12.8.2 12.8-12.4V20.4S84.3 8 63.5 8zm-12.8 7.3c2.5 0 4.5 2 4.5 4.5s-2 4.5-4.5 4.5-4.5-2-4.5-4.5 2-4.5 4.5-4.5z" />
          <path fill="#FFD43B" d="M64.5 120c24.9 0 23.3-10.8 23.3-10.8l-.1-11.2H63.9v-3.4h33.4s15.7 1.8 15.7-23c0-24.8-13.7-23.9-13.7-23.9h-8.2v11.7s.4 13.8-13.5 13.8H54.4s-12.8-.2-12.8 12.4v22s-1 12.4 22.9 12.4zm12.8-7.3c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5 4.5 2 4.5 4.5-2 4.5-4.5 4.5z" />
        </svg>
      );
    case 'typescript':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#3178C6" d="M1.5 1.5h125v125H1.5z" />
          <path fill="#FFFFFF" d="M70.3 84.1c1.8 1.9 4.1 3.5 6.9 4.7s5.9 1.8 9.2 1.8c3.2 0 6-.5 8.3-1.6 2.3-1.1 4-2.6 5.3-4.5 1.3-1.9 1.9-4.2 1.9-6.8 0-2.3-.5-4.3-1.6-6-1.1-1.7-2.7-3.2-4.8-4.4s-4.8-2.5-8.2-3.8c-4.1-1.6-7.3-3.1-9.7-4.6-2.4-1.5-4.2-3.3-5.4-5.4s-1.8-4.6-1.8-7.5c0-3.3.9-6.3 2.7-8.9 1.8-2.6 4.3-4.6 7.6-6.1s7.2-2.2 11.7-2.2c4.4 0 8.4.8 12 2.5s6.5 4 8.7 7l-8.6 6.8c-1.6-2-3.4-3.5-5.5-4.4s-4.3-1.4-6.8-1.4c-2.6 0-4.8.5-6.6 1.4s-3.2 2.2-4.2 3.8-1.5 3.3-1.5 5.2c0 2 .5 3.7 1.6 5.2 1.1 1.5 2.6 2.8 4.7 4 2.1 1.1 4.7 2.3 7.8 3.5 4.4 1.7 7.9 3.3 10.5 4.9s4.5 3.5 5.8 5.7c1.3 2.2 2 4.9 2 8.1 0 3.7-1 7.1-3 10.1s-4.8 5.3-8.5 7-8.1 2.5-13.2 2.5c-5.8 0-11-1.2-15.5-3.5s-8.1-5.7-10.7-9.9l9.6-6.8zM41.5 40.2h15.8v59.6H41.5V40.2zm-18.7 0h53.2V51H22.8V40.2z" />
        </svg>
      );
    case 'dart':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#00B4AB" d="M22.5 18.5l42 42-16 16-42-42 16-16zm63 0l24 24-58 58-24-24 58-58z" />
          <path fill="#0175C2" d="M85.5 18.5l24 24-42 42-24-24 42-42zm-63 63l24 24 16-16-24-24-16 16z" />
        </svg>
      );
    case 'rust':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity }}>
          <circle cx="64" cy="64" r="50" fill="none" stroke={isActive ? '#DEA584' : isDark ? '#A0A0A0' : '#444444'} strokeWidth="8" />
          <path
            fill={isActive ? '#CE422B' : isDark ? '#C0C0C0' : '#333333'}
            d="M50 40h18c8 0 14 4 14 11 0 5-3 9-8 10l9 17H71l-8-15h-5v15H50V40zm8 16h9c4 0 6-2 6-5s-2-5-6-5h-9v10z"
          />
          <g fill={isActive ? '#DEA584' : isDark ? '#A0A0A0' : '#444444'}>
            <rect x="60" y="6" width="8" height="12" />
            <rect x="60" y="110" width="8" height="12" />
            <rect x="6" y="60" width="12" height="8" />
            <rect x="110" y="60" width="12" height="8" />
            <rect x="25" y="25" width="8" height="12" transform="rotate(45 29 31)" />
            <rect x="95" y="95" width="8" height="12" transform="rotate(45 99 101)" />
            <rect x="95" y="25" width="8" height="12" transform="rotate(-45 99 31)" />
            <rect x="25" y="95" width="8" height="12" transform="rotate(-45 29 101)" />
          </g>
        </svg>
      );
    case 'go':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#00ADD8" d="M12.5 64c0-28.4 23.1-51.5 51.5-51.5 15.6 0 29.6 7 39 18l-15.6 13.8c-5.8-7-14.4-11.4-23.4-11.4-17.1 0-31 13.9-31 31s13.9 31 31 31c11.5 0 21.6-6.2 27.1-15.5H64V60.5h43.5c.6 3 .9 6.2.9 9.5 0 28.4-23.1 51.5-51.5 51.5-28.4 0-51.5-23.1-51.5-51.5z" />
          <circle cx="106" cy="64" r="10" fill="#00ADD8" />
        </svg>
      );
    default:
      return (
        <span className="text-xs font-mono font-bold" style={{ color: isActive ? '#F2481B' : '#71717A' }}>
          {lang.slice(0, 2).toUpperCase()}
        </span>
      );
  }
}

export const ActivityBar: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  return (
    <div
      className="w-12 flex flex-col items-center py-2 gap-0.5 shrink-0"
      style={{
        background: isDark ? '#060606' : '#F0F0F0',
        borderRight: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
      }}
    >
      {/* Language/Template Selector Icons */}
      <div className="flex flex-col items-center gap-1 w-full">
        {IDE_TEMPLATES.map((tpl) => {
          const isActive = snap.currentTemplateId === tpl.id;

          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => ideActions.loadTemplate(tpl.id as any)}
              title={tpl.name}
              className="group relative w-full h-10 flex items-center justify-center transition-all"
              style={{
                borderLeft: isActive ? '2px solid #F2481B' : '2px solid transparent',
                background: isActive ? (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)') : 'transparent',
              }}
            >
              <LanguageLogo lang={tpl.mainLanguage} isActive={isActive} isDark={isDark} />

              {/* Tooltip */}
              <span
                className="absolute left-full ml-2 px-2 py-1 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg"
                style={{
                  background: isDark ? '#1C1C1C' : '#333333',
                  color: '#FFFFFF',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)'}`,
                  fontFamily: "'Inter Tight', system-ui, sans-serif",
                }}
              >
                {tpl.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bottom: Panel toggle icons */}
      <div
        className="flex flex-col items-center gap-0.5 w-full pt-2"
        style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}
      >
        <button
          type="button"
          onClick={() => ideActions.togglePanel('explorer')}
          title="Toggle Explorer (Ctrl+B)"
          className="w-10 h-10 flex items-center justify-center transition-colors"
          style={{ color: snap.layout.explorerVisible ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <FolderTree className="w-[18px] h-[18px]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('preview')}
          title="Toggle Preview"
          className="w-10 h-10 flex items-center justify-center transition-colors"
          style={{ color: snap.layout.previewVisible ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <Eye className="w-[18px] h-[18px]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('terminal')}
          title="Toggle Terminal (Ctrl+J)"
          className="w-10 h-10 flex items-center justify-center transition-colors"
          style={{ color: snap.layout.terminalVisible ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <Terminal className="w-[18px] h-[18px]" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
