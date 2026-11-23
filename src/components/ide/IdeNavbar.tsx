import React from 'react';
import { useSnapshot } from 'valtio';
import { Play, Download, Settings, Keyboard, Command, ArrowLeft } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface IdeNavbarProps {
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onOpenCommands: () => void;
  onRun: () => void;
}

export const IdeNavbar: React.FC<IdeNavbarProps> = ({
  onOpenSettings,
  onOpenShortcuts,
  onOpenCommands,
  onRun,
}) => {
  const snap = useSnapshot(ideStore);

  const handleExportZip = () => {
    const bundle: Record<string, string> = {};
    snap.files.forEach((f) => {
      bundle[f.name] = f.content;
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snap.projectName.toLowerCase().replace(/\s+/g, '-')}-project.json`;
    a.click();
    ideActions.addLog('system', `Exported ${snap.files.length} project files.`);
  };

  return (
    <header
      className="h-[44px] px-3 sm:px-4 flex items-center justify-between border-b border-white/10 bg-[#060606] flex-shrink-0 select-none z-20 text-[#FFFFFF]"
      style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}
    >
      {/* Left: Brand Identity */}
      <div className="flex items-center gap-3">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-[#FFFFFF] hover:text-[#F2481B] transition-colors"
          title="Return to Fetchly Directory"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <img src="/favicon.svg" alt="Fetchly" className="w-4 h-4 object-contain" />
          <span className="tracking-tight font-bold">Fetchly</span>
        </a>

        <span className="text-white/20 font-bold">/</span>
        <span className="text-xs font-bold text-[#F2481B]">IDE</span>

        <div className="h-3.5 w-px bg-white/10 mx-1 hidden sm:block" />

        {/* Project Name */}
        <span className="hidden md:inline text-xs text-[#A1A1AA] font-medium">{snap.projectName}</span>

        {/* Save / Sync Status */}
        <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-[#22C55E]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
          <span>Synced</span>
        </div>
      </div>

      {/* Center: Command Palette Trigger Button */}
      <div className="hidden md:flex items-center">
        <button
          type="button"
          onClick={onOpenCommands}
          className="flex items-center gap-2 px-3 py-1 bg-[#111111] border border-white/10 text-xs text-[#A1A1AA] hover:text-[#FFFFFF] hover:border-white/20 transition-all"
        >
          <Command className="w-3 h-3 text-[#F2481B]" />
          <span>Quick actions & files...</span>
          <kbd className="text-[10px] bg-[#1C1C1C] px-1 py-0.5 border border-white/10 ml-2">
            Ctrl+P
          </kbd>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Run Button */}
        <button
          type="button"
          onClick={onRun}
          title="Run Code (Ctrl+Enter)"
          className="flex items-center gap-1.5 bg-[#F2481B] hover:bg-[#d83a12] text-[#FFFFFF] px-3.5 py-1 text-xs font-bold tracking-tight transition-all active:scale-95"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Run</span>
        </button>

        <div className="h-3.5 w-px bg-white/10 mx-0.5 hidden sm:block" />

        {/* Export */}
        <button
          type="button"
          onClick={handleExportZip}
          title="Export Project Files"
          className="p-1.5 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        {/* Shortcuts */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts"
          className="p-1.5 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
        >
          <Keyboard className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Editor Settings"
          className="p-1.5 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
        >
          <Settings className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
};
