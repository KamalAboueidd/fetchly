import type { ProjectFile, SupportedLanguage } from '../types';

export interface ExecutionContext {
  files: ProjectFile[];
  entryFile: ProjectFile;
  stdin?: string;
  onLog: (level: 'log' | 'info' | 'warn' | 'error' | 'system', message: string, timeMs?: number) => void;
  onStatusChange: (status: 'idle' | 'initializing' | 'running' | 'success' | 'error', message: string) => void;
}

export interface ErrorLocation {
  file?: string;
  line: number;
  column?: number;
}

export interface RuntimeResult {
  success: boolean;
  durationMs: number;
  output?: string;
  error?: string;
  errorLocation?: ErrorLocation;
  previewSrcDoc?: string;
}

export interface RuntimeAdapter {
  id: string;
  name: string;
  supportedLanguages: SupportedLanguage[];
  executionTarget: 'browser-web' | 'browser-wasm' | 'browser-v8' | 'backend-runner';
  execute(context: ExecutionContext): Promise<RuntimeResult>;
}
