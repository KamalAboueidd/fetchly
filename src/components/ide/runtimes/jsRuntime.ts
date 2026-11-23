import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';

function validateJsSyntax(code: string, fileName: string): { error: string; line: number; column?: number } | null {
  if (!code || !code.trim()) return null;

  // Check for Arabic or unexpected non-ASCII tokens typed as code
  const codeWithoutStrings = code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');
  if (/[\u0600-\u06FF]/.test(codeWithoutStrings)) {
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""').match(/[\u0600-\u06FF]+/);
      if (match) {
        return {
          error: `SyntaxError: Unexpected token '${match[0]}'`,
          line: i + 1,
          column: (match.index || 0) + 1,
        };
      }
    }
  }

  // Check syntax
  if (!/^\s*(import|export)\s+/m.test(code)) {
    try {
      new Function(code);
      return null;
    } catch (err: any) {
      const lines = code.split('\n');
      let failedLine = lines.length;
      for (let i = 1; i <= lines.length; i++) {
        try {
          new Function(lines.slice(0, i).join('\n'));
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
  return null;
}

export const jsRuntimeAdapter: RuntimeAdapter = {
  id: 'javascript-runtime',
  name: 'V8 JavaScript Engine',
  supportedLanguages: ['javascript'],
  executionTarget: 'browser-v8',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    context.onStatusChange('running', 'Executing JavaScript...');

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

    // 2. Direct Execution & Console Capture
    try {
      const logs: { level: 'log' | 'info' | 'warn' | 'error'; message: string }[] = [];

      const customConsole = {
        log: (...args: any[]) => {
          logs.push({
            level: 'log',
            message: args.map((a) => (typeof a === 'object' && a !== null ? JSON.stringify(a, null, 2) : String(a))).join(' '),
          });
        },
        warn: (...args: any[]) => {
          logs.push({
            level: 'warn',
            message: args.map(String).join(' '),
          });
        },
        error: (...args: any[]) => {
          logs.push({
            level: 'error',
            message: args.map((a) => (a && a.stack ? a.stack : String(a))).join(' '),
          });
        },
        info: (...args: any[]) => {
          logs.push({
            level: 'info',
            message: args.map(String).join(' '),
          });
        },
      };

      // Run code with injected custom console
      const runner = new Function('console', code);
      runner(customConsole);

      // Push all captured logs
      logs.forEach((log) => {
        context.onLog(log.level, log.message);
      });

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);

      return {
        success: true,
        durationMs: duration,
      };
    } catch (runtimeErr: any) {
      const duration = Math.round(performance.now() - startTime);
      const stack = runtimeErr.stack || '';
      const stackMatch = stack.match(/<anonymous>:(\d+):(\d+)/) || stack.match(/eval:(\d+):(\d+)/);
      const line = stackMatch ? Math.max(1, parseInt(stackMatch[1], 10) - 2) : 1;
      const col = stackMatch ? parseInt(stackMatch[2], 10) : 1;

      const errMsg = `${entryFile.name}:${line}:${col}: ${runtimeErr.message || 'Runtime execution error'}`;
      context.onStatusChange('error', errMsg);
      context.onLog('error', errMsg);
      return {
        success: false,
        durationMs: duration,
        error: runtimeErr.message,
        errorLocation: { file: entryFile.name, line, column: col },
      };
    }
  },
};
