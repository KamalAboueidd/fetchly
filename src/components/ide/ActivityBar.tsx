import React from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';
import { FolderTree, Eye, SquareTerminal, Sparkles } from 'lucide-react';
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

// Official language logos - pixel-perfect, authentic brand assets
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
  // Rust logo defaults to black fill; invert to crisp white in dark theme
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
              title={tpl.name}
              className="group relative w-full h-10 flex items-center justify-center transition-all shrink-0"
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
        className="flex flex-col items-center gap-0.5 w-full pt-2 shrink-0"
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
          <SquareTerminal className="w-[18px] h-[18px]" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.toggleApiLibrary(true)}
          title="Fetchly API Library (230+ Free Public APIs)"
          className="w-10 h-10 flex items-center justify-center transition-colors hover:text-[#F2481B]"
          style={{ color: snap.isApiLibraryOpen ? '#F2481B' : (isDark ? '#71717A' : '#999999') }}
        >
          <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
