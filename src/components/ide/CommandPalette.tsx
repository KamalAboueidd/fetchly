import React, { useState, useEffect } from 'react';
import { useSnapshot } from 'valtio';
import { Search, FileCode2, Play, SquareTerminal, Eye, Layers, Settings, HelpCircle, X } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'commands' | 'files';
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, mode }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const [query, setQuery] = useState('');

  useEffect(() => {
    setQuery('');
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const bg = isDark ? '#080808' : '#FFFFFF';
  const headerBg = isDark ? '#0D0D0D' : '#F8F8F8';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const hoverBg = isDark ? '#161616' : '#F4F4F5';
  const kbdBg = isDark ? '#1A1A1A' : '#E4E4E7';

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
      label: 'Toggle Output Panel',
      shortcut: 'Ctrl+J',
      icon: <SquareTerminal className="w-4 h-4" style={{ color: textMuted }} />,
      action: () => {
        ideActions.togglePanel('terminal');
        onClose();
      },
    },
    {
      id: 'cmd-toggle-preview',
      label: 'Toggle Live Preview Panel',
      shortcut: 'Ctrl+\\',
      icon: <Eye className="w-4 h-4" style={{ color: textMuted }} />,
      action: () => {
        ideActions.togglePanel('preview');
        onClose();
      },
    },
    {
      id: 'cmd-toggle-explorer',
      label: 'Toggle File Explorer Sidebar',
      shortcut: 'Ctrl+B',
      icon: <Layers className="w-4 h-4" style={{ color: textMuted }} />,
      action: () => {
        ideActions.togglePanel('explorer');
        onClose();
      },
    },
    {
      id: 'cmd-clear',
      label: 'Clear Output & Console Logs',
      shortcut: 'Ctrl+L',
      icon: <SquareTerminal className="w-4 h-4" style={{ color: textMuted }} />,
      action: () => {
        ideActions.clearLogs();
        onClose();
      },
    },
    {
      id: 'cmd-api-library',
      label: 'Browse 1000+ Free Public APIs (API Explorer)',
      shortcut: '',
      icon: <img src="/favicon.svg" alt="Fetchly" className="w-4 h-4 object-contain shrink-0" />,
      action: () => {
        window.open('/explorer', '_blank');
        onClose();
      },
    },
    ...IDE_TEMPLATES.map((tpl) => ({
      id: `tpl-${tpl.id}`,
      label: `Switch Template: ${tpl.name} (${tpl.mainLanguage})`,
      shortcut: '',
      icon: <FileCode2 className="w-4 h-4 text-[#22C55E]" />,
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all"
        style={{ background: bg, border: `1px solid ${border}`, color: text }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div
          className="h-12 px-4 flex items-center gap-2.5 transition-colors"
          style={{ background: headerBg, borderBottom: `1px solid ${border}` }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: textMuted }} />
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
            className="w-full bg-transparent border-0 outline-none text-xs font-mono transition-colors"
            style={{ color: text }}
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
            style={{ color: textMuted }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-0.5 ide-scrollbar font-mono text-xs">
          {mode === 'files' ? (
            filteredFiles.length === 0 ? (
              <div className="p-3 text-center" style={{ color: textMuted }}>No matching files found.</div>
            ) : (
              filteredFiles.map((file) => (
                <div
                  key={file.id}
                  onClick={() => {
                    ideActions.setActiveFile(file.id);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors"
                  style={{ color: text }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = hoverBg)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4" style={{ color: textMuted }} />
                    <span className="font-semibold">{file.name}</span>
                  </div>
                  <span className="text-[10px] uppercase font-mono" style={{ color: textMuted }}>{file.language}</span>
                </div>
              ))
            )
          ) : filteredCommands.length === 0 ? (
            <div className="p-3 text-center" style={{ color: textMuted }}>No matching commands found.</div>
          ) : (
            filteredCommands.map((cmd) => (
              <div
                key={cmd.id}
                onClick={cmd.action}
                className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors"
                style={{ color: text }}
                onMouseEnter={(e) => (e.currentTarget.style.background = hoverBg)}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <div className="flex items-center gap-2.5">
                  {cmd.icon}
                  <span className="font-medium">{cmd.label}</span>
                </div>
                {cmd.shortcut && (
                  <span
                    className="text-[10px] px-2 py-0.5 rounded font-mono"
                    style={{ background: kbdBg, color: textMuted }}
                  >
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
