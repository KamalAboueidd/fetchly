import React from 'react';
import { useSnapshot } from 'valtio';
import { GitBranch, CheckCircle2, AlertCircle, Sparkles, BookOpen, ExternalLink, Code2 } from 'lucide-react';
import { ideStore } from './store/ideStore';

interface IdeFooterProps {
  onOpenApiLibrary: () => void;
}

export const IdeFooter: React.FC<IdeFooterProps> = ({ onOpenApiLibrary }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  const activeFile = snap.files.find((f) => f.id === snap.activeFileId) || snap.files[0];
  const langName = activeFile?.language
    ? activeFile.language.charAt(0).toUpperCase() + activeFile.language.slice(1)
    : 'JavaScript';

  const isError = snap.runtimeStatus === 'error';
  const isRunning = snap.runtimeStatus === 'running';

  const bg = isDark ? '#060606' : '#F4F4F5';
  const border = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const textMuted = isDark ? '#71717A' : '#71717A';
  const textPrimary = isDark ? '#D4D4D8' : '#18181B';
  const hoverBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

  return (
    <footer
      className="h-[24px] px-3 flex items-center justify-between text-[11px] font-mono shrink-0 select-none z-20 border-t"
      style={{
        background: bg,
        borderColor: border,
        color: textMuted,
        fontFamily: "'Inter Tight', system-ui, sans-serif",
      }}
    >
      {/* Left side: Git branch, API Explorer, Reference */}
      <div className="flex items-center gap-3">
        {/* Branch */}
        <div className="flex items-center gap-1.5" style={{ color: textPrimary }}>
          <GitBranch className="w-3 h-3 text-[#F2481B]" />
          <span className="font-semibold text-[10px]">main</span>
        </div>

        <div className="h-2.5 w-px" style={{ background: border }} />

        {/* Status */}
        <div className="flex items-center gap-1">
          {isRunning ? (
            <span className="flex items-center gap-1 text-[#F2481B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F2481B] animate-ping" />
              <span className="text-[10px]">Running...</span>
            </span>
          ) : isError ? (
            <span className="flex items-center gap-1 text-[#EF4444]">
              <AlertCircle className="w-3 h-3" />
              <span className="text-[10px]">1 Error</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[#22C55E]">
              <CheckCircle2 className="w-3 h-3" />
              <span className="text-[10px]">Ready</span>
            </span>
          )}
        </div>

        <div className="h-2.5 w-px" style={{ background: border }} />

        {/* Fetchly APIs Library Button */}
        <button
          type="button"
          onClick={onOpenApiLibrary}
          title="Browse 230+ Free Public APIs and insert ready fetch code"
          className="flex items-center gap-1 px-1.5 py-0.5 rounded transition-all hover:text-[#F2481B] cursor-pointer"
          style={{ color: textPrimary }}
          onMouseEnter={(e) => (e.currentTarget.style.background = hoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <Sparkles className="w-3 h-3 text-[#F2481B]" />
          <span className="text-[10px] font-semibold">Fetchly APIs</span>
        </button>

        {/* IDE Reference Docs Link */}
        <a
          href="/ide/docs"
          target="_blank"
          rel="noopener noreferrer"
          title="Open Fetchly IDE Developer Reference Manual"
          className="flex items-center gap-1 px-1.5 py-0.5 rounded transition-all hover:text-[#F2481B] cursor-pointer"
          style={{ color: textMuted }}
          onMouseEnter={(e) => (e.currentTarget.style.background = hoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <BookOpen className="w-3 h-3" />
          <span className="text-[10px]">IDE Reference</span>
        </a>
      </div>

      {/* Right side: Language, UTF-8, Powered by kamalaboueidd.site */}
      <div className="flex items-center gap-3 text-[10px]">
        {/* Active Language */}
        <div className="hidden sm:flex items-center gap-1">
          <Code2 className="w-3 h-3" style={{ color: textMuted }} />
          <span>{langName}</span>
        </div>

        <div className="hidden sm:block h-2.5 w-px" style={{ background: border }} />

        {/* Tab Size */}
        <span className="hidden md:inline">Spaces: {snap.settings.tabSize}</span>

        {/* Encoding */}
        <span className="hidden md:inline">UTF-8</span>

        <div className="h-2.5 w-px" style={{ background: border }} />

        {/* Powered by Kamal Abou Eid */}
        <a
          href="https://kamalaboueidd.site"
          target="_blank"
          rel="noopener noreferrer"
          title="Created & Engineered by Kamal Abou Eid"
          className="flex items-center gap-1 px-1.5 py-0.5 rounded transition-all group cursor-pointer"
          style={{ color: textMuted }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = hoverBg;
            e.currentTarget.style.color = '#F2481B';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = textMuted;
          }}
        >
          <span>Powered by</span>
          <span className="font-semibold text-white group-hover:text-[#F2481B] transition-colors" style={{ color: textPrimary }}>
            kamalaboueidd.site
          </span>
          <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
        </a>
      </div>
    </footer>
  );
};
