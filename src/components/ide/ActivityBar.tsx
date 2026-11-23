import React from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';
import { FolderTree, Eye, SquareTerminal, HelpCircle } from 'lucide-react';
import type { SupportedLanguage } from './types';

const OFFICIAL_LOGOS: Record<string, string> = {
  javascript: '/icons/languages/javascript.svg',
  html: '/icons/languages/html.svg',
  css: '/icons/languages/css.svg',
  python: '/icons/languages/python.svg',
  typescript: '/icons/languages/typescript.svg',
  dart: '/icons/languages/dart.svg',
  rust: '/icons/languages/rust.svg',
  go: '/icons/languages/go.svg',
  cpp: '/icons/languages/cpp.svg',
  c: '/icons/languages/c.svg',
  java: '/icons/languages/java.svg',
  csharp: '/icons/languages/csharp.svg',
  php: '/icons/languages/php.svg',
  ruby: '/icons/languages/ruby.svg',
  json: '/icons/languages/json.svg',
};

// Official language logos
function LanguageLogo({ lang, isActive, isDark }: { lang: SupportedLanguage; isActive: boolean; isDark: boolean }) {
  const iconSrc = OFFICIAL_LOGOS[lang];
  if (!iconSrc) {
    return (
      <span className="text-xs font-mono font-bold" style={{ color: isActive ? '#F2481B' : '#71717A' }}>
        {lang.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  const opacity = isActive ? 1 : isDark ? 0.75 : 0.8;
  const filter = lang === 'rust' && isDark ? 'brightness(0) invert(1)' : 'none';

  return (
    <img
      src={iconSrc}
      alt={lang}
      className="w-5 h-5 object-contain select-none transition-all"
      style={{ opacity, filter }}
      draggable={false}
    />
  );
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
              aria-label={tpl.name}
              className="group relative w-full h-10 flex items-center justify-center transition-all shrink-0 cursor-pointer"
              style={{
                borderLeft: isActive ? '2px solid #F2481B' : '2px solid transparent',
                background: isActive ? (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)') : 'transparent',
              }}
            >
              <LanguageLogo lang={tpl.mainLanguage} isActive={isActive} isDark={isDark} />

              {/* Tooltip: opacity only, no movement */}
              <span
                className="absolute left-full ml-2 px-2 py-1 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100 pointer-events-none transition-opacity duration-150 z-50 rounded shadow-lg"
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
        className="flex flex-col items-center gap-0.5 w-full pt-2 shrink-0"
        style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}
      >
        <button
          type="button"
          onClick={() => ideActions.togglePanel('explorer')}
          aria-label="Toggle Explorer (Ctrl+B)"
          className="group relative w-10 h-10 flex items-center justify-center transition-colors cursor-pointer"
          style={{ color: snap.layout.explorerVisible ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <FolderTree className="w-[18px] h-[18px]" strokeWidth={1.5} />
          <span
            className="absolute left-full ml-2 px-2 py-1 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100 pointer-events-none transition-opacity duration-150 z-50 rounded shadow-lg"
            style={{
              background: isDark ? '#1C1C1C' : '#333333',
              color: '#FFFFFF',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)'}`,
              fontFamily: "'Inter Tight', system-ui, sans-serif",
            }}
          >
            Toggle Explorer (Ctrl+B)
          </span>
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('preview')}
          aria-label="Toggle Preview"
          className="group relative w-10 h-10 flex items-center justify-center transition-colors cursor-pointer"
          style={{ color: snap.layout.previewVisible ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <Eye className="w-[18px] h-[18px]" strokeWidth={1.5} />
          <span
            className="absolute left-full ml-2 px-2 py-1 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100 pointer-events-none transition-opacity duration-150 z-50 rounded shadow-lg"
            style={{
              background: isDark ? '#1C1C1C' : '#333333',
              color: '#FFFFFF',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)'}`,
              fontFamily: "'Inter Tight', system-ui, sans-serif",
            }}
          >
            Toggle Preview
          </span>
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('terminal')}
          aria-label="Toggle Output (Ctrl+J)"
          className="group relative w-10 h-10 flex items-center justify-center transition-colors cursor-pointer"
          style={{ color: snap.layout.terminalVisible ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <SquareTerminal className="w-[18px] h-[18px]" strokeWidth={1.5} />
          <span
            className="absolute left-full ml-2 px-2 py-1 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100 pointer-events-none transition-opacity duration-150 z-50 rounded shadow-lg"
            style={{
              background: isDark ? '#1C1C1C' : '#333333',
              color: '#FFFFFF',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)'}`,
              fontFamily: "'Inter Tight', system-ui, sans-serif",
            }}
          >
            Toggle Output (Ctrl+J)
          </span>
        </button>

        {/* Help & Documentation Modal trigger */}
        <button
          type="button"
          onClick={() => ideActions.toggleHelp()}
          aria-label="Help & Documentation"
          className="group relative w-10 h-10 flex items-center justify-center transition-colors cursor-pointer"
          style={{ color: snap.isHelpModalOpen ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <HelpCircle className="w-[18px] h-[18px]" strokeWidth={1.5} />
          <span
            className="absolute left-full ml-2 px-2 py-1 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 group-focus:opacity-100 pointer-events-none transition-opacity duration-150 z-50 rounded shadow-lg"
            style={{
              background: isDark ? '#1C1C1C' : '#333333',
              color: '#FFFFFF',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)'}`,
              fontFamily: "'Inter Tight', system-ui, sans-serif",
            }}
          >
            Help & Documentation
          </span>
        </button>
      </div>
    </div>
  );
};
