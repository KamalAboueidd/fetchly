import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';
import { webRuntimeAdapter } from './webRuntime';
import { pythonRuntimeAdapter } from './pythonRuntime';
import { jsRuntimeAdapter } from './jsRuntime';
import { tsRuntimeAdapter } from './tsRuntime';
import { executeUniversalLanguage } from './universalCompiler';
import type { SupportedLanguage } from '../types';

export { jsRuntimeAdapter } from './jsRuntime';
export { tsRuntimeAdapter } from './tsRuntime';
export { webRuntimeAdapter } from './webRuntime';
export { pythonRuntimeAdapter } from './pythonRuntime';

export const serverCompilerAdapter: RuntimeAdapter = {
  id: 'server-compiler-runtime',
  name: 'Fetchly Universal Compiler & Runtime Engine',
  supportedLanguages: ['rust', 'go', 'cpp', 'c', 'csharp', 'java', 'php', 'ruby', 'dart'],
  executionTarget: 'backend-runner',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    return executeUniversalLanguage(context);
  },
};

export function getRuntimeForLanguage(lang: SupportedLanguage, hasHtmlFile = false): RuntimeAdapter {
  if (lang === 'plaintext') {
    return {
      id: 'unsupported-runtime',
      name: 'Unsupported Runtime',
      supportedLanguages: ['plaintext'],
      executionTarget: 'browser-iframe',
      async execute({ entryFile }: ExecutionContext): Promise<RuntimeResult> {
        return {
          success: false,
          logs: [{
            id: 'err',
            level: 'error',
            message: `Cannot execute '${entryFile.name}': Unsupported file extension.`,
            timestamp: new Date().toLocaleTimeString(),
          }],
          error: `Cannot execute '${entryFile.name}': Unsupported file extension.`,
        };
      },
    };
  }
  if (lang === 'python') {
    return pythonRuntimeAdapter;
  }
  if (lang === 'typescript') {
    return tsRuntimeAdapter;
  }
  if (lang === 'javascript' && !hasHtmlFile) {
    return jsRuntimeAdapter;
  }
  if (['html', 'css', 'json'].includes(lang) || (lang === 'javascript' && hasHtmlFile)) {
    return webRuntimeAdapter;
  }
  return serverCompilerAdapter;
}
