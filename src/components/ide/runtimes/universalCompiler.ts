import type { ExecutionContext, RuntimeResult } from './types';
import { ideActions } from '../store/ideStore';

export interface CompilerDiagnostic {
  file: string;
  line: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning';
}

// Client-side rate limit state: 1 remote compile per 3 seconds
let lastRemoteCompileTimestamp = 0;

// Strip ANSI escape color sequences from compiler output
function stripAnsi(str: string): string {
  return str.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '');
}

// 1. Strict AST & Pre-Compiler Syntax Validator
export function validateSourceSyntax(code: string, fileName: string, lang: string): CompilerDiagnostic | null {
  const lines = code.split('\n');

  // Strip string literals to inspect bare code syntax
  const codeWithoutStrings = code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');

  // Check for invalid non-ASCII / unexpected symbols outside strings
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

  // Check for invalid scope tokens (e.g., :::, ::::, ::;) in C/C++
  if (lang === 'cpp' || lang === 'c') {
    for (let i = 0; i < lines.length; i++) {
      const lineWithoutStr = lines[i].replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');
      const trimmed = lineWithoutStr.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('/*')) continue;

      const multiColonMatch = lineWithoutStr.match(/:{3,}/);
      if (multiColonMatch && multiColonMatch.index !== undefined) {
        return {
          file: fileName,
          line: i + 1,
          column: multiColonMatch.index + 1,
          message: `error: expected unqualified-id before '${multiColonMatch[0]}' token`,
          severity: 'error',
        };
      }

      const colonSemiMatch = lineWithoutStr.match(/::;/);
      if (colonSemiMatch && colonSemiMatch.index !== undefined) {
        return {
          file: fileName,
          line: i + 1,
          column: colonSemiMatch.index + 1,
          message: `error: expected unqualified-id before ';' token`,
          severity: 'error',
        };
      }
    }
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

  // Semicolon checks for C-style languages
  if (['c', 'cpp', 'java', 'csharp', 'dart', 'php'].includes(lang)) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith('//') || line.startsWith('#') || line.startsWith('/*') || line.endsWith('*/')) continue;
      if (line.endsWith('{') || line.endsWith('}') || line.endsWith(':')) continue;
      if (line.startsWith('#include') || line.startsWith('import ') || line.startsWith('using ') || line.startsWith('package ')) continue;
      if (line.endsWith(';')) continue;
      if (/^(if|for|while|switch|catch)\s*\(/.test(line)) continue;
      if (/^(class|struct|namespace|enum|public|private|protected)\b/.test(line)) continue;
      if (/^(\w+\s+)*\w+\s*\([^)]*\)\s*$/.test(line)) continue;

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

// 2. Real Godbolt Compiler API Runner for C, C++, and Java
async function runWithGodboltCompiler(
  lang: 'cpp' | 'c' | 'java',
  code: string,
  fileName: string,
  context: ExecutionContext,
  startTime: number,
  stdinVal: string
): Promise<RuntimeResult> {
  // Check client-side rate limit: 1 remote run per 1.5 seconds
  const now = Date.now();
  if (now - lastRemoteCompileTimestamp < 1500) {
    const rateLimitMsg = 'Please wait 1.5 seconds between remote compile runs.';
    context.onStatusChange('error', rateLimitMsg);
    context.onLog('error', rateLimitMsg);
    return {
      success: false,
      durationMs: 0,
      error: rateLimitMsg,
    };
  }
  lastRemoteCompileTimestamp = now;

  const compilerId = lang === 'java' ? 'java2102' : 'g132';
  const userArgs = lang === 'c' ? '-x c' : '';
  const calmUnavailableMsg = 'The compiler service is busy or unavailable. Try again in a moment.';

  // In Godbolt, Java source is placed into example.java.
  // To allow standard classes like 'public class Main' without file-naming errors,
  // transform top-level 'public class' to 'class'.
  const processedCode = lang === 'java'
    ? code.replace(/\bpublic\s+class\s+(\w+)/g, 'class $1')
    : code;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    let res: Response;
    try {
      res = await fetch(`https://godbolt.org/api/compiler/${compilerId}/compile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          source: processedCode,
          options: {
            userArguments: userArgs,
            compilerOptions: { executorRequest: true },
            executeParameters: { args: [], stdin: stdinVal || '' },
          },
        }),
        signal: controller.signal,
      });
    } catch (networkOrTimeoutErr: any) {
      clearTimeout(timeout);
      context.onStatusChange('error', calmUnavailableMsg);
      context.onLog('error', calmUnavailableMsg);
      return {
        success: false,
        durationMs: Math.round(performance.now() - startTime),
        error: calmUnavailableMsg,
      };
    }

    clearTimeout(timeout);

    // Handle HTTP 429, 5xx, or non-200 responses calmly
    if (!res.ok) {
      context.onStatusChange('error', calmUnavailableMsg);
      context.onLog('error', calmUnavailableMsg);
      return {
        success: false,
        durationMs: Math.round(performance.now() - startTime),
        error: calmUnavailableMsg,
      };
    }

    const data = await res.json();
    const duration = Math.round(performance.now() - startTime);

    // Check if compilation failed via buildResult, code === -1, or error strings in stderr
    const buildResultErrors = Array.isArray(data.buildResult?.stderr) ? data.buildResult.stderr : [];
    const directStderrErrors = Array.isArray(data.stderr) ? data.stderr : [];
    const hasCompilerError =
      (data.buildResult && data.buildResult.code !== 0) ||
      data.code === -1 ||
      buildResultErrors.some((err: any) => /error:/i.test(err.text || '')) ||
      directStderrErrors.some((err: any) => /build failed|error:/i.test(err.text || ''));

    // Case 1: Compilation Failed
    if (hasCompilerError) {
      const rawErrors = buildResultErrors.length > 0 ? buildResultErrors : directStderrErrors;
      let firstErrorLine = 1;
      let firstErrorCol = 1;
      let errorSummary = 'Compilation failed';
      let errorIdentified = false;

      rawErrors.forEach((errObj: any) => {
        const clean = stripAnsi(errObj.text || '').trim();
        if (clean) {
          context.onLog('error', clean);
          if (!errorIdentified) {
            if (errObj.tag && errObj.tag.line) {
              firstErrorLine = errObj.tag.line;
              firstErrorCol = errObj.tag.column || 1;
              errorSummary = errObj.tag.text || clean;
              errorIdentified = true;
            } else {
              const match = clean.match(/(?:<source>|main\.\w+):(\d+):(\d+):\s*(error:.*)/i);
              if (match) {
                firstErrorLine = parseInt(match[1], 10);
                firstErrorCol = parseInt(match[2], 10);
                errorSummary = match[3];
                errorIdentified = true;
              }
            }
          }
        }
      });

      // If no detailed message matched, pick the first meaningful line
      if (!errorIdentified && rawErrors.length > 0) {
        const firstClean = stripAnsi(rawErrors[0].text || '').trim();
        if (firstClean) errorSummary = firstClean;
      }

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

    // Check runtime process exit code (any non-zero code is an execution error)
    if (data.code !== undefined && data.code !== 0) {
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
    context.onStatusChange('error', calmUnavailableMsg);
    context.onLog('error', calmUnavailableMsg);
    return {
      success: false,
      durationMs: Math.round(performance.now() - startTime),
      error: calmUnavailableMsg,
    };
  }
}

// 3. Main Universal Execution Engine
export async function executeUniversalLanguage(context: ExecutionContext): Promise<RuntimeResult> {
  const startTime = performance.now();
  const lang = context.entryFile.language;
  const code = context.entryFile.content;
  const fileName = context.entryFile.name;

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

  // Step 2: Handle C, C++, and Java -> Remote Compiler Explorer
  if (lang === 'cpp' || lang === 'c' || lang === 'java') {
    let userStdinValue = '';
    const needsInput = lang === 'java'
      ? /Scanner|System\.in|BufferedReader/.test(code)
      : /scanf|std::cin|gets|fgets/.test(code);
    if (needsInput) {
      context.onLog('system', '[WAITING FOR INPUT] Program requires stdin...');
      userStdinValue = await ideActions.requestStdin('Input:');
    }

    context.onStatusChange('running', `Compiling ${lang.toUpperCase()} via Compiler Explorer...`);
    return runWithGodboltCompiler(
      lang as 'cpp' | 'c' | 'java',
      code,
      fileName,
      context,
      startTime,
      userStdinValue
    );
  }

  // Step 3: Simulated Languages (C#, PHP, Ruby, Dart)
  // Disable Run and show syntax check notice. No fake simulation.
  if (['csharp', 'php', 'ruby', 'dart'].includes(lang)) {
    const duration = Math.round(performance.now() - startTime);
    const noticeMsg = 'Syntax check only: this language is not executed in the browser';
    context.onStatusChange('success', noticeMsg);
    context.onLog('info', `Syntax check passed for ${fileName}. ${noticeMsg}.`);
    return {
      success: true,
      durationMs: duration,
    };
  }

  // Unsupported language
  const duration = Math.round(performance.now() - startTime);
  const unsuppMsg = `Cannot execute '${fileName}': No runtime available for language '${lang}'.`;
  context.onStatusChange('error', unsuppMsg);
  context.onLog('error', unsuppMsg);
  return {
    success: false,
    durationMs: duration,
    error: unsuppMsg,
  };
}
