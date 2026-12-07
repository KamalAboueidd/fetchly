import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';
import { executeInSandbox, prepareCodeForSandbox } from './sandboxedRunner';
import { ideStore } from '../store/ideStore';

function validateJsSyntax(code: string, fileName: string): { error: string; line: number; column?: number } | null {
  if (!code || !code.trim()) return null;

  // Check for Arabic or unexpected non-ASCII tokens outside strings & comments
  const stripCommentsAndStrings = (src: string) =>
    src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');

  const codeWithoutStrings = stripCommentsAndStrings(code);
  if (/[\u0600-\u06FF]/.test(codeWithoutStrings)) {
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const match = stripCommentsAndStrings(lines[i]).match(/[\u0600-\u06FF]+/);
      if (match) {
        return {
          error: `SyntaxError: Unexpected token '${match[0]}'`,
          line: i + 1,
          column: (match.index || 0) + 1,
        };
      }
    }
  }

  // Pre-validate syntax using sandbox-prepared code
  const prepared = prepareCodeForSandbox(code);
  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    new AsyncFunction(prepared);
    return null;
  } catch (err: any) {
    const lines = prepared.split('\n');
    let failedLine = lines.length;
    for (let i = 1; i <= lines.length; i++) {
      try {
        const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
        new AsyncFunction(lines.slice(0, i).join('\n'));
      } catch (e: any) {
        const msg = e.message || '';
        if (!msg.includes('Unexpected end of input') && !msg.includes('missing )') && !msg.includes('missing }')) {
          failedLine = i;
          return {
            error: `SyntaxError: ${msg}`,
            line: failedLine,
          };
        }
      }
    }
    return {
      error: `SyntaxError: ${err.message || 'Invalid syntax'}`,
      line: failedLine,
    };
  }
}

export const jsRuntimeAdapter: RuntimeAdapter = {
  id: 'javascript-runtime',
  name: 'Isolated Sandboxed JavaScript Engine',
  supportedLanguages: ['javascript'],
  executionTarget: 'browser-sandbox',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    context.onStatusChange('running', 'Executing JavaScript in sandbox...');

    const entryFile = context.entryFile;
    const code = entryFile.content;

    // 1. Syntax Validation
    const syntaxErr = validateJsSyntax(code, entryFile.name);
    if (syntaxErr) {
      const duration = Math.round(performance.now() - startTime);
      const fullMsg = `${entryFile.name}:${syntaxErr.line}${syntaxErr.column ? `:${syntaxErr.column}` : ''}: ${syntaxErr.error}`;
      context.onStatusChange('error', fullMsg);
      context.onLog('error', fullMsg);
      return {
        success: false,
        durationMs: duration,
        error: fullMsg,
        errorLocation: { file: entryFile.name, line: syntaxErr.line, column: syntaxErr.column },
      };
    }

    // 2. Sandboxed Isolated Execution with Watchdog
    const timeoutSeconds = ideStore.settings?.jsExecutionTimeoutSeconds || 5;
    return executeInSandbox({
      code,
      fileName: entryFile.name,
      context,
      startTime,
      timeoutMs: timeoutSeconds * 1000,
    });
  },
};
