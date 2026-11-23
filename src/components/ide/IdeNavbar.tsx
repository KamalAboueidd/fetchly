import React from 'react';
import { useSnapshot } from 'valtio';
import { Play, Settings, Command, Sun, Moon, Share2, BookOpen } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface IdeNavbarProps {
  onOpenSettings: () => void;
  onOpenCommands: () => void;
  onOpenShare: () => void;
  onRun: () => void;
}

export const IdeNavbar: React.FC<IdeNavbarProps> = ({
  onOpenSettings,
  onOpenCommands,
  onOpenShare,
  onRun,
}) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  return (
    <header
      className="h-[40px] px-3 flex items-center justify-between flex-shrink-0 select-none z-20"
      style={{
        background: isDark ? '#060606' : '#F5F5F5',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
        color: isDark ? '#FFFFFF' : '#1A1A1A',
        fontFamily: "'Inter Tight', system-ui, sans-serif",
      }}
    >
      {/* Left: Brand (No back arrow) */}
      <div className="flex items-center gap-2">
        <div
          className="inline-flex items-center gap-1.5 py-1 text-xs font-bold select-none"
          style={{ color: isDark ? '#FFFFFF' : '#1A1A1A' }}
        >
          <img src="/favicon.svg" alt="Fetchly" className="w-4 h-4 object-contain" />
          <span className="tracking-tight font-bold">Fetchly</span>
        </div>

        <span style={{ color: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)' }} className="font-bold">/</span>
        <span className="text-xs font-bold text-[#F2481B]">IDE</span>
      </div>

      {/* Center: Command Palette - Sleek borderless search pill */}
      <div className="hidden md:flex items-center">
        <button
          type="button"
          onClick={onOpenCommands}
          className="flex items-center gap-2 px-3 py-1 text-xs transition-colors"
          style={{
            background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
            color: isDark ? '#71717A' : '#888888',
          }}
        >
          <Command className="w-3 h-3 text-[#F2481B]" />
          <span className="text-[11px]">Quick actions & files...</span>
          <span className="text-[10px] opacity-60 ml-2 font-mono">Ctrl+P</span>
        </button>
      </div>

      {/* Right: Actions - Pure borderless outline icons */}
      <div className="flex items-center gap-1">
        {/* Run Button */}
        <button
          type="button"
          onClick={onRun}
          title="Run Code (Ctrl+Enter)"
          className="flex items-center gap-1.5 bg-[#F2481B] hover:bg-[#d83a12] text-[#FFFFFF] px-3 py-1 text-xs font-bold tracking-tight transition-all active:scale-95"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Run</span>
        </button>

        <div className="h-3 w-px mx-1 hidden sm:block" style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }} />

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={ideActions.toggleTheme}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-1.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
          style={{ color: isDark ? '#A1A1AA' : '#6B6B6B' }}
        >
          {isDark ? <Sun className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />}
        </button>

        {/* IDE Documentation Link */}
        <a
          href="/ide/docs"
          target="_blank"
          rel="noopener noreferrer"
          title="IDE Documentation & Manual"
          aria-label="IDE Documentation & Manual"
          className="p-1.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer inline-flex items-center justify-center no-underline"
          style={{ color: isDark ? '#A1A1AA' : '#6B6B6B' }}
        >
          <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} />
        </a>

        {/* Share Button (Replaces Export & Shortcuts) */}
        <button
          type="button"
          onClick={onOpenShare}
          title="Share Project"
          aria-label="Share Project"
          className="p-1.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
          style={{ color: isDark ? '#A1A1AA' : '#6B6B6B' }}
        >
          <Share2 className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
          className="p-1.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
          style={{ color: isDark ? '#A1A1AA' : '#6B6B6B' }}
        >
          <Settings className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
};
