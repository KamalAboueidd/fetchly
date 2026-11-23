import React, { useState } from 'react';
import { useSnapshot } from 'valtio';
import { Plus, Trash2, Edit2, FileCode2 } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

export const FileExplorer: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFileName.trim()) {
      ideActions.createFile(newFileName.trim());
      setNewFileName('');
      setIsCreatingFile(false);
    }
  };

  const handleRenameSubmit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (renameValue.trim()) {
      ideActions.renameFile(id, renameValue.trim());
      setEditingFileId(null);
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const base = 'text-[10px] font-bold mr-1.5 leading-none';
    switch (ext) {
      case 'html':
        return <span className={`${base} text-[#E06C75]`}>&lt;/&gt;</span>;
      case 'css':
        return <span className={`${base} text-[#61AFEF]`}>#</span>;
      case 'js':
      case 'mjs':
        return <span className={`${base} text-[#E5C07B]`}>JS</span>;
      case 'ts':
      case 'tsx':
        return <span className={`${base} text-[#3178C6]`}>TS</span>;
      case 'py':
        return <span className={`${base} text-[#3572A5]`}>PY</span>;
      case 'dart':
        return <span className={`${base} text-[#00B4AB]`}>DT</span>;
      case 'rs':
        return <span className={`${base} text-[#D19A66]`}>RS</span>;
      case 'go':
        return <span className={`${base} text-[#00ADD8]`}>GO</span>;
      case 'json':
        return <span className={`${base} text-[#98C379]`}>{'{}'}</span>;
      default:
        return <FileCode2 className="w-3.5 h-3.5 text-[#A1A1AA] mr-1.5" strokeWidth={1.75} />;
    }
  };

  return (
    <aside
      className="h-full flex flex-col select-none border-r border-white/10 bg-[#080808] text-[#FFFFFF]"
      style={{ width: `${snap.layout.explorerWidth}px`, fontFamily: "'Inter Tight', system-ui, sans-serif" }}
    >
      {/* Explorer Header */}
      <div className="h-9 px-3 flex items-center justify-between border-b border-white/10 bg-[#0A0A0A] shrink-0">
        <span className="text-[11px] uppercase tracking-wider font-bold text-[#A1A1AA]">
          Files
        </span>
        <button
          type="button"
          onClick={() => setIsCreatingFile(true)}
          title="New File"
          className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>

      {/* New File Inline Input */}
      {isCreatingFile && (
        <form onSubmit={handleCreateSubmit} className="p-2 border-b border-white/10 bg-[#111111]">
          <input
            autoFocus
            type="text"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            onBlur={() => setIsCreatingFile(false)}
            placeholder="filename.ext"
            className="w-full bg-[#080808] border border-[#F2481B] text-xs text-[#FFFFFF] px-2 py-1 outline-none"
            style={{ fontFamily: "'Fira Code', monospace" }}
          />
        </form>
      )}

      {/* Files List */}
      <div className="flex-1 overflow-y-auto py-1 ide-scrollbar">
        {snap.files.map((file) => {
          const isActive = snap.activeFileId === file.id;
          const isEditing = editingFileId === file.id;

          if (isEditing) {
            return (
              <form
                key={file.id}
                onSubmit={(e) => handleRenameSubmit(e, file.id)}
                className="px-2 py-1 bg-[#111111]"
              >
                <input
                  autoFocus
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={() => setEditingFileId(null)}
                  className="w-full bg-[#080808] border border-[#F2481B] text-xs text-[#FFFFFF] px-1.5 py-0.5 outline-none"
                  style={{ fontFamily: "'Fira Code', monospace" }}
                />
              </form>
            );
          }

          return (
            <div
              key={file.id}
              onClick={() => ideActions.setActiveFile(file.id)}
              className={`group flex items-center justify-between px-3 py-1.5 cursor-pointer text-xs transition-colors ${
                isActive
                  ? 'bg-[#141414] text-[#FFFFFF] font-bold border-l-2 border-[#F2481B]'
                  : 'text-[#A1A1AA] hover:bg-[#0E0E0E] hover:text-[#FFFFFF]'
              }`}
            >
              <div className="flex items-center min-w-0">
                {getFileIcon(file.name)}
                <span className="truncate">{file.name}</span>
              </div>

              <div className="hidden group-hover:flex items-center gap-1 shrink-0 ml-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingFileId(file.id);
                    setRenameValue(file.name);
                  }}
                  title="Rename"
                  className="p-0.5 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
                >
                  <Edit2 className="w-3 h-3" strokeWidth={1.75} />
                </button>

                {snap.files.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      ideActions.deleteFile(file.id);
                    }}
                    title="Delete File"
                    className="p-0.5 text-[#A1A1AA] hover:text-[#E06C75] transition-colors"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
