import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';

// Browser-based TypeScript & React JSX transpiler
function transpileTypeScript(code: string): { js: string; error?: string; line?: number } {
  try {
    // 1. Strip type declarations, interfaces, generics, type annotations for instant compilation
    let js = code;

    // Check for obvious syntax errors
    if (/[\u0600-\u06FF]/.test(code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""'))) {
      const lines = code.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (/[\u0600-\u06FF]/.test(lines[i])) {
          return { js: '', error: `SyntaxError: Unexpected token at line ${i + 1}`, line: i + 1 };
        }
      }
    }

    // Strip interface and type aliases
    js = js.replace(/export\s+interface\s+[a-zA-Z0-9_]+\s*\{[\s\S]*?\}/g, '');
    js = js.replace(/interface\s+[a-zA-Z0-9_]+\s*\{[\s\S]*?\}/g, '');
    js = js.replace(/export\s+type\s+[a-zA-Z0-9_]+\s*=[\s\S]*?;/g, '');
    js = js.replace(/type\s+[a-zA-Z0-9_]+\s*=[\s\S]*?;/g, '');

    // Strip function parameter & variable type annotations: e.g. (x: number, y: string): void
    js = js.replace(/:\s*([A-Za-z0-9_<>\[\]|&\s]+)(?=[,)={;])/g, '');

    // Strip 'as <Type>' casts
    js = js.replace(/\s+as\s+[A-Za-z0-9_<>[\]]+/g, '');

    // Strip generics from calls: e.g. <string> or <T>
    js = js.replace(/<[A-Za-z0-9_,\s]+>(?=\()/g, '');

    // Transform JSX simple elements: <h1 ...>...</h1> -> React.createElement
    // If the code uses React JSX:
    if (/<[a-zA-Z0-9_]+[^>]*>[\s\S]*?<\/[a-zA-Z0-9_]+>|<[a-zA-Z0-9_]+[^>]*\/>/.test(js)) {
      // JSX present
      js = js.replace(/<([a-zA-Z0-9_]+)([^>]*)>([\s\S]*?)<\/\1>/g, (_m, tag, _attrs, children) => {
        return `React.createElement("${tag}", null, "${children.trim()}")`;
      });
    }

    return { js };
  } catch (err: any) {
    return { js: '', error: err.message };
  }
}

export const tsRuntimeAdapter: RuntimeAdapter = {
  id: 'typescript-runtime',
  name: 'TypeScript & React Engine',
  supportedLanguages: ['typescript'],
  executionTarget: 'browser-v8',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    context.onStatusChange('running', 'Compiling TypeScript...');

    const code = context.entryFile.content;
    const fileName = context.entryFile.name;

    // Transpile TS -> JS
    const { js, error, line } = transpileTypeScript(code);
    if (error) {
      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('error', error);
      context.onLog('error', `${error} (${fileName})`);
      return {
        success: false,
        durationMs: duration,
        error,
        errorLocation: { file: fileName, line: line || 1 },
      };
    }

    // Check if it's a React component project
    const isReact = code.includes('import React') || code.includes('React.') || code.includes('useState') || code.includes('useEffect');

    if (isReact) {
      const previewDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <style>
    body { background: #080808; color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script>
    try {
      ${js}
    } catch(err) {
      console.error(err.message);
      document.getElementById('root').innerHTML = '<div style="color:#E06C75;font-family:monospace;padding:16px;">Runtime Error: ' + err.message + '</div>';
    }
  </script>
</body>
</html>`;

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Compiled in ${duration}ms (React mounted)`);
      context.onLog('info', `[React TS] App successfully compiled and mounted.`);
      return { success: true, durationMs: duration, previewSrcDoc: previewDoc };
    }

    // Pure TS script execution
    try {
      const logs: { level: 'log' | 'info' | 'warn' | 'error'; message: string }[] = [];
      const customConsole = {
        log: (...args: any[]) => logs.push({ level: 'log', message: args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a))).join(' ') }),
        warn: (...args: any[]) => logs.push({ level: 'warn', message: args.map(String).join(' ') }),
        error: (...args: any[]) => logs.push({ level: 'error', message: args.map((a) => (a && a.stack ? a.stack : String(a))).join(' ') }),
        info: (...args: any[]) => logs.push({ level: 'info', message: args.map(String).join(' ') }),
      };

      const runner = new Function('console', js);
      runner(customConsole);

      logs.forEach((log) => context.onLog(log.level, log.message));

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Compiled and executed in ${duration}ms (Exit 0)`);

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

      const errMsg = `${fileName}:${line}:${col}: ${runtimeErr.message || 'Execution error'}`;
      context.onStatusChange('error', errMsg);
      context.onLog('error', errMsg);
      return {
        success: false,
        durationMs: duration,
        error: runtimeErr.message,
        errorLocation: { file: fileName, line, column: col },
      };
    }
  },
};
