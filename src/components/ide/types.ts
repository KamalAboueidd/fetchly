export type SupportedLanguage =
  | 'javascript'
  | 'typescript'
  | 'html'
  | 'css'
  | 'json'
  | 'python'
  | 'dart'
  | 'rust'
  | 'go'
  | 'cpp'
  | 'c'
  | 'csharp'
  | 'java'
  | 'php'
  | 'ruby'
  | 'plaintext';

export interface ProjectFile {
  id: string;
  name: string;
  path: string;
  content: string;
  language: SupportedLanguage;
  isFolder?: boolean;
  children?: ProjectFile[];
  parentId?: string | null;
}

export type ProjectTemplateId =
  | 'javascript-core'
  | 'web-starter'
  | 'react-tailwind'
  | 'typescript-core'
  | 'python-data'
  | 'javascript-algo'
  | 'dart-flutter'
  | 'rust-basic'
  | 'go-service'
  | 'cpp-core'
  | 'c-core'
  | 'java-core'
  | 'csharp-core'
  | 'php-core'
  | 'ruby-core';

export interface ProjectTemplate {
  id: ProjectTemplateId;
  name: string;
  description: string;
  category: 'Web' | 'Fullstack' | 'Backend' | 'Mobile' | 'Systems';
  mainLanguage: SupportedLanguage;
  files: ProjectFile[];
  defaultEntryFile: string;
}

export type RuntimeEnvironment = 'browser-web' | 'browser-wasm-python' | 'browser-js-v8' | 'backend-runner';

export interface ConsoleMessage {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error' | 'system';
  message: string;
  timestamp: string;
  executionTimeMs?: number;
}

export type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

export type {
  IdeSettings,
  FontFamilyOption,
  LineNumbersOption,
  ShowWhitespaceOption,
  CursorStyleOption,
  CursorBlinkingOption,
  IndentationOption,
  JsTimeoutOption,
  ScreenReaderOption,
} from './store/settings';
