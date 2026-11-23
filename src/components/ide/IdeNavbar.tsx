import React from 'react';
import { useSnapshot } from 'valtio';
import { Play, RotateCcw, Download, Settings, Keyboard, Command, PanelLeft, Eye, Terminal, ArrowLeft } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';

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
    // Generate clean JSON or text bundle export of all files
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
    <header className="h-[44px] px-3 sm:px-4 flex items-center justify-between border-b border-white/10 bg-[#060606] flex-shrink-0 select-none z-20 text-[#FFFFFF]">
      {/* Left: Brand Identity + Project Template Selector */}
      <div className="flex items-center gap-3">
        <a
          href="/"
          className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-[#FFFFFF] hover:text-[#F2481B] transition-colors"
          title="Return to Fetchly Directory"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <img src="/favicon.svg" alt="Fetchly" className="w-4 h-4 object-contain" />
          <span className="tracking-tight font-sans font-bold">Fetchly</span>
        </a>

        <span className="text-white/20 font-bold">/</span>
        <span className="text-xs font-mono font-bold text-[#F2481B]">IDE</span>

        <div className="h-3.5 w-px bg-white/10 mx-1 hidden sm:block" />

        {/* Template Selector dropdown */}
        <div className="relative hidden md:block">
          <select
            value={snap.currentTemplateId}
            onChange={(e) => ideActions.loadTemplate(e.target.value as any)}
            className="bg-[#0C0C0C] border border-white/15 text-xs font-mono text-[#FFFFFF] px-2.5 py-1 appearance-none pr-6 outline-none cursor-pointer hover:border-white/30 transition-colors"
            aria-label="Select Project Environment"
          >
            {IDE_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name} ({tpl.mainLanguage})
              </option>
            ))}
          </select>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[10px] text-[#A1A1AA]">
            ▾
          </span>
        </div>

        {/* Save / Sync Status */}
        <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-mono text-[#22C55E]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
          <span>Synced</span>
        </div>
      </div>

      {/* Center: Command Palette Trigger Button */}
      <div className="hidden md:flex items-center">
        <button
          type="button"
          onClick={onOpenCommands}
          className="flex items-center gap-2 px-3 py-1 bg-[#111111] border border-white/10 text-xs font-mono text-[#A1A1AA] hover:text-[#FFFFFF] hover:border-white/20 transition-all"
        >
          <Command className="w-3 h-3 text-[#F2481B]" />
          <span>Quick actions & files...</span>
          <kbd className="text-[10px] bg-[#1C1C1C] px-1 py-0.2 border border-white/10 ml-2">
            Ctrl+P
          </kbd>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Run Button with Fetchly Orange Accent */}
        <button
          type="button"
          onClick={onRun}
          title="Run Code (Ctrl+Enter)"
          className="flex items-center gap-1.5 bg-[#F2481B] hover:bg-[#d83a12] text-[#FFFFFF] px-3.5 py-1 text-xs font-mono font-bold tracking-tight transition-all active:scale-95"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Run</span>
        </button>

        <div className="h-3.5 w-px bg-white/10 mx-0.5 hidden sm:block" />

        {/* Panel Visibility Toggles — Clean outline icons */}
        <button
          type="button"
          onClick={() => ideActions.togglePanel('explorer')}
          title={snap.layout.explorerVisible ? 'Hide Files Sidebar (Ctrl+B)' : 'Show Files Sidebar'}
          className={`p-1.5 transition-colors ${
            snap.layout.explorerVisible ? 'text-[#F2481B]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
          }`}
        >
          <PanelLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('preview')}
          title={snap.layout.previewVisible ? 'Hide Preview Panel' : 'Show Preview Panel'}
          className={`p-1.5 transition-colors ${
            snap.layout.previewVisible ? 'text-[#F2481B]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('terminal')}
          title={snap.layout.terminalVisible ? 'Hide Terminal (Ctrl+J)' : 'Show Terminal'}
          className={`p-1.5 transition-colors ${
            snap.layout.terminalVisible ? 'text-[#F2481B]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <div className="h-3.5 w-px bg-white/10 mx-0.5 hidden sm:block" />

        {/* Export Project */}
        <button
          type="button"
          onClick={handleExportZip}
          title="Export Project Files"
          className="p-1.5 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        {/* Shortcuts Modal */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts Cheatsheet"
          className="p-1.5 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
        >
          <Keyboard className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        {/* Settings Modal */}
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
