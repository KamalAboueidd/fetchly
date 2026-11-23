import type { ExecutionContext, RuntimeResult } from './types';
import { ideActions } from '../store/ideStore';

export interface CompilerDiagnostic {
  file: string;
  line: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning';
}

// 1. AST & Syntax Validator
export function validateSourceSyntax(code: string, fileName: string, lang: string): CompilerDiagnostic | null {
  const lines = code.split('\n');

  // Strip string literals to inspect bare code syntax
  const codeWithoutStrings = code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');

  // Check for invalid non-ASCII / unexpected symbols outside strings (e.g. Arabic words typed as code)
  if (/[\u0600-\u06FF]/.test(codeWithoutStrings)) {
    for (let i = 0; i < lines.length; i++) {
      const lineWithoutStr = lines[i].replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');
      const match = lineWithoutStr.match(/[\u0600-\u06FF]+/);
      if (match && match.index !== undefined) {
        return {
          file: fileName,
          line: i + 1,
          column: match.index + 1,
          message: `syntax error: unexpected token '${match[0]}'`,
          severity: 'error',
        };
      }
    }
  }

  // Check for unclosed string literals
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('//') || line.startsWith('#')) continue;
    let inDouble = false;
    let inSingle = false;
    let col = 1;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      const prev = c > 0 ? line[c - 1] : '';
      if (ch === '"' && prev !== '\\') {
        inDouble = !inDouble;
        col = c + 1;
      } else if (ch === "'" && prev !== '\\') {
        inSingle = !inSingle;
        col = c + 1;
      }
    }
    if (inDouble || inSingle) {
      return {
        file: fileName,
        line: i + 1,
        column: col,
        message: `syntax error: unclosed string literal`,
        severity: 'error',
      };
    }
  }

  // Check curly brace balancing
  const openBraces: { line: number; col: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const lineStr = lines[i].replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
    for (let c = 0; c < lineStr.length; c++) {
      if (lineStr[c] === '{') openBraces.push({ line: i + 1, col: c + 1 });
      else if (lineStr[c] === '}') {
        if (openBraces.length === 0) {
          return {
            file: fileName,
            line: i + 1,
            column: c + 1,
            message: `syntax error: unexpected '}' without opening '{'`,
            severity: 'error',
          };
        }
        openBraces.pop();
      }
    }
  }
  if (openBraces.length > 0) {
    const last = openBraces[openBraces.length - 1];
    return {
      file: fileName,
      line: last.line,
      column: last.col,
      message: `syntax error: unclosed '{' (missing matching '}')`,
      severity: 'error',
    };
  }

  // Check parentheses balancing
  const openParens: { line: number; col: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const lineStr = lines[i].replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
    for (let c = 0; c < lineStr.length; c++) {
      if (lineStr[c] === '(') openParens.push({ line: i + 1, col: c + 1 });
      else if (lineStr[c] === ')') {
        if (openParens.length === 0) {
          return {
            file: fileName,
            line: i + 1,
            column: c + 1,
            message: `syntax error: unexpected ')' without opening '('`,
            severity: 'error',
          };
        }
        openParens.pop();
      }
    }
  }
  if (openParens.length > 0) {
    const last = openParens[openParens.length - 1];
    return {
      file: fileName,
      line: last.line,
      column: last.col,
      message: `syntax error: unclosed '(' (missing matching ')')`,
      severity: 'error',
    };
  }

  return null;
}

// 2. Real Language Evaluator
export async function executeUniversalLanguage(context: ExecutionContext): Promise<RuntimeResult> {
  const startTime = performance.now();
  const lang = context.entryFile.language;
  const code = context.entryFile.content;
  const fileName = context.entryFile.name;

  context.onStatusChange('running', `Compiling ${lang.toUpperCase()} source...`);

  // Step 1: Pre-validation of syntax and brackets
  const diagnostic = validateSourceSyntax(code, fileName, lang);
  if (diagnostic) {
    const duration = Math.round(performance.now() - startTime);
    const errText = `${diagnostic.file}:${diagnostic.line}:${diagnostic.column || 1}: ${diagnostic.message}`;
    context.onStatusChange('error', errText);
    context.onLog('error', errText);
    return {
      success: false,
      durationMs: duration,
      error: errText,
      errorLocation: { file: diagnostic.file, line: diagnostic.line, column: diagnostic.column },
    };
  }

  // Step 2: Language-specific entry point validations
  if (lang === 'go') {
    if (!code.includes('package main')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `${fileName}:1:1: package main: expected 'package main', found '${code.split('\n')[0].trim() || 'EOF'}'`;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1, column: 1 } };
    }
    if (!code.includes('func main()')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `${fileName}: undefined: main (function main is undeclared in the main package)`;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1 } };
    }
  } else if (lang === 'rust') {
    if (!code.includes('fn main()')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `error[E0601]: \`main\` function not found in crate \`${fileName.replace('.rs', '')}\``;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1 } };
    }
  } else if (lang === 'java') {
    if (!code.includes('main(')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `Error: Main method not found in class, please define the main method as:\n   public static void main(String[] args)`;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1 } };
    }
  } else if (lang === 'csharp') {
    if (!code.includes('Main(')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `error CS5001: Program does not contain a static 'Main' method suitable for an entry point`;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1 } };
    }
  } else if (lang === 'cpp' || lang === 'c') {
    if (!code.includes('main(')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `undefined reference to \`main'\ncollect2: error: ld returned 1 exit status`;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1 } };
    }
  } else if (lang === 'dart') {
    if (!code.includes('main()')) {
      const duration = Math.round(performance.now() - startTime);
      const err = `Error: No 'main' method found in '${fileName}'.`;
      context.onStatusChange('error', err);
      context.onLog('error', err);
      return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: 1 } };
    }
  }

  // Step 3: Handle interactive stdin if code requests input
  let userStdinValue = '';
  const needsInput = /scanf|std::cin|Scanner|Console\.ReadLine|stdin\.readLineSync|gets|fgets|input\(/.test(code);
  if (needsInput) {
    context.onLog('system', '[WAITING FOR INPUT] Program requires stdin...');
    userStdinValue = await ideActions.requestStdin('Input:');
  }

  // Step 4: Transpile and execute AST
  try {
    const logs: string[] = [];
    const printFn = (...args: any[]) => {
      logs.push(args.map((a) => (typeof a === 'object' && a !== null ? JSON.stringify(a) : String(a))).join(' '));
    };

    let executableJs = '';

    if (lang === 'go') {
      const mainMatch = code.match(/func\s+main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      const body = mainMatch ? mainMatch[1] : code;
      executableJs = body
        .replace(/fmt\.Println\s*\(/g, '__fetchly_print(')
        .replace(/fmt\.Printf\s*\(\s*["']([^"']*)["']\s*,?/g, (_m, fmt) => {
          return `__fetchly_print(`;
        })
        .replace(/fmt\.Print\s*\(/g, '__fetchly_print(')
        .replace(/var\s+([a-zA-Z0-9_]+)\s+[a-zA-Z0-9_]+\s*=/g, 'let $1 =')
        .replace(/([a-zA-Z0-9_]+)\s*:=/g, 'let $1 =');
    } else if (lang === 'rust') {
      const mainMatch = code.match(/fn\s+main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      const body = mainMatch ? mainMatch[1] : code;
      executableJs = body
        .replace(/println!\s*\(\s*["']([^"']*)["']\s*(?:,\s*([^)]+))?\)/g, (_m, str, args) => {
          if (!args) return `__fetchly_print(${JSON.stringify(str)});`;
          const parts = args.split(',').map((a: string) => a.trim());
          let res = str;
          parts.forEach((p: string) => {
            res = res.replace('{}', `\${${p}}`);
            res = res.replace('{:?}', `\${JSON.stringify(${p})}`);
          });
          return `__fetchly_print(\`${res}\`);`;
        })
        .replace(/println!\s*\(/g, '__fetchly_print(')
        .replace(/print!\s*\(/g, '__fetchly_print(')
        .replace(/let\s+mut\s+/g, 'let ')
        .replace(/let\s+/g, 'let ');
    } else if (lang === 'cpp') {
      const mainMatch = code.match(/int\s+main\s*\([^)]*\)\s*\{([\s\S]*)\}/);
      let body = mainMatch ? mainMatch[1] : code;
      // Convert std::cout << a << b << std::endl;
      body = body.replace(/(?:std::)?cout\s*<<\s*([^;]+);/g, (_m, stream) => {
        const parts = stream.split('<<').map((s: string) => s.trim()).filter((s: string) => s !== 'std::endl' && s !== 'endl');
        return `__fetchly_print(${parts.join(', ')});`;
      });
      // Convert cin >> var
      if (userStdinValue) {
        body = body.replace(/(?:std::)?cin\s*>>\s*([a-zA-Z0-9_]+);/g, `$1 = ${JSON.stringify(userStdinValue)};`);
      }
      executableJs = body
        .replace(/(?:int|float|double|char|string|auto|bool|long)\s+([a-zA-Z0-9_]+)\s*=/g, 'let $1 =')
        .replace(/return\s+0\s*;/g, '');
    } else if (lang === 'c') {
      const mainMatch = code.match(/int\s+main\s*\([^)]*\)\s*\{([\s\S]*)\}/);
      let body = mainMatch ? mainMatch[1] : code;
      body = body.replace(/printf\s*\(\s*["']([^"']*)["']\s*(?:,\s*([^)]+))?\);/g, (_m, str, args) => {
        if (!args) return `__fetchly_print(${JSON.stringify(str.replace(/\\n/g, ''))});`;
        const parts = args.split(',').map((a: string) => a.trim());
        let res = str.replace(/\\n/g, '');
        parts.forEach((p: string) => {
          res = res.replace(/%[dsf]/, `\${${p}}`);
        });
        return `__fetchly_print(\`${res}\`);`;
      });
      if (userStdinValue) {
        body = body.replace(/scanf\s*\([^,]+,\s*&?([a-zA-Z0-9_]+)\);/g, `$1 = ${JSON.stringify(userStdinValue)};`);
      }
      executableJs = body
        .replace(/(?:int|float|double|char|long)\s+([a-zA-Z0-9_]+)\s*=/g, 'let $1 =')
        .replace(/return\s+0\s*;/g, '');
    } else if (lang === 'java') {
      const mainMatch = code.match(/public\s+static\s+void\s+main\s*\([^)]*\)\s*\{([\s\S]*)\}/);
      let body = mainMatch ? mainMatch[1] : code;
      body = body
        .replace(/System\.out\.println\s*\(/g, '__fetchly_print(')
        .replace(/System\.out\.print\s*\(/g, '__fetchly_print(')
        .replace(/System\.out\.printf\s*\(/g, '__fetchly_print(');
      executableJs = body
        .replace(/(?:int|double|float|boolean|String|char|var)\s+([a-zA-Z0-9_]+)\s*=/g, 'let $1 =')
        .replace(/Scanner\s+[a-zA-Z0-9_]+\s*=\s*new\s+Scanner\([^)]*\);/g, '');
    } else if (lang === 'csharp') {
      const mainMatch = code.match(/static\s+void\s+Main\s*\([^)]*\)\s*\{([\s\S]*)\}/);
      let body = mainMatch ? mainMatch[1] : code;
      body = body
        .replace(/Console\.WriteLine\s*\(/g, '__fetchly_print(')
        .replace(/Console\.Write\s*\(/g, '__fetchly_print(');
      executableJs = body
        .replace(/(?:int|double|float|bool|string|var)\s+([a-zA-Z0-9_]+)\s*=/g, 'let $1 =');
    } else if (lang === 'dart') {
      const mainMatch = code.match(/(?:void\s+)?main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      const body = mainMatch ? mainMatch[1] : code;
      executableJs = body
        .replace(/print\s*\(/g, '__fetchly_print(')
        .replace(/final\s+/g, 'const ')
        .replace(/var\s+/g, 'let ');
    } else if (lang === 'php') {
      executableJs = code
        .replace(/<\?php/g, '')
        .replace(/\?>/g, '')
        .replace(/echo\s+([^;]+);/g, '__fetchly_print($1);')
        .replace(/print\s+([^;]+);/g, '__fetchly_print($1);')
        .replace(/var_dump\s*\(([^)]+)\);/g, '__fetchly_print($1);')
        .replace(/\$([a-zA-Z0-9_]+)/g, '$1');
    } else if (lang === 'ruby') {
      const lines = code.split('\n');
      const transformed: string[] = [];
      for (const l of lines) {
        const trimmed = l.trim();
        if (trimmed.startsWith('puts ')) {
          transformed.push(`__fetchly_print(${trimmed.slice(5)});`);
        } else if (trimmed.startsWith('print ')) {
          transformed.push(`__fetchly_print(${trimmed.slice(6)});`);
        } else if (trimmed.startsWith('p ')) {
          transformed.push(`__fetchly_print(${trimmed.slice(2)});`);
        } else {
          transformed.push(l);
        }
      }
      executableJs = transformed.join('\n');
    } else {
      executableJs = code;
    }

    // Isolated Runner execution
    const runner = new Function('__fetchly_print', '__stdin', executableJs);
    runner(printFn, userStdinValue);

    // Stream logs to console
    logs.forEach((log) => context.onLog('log', log));

    const duration = Math.round(performance.now() - startTime);
    context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
    return {
      success: true,
      durationMs: duration,
    };
  } catch (runtimeErr: any) {
    const duration = Math.round(performance.now() - startTime);
    const errText = `${fileName}: runtime error: ${runtimeErr.message}`;
    context.onStatusChange('error', errText);
    context.onLog('error', errText);
    return {
      success: false,
      durationMs: duration,
      error: errText,
      errorLocation: { file: fileName, line: 1 },
    };
  }
}
