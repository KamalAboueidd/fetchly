import type { ExecutionContext, RuntimeResult } from './types';

// Default watchdog timeout for browser script execution
export const JS_EXECUTION_TIMEOUT_MS = 5000;

/**
 * Strips ES module export/import statements and ensures top-level async IIFEs
 * are awaited so `AsyncFunction` captures all async logs before exiting.
 */
export function prepareCodeForSandbox(code: string): string {
  let out = code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"]\s*;?\s*$/gm, '')
    .replace(/^\s*import\s+['"][^'"]+['"]\s*;?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm, '')
    .replace(/^\s*export\s*\{[^}]*\}\s*;?\s*$/gm, '');

  // Ensure trailing/standalone `(async () => ...)` or `(async function ...)` is awaited
  out = out.replace(/(^|\n)([ \t]*)(?!await\b)(\(async\s*(?:\(|function\b))/g, '$1$2await $3');
  return out;
}

export interface SandboxExecutionOptions {
  code: string;
  fileName: string;
  context: ExecutionContext;
  startTime: number;
  timeoutMs?: number;
}

/**
 * Executes JavaScript code in an isolated sandboxed iframe.
 * Sandbox attributes: allow-scripts ONLY.
 * NO allow-same-origin (gives iframe origin "null", preventing access to parent cookies, localStorage, and DOM).
 * NO allow-forms.
 * NO allow-modals.
 * NO allow-top-navigation.
 * Watchdog terminates execution after JS_EXECUTION_TIMEOUT_MS (5s).
 */
export function executeInSandbox({
  code,
  fileName,
  context,
  startTime,
  timeoutMs: customTimeoutMs,
}: SandboxExecutionOptions): Promise<RuntimeResult> {
  const timeoutMs = typeof customTimeoutMs === 'number' && customTimeoutMs > 0 ? customTimeoutMs : JS_EXECUTION_TIMEOUT_MS;
  const timeoutSeconds = Math.round(timeoutMs / 1000);
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve({
        success: false,
        durationMs: 0,
        error: 'Execution environment does not support DOM window',
      });
      return;
    }

    const executionId = 'exec_' + Math.random().toString(36).slice(2) + '_' + Date.now();
    let settled = false;
    let timeoutId: any = null;

    // 1. Create sandboxed iframe with position off-screen (never display:none, which stops script execution in Safari/WebKit)
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '-9999px';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.border = 'none';

    function cleanup() {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      window.removeEventListener('message', handleMessage);
      try {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      } catch {}
    }

    function handleMessage(event: MessageEvent) {
      const data = event.data;
      if (!data || typeof data !== 'object' || data.execId !== executionId) {
        return;
      }

      // Render strictly as text, never as HTML
      if (data.type === 'FETCHLY_SANDBOX_LOG') {
        const level = data.level === 'error' ? 'error' : data.level === 'warn' ? 'warn' : data.level === 'info' ? 'info' : 'log';
        const rawMsg = data.message !== undefined && data.message !== null ? String(data.message) : '';
        context.onLog(level, rawMsg);
      } else if (data.type === 'FETCHLY_SANDBOX_DONE') {
        if (settled) return;
        settled = true;
        cleanup();

        const duration = Math.round(performance.now() - startTime);
        if (data.success) {
          context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);
          resolve({
            success: true,
            durationMs: duration,
          });
        } else {
          const errMsg = data.error ? String(data.error) : 'Runtime execution error';
          const line = typeof data.line === 'number' ? data.line : 1;
          const col = typeof data.column === 'number' ? data.column : 1;
          const formattedErr = `${fileName}:${line}:${col}: ${errMsg}`;
          context.onStatusChange('error', formattedErr);
          resolve({
            success: false,
            durationMs: duration,
            error: errMsg,
            errorLocation: { file: fileName, line, column: col },
          });
        }
      }
    }

    window.addEventListener('message', handleMessage);

    // Watchdog timer: terminate after timeout (default 5 seconds or user configured timeout)
    timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();

      const timeoutMsg = `Stopped: the program ran longer than ${timeoutSeconds} seconds`;
      context.onStatusChange('error', timeoutMsg);
      context.onLog('error', timeoutMsg);

      resolve({
        success: false,
        durationMs: timeoutMs,
        error: timeoutMsg,
      });
    }, timeoutMs);

    // Prepare iframe HTML payload with text sanitization
    const preparedCode = prepareCodeForSandbox(code);
    const safeExecId = JSON.stringify(executionId);
    const safeCode = JSON.stringify(preparedCode).replace(/<\/script/gi, '<\\/script');

    const htmlContent = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body>
<script>
(function() {
  var execId = ${safeExecId};

  function safePost(type, payload) {
    payload.type = type;
    payload.execId = execId;
    try {
      window.parent.postMessage(payload, '*');
    } catch(e) {}
  }

  function formatArg(arg) {
    if (arg === null) return 'null';
    if (arg === undefined) return 'undefined';
    if (typeof arg === 'object') {
      try {
        return JSON.stringify(arg, null, 2);
      } catch(err) {
        return String(arg);
      }
    }
    return String(arg);
  }

  var customConsole = {
    log: function() {
      var args = Array.prototype.slice.call(arguments);
      safePost('FETCHLY_SANDBOX_LOG', { level: 'log', message: args.map(formatArg).join(' ') });
    },
    info: function() {
      var args = Array.prototype.slice.call(arguments);
      safePost('FETCHLY_SANDBOX_LOG', { level: 'info', message: args.map(formatArg).join(' ') });
    },
    warn: function() {
      var args = Array.prototype.slice.call(arguments);
      safePost('FETCHLY_SANDBOX_LOG', { level: 'warn', message: args.map(formatArg).join(' ') });
    },
    error: function() {
      var args = Array.prototype.slice.call(arguments);
      safePost('FETCHLY_SANDBOX_LOG', { level: 'error', message: args.map(function(a) { return (a && a.stack) ? a.stack : formatArg(a); }).join(' ') });
    }
  };

  window.console = customConsole;

  window.onerror = function(msg, url, line, col, err) {
    var text = (err && err.stack) ? err.stack : String(msg);
    customConsole.error(text);
    safePost('FETCHLY_SANDBOX_DONE', {
      success: false,
      error: String(msg),
      line: line || 1,
      column: col || 1
    });
    return true;
  };

  window.onunhandledrejection = function(e) {
    var reason = e.reason;
    var text = (reason && reason.stack) ? reason.stack : String(reason);
    customConsole.error('Unhandled Promise Rejection: ' + text);
    safePost('FETCHLY_SANDBOX_DONE', {
      success: false,
      error: (reason && reason.message) ? reason.message : 'Unhandled Promise Rejection',
      line: 1,
      column: 1
    });
  };

  try {
    var userFn;
    try {
      var AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      userFn = new AsyncFunction('console', 'fetch', ${safeCode});
    } catch(fnErr) {
      userFn = new Function('console', 'fetch', ${safeCode});
    }

    var returned = userFn(customConsole, window.fetch ? window.fetch.bind(window) : undefined);
    if (returned && typeof returned.then === 'function') {
      returned.then(function() {
        safePost('FETCHLY_SANDBOX_DONE', { success: true });
      }).catch(function(err) {
        var text = (err && err.stack) ? err.stack : String(err);
        customConsole.error(text);
        safePost('FETCHLY_SANDBOX_DONE', {
          success: false,
          error: (err && err.message) ? err.message : String(err),
          line: 1,
          column: 1
        });
      });
    } else {
      safePost('FETCHLY_SANDBOX_DONE', { success: true });
    }
  } catch(syncErr) {
    var text = (syncErr && syncErr.stack) ? syncErr.stack : String(syncErr);
    customConsole.error(text);
    var line = 1;
    var col = 1;
    if (syncErr.stack) {
      var m = syncErr.stack.match(/<anonymous>:(\\d+):(\\d+)/) || syncErr.stack.match(/eval:(\\d+):(\\d+)/);
      if (m) {
        line = Math.max(1, parseInt(m[1], 10) - 2);
        col = parseInt(m[2], 10) || 1;
      }
    }
    safePost('FETCHLY_SANDBOX_DONE', {
      success: false,
      error: syncErr.message || String(syncErr),
      line: line,
      column: col
    });
  }
})();
${'</' + 'script>'}
</body>
</html>`;

    document.body.appendChild(iframe);
    iframe.srcdoc = htmlContent;
  });
}
