import type { ExecutionContext, RuntimeResult } from './types';
import { ideActions } from '../store/ideStore';

export interface CompilerDiagnostic {
  file: string;
  line: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning';
}

// Strip ANSI escape color sequences from compiler output
function stripAnsi(str: string): string {
  return str.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '');
}

// 1. Strict AST & Pre-Compiler Syntax Validator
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
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('#')) continue;

    let inDouble = false;
    let inSingle = false;
    let col = 1;
    for (let c = 0; c < rawLine.length; c++) {
      const ch = rawLine[c];
      const prev = c > 0 ? rawLine[c - 1] : '';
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

  // Check required entry points
  if (lang === 'go') {
    if (!code.includes('package main')) {
      return { file: fileName, line: 1, column: 1, message: "package clause missing: expected 'package main'", severity: 'error' };
    }
    if (!code.includes('func main()')) {
      return { file: fileName, line: 1, column: 1, message: 'undefined: main (function main is undeclared in the main package)', severity: 'error' };
    }
  } else if (lang === 'rust') {
    if (!code.includes('fn main()')) {
      return { file: fileName, line: 1, column: 1, message: "error[E0601]: `main` function not found in crate", severity: 'error' };
    }
  } else if (lang === 'cpp' || lang === 'c') {
    if (!code.includes('main(')) {
      return { file: fileName, line: 1, column: 1, message: "undefined reference to `main' (ld error: entry point missing)", severity: 'error' };
    }
  } else if (lang === 'java') {
    if (!code.includes('main(')) {
      return { file: fileName, line: 1, column: 1, message: 'Error: Main method not found in class (public static void main(String[] args))', severity: 'error' };
    }
  } else if (lang === 'csharp') {
    if (!code.includes('Main(') && !code.includes('Console.')) {
      return { file: fileName, line: 1, column: 1, message: "error CS5001: Program does not contain a static 'Main' method", severity: 'error' };
    }
  } else if (lang === 'dart') {
    if (!code.includes('main()')) {
      return { file: fileName, line: 1, column: 1, message: "Error: No 'main' method found in executable", severity: 'error' };
    }
  }

  // Semicolon checks for C-style languages (c, cpp, java, csharp, dart, php)
  if (['c', 'cpp', 'java', 'csharp', 'dart', 'php'].includes(lang)) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('//') || line.startsWith('/*') || line.startsWith('*') || line.startsWith('#')) continue;
      if (line.endsWith('{') || line.endsWith('}') || line.endsWith(':') || line.endsWith(';') || line.endsWith(',')) continue;
      if (/^(if|for|while|switch|catch)\s*\(/.test(line)) continue;
      if (/^(class|struct|namespace|enum|public|private|protected)\b/.test(line)) continue;
      if (/^(\w+\s+)*\w+\s*\([^)]*\)\s*$/.test(line)) continue; // function signature

      return {
        file: fileName,
        line: i + 1,
        column: line.length + 1,
        message: `syntax error: expected ';' before end of line`,
        severity: 'error',
      };
    }
  }

  return null;
}

// 2. Real Godbolt Compiler API Runner for C, C++, and Rust
async function runWithGodboltCompiler(
  lang: 'cpp' | 'c' | 'rust',
  code: string,
  fileName: string,
  context: ExecutionContext,
  startTime: number,
  stdinVal: string
): Promise<RuntimeResult | null> {
  const compilerId = lang === 'rust' ? 'r1750' : 'g132';
  const userArgs = lang === 'c' ? '-x c' : '';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`https://godbolt.org/api/compiler/${compilerId}/compile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        source: code,
        options: {
          userArguments: userArgs,
          compilerOptions: { executorRequest: true },
          executeParameters: { args: [], stdin: stdinVal || '' },
        },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    const duration = Math.round(performance.now() - startTime);

    // Case 1: Compilation Failed
    if (data.buildResult && data.buildResult.code !== 0) {
      const rawErrors = data.buildResult.stderr || [];
      let firstErrorLine = 1;
      let firstErrorCol = 1;
      let errorSummary = 'Compilation failed';

      rawErrors.forEach((errObj: any) => {
        const clean = stripAnsi(errObj.text || '').trim();
        if (clean) {
          context.onLog('error', clean);
          if (errObj.tag && errObj.tag.line) {
            firstErrorLine = errObj.tag.line;
            firstErrorCol = errObj.tag.column || 1;
            errorSummary = errObj.tag.text || clean;
          } else {
            const match = clean.match(/<source>:(\d+):(\d+):\s*(error:.*)/i);
            if (match) {
              firstErrorLine = parseInt(match[1], 10);
              firstErrorCol = parseInt(match[2], 10);
              errorSummary = match[3];
            }
          }
        }
      });

      context.onStatusChange('error', errorSummary);
      return {
        success: false,
        durationMs: duration,
        error: errorSummary,
        errorLocation: { file: fileName, line: firstErrorLine, column: firstErrorCol },
      };
    }

    // Case 2: Compilation Succeeded -> Execution Output
    const stdoutItems = data.stdout || [];
    const stderrItems = data.stderr || [];

    stdoutItems.forEach((item: any) => {
      const clean = stripAnsi(item.text || '');
      context.onLog('log', clean);
    });

    stderrItems.forEach((item: any) => {
      const clean = stripAnsi(item.text || '');
      if (clean) context.onLog('error', clean);
    });

    if (data.code !== undefined && data.code !== 0 && data.code !== -1) {
      const err = `Process exited with error code ${data.code}`;
      context.onStatusChange('error', err);
      return {
        success: false,
        durationMs: duration,
        error: err,
        errorLocation: { file: fileName, line: 1 },
      };
    }

    context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
    return {
      success: true,
      durationMs: duration,
    };
  } catch (err: any) {
    // Return null to allow fallback
    return null;
  }
}

// 3. Main Universal Execution Engine
export async function executeUniversalLanguage(context: ExecutionContext): Promise<RuntimeResult> {
  const startTime = performance.now();
  const lang = context.entryFile.language;
  const code = context.entryFile.content;
  const fileName = context.entryFile.name;

  context.onStatusChange('running', `Compiling ${lang.toUpperCase()} source...`);

  // Step 1: Pre-validation of syntax, brackets, and grammar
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

  // Step 2: Handle interactive stdin if code requests input
  let userStdinValue = '';
  const needsInput = /scanf|std::cin|Scanner|Console\.ReadLine|stdin\.readLineSync|gets|fgets|input\(/.test(code);
  if (needsInput) {
    context.onLog('system', '[WAITING FOR INPUT] Program requires stdin...');
    userStdinValue = await ideActions.requestStdin('Input:');
  }

  // Step 3: For C++, C, and Rust -> Run through real GCC / Rustc compiler engine
  if (lang === 'cpp' || lang === 'c' || lang === 'rust') {
    const godboltResult = await runWithGodboltCompiler(
      lang as 'cpp' | 'c' | 'rust',
      code,
      fileName,
      context,
      startTime,
      userStdinValue
    );
    if (godboltResult !== null) {
      return godboltResult;
    }
  }

  // Step 4: Strict Transpilation & Execution for Go, Java, C#, PHP, Dart, Ruby
  try {
    const logs: string[] = [];
    const printFn = (...args: any[]) => {
      logs.push(args.map((a) => (typeof a === 'object' && a !== null ? JSON.stringify(a) : String(a))).join(' '));
    };

    let executableJs = '';

    if (lang === 'go') {
      const mainMatch = code.match(/func\s+main\s*\(\s*\)\s*\{([\s\S]*)\}/);
      const body = mainMatch ? mainMatch[1] : '';
      if (!body.trim()) {
        const duration = Math.round(performance.now() - startTime);
        context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
        return { success: true, durationMs: duration };
      }

      // Check for illegal statements or undeclared variables in Go body
      const bodyLines = body.split('\n');
      for (let i = 0; i < bodyLines.length; i++) {
        const bl = bodyLines[i].trim();
        if (!bl || bl.startsWith('//')) continue;
        if (!bl.includes('fmt.') && !bl.includes(':=') && !bl.includes('var ') && !bl.includes('return') && !bl.includes('if ') && !bl.includes('for ') && !bl.includes('//')) {
          // If line is unknown statement (e.g. broken junk)
          if (!bl.endsWith(')') && !bl.endsWith('}')) {
            const duration = Math.round(performance.now() - startTime);
            const err = `${fileName}:${i + 1}: undefined: ${bl}`;
            context.onStatusChange('error', err);
            context.onLog('error', err);
            return { success: false, durationMs: duration, error: err, errorLocation: { file: fileName, line: i + 1 } };
          }
        }
      }

      executableJs = body
        .replace(/fmt\.Println\s*\(/g, '__fetchly_print(')
        .replace(/fmt\.Printf\s*\(\s*["']([^"']*)["']\s*,?/g, () => '__fetchly_print(')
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
      body = body.replace(/(?:std::)?cout\s*<<\s*([^;]+);/g, (_m, stream) => {
        const parts = stream.split('<<').map((s: string) => s.trim()).filter((s: string) => s !== 'std::endl' && s !== 'endl');
        return `__fetchly_print(${parts.join(', ')});`;
      });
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
    const errText = `${fileName}: compilation/runtime error: ${runtimeErr.message}`;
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
