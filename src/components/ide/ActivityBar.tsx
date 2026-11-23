import React from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions } from './store/ideStore';
import { IDE_TEMPLATES } from './templates';
import {
  FileCode2,
  Globe,
  Braces,
  Hash,
  Gem,
  Hexagon,
  Code2,
  CircleDot,
  Layers,
  FolderTree,
  Eye,
  Terminal,
  Settings,
} from 'lucide-react';
import type { SupportedLanguage } from './types';

function getLangIcon(lang: SupportedLanguage, isActive: boolean) {
  const cls = `w-5 h-5 ${isActive ? 'text-[#F2481B]' : 'text-[#71717A] group-hover:text-[#FFFFFF]'} transition-colors`;
  switch (lang) {
    case 'html':
      return <Globe className={cls} strokeWidth={1.5} />;
    case 'python':
      return <Braces className={cls} strokeWidth={1.5} />;
    case 'typescript':
      return <Code2 className={cls} strokeWidth={1.5} />;
    case 'dart':
      return <Hexagon className={cls} strokeWidth={1.5} />;
    case 'rust':
      return <Gem className={cls} strokeWidth={1.5} />;
    case 'go':
      return <CircleDot className={cls} strokeWidth={1.5} />;
    default:
      return <FileCode2 className={cls} strokeWidth={1.5} />;
  }
}

export const ActivityBar: React.FC = () => {
  const snap = useSnapshot(ideStore);

  return (
    <div className="w-12 bg-[#060606] border-r border-white/10 flex flex-col items-center py-2 gap-1 shrink-0">
      {/* Language/Template Selector Icons */}
      <div className="flex flex-col items-center gap-0.5 w-full">
        {IDE_TEMPLATES.map((tpl) => {
          const isActive = snap.currentTemplateId === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => ideActions.loadTemplate(tpl.id as any)}
              title={`${tpl.name} (${tpl.mainLanguage.toUpperCase()})`}
              className={`group relative w-10 h-10 flex items-center justify-center transition-all ${
                isActive
                  ? 'text-[#F2481B] border-l-2 border-l-[#F2481B] bg-white/5'
                  : 'text-[#71717A] hover:text-[#FFFFFF] border-l-2 border-l-transparent'
              }`}
            >
              {getLangIcon(tpl.mainLanguage, isActive)}
              {/* Tooltip */}
              <span className="absolute left-full ml-2 px-2 py-1 bg-[#1C1C1C] border border-white/10 text-[10px] text-[#FFFFFF] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50" style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
                {tpl.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bottom: Panel toggle icons */}
      <div className="flex flex-col items-center gap-0.5 w-full border-t border-white/5 pt-2">
        <button
          type="button"
          onClick={() => ideActions.togglePanel('explorer')}
          title={snap.layout.explorerVisible ? 'Hide Explorer (Ctrl+B)' : 'Show Explorer'}
          className={`group w-10 h-10 flex items-center justify-center transition-colors ${
            snap.layout.explorerVisible ? 'text-[#F2481B]' : 'text-[#71717A] hover:text-[#FFFFFF]'
          }`}
        >
          <FolderTree className="w-4.5 h-4.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('preview')}
          title={snap.layout.previewVisible ? 'Hide Preview' : 'Show Preview'}
          className={`group w-10 h-10 flex items-center justify-center transition-colors ${
            snap.layout.previewVisible ? 'text-[#F2481B]' : 'text-[#71717A] hover:text-[#FFFFFF]'
          }`}
        >
          <Eye className="w-4.5 h-4.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => ideActions.togglePanel('terminal')}
          title={snap.layout.terminalVisible ? 'Hide Terminal (Ctrl+J)' : 'Show Terminal'}
          className={`group w-10 h-10 flex items-center justify-center transition-colors ${
            snap.layout.terminalVisible ? 'text-[#F2481B]' : 'text-[#71717A] hover:text-[#FFFFFF]'
          }`}
        >
          <Terminal className="w-4.5 h-4.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
