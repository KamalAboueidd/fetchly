import React, { useEffect, useRef, useState } from 'react';
import { useSnapshot } from 'valtio';
import { ideStore } from './store/ideStore';
import type { ProjectFile, IdeSettings } from './types';
import { registerMonacoLanguageIntelligence } from './intelligence/completionProviders';

interface MonacoEditorProps {
  file: ProjectFile;
  onChange: (value: string) => void;
  onRun: () => void;
  settings: IdeSettings;
}

let monacoPromise: Promise<any> | null = null;
let activeEditorInstance: any = null;

export function setMonacoModelMarkers(fileName: string, markers: Array<{ line: number; column?: number; message: string; severity?: 'error' | 'warning' }>) {
  if (typeof window === 'undefined') return;
  const monaco = (window as any).monaco;
  if (!monaco) return;

  const uri = monaco.Uri.parse(`file:///${fileName.replace(/^\//, '')}`);
  const model = monaco.editor.getModel(uri);
  if (!model) return;

  const monacoMarkers = markers.map((m) => ({
    startLineNumber: m.line,
    startColumn: m.column || 1,
    endLineNumber: m.line,
    endColumn: m.column ? m.column + 10 : model.getLineMaxColumn(m.line),
    message: m.message,
    severity: m.severity === 'warning' ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error,
  }));

  monaco.editor.setModelMarkers(model, 'compiler', monacoMarkers);
}

export function clearMonacoModelMarkers(fileName?: string) {
  if (typeof window === 'undefined') return;
  const monaco = (window as any).monaco;
  if (!monaco) return;

  if (fileName) {
    const uri = monaco.Uri.parse(`file:///${fileName.replace(/^\//, '')}`);
    const model = monaco.editor.getModel(uri);
    if (model) {
      monaco.editor.setModelMarkers(model, 'compiler', []);
      const lang = model.getLanguageId();
      if (lang !== 'typescript' && lang !== 'javascript') {
        monaco.editor.setModelMarkers(model, 'typescript', []);
        monaco.editor.setModelMarkers(model, 'javascript', []);
      }
    }
  } else {
    const models = monaco.editor.getModels();
    models.forEach((m: any) => {
      monaco.editor.setModelMarkers(m, 'compiler', []);
      const lang = m.getLanguageId();
      if (lang !== 'typescript' && lang !== 'javascript') {
        monaco.editor.setModelMarkers(m, 'typescript', []);
        monaco.editor.setModelMarkers(m, 'javascript', []);
      }
    });
  }
}

export function getActiveEditorValue(): string | null {
  if (activeEditorInstance) {
    try {
      return activeEditorInstance.getValue();
    } catch {
      return null;
    }
  }
  return null;
}

export function formatActiveEditor(): boolean {
  if (activeEditorInstance) {
    try {
      const formatAction = activeEditorInstance.getAction('editor.action.formatDocument');
      if (formatAction) {
        formatAction.run();
        return true;
      }
    } catch (e) {
      console.warn('Format action failed:', e);
    }

    // Smart fallback for JSON files
    try {
      const model = activeEditorInstance.getModel();
      if (model) {
        const val = model.getValue();
        const lang = model.getLanguageId();
        if (lang === 'json') {
          const formatted = JSON.stringify(JSON.parse(val), null, 2);
          model.setValue(formatted);
          return true;
        }
      }
    } catch {}
  }
  return false;
}

function loadMonaco(): Promise<any> {
  if ((window as any).monaco) return Promise.resolve((window as any).monaco);
  if (monacoPromise) return monacoPromise;

  monacoPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById('monaco-loader-script');
    if (existingScript) {
      const check = setInterval(() => {
        if ((window as any).monaco) { clearInterval(check); resolve((window as any).monaco); }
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

        // Dark OLED Theme
        monaco.editor.defineTheme('fetchly-dark', {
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

        // Light Theme
        monaco.editor.defineTheme('fetchly-light', {
          base: 'vs',
          inherit: true,
          rules: [
            { token: 'comment', foreground: '6A737D', fontStyle: 'italic' },
            { token: 'keyword', foreground: 'D73A49', fontStyle: 'bold' },
            { token: 'identifier', foreground: '24292E' },
            { token: 'string', foreground: '032F62' },
            { token: 'number', foreground: '005CC5' },
            { token: 'delimiter', foreground: '586069' },
            { token: 'type', foreground: 'E36209' },
            { token: 'tag', foreground: '22863A', fontStyle: 'bold' },
            { token: 'attribute.name', foreground: '6F42C1' },
            { token: 'attribute.value', foreground: '032F62' },
          ],
          colors: {
            'editor.background': '#FFFFFF',
            'editor.foreground': '#24292E',
            'editorCursor.foreground': '#F2481B',
            'editor.lineHighlightBackground': '#F6F8FA',
            'editorLineNumber.foreground': '#B0B0B0',
            'editorLineNumber.activeForeground': '#24292E',
            'editor.selectionBackground': '#F2481B22',
            'editor.inactiveSelectionBackground': '#F2481B11',
            'editorGutter.background': '#FFFFFF',
            'editorIndentGuide.background': '#EEEEEE',
            'editorIndentGuide.activeBackground': '#CCCCCC',
            'editorBracketMatch.background': '#F2481B15',
            'editorBracketMatch.border': '#F2481B',
            'editorOverviewRuler.border': '#EEEEEE',
            'minimap.background': '#FFFFFF',
            'scrollbar.shadow': '#00000000',
            'scrollbarSlider.background': '#00000015',
            'scrollbarSlider.hoverBackground': '#00000025',
            'scrollbarSlider.activeBackground': '#00000035',
          },
        });

        // Register multi-language autocomplete & hover intelligence
        registerMonacoLanguageIntelligence(monaco, () => ideStore.files);

        // Enable full syntax validation and diagnostics
        if (monaco.languages && monaco.languages.typescript) {
          monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
            noSemanticValidation: false,
            noSyntaxValidation: false,
          });
          monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
            noSemanticValidation: false,
            noSyntaxValidation: false,
          });
        }

        resolve(monaco);
      });
    };

    script.onerror = (err) => reject(err);
    document.head.appendChild(script);
  });

  return monacoPromise;
}

export const MonacoEditor: React.FC<MonacoEditorProps> = ({ file, onChange, onRun, settings }) => {
  const snap = useSnapshot(ideStore);
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const isUpdatingFromProp = useRef(false);
  const [monacoLoaded, setMonacoLoaded] = useState(false);

  const monacoTheme = snap.settings.highContrast
    ? (snap.theme === 'dark' ? 'hc-black' : 'hc-light')
    : (snap.theme === 'dark' ? 'fetchly-dark' : 'fetchly-light');
  const isDark = snap.theme === 'dark';

  // Create / switch editor model
  useEffect(() => {
    let isCancelled = false;

    loadMonaco()
      .then((monaco) => {
        if (isCancelled || !containerRef.current) return;

        const targetLang = mapLanguageToMonaco(file.language);
        const fileUri = monaco.Uri.parse(`file:///${file.name.replace(/^\//, '')}`);

        // Get or create persistent model with URI
        let model = monaco.editor.getModel(fileUri);
        if (!model) {
          model = monaco.editor.createModel(file.content, targetLang, fileUri);
        } else {
          monaco.editor.setModelLanguage(model, targetLang);
          if (model.getValue() !== file.content) {
            isUpdatingFromProp.current = true;
            model.setValue(file.content);
            isUpdatingFromProp.current = false;
          }
        }

        // Prevent TypeScript/JavaScript linter from attaching stray diagnostics to non-JS/TS files (e.g. C# using statements)
        if (targetLang !== 'typescript' && targetLang !== 'javascript') {
          monaco.editor.setModelMarkers(model, 'typescript', []);
          monaco.editor.setModelMarkers(model, 'javascript', []);
        }

        if (!editorRef.current) {
          const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
          const effectiveFontSize = isMobile ? (settings.mobileFontSize || 12) : settings.fontSize;
          const insertSpaces = settings.indentation !== 'tabs';
          const tabSize = settings.indentation === '4 spaces' ? 4 : 2;

          const editor = monaco.editor.create(containerRef.current, {
            model,
            theme: monacoTheme,
            fontSize: effectiveFontSize,
            fontFamily: settings.fontFamily || "'JetBrains Mono', monospace",
            fontLigatures: true,
            tabSize: tabSize,
            insertSpaces: insertSpaces,
            lineHeight: settings.lineHeight || 22,
            lineNumbers: settings.lineNumbers || 'on',
            renderWhitespace: settings.showWhitespace || 'none',
            cursorStyle: settings.cursorStyle || 'line',
            cursorBlinking: settings.cursorBlinking || 'smooth',
            bracketPairColorization: { enabled: settings.bracketPairColorization ?? true },
            autoClosingBrackets: settings.autoCloseBracketsQuotes ? 'always' : 'never',
            autoClosingQuotes: settings.autoCloseBracketsQuotes ? 'always' : 'never',
            formatOnPaste: settings.formatOnPaste ?? false,
            accessibilitySupport: settings.screenReaderOptimization || 'auto',
            minimap: { enabled: settings.minimap },
            wordWrap: settings.wordWrap,
            guides: { bracketPairs: true, indentation: true },
            smoothScrolling: true,
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 14, bottom: 14 },
            renderLineHighlight: 'all',
            cursorSmoothCaretAnimation: 'on',
            letterSpacing: 0.3,

            // Intelligent typing autocomplete - optimized for mobile & desktop
            quickSuggestions: isMobile
              ? { other: true, comments: false, strings: false }
              : { other: true, comments: true, strings: true },
            suggestOnTriggerCharacters: true,
            parameterHints: { enabled: !isMobile },
            wordBasedSuggestions: isMobile ? 'currentDocument' : 'allDocuments',
            snippetSuggestions: 'top',
            suggestFontSize: isMobile ? 11 : 12,
            suggestLineHeight: isMobile ? 24 : 26,
            suggest: {
              showWords: true,
              showSnippets: true,
              showFunctions: true,
              showMethods: true,
              showVariables: true,
              showClasses: true,
              showModules: true,
              showProperties: true,
              showStatusBar: !isMobile,
              preview: false,
              filterGraceful: true,
              maxVisibleSuggestions: isMobile ? 4 : 10,
            },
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

          editor.addCommand(monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF, () => {
            formatActiveEditor();
          });

          editorRef.current = editor;
          activeEditorInstance = editor;
          editor.onDidFocusEditorWidget(() => {
            activeEditorInstance = editor;
          });
          setMonacoLoaded(true);
        } else {
          if (editorRef.current.getModel() !== model) {
            editorRef.current.setModel(model);
          }
        }
      })
      .catch((err) => console.warn('Monaco load failed:', err));

    return () => { isCancelled = true; };
  }, [file.id, file.name, file.language]);

  // Switch theme dynamically
  useEffect(() => {
    if (editorRef.current && (window as any).monaco) {
      (window as any).monaco.editor.setTheme(monacoTheme);
    }
  }, [monacoTheme]);

  // Settings updates
  useEffect(() => {
    if (editorRef.current) {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const effectiveFontSize = isMobile ? (settings.mobileFontSize || 12) : settings.fontSize;
      const insertSpaces = settings.indentation !== 'tabs';
      const tabSize = settings.indentation === '4 spaces' ? 4 : 2;

      editorRef.current.updateOptions({
        fontSize: effectiveFontSize,
        fontFamily: settings.fontFamily || "'JetBrains Mono', monospace",
        lineHeight: settings.lineHeight || 22,
        lineNumbers: settings.lineNumbers || 'on',
        renderWhitespace: settings.showWhitespace || 'none',
        cursorStyle: settings.cursorStyle || 'line',
        cursorBlinking: settings.cursorBlinking || 'smooth',
        bracketPairColorization: { enabled: settings.bracketPairColorization ?? true },
        autoClosingBrackets: settings.autoCloseBracketsQuotes ? 'always' : 'never',
        autoClosingQuotes: settings.autoCloseBracketsQuotes ? 'always' : 'never',
        formatOnPaste: settings.formatOnPaste ?? false,
        insertSpaces: insertSpaces,
        tabSize: tabSize,
        minimap: { enabled: settings.minimap },
        wordWrap: settings.wordWrap,
        accessibilitySupport: settings.screenReaderOptimization || 'auto',
      });

      const model = editorRef.current.getModel();
      if (model) {
        model.updateOptions({
          insertSpaces: insertSpaces,
          tabSize: tabSize,
        });
      }
    }
  }, [settings]);

  // Prop content updates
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
    <div className="w-full h-full relative overflow-hidden" style={{ background: isDark ? '#080808' : '#FFFFFF' }}>
      <div ref={containerRef} className="w-full h-full" />
      {!monacoLoaded && (
        <div
          className="absolute inset-0 flex flex-col p-4 text-[13px] space-y-2"
          style={{ background: isDark ? '#080808' : '#FFFFFF', color: isDark ? '#52525B' : '#B0B0B0', fontFamily: "'Fira Code', monospace" }}
        >
          {file.content.split('\n').slice(0, 20).map((line, i) => (
            <div key={i} className="flex gap-4">
              <span className="w-6 text-right select-none opacity-40">{i + 1}</span>
              <span className="whitespace-pre" style={{ color: isDark ? '#a1a1aa' : '#666666' }}>{line || ' '}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

function mapLanguageToMonaco(lang: string): string {
  const map: Record<string, string> = {
    javascript: 'javascript', typescript: 'typescript', html: 'html', css: 'css',
    json: 'json', python: 'python', rust: 'rust', go: 'go', cpp: 'cpp', c: 'c',
    csharp: 'csharp', java: 'java', php: 'php', ruby: 'ruby', dart: 'dart',
  };
  return map[lang] || 'plaintext';
}
