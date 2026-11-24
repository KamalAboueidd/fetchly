import React from 'react';
import { useSnapshot } from 'valtio';
import { CheckCircle2, AlertCircle, BookOpen, ExternalLink, Code2 } from 'lucide-react';
import { ideStore } from './store/ideStore';

interface IdeFooterProps {
  onOpenApiLibrary?: () => void;
}

const LANGUAGE_DISPLAY_NAMES: Record<string, string> = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  rust: 'Rust',
  go: 'Go',
  cpp: 'C++',
  c: 'C',
  csharp: 'C#',
  java: 'Java',
  php: 'PHP',
  ruby: 'Ruby',
  dart: 'Dart',
  html: 'HTML',
  css: 'CSS',
  json: 'JSON',
  plaintext: 'Plain Text',
};

const SYNTAX_CHECK_ONLY_LANGUAGES = ['go', 'java', 'csharp', 'php', 'ruby', 'dart'];

export const IdeFooter: React.FC<IdeFooterProps> = ({ onOpenApiLibrary }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  const activeFile = snap.files.find((f) => f.id === snap.activeFileId) || snap.files[0];
  const langKey = activeFile?.language || 'javascript';
  const langName = LANGUAGE_DISPLAY_NAMES[langKey] || (langKey.charAt(0).toUpperCase() + langKey.slice(1));
  const isSyntaxCheckOnly = SYNTAX_CHECK_ONLY_LANGUAGES.includes(langKey);

  const status = snap.runtimeStatus;
  const isRunning = status === 'running';
  const isInitializing = status === 'initializing';
  const isError = status === 'error';
  const isSuccess = status === 'success';

  const bg = isDark ? '#060606' : '#F4F4F5';
  const border = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const textMuted = isDark ? '#71717A' : '#71717A';
  const textPrimary = isDark ? '#D4D4D8' : '#18181B';

  return (
    <footer
      className="h-[24px] px-3 flex items-center justify-between text-[11px] font-mono shrink-0 select-none z-20 border-t whitespace-nowrap overflow-hidden"
      style={{
        background: bg,
        borderColor: border,
        color: textMuted,
        fontFamily: "'Inter Tight', system-ui, sans-serif",
      }}
    >
      {/* Left side: Project Name, Status Indicator, API Library, Docs */}
      <div className="flex items-center gap-2.5 overflow-hidden">
        {/* Project Name (shown on sm: and up) */}
        {snap.projectName && (
          <div className="hidden sm:flex items-center gap-1.5 shrink-0" style={{ color: textPrimary }}>
            <span className="font-semibold text-[10px] truncate max-w-[120px]">{snap.projectName}</span>
            <div className="h-2.5 w-px ml-1.5" style={{ background: border }} />
          </div>
        )}

        {/* Real Store Status Machine */}
        <div className="flex items-center gap-1 shrink-0">
          {isRunning ? (
            <span className="flex items-center gap-1 text-[#F2481B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F2481B] animate-ping" />
              <span className="text-[10px]">Running...</span>
            </span>
          ) : isInitializing ? (
            <span className="flex items-center gap-1 text-amber-400">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[10px]">Initializing...</span>
            </span>
          ) : isError ? (
            <span className="flex items-center gap-1 text-[#EF4444]">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span className="text-[10px] truncate max-w-[140px]">{snap.runtimeMessage || 'Error'}</span>
            </span>
          ) : isSuccess ? (
            <span className="flex items-center gap-1 text-[#22C55E]">
              <CheckCircle2 className="w-3 h-3 shrink-0" />
              <span className="text-[10px]">{isSyntaxCheckOnly ? 'Syntax OK' : 'Success'}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-zinc-500">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
              <span className="text-[10px]">Ready</span>
            </span>
          )}
        </div>

        {/* Fetchly APIs Explorer Link (desktop only >= md) */}
        <div className="hidden md:flex items-center gap-2">
          <div className="h-2.5 w-px" style={{ background: border }} />
          <a
            href="/explorer"
            target="_blank"
            rel="noopener noreferrer"
            title="Browse 230+ Free Public APIs in Explorer"
            aria-label="Browse 230+ Free Public APIs in Explorer"
            className="flex items-center gap-1.5 px-1 py-0.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer no-underline"
            style={{ color: textPrimary }}
          >
            <img src="/favicon.svg" alt="Fetchly" className="w-3.5 h-3.5 object-contain shrink-0" />
            <span className="text-[10px] font-semibold">230+ APIs</span>
          </a>
        </div>

        {/* IDE Reference Docs Link (desktop only >= md) */}
        <div className="hidden md:flex items-center gap-2">
          <div className="h-2.5 w-px" style={{ background: border }} />
          <a
            href="/ide/docs"
            target="_blank"
            rel="noopener noreferrer"
            title="Open Fetchly IDE Developer Reference Manual"
            aria-label="Open Fetchly IDE Developer Reference Manual"
            className="flex items-center gap-1 px-1 py-0.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
            style={{ color: textMuted }}
          >
            <BookOpen className="w-3 h-3" />
            <span className="text-[10px]">Reference</span>
          </a>
        </div>
      </div>

      {/* Right side: Language Name, Syntax Check Tag, UTF-8, Powered by */}
      <div className="flex items-center gap-2.5 text-[10px] shrink-0">
        {/* Active Language with exact capitalization and syntax-check tag */}
        <div className="flex items-center gap-1">
          <Code2 className="w-3 h-3" style={{ color: textMuted }} />
          <span>{langName}</span>
          {isSyntaxCheckOnly && (
            <span className="hidden sm:inline text-[9px] px-1 py-0.2 rounded bg-zinc-500/10 text-zinc-400 border border-zinc-500/20 font-mono">
              Syntax check only
            </span>
          )}
        </div>

        {/* Tab Size & Encoding (desktop only >= lg) */}
        <span className="hidden lg:inline">&bull; Spaces: {snap.settings.tabSize}</span>
        <span className="hidden lg:inline">&bull; UTF-8</span>

        {/* Powered by Kamal Abou Eid (mobile only < sm, hidden on desktop/tablet) */}
        <div className="flex sm:hidden items-center gap-1">
          <div className="h-2.5 w-px mr-1" style={{ background: border }} />
          <a
            href="https://kamalaboueidd.site"
            target="_blank"
            rel="noopener noreferrer"
            title="Created & Engineered by Kamal Abou Eid"
            aria-label="Created & Engineered by Kamal Abou Eid"
            className="flex items-center gap-1 px-1 py-0.5 bg-transparent hover:bg-transparent transition-colors group cursor-pointer"
            style={{ color: textMuted }}
          >
            <span className="transition-colors group-hover:text-[#F2481B]">Powered by</span>
            <span
              className="font-semibold transition-colors group-hover:text-[#F2481B]"
              style={{ color: textPrimary }}
            >
              kamalaboueidd.site
            </span>
            <ExternalLink className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100 group-hover:text-[#F2481B]" />
          </a>
        </div>
      </div>
    </footer>
  );
};
