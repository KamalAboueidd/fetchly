import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';
import { ideActions } from '../store/ideStore';
import { analyzeExpectedStdin } from './stdinAnalyzer';

let pyodideInstance: any = null;
let pyodideLoadingPromise: Promise<any> | null = null;

async function getPyodide(onLog: (level: any, msg: string) => void): Promise<any> {
  if (pyodideInstance) return pyodideInstance;
  if (pyodideLoadingPromise) return pyodideLoadingPromise;

  pyodideLoadingPromise = (async () => {
    onLog('system', 'Loading WebAssembly Python Runtime (Pyodide v0.26)...');

    // Check if pyodide script already on page
    if (!(window as any).loadPyodide) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Pyodide WebAssembly script from CDN.'));
        document.head.appendChild(script);
      });
    }

    const pyodide = await (window as any).loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
    });

    onLog('system', 'Python 3.12 WebAssembly environment ready.');
    pyodideInstance = pyodide;
    return pyodide;
  })();

  return pyodideLoadingPromise;
}

export const pythonRuntimeAdapter: RuntimeAdapter = {
  id: 'python-wasm-runtime',
  name: 'Python WebAssembly Engine (Pyodide)',
  supportedLanguages: ['python'],
  executionTarget: 'browser-wasm',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    context.onStatusChange('initializing', 'Initializing Python WebAssembly runtime...');

    try {
      const code = context.entryFile.content;
      context.onLog('system', `Executing ${context.entryFile.name}...`);

      const pyodide = await getPyodide(context.onLog);

      // Setup stdout/stderr capture in Python
      pyodide.setStdout({
        batched: (text: string) => {
          context.onLog('log', text);
        },
      });

      pyodide.setStderr({
        batched: (text: string) => {
          context.onLog('error', text);
        },
      });

      // Handle interactive stdin if code uses input()
      const stdinInfo = analyzeExpectedStdin(code, 'python');
      if (stdinInfo.required) {
        const waitMsg = stdinInfo.expectedCount > 1 && !stdinInfo.hasLoopInput
          ? `[WAITING FOR INPUT] Program expects ${stdinInfo.expectedCount} inputs${stdinInfo.labels.length ? ` (${stdinInfo.labels.join(', ')})` : ''}...`
          : '[WAITING FOR INPUT] Python input requested...';
        context.onLog('system', waitMsg);
        const userInput = await ideActions.requestStdin(stdinInfo.promptText, stdinInfo.minCount, stdinInfo.labels);
        const inputLines = (userInput || '').split('\n');
        let lineIdx = 0;
        pyodide.setStdin({
          stdin: () => {
            if (lineIdx >= inputLines.length) return undefined;
            return inputLines[lineIdx++] + '\n';
          },
        });
      }

      context.onStatusChange('running', 'Running Python code...');
      await pyodide.runPythonAsync(code);

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Completed in ${duration}ms (Exit 0)`);
      context.onLog('system', `Process exited with code 0 in ${duration}ms`, duration);

      return {
        success: true,
        durationMs: duration,
      };
    } catch (err: any) {
      const duration = Math.round(performance.now() - startTime);
      const lineMatch = err.message.match(/line\s+(\d+)/i);
      const line = lineMatch ? parseInt(lineMatch[1], 10) : 1;

      context.onStatusChange('error', 'Python Execution Error');
      context.onLog('error', `Traceback (most recent call last):\n${err.message}`);
      return {
        success: false,
        durationMs: duration,
        error: err.message,
        errorLocation: { file: context.entryFile.name, line },
      };
    }
  },
};
