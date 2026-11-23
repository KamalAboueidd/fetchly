import React from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';
import { FolderTree, Eye, Terminal } from 'lucide-react';
import type { SupportedLanguage } from './types';

// Crisp inline SVGs for all languages - perfectly visible on dark and light!
function LanguageLogo({ lang, isActive, isDark }: { lang: SupportedLanguage; isActive: boolean; isDark: boolean }) {
  const opacity = isActive ? 1 : isDark ? 0.8 : 0.85;
  const filter = 'none';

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
    case 'cpp':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#00599C" d="M117.5 73.5h-8.9v8.9h-8.9v-8.9h-8.9v-8.9h8.9v-8.9h8.9v8.9h8.9v8.9zm-40-19.8c-3.7-6.4-9.3-11.7-16-15.1-6.7-3.4-14.3-4.8-21.8-3.9-7.5.8-14.7 3.9-20.4 8.7-5.8 4.9-9.8 11.4-11.6 18.7-1.8 7.3-1.2 15 1.7 22 2.9 6.9 7.8 12.8 14.1 16.8 6.3 4 13.7 6.1 21.2 5.9 7.5-.1 14.9-2.6 21-6.9l-8.9-14.2c-3.6 2.3-7.8 3.5-12.1 3.5-4.3 0-8.5-1.3-12.1-3.6-3.6-2.4-6.3-5.8-7.8-9.8-1.5-4-1.7-8.4-.6-12.6 1.1-4.1 3.4-7.8 6.7-10.5 3.3-2.7 7.4-4.3 11.7-4.6 4.3-.2 8.5.8 12.3 2.8 3.7 2 6.8 5 8.9 8.7l13.9-10.5z" />
        </svg>
      );
    case 'c':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#A8B9CC" d="M117.5 74.5c-3.7 13.8-13.6 25-26.8 30.3-13.2 5.3-28.1 4.2-40.3-3-12.2-7.1-20.2-19.7-21.6-33.8-1.4-14.2 3.8-28.2 14.2-37.9 10.4-9.7 24.8-13.8 38.9-11 14.1 2.8 25.9 12.2 32 25.3l-18.7 9.8c-3.2-6.5-8.9-11.4-15.9-13.5-7-2.1-14.5-.8-20.5 3.6-6 4.3-9.9 11-10.7 18.4-.8 7.4 1.6 14.7 6.4 20.2 4.8 5.4 11.7 8.3 18.9 7.8 7.2-.5 13.8-4.4 17.9-10.4l19.7 11.1z" />
        </svg>
      );
    case 'java':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#EA2D2E" d="M46.7 91.5c-9.1-1.2-14.7-6-13.8-11.8 1-6.1 8.5-9.6 19.3-9.1 11 .5 22.8 5.7 21.6 11.7-1.1 5.9-13.4 10.7-27.1 9.2zm37.8-16.7c7.5-2.2 12.1-5.9 11.7-9.5-.5-4.2-7.2-6.6-16.8-6.1-9.9.5-20.5 4.1-19.9 8.2.6 3.9 13.4 9.9 25 7.4zm-19.7-25.1c4.5-3.5 6.4-7.8 4.7-11.2-2.1-4.1-9.9-5.1-19.5-2.6-9.7 2.5-17.7 8.1-15.8 12 1.8 3.9 17.9 8.2 30.6 1.8z" />
        </svg>
      );
    case 'csharp':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#239120" d="M64 8.7L13.7 37.8v58.2L64 125.1l50.3-29.1V37.8L64 8.7zm28.7 67.2l-3.2 8.7h-6.8l3.2-8.7h-7.7l-3.2 8.7h-6.8l3.2-8.7H41.5V59.9h12.8l2.9-7.9H44.4v-6.2h15.7l3.2-8.7h6.8l-3.2 8.7h7.7l3.2-8.7h6.8l-3.2 8.7H92v6.2H79.8l-2.9 7.9h12.8v6.3H76.9l-2.9 7.9h18.7v6.3zm-26.6-6.3l2.9-7.9h-7.7l-2.9 7.9h7.7z" />
        </svg>
      );
    case 'php':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#777BB4" d="M64 24C28.7 24 0 41.9 0 64s28.7 40 64 40 64-17.9 64-40-28.7-40-64-40zm-27.8 55.4l4.2-21.8h8.5c5.3 0 9 1 10.9 2.9 2 1.9 2.5 4.8 1.5 8.7-1.1 5.3-3.9 9.1-8.5 11.2-3.4 1.6-8.2 2.3-14.3 2.3l-2.3-3.3zm25.5-3.3l5.5-28.7h9.6l-1.9 9.8c3.2-6.9 8.7-10.4 16.5-10.4 3.7 0 6.6.9 8.7 2.7 2.1 1.8 2.7 4.5 1.9 8.1l-3.5 18.5H89l3.2-16.7c.6-3-.2-4.9-2.3-5.6-1.5-.5-3.4-.4-5.6.4-2.6.9-4.8 2.5-6.6 4.7l-3.3 17.2h-9.7zm40.5 0l4.2-21.8h8.5c5.3 0 9 1 10.9 2.9 2 1.9 2.5 4.8 1.5 8.7-1.1 5.3-3.9 9.1-8.5 11.2-3.4 1.6-8.2 2.3-14.3 2.3l-2.3-3.3z" />
        </svg>
      );
    case 'ruby':
      return (
        <svg viewBox="0 0 128 128" className="w-5 h-5 transition-all" style={{ opacity, filter }}>
          <path fill="#CC342D" d="M125.7 87.7L88.9 124.5c-2.3 2.3-6.1 2.3-8.5 0L17.7 61.8c-2.3-2.3-2.3-6.1 0-8.5L54.5 16.5c2.3-2.3 6.1-2.3 8.5 0l62.7 62.7c2.4 2.3 2.4 6.2 0 8.5z" />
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
      <div className="flex flex-col items-center gap-1 w-full overflow-y-auto no-scrollbar flex-1">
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
