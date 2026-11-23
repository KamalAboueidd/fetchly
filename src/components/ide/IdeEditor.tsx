import React, { useState, useRef } from 'react';
import { Copy, Check } from 'lucide-react';
import { highlightCode } from './syntaxHighlighter';

export type EditorTab = 'html' | 'css' | 'js' | 'dart';

interface IdeEditorProps {
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  html: string;
  css: string;
  js: string;
  dart: string;
  onChangeCode: (tab: EditorTab, value: string) => void;
  theme: 'dark' | 'light';
  mode: 'web' | 'js' | 'dart';
}

export const IdeEditor: React.FC<IdeEditorProps> = ({
  activeTab,
  onTabChange,
  html,
  css,
  js,
  dart,
  onChangeCode,
  mode,
}) => {
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const currentCode =
    activeTab === 'html' ? html : activeTab === 'css' ? css : activeTab === 'js' ? js : dart;

  const currentLang = activeTab;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleScroll = () => {
    if (textareaRef.current && preRef.current && gutterRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const val = target.value;
      const updated = val.substring(0, start) + '  ' + val.substring(end);
      onChangeCode(activeTab, updated);
      requestAnimationFrame(() => {
        if (target) {
          target.selectionStart = target.selectionEnd = start + 2;
        }
      });
    }
  };

  const highlightedHtml = highlightCode(currentCode, currentLang);
  const lines = currentCode.split('\n');

  // Tabs based on mode — Zero radius, exact Explorer styling
  const availableTabs: { id: EditorTab; label: string }[] =
    mode === 'js'
      ? [{ id: 'js', label: 'index.js' }]
      : mode === 'dart'
      ? [{ id: 'dart', label: 'main.dart' }]
      : [
          { id: 'html', label: 'index.html' },
          { id: 'css', label: 'style.css' },
          { id: 'js', label: 'script.js' },
          { id: 'dart', label: 'main.dart' },
        ];

  return (
    <div className="h-full flex flex-col overflow-hidden select-none border-b lg:border-b-0 lg:border-r border-[var(--ide-border)] bg-[var(--ide-bg)]">
      {/* File Tabs Bar matching ExplorerTabs exactly: h-9, items-stretch, rounded-none, border-r, border-b-2 */}
      <div className="h-9 border-b border-[var(--ide-border)] bg-[var(--ide-panel)] flex items-stretch justify-between shrink-0">
        <div className="flex items-stretch overflow-x-auto no-scrollbar">
          {availableTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`group relative flex items-center px-4 h-full border-r border-[var(--ide-border)] transition-colors duration-150 text-xs tracking-tight rounded-none ${
                  isActive
                    ? 'bg-[var(--ide-bg)] text-[var(--ide-accent)] border-b-2 border-b-[var(--ide-accent)] font-bold'
                    : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-accent)] bg-transparent font-semibold'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Actions */}
        <div className="flex items-center px-3 border-l border-[var(--ide-border)]">
          <button
            type="button"
            onClick={handleCopy}
            title="Copy current code"
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#22c55e] stroke-[2.5]" />
            ) : (
              <Copy className="w-3.5 h-3.5 stroke-[2]" />
            )}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Editor Body: Gutter + Overlay Code Area */}
      <div className="flex-1 flex overflow-hidden relative font-mono text-[13.5px] leading-[22px]">
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          className="w-12 py-3 pr-3 text-right select-none shrink-0 font-mono text-[12px] leading-[22px] font-semibold overflow-hidden bg-[var(--ide-gutter)] text-[var(--ide-gutter-text)] border-r border-[var(--ide-border)]"
          aria-hidden="true"
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Code Canvas Container */}
        <div className="flex-1 relative h-full overflow-hidden">
          {/* Syntax Highlighted Layer (Beneath Textarea) */}
          <pre
            ref={preRef}
            aria-hidden="true"
            className="absolute inset-0 p-3 m-0 overflow-hidden font-mono text-[13.5px] leading-[22px] pointer-events-none select-none whitespace-pre text-[var(--ide-text)]"
            dangerouslySetInnerHTML={{ __html: highlightedHtml + '\n' }}
          />

          {/* Interactive Editable Textarea (Transparent text, visible cursor & selection) */}
          <textarea
            ref={textareaRef}
            value={currentCode}
            onChange={(e) => onChangeCode(activeTab, e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Code Editor"
            className="absolute inset-0 p-3 m-0 w-full h-full resize-none outline-none border-0 overflow-auto font-mono text-[13.5px] leading-[22px] whitespace-pre bg-transparent text-transparent caret-[#fc4628] selection:bg-[#fc4628]/25 ide-scrollbar"
          />
        </div>
      </div>
    </div>
  );
};
