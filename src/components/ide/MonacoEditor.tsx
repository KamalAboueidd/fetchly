import React, { useEffect, useRef, useState } from 'react';
import type { ProjectFile, IdeSettings } from './types';

interface MonacoEditorProps {
  file: ProjectFile;
  onChange: (value: string) => void;
  onRun: () => void;
  settings: IdeSettings;
}

let monacoPromise: Promise<any> | null = null;

function loadMonaco(): Promise<any> {
  if ((window as any).monaco) {
    return Promise.resolve((window as any).monaco);
  }
  if (monacoPromise) return monacoPromise;

  monacoPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById('monaco-loader-script');
    if (existingScript) {
      const check = setInterval(() => {
        if ((window as any).monaco) {
          clearInterval(check);
          resolve((window as any).monaco);
        }
      }, 50);
      return;
    }

    const script = document.createElement('script');
    script.id = 'monaco-loader-script';
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs/loader.js';
    script.async = true;

    script.onload = () => {
      const amdRequire = (window as any).require;
      amdRequire.config({
        paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.0/min/vs' },
      });

      amdRequire(['vs/editor/editor.main'], () => {
        const monaco = (window as any).monaco;
        // Register custom Fetchly Dark OLED theme
        monaco.editor.defineTheme('fetchly-oled', {
          base: 'vs-dark',
          inherit: true,
          rules: [
            { token: 'comment', foreground: '71717A', fontStyle: 'italic' },
            { token: 'keyword', foreground: 'C678DD', fontStyle: 'bold' },
            { token: 'identifier', foreground: 'FFFFFF' },
            { token: 'string', foreground: '98C379' },
            { token: 'number', foreground: 'D19A66' },
            { token: 'delimiter', foreground: 'ABB2BF' },
            { token: 'type', foreground: 'E5C07B' },
            { token: 'tag', foreground: 'E06C75', fontStyle: 'bold' },
            { token: 'attribute.name', foreground: 'D19A66' },
            { token: 'attribute.value', foreground: '98C379' },
          ],
          colors: {
            'editor.background': '#080808',
            'editor.foreground': '#FFFFFF',
            'editorCursor.foreground': '#F2481B',
            'editor.lineHighlightBackground': '#111111',
            'editorLineNumber.foreground': '#52525B',
            'editorLineNumber.activeForeground': '#FFFFFF',
            'editor.selectionBackground': '#F2481B33',
            'editor.inactiveSelectionBackground': '#F2481B1A',
            'editorGutter.background': '#080808',
            'editorIndentGuide.background': '#171717',
            'editorIndentGuide.activeBackground': '#262626',
            'editorBracketMatch.background': '#F2481B26',
            'editorBracketMatch.border': '#F2481B',
            'editorOverviewRuler.border': '#171717',
            'minimap.background': '#080808',
            'scrollbar.shadow': '#00000000',
            'scrollbarSlider.background': '#ffffff15',
            'scrollbarSlider.hoverBackground': '#ffffff25',
            'scrollbarSlider.activeBackground': '#ffffff35',
          },
        });
        resolve(monaco);
      });
    };

    script.onerror = (err) => reject(err);
    document.head.appendChild(script);
  });

  return monacoPromise;
}

export const MonacoEditor: React.FC<MonacoEditorProps> = ({
  file,
  onChange,
  onRun,
  settings,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const isUpdatingFromProp = useRef(false);
  const [monacoLoaded, setMonacoLoaded] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    loadMonaco()
      .then((monaco) => {
        if (isCancelled || !containerRef.current) return;

        if (!editorRef.current) {
          const editor = monaco.editor.create(containerRef.current, {
            value: file.content,
            language: mapLanguageToMonaco(file.language),
            theme: 'fetchly-oled',
            fontSize: settings.fontSize,
            fontFamily: "'Fira Code', 'JetBrains Mono', 'Cascadia Code', Menlo, Monaco, Consolas, monospace",
            fontLigatures: true,
            tabSize: settings.tabSize,
            minimap: { enabled: settings.minimap },
            wordWrap: settings.wordWrap,
            bracketPairColorization: { enabled: true },
            guides: { bracketPairs: true, indentation: true },
            smoothScrolling: true,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 14, bottom: 14 },
            renderLineHighlight: 'all',
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            lineHeight: 22,
            letterSpacing: 0.3,
          });

          editor.onDidChangeModelContent(() => {
            if (!isUpdatingFromProp.current) {
              const val = editor.getValue();
              onChange(val);
            }
          });

          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
            onRun();
          });

          editorRef.current = editor;
          setMonacoLoaded(true);
        } else {
          const currentModel = editorRef.current.getModel();
          const targetLang = mapLanguageToMonaco(file.language);

          if (currentModel) {
            monaco.editor.setModelLanguage(currentModel, targetLang);
            if (currentModel.getValue() !== file.content) {
              isUpdatingFromProp.current = true;
              currentModel.setValue(file.content);
              isUpdatingFromProp.current = false;
            }
          }
        }
      })
      .catch((err) => {
        console.warn('Monaco Editor load failed:', err);
      });

    return () => {
      isCancelled = true;
    };
  }, [file.id, file.language]);

  // Handle settings changes
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.updateOptions({
        fontSize: settings.fontSize,
        tabSize: settings.tabSize,
        minimap: { enabled: settings.minimap },
        wordWrap: settings.wordWrap,
      });
    }
  }, [settings]);

  // Prop updates
  useEffect(() => {
    if (editorRef.current) {
      const currentVal = editorRef.current.getValue();
      if (currentVal !== file.content) {
        isUpdatingFromProp.current = true;
        editorRef.current.setValue(file.content);
        isUpdatingFromProp.current = false;
      }
    }
  }, [file.content]);

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#080808]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Fallback & Loading */}
      {!monacoLoaded && (
        <div className="absolute inset-0 flex flex-col p-4 text-[13px] bg-[#080808] text-[#52525B] space-y-2" style={{ fontFamily: "'Fira Code', monospace" }}>
          {file.content.split('\n').slice(0, 20).map((line, i) => (
            <div key={i} className="flex gap-4">
              <span className="w-6 text-right select-none opacity-40">{i + 1}</span>
              <span className="text-[#a1a1aa] whitespace-pre">{line || ' '}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

function mapLanguageToMonaco(lang: string): string {
  switch (lang) {
    case 'javascript': return 'javascript';
    case 'typescript': return 'typescript';
    case 'html': return 'html';
    case 'css': return 'css';
    case 'json': return 'json';
    case 'python': return 'python';
    case 'rust': return 'rust';
    case 'go': return 'go';
    case 'cpp': return 'cpp';
    case 'c': return 'c';
    case 'csharp': return 'csharp';
    case 'java': return 'java';
    case 'php': return 'php';
    case 'ruby': return 'ruby';
    case 'dart': return 'dart';
    default: return 'plaintext';
  }
}
