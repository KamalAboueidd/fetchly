import React, { useState, useEffect } from 'react';
import { useSnapshot } from 'valtio';
import { Search, FileCode2, Play, Terminal, Eye, Layers, Settings, HelpCircle, X } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'commands' | 'files';
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, mode }) => {
  const snap = useSnapshot(ideStore);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setQuery('');
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const commands = [
    {
      id: 'cmd-run',
      label: 'Run / Execute Project',
      shortcut: 'Ctrl+Enter',
      icon: <Play className="w-4 h-4 text-[#F2481B]" />,
      action: () => {
        ideActions.triggerRun();
        onClose();
      },
    },
    {
      id: 'cmd-toggle-term',
      label: 'Toggle Integrated Terminal',
      shortcut: 'Ctrl+J',
      icon: <Terminal className="w-4 h-4 text-[#A1A1AA]" />,
      action: () => {
        ideActions.togglePanel('terminal');
        onClose();
      },
    },
    {
      id: 'cmd-toggle-preview',
      label: 'Toggle Live Preview Panel',
      shortcut: 'Ctrl+\\',
      icon: <Eye className="w-4 h-4 text-[#A1A1AA]" />,
      action: () => {
        ideActions.togglePanel('preview');
        onClose();
      },
    },
    {
      id: 'cmd-toggle-explorer',
      label: 'Toggle File Explorer Sidebar',
      shortcut: 'Ctrl+B',
      icon: <Layers className="w-4 h-4 text-[#A1A1AA]" />,
      action: () => {
        ideActions.togglePanel('explorer');
        onClose();
      },
    },
    {
      id: 'cmd-clear',
      label: 'Clear Terminal & Console Logs',
      shortcut: 'Ctrl+L',
      icon: <Terminal className="w-4 h-4 text-[#A1A1AA]" />,
      action: () => {
        ideActions.clearLogs();
        onClose();
      },
    },
    ...IDE_TEMPLATES.map((tpl) => ({
      id: `tpl-${tpl.id}`,
      label: `Switch Template: ${tpl.name} (${tpl.mainLanguage})`,
      shortcut: '',
      icon: <FileCode2 className="w-4 h-4 text-[#61AFEF]" />,
      action: () => {
        ideActions.loadTemplate(tpl.id);
        onClose();
      },
    })),
  ];

  const filteredCommands = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  const filteredFiles = snap.files.filter((f) =>
    f.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0E0E0E] border border-white/15 shadow-2xl flex flex-col overflow-hidden text-[#FFFFFF]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="h-11 px-3 border-b border-white/10 flex items-center gap-2.5 bg-[#141414]">
          <Search className="w-4 h-4 text-[#A1A1AA] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === 'files'
                ? 'Type a file name to open (e.g. script.js)...'
                : 'Type a command or template name...'
            }
            className="w-full bg-transparent border-0 outline-none text-xs font-mono text-[#FFFFFF] placeholder-[#71717A]"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5 ide-scrollbar font-mono text-xs">
          {mode === 'files' ? (
            filteredFiles.length === 0 ? (
              <div className="p-3 text-center text-[#71717A]">No matching files found.</div>
            ) : (
              filteredFiles.map((file) => (
                <div
                  key={file.id}
                  onClick={() => {
                    ideActions.setActiveFile(file.id);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-[#1C1C1C] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-[#A1A1AA]" />
                    <span className="font-semibold text-[#FFFFFF]">{file.name}</span>
                  </div>
                  <span className="text-[10px] text-[#71717A] uppercase">{file.language}</span>
                </div>
              ))
            )
          ) : filteredCommands.length === 0 ? (
            <div className="p-3 text-center text-[#71717A]">No matching commands found.</div>
          ) : (
            filteredCommands.map((cmd) => (
              <div
                key={cmd.id}
                onClick={cmd.action}
                className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-[#1C1C1C] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  {cmd.icon}
                  <span className="text-[#FFFFFF] font-medium">{cmd.label}</span>
                </div>
                {cmd.shortcut && (
                  <span className="text-[10px] text-[#A1A1AA] bg-[#222222] px-1.5 py-0.5 font-mono">
                    {cmd.shortcut}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
