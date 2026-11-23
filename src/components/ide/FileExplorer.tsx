import React, { useState } from 'react';
import { useSnapshot } from 'valtio';
import { File, Folder, FolderOpen, Plus, Trash2, Edit2, ChevronRight, ChevronDown, FileCode2 } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';
import type { ProjectFile } from './types';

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
    switch (ext) {
      case 'html':
        return <span className="text-[#E06C75] text-xs font-mono font-bold mr-1.5">&lt;/&gt;</span>;
      case 'css':
        return <span className="text-[#61AFEF] text-xs font-mono font-bold mr-1.5">#</span>;
      case 'js':
      case 'ts':
        return <span className="text-[#E5C07B] text-xs font-mono font-bold mr-1.5">JS</span>;
      case 'py':
        return <span className="text-[#61AFEF] text-xs font-mono font-bold mr-1.5">PY</span>;
      case 'dart':
        return <span className="text-[#00B4AB] text-xs font-mono font-bold mr-1.5">DT</span>;
      case 'rs':
        return <span className="text-[#D19A66] text-xs font-mono font-bold mr-1.5">RS</span>;
      case 'go':
        return <span className="text-[#00ADD8] text-xs font-mono font-bold mr-1.5">GO</span>;
      case 'json':
        return <span className="text-[#98C379] text-xs font-mono font-bold mr-1.5">{}</span>;
      default:
        return <FileCode2 className="w-3.5 h-3.5 text-[#A1A1AA] mr-1.5" strokeWidth={1.75} />;
    }
  };

  return (
    <aside
      className="h-full flex flex-col select-none border-r border-white/10 bg-[#080808] text-[#FFFFFF]"
      style={{ width: `${snap.layout.explorerWidth}px` }}
    >
      {/* Explorer Header */}
      <div className="h-9 px-3 flex items-center justify-between border-b border-white/10 bg-[#0A0A0A] shrink-0">
        <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-[#A1A1AA]">
          Files
        </span>

        {/* Action icons — NO background containers */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsCreatingFile(true)}
            title="New File"
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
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
            className="w-full bg-[#080808] border border-[#F2481B] text-xs font-mono text-[#FFFFFF] px-2 py-1 outline-none"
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
                  className="w-full bg-[#080808] border border-[#F2481B] text-xs font-mono text-[#FFFFFF] px-1.5 py-0.5 outline-none"
                />
              </form>
            );
          }

          return (
            <div
              key={file.id}
              onClick={() => ideActions.setActiveFile(file.id)}
              className={`group flex items-center justify-between px-3 py-1.5 cursor-pointer text-xs font-mono transition-colors ${
                isActive
                  ? 'bg-[#171717] text-[#FFFFFF] font-bold border-l-2 border-[#F2481B]'
                  : 'text-[#A1A1AA] hover:bg-[#111111] hover:text-[#FFFFFF]'
              }`}
            >
              <div className="flex items-center min-w-0">
                {getFileIcon(file.name)}
                <span className="truncate">{file.name}</span>
              </div>

              {/* Action buttons on hover — purely outline without backgrounds */}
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
