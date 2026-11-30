import type { ExecutionContext, RuntimeResult } from './types';
import { ideActions } from '../store/ideStore';
import { analyzeExpectedStdin } from './stdinAnalyzer';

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

// 1. Pre-Compiler Guard (Arabic tokens outside strings/comments + entry point check)
// Real syntax, semicolons, templates, comments, and multi-line statements are validated by GCC / JDK.
export function validateSourceSyntax(code: string, fileName: string, lang: string): CompilerDiagnostic | null {
  const lines = code.split('\n');

  // Strip comments and string literals before checking for stray non-ASCII/Arabic identifiers
  const stripCommentsAndStrings = (src: string) =>
    src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
      .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');

  const codeWithoutStrings = stripCommentsAndStrings(code);
  if (/[\u0600-\u06FF]/.test(codeWithoutStrings)) {
    for (let i = 0; i < lines.length; i++) {
      const lineWithoutStr = stripCommentsAndStrings(lines[i]);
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

  // Check required entry points
  if (lang === 'cpp' || lang === 'c') {
    if (!/\bmain\s*\(/.test(codeWithoutStrings)) {
      return { file: fileName, line: 1, column: 1, message: "undefined reference to `main' (ld error: entry point missing)", severity: 'error' };
    }
  } else if (lang === 'java') {
    if (!/\bmain\s*\(/.test(codeWithoutStrings)) {
      return { file: fileName, line: 1, column: 1, message: 'Error: Main method not found in class (public static void main(String[] args))', severity: 'error' };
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
    const stdinInfo = analyzeExpectedStdin(code, lang);
    if (stdinInfo.required) {
      const waitMsg = stdinInfo.expectedCount > 1 && !stdinInfo.hasLoopInput
        ? `[WAITING FOR INPUT] Program expects ${stdinInfo.expectedCount} inputs${stdinInfo.labels.length ? ` (${stdinInfo.labels.join(', ')})` : ''}...`
        : '[WAITING FOR INPUT] Program requires stdin...';
      context.onLog('system', waitMsg);
      userStdinValue = await ideActions.requestStdin(stdinInfo.promptText, stdinInfo.minCount, stdinInfo.labels);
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

  // Unsupported language (only real executable runtimes are allowed)
  const duration = Math.round(performance.now() - startTime);
  const unsuppMsg = `Cannot execute '${fileName}': No active execution runtime for language '${lang}'.`;
  context.onStatusChange('error', unsuppMsg);
  context.onLog('error', unsuppMsg);
  return {
    success: false,
    durationMs: duration,
    error: unsuppMsg,
  };
  return {
    success: false,
    durationMs: duration,
    error: unsuppMsg,
  };
}
