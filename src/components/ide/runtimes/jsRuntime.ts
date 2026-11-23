import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';

function validateJsSyntax(code: string, fileName: string): string | null {
  if (!code || !code.trim()) return null;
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
            return `SyntaxError: ${msg} (${fileName}:${failedLine})`;
          }
        }
      }
      return `SyntaxError: ${err.message || 'Invalid syntax'} (${fileName}:${failedLine})`;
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
    const syntaxError = validateJsSyntax(code, entryFile.name);
    if (syntaxError) {
      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('error', syntaxError);
      context.onLog('error', syntaxError);
      return {
        success: false,
        durationMs: duration,
        error: syntaxError,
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

      // Clean preview document that doesn't display raw code
      const previewDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      background: #080808;
      color: #71717A;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 24px;
      text-align: center;
      box-sizing: border-box;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: rgba(247, 223, 30, 0.1);
      border: 1px solid rgba(247, 223, 30, 0.25);
      color: #F7DF1E;
      font-size: 11px;
      font-weight: 700;
      border-radius: 4px;
      margin-bottom: 12px;
      font-family: monospace;
    }
    h2 {
      font-size: 15px;
      color: #F4F4F5;
      margin: 0 0 6px 0;
      font-weight: 600;
    }
    p {
      font-size: 12px;
      color: #71717A;
      margin: 0;
      max-width: 320px;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="badge">
    <span>JS</span>
    <span>EXECUTED</span>
  </div>
  <h2>JavaScript Engine Active</h2>
  <p>Output streams directly to the <strong>Sandbox Console</strong> panel below.</p>
</body>
</html>`;

      return {
        success: true,
        durationMs: duration,
        previewSrcDoc: previewDoc,
      };
    } catch (runtimeErr: any) {
      const duration = Math.round(performance.now() - startTime);
      const errMsg = runtimeErr.stack || runtimeErr.message || 'Runtime execution error';
      context.onStatusChange('error', runtimeErr.message || 'Runtime Error');
      context.onLog('error', errMsg);
      return {
        success: false,
        durationMs: duration,
        error: runtimeErr.message,
      };
    }
  },
};
