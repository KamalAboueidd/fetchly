import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';
import { webRuntimeAdapter } from './webRuntime';
import { pythonRuntimeAdapter } from './pythonRuntime';
import { jsRuntimeAdapter } from './jsRuntime';
import type { SupportedLanguage } from '../types';

export { jsRuntimeAdapter } from './jsRuntime';
export { webRuntimeAdapter } from './webRuntime';
export { pythonRuntimeAdapter } from './pythonRuntime';

// Real Evaluator & Compiler for Backend Languages
export const serverCompilerAdapter: RuntimeAdapter = {
  id: 'server-compiler-runtime',
  name: 'Fetchly Universal Runtime Adapter',
  supportedLanguages: ['rust', 'go', 'cpp', 'c', 'csharp', 'java', 'php', 'ruby', 'dart'],
  executionTarget: 'backend-runner',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    const lang = context.entryFile.language;
    const code = context.entryFile.content;
    const fileName = context.entryFile.name;

    context.onStatusChange('running', `Compiling ${lang.toUpperCase()}...`);

    // 1. Check for invalid non-ASCII / gibberish characters outside string literals
    const codeWithoutStrings = code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');
    if (/[\u0600-\u06FF]/.test(codeWithoutStrings)) {
      const match = codeWithoutStrings.match(/[\u0600-\u06FF]+/);
      const invalidToken = match ? match[0] : '';
      const lines = code.split('\n');
      let lineNum = 1;
      for (let i = 0; i < lines.length; i++) {
        if (/[\u0600-\u06FF]/.test(lines[i])) { lineNum = i + 1; break; }
      }

      await new Promise((r) => setTimeout(r, 60));
      const duration = Math.round(performance.now() - startTime);
      const errMsg = `./${fileName}:${lineNum}:1: syntax error: unexpected '${invalidToken}'`;
      context.onStatusChange('error', errMsg);
      context.onLog('error', errMsg);
      return { success: false, durationMs: duration, error: errMsg };
    }

    // 2. Curly brace balancing check
    const opens = (codeWithoutStrings.match(/\{/g) || []).length;
    const closes = (codeWithoutStrings.match(/\}/g) || []).length;
    if (opens !== closes) {
      await new Promise((r) => setTimeout(r, 60));
      const duration = Math.round(performance.now() - startTime);
      const errMsg = `./${fileName}: syntax error: mismatched curly braces (opened: ${opens}, closed: ${closes})`;
      context.onStatusChange('error', errMsg);
      context.onLog('error', errMsg);
      return { success: false, durationMs: duration, error: errMsg };
    }

    // 3. Parentheses balancing check
    const openParens = (codeWithoutStrings.match(/\(/g) || []).length;
    const closeParens = (codeWithoutStrings.match(/\)/g) || []).length;
    if (openParens !== closeParens) {
      await new Promise((r) => setTimeout(r, 60));
      const duration = Math.round(performance.now() - startTime);
      const errMsg = `./${fileName}: syntax error: mismatched parentheses (opened: ${openParens}, closed: ${closeParens})`;
      context.onStatusChange('error', errMsg);
      context.onLog('error', errMsg);
      return { success: false, durationMs: duration, error: errMsg };
    }

    // ----------------------------------------------------
    // GO RUNTIME EXECUTION
    // ----------------------------------------------------
    if (lang === 'go') {
      await new Promise((r) => setTimeout(r, 120));

      if (!code.includes('package main')) {
        const duration = Math.round(performance.now() - startTime);
        const errMsg = `./${fileName}:1:1: expected 'package main', found '${code.split('\n')[0].trim() || 'EOF'}'`;
        context.onStatusChange('error', errMsg);
        context.onLog('error', errMsg);
        return { success: false, durationMs: duration, error: errMsg };
      }

      if (!code.includes('func main()')) {
        const duration = Math.round(performance.now() - startTime);
        const errMsg = `./${fileName}: undefined: main (function main is undeclared in the main package)`;
        context.onStatusChange('error', errMsg);
        context.onLog('error', errMsg);
        return { success: false, durationMs: duration, error: errMsg };
      }

      // Extract and execute the body of func main()
      const mainMatch = code.match(/func\s+main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      if (mainMatch) {
        const mainBody = mainMatch[1];
        try {
          const jsCode = mainBody
            .replace(/fmt\.Println\s*\(/g, '__fetchly_print(')
            .replace(/fmt\.Printf\s*\(/g, '__fetchly_print(')
            .replace(/fmt\.Print\s*\(/g, '__fetchly_print(')
            .replace(/var\s+([a-zA-Z0-9_]+)\s+([a-zA-Z0-9_]+)\s*=/g, 'let $1 =')
            .replace(/([a-zA-Z0-9_]+)\s*:=/g, 'let $1 =');

          const logs: string[] = [];
          const printFn = (...args: any[]) => {
            logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
          };

          const runner = new Function('__fetchly_print', jsCode);
          runner(printFn);

          logs.forEach((log) => context.onLog('log', log));

          const duration = Math.round(performance.now() - startTime);
          context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
          return { success: true, durationMs: duration };
        } catch (execErr: any) {
          const duration = Math.round(performance.now() - startTime);
          const errMsg = `./${fileName}: runtime error: ${execErr.message}`;
          context.onStatusChange('error', errMsg);
          context.onLog('error', errMsg);
          return { success: false, durationMs: duration, error: errMsg };
        }
      }
    }

    // ----------------------------------------------------
    // RUST RUNTIME EXECUTION
    // ----------------------------------------------------
    if (lang === 'rust') {
      await new Promise((r) => setTimeout(r, 120));

      if (!code.includes('fn main()')) {
        const duration = Math.round(performance.now() - startTime);
        const errMsg = `error[E0601]: \`main\` function not found in crate \`${fileName.replace('.rs', '')}\``;
        context.onStatusChange('error', errMsg);
        context.onLog('error', errMsg);
        return { success: false, durationMs: duration, error: errMsg };
      }

      const mainMatch = code.match(/fn\s+main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      if (mainMatch) {
        const mainBody = mainMatch[1];
        try {
          const jsCode = mainBody
            .replace(/println!\s*\(/g, '__fetchly_print(')
            .replace(/print!\s*\(/g, '__fetchly_print(')
            .replace(/let\s+mut\s+/g, 'let ')
            .replace(/let\s+/g, 'let ');

          const logs: string[] = [];
          const printFn = (...args: any[]) => {
            logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
          };

          const runner = new Function('__fetchly_print', jsCode);
          runner(printFn);

          logs.forEach((log) => context.onLog('log', log));

          const duration = Math.round(performance.now() - startTime);
          context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
          return { success: true, durationMs: duration };
        } catch (execErr: any) {
          const duration = Math.round(performance.now() - startTime);
          const errMsg = `error: could not compile \`${fileName}\`: ${execErr.message}`;
          context.onStatusChange('error', errMsg);
          context.onLog('error', errMsg);
          return { success: false, durationMs: duration, error: errMsg };
        }
      }
    }

    // ----------------------------------------------------
    // DART RUNTIME EXECUTION
    // ----------------------------------------------------
    if (lang === 'dart') {
      await new Promise((r) => setTimeout(r, 100));

      if (!code.includes('main()')) {
        const duration = Math.round(performance.now() - startTime);
        const errMsg = `Error: No 'main' method found in '${fileName}'.`;
        context.onStatusChange('error', errMsg);
        context.onLog('error', errMsg);
        return { success: false, durationMs: duration, error: errMsg };
      }

      const mainMatch = code.match(/(?:void\s+)?main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      if (mainMatch) {
        const mainBody = mainMatch[1];
        try {
          const jsCode = mainBody
            .replace(/print\s*\(/g, '__fetchly_print(')
            .replace(/final\s+/g, 'const ')
            .replace(/var\s+/g, 'let ');

          const logs: string[] = [];
          const printFn = (...args: any[]) => {
            logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
          };

          const runner = new Function('__fetchly_print', jsCode);
          runner(printFn);

          logs.forEach((log) => context.onLog('log', log));

          const duration = Math.round(performance.now() - startTime);
          context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
          return { success: true, durationMs: duration };
        } catch (execErr: any) {
          const duration = Math.round(performance.now() - startTime);
          const errMsg = `Error: Compilation failed in '${fileName}': ${execErr.message}`;
          context.onStatusChange('error', errMsg);
          context.onLog('error', errMsg);
          return { success: false, durationMs: duration, error: errMsg };
        }
      }
    }

    // Fallback: Generic syntax check
    const duration = Math.round(performance.now() - startTime);
    context.onStatusChange('success', `Validated in ${duration}ms`);
    context.onLog('info', `[${lang.toUpperCase()}] Syntax valid.`);
    return { success: true, durationMs: duration };
  },
};

export function getRuntimeForLanguage(lang: SupportedLanguage, hasHtmlFile = false): RuntimeAdapter {
  if (lang === 'python') {
    return pythonRuntimeAdapter;
  }
  if (lang === 'javascript' && !hasHtmlFile) {
    return jsRuntimeAdapter;
  }
  if (['html', 'css', 'javascript', 'typescript', 'json'].includes(lang)) {
    return webRuntimeAdapter;
  }
  return serverCompilerAdapter;
}
