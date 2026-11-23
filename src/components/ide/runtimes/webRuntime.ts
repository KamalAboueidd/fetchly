import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';

export const webRuntimeAdapter: RuntimeAdapter = {
  id: 'web-runtime',
  name: 'Browser Web Engine',
  supportedLanguages: ['html', 'css', 'javascript', 'typescript', 'json'],
  executionTarget: 'browser-web',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    context.onStatusChange('running', 'Bundling files and initializing sandbox...');
    context.onLog('system', 'Building live preview frame...');

    try {
      const htmlFile = context.files.find((f) => f.name.endsWith('.html')) || {
        content: '<div id="root"></div>',
      };
      const cssFiles = context.files.filter((f) => f.name.endsWith('.css'));
      const jsFiles = context.files.filter((f) => f.name.endsWith('.js') || f.name.endsWith('.ts'));

      const combinedCss = cssFiles.map((c) => c.content).join('\n\n');
      const combinedJs = jsFiles.map((j) => j.content).join('\n\n');
      const sanitizedJs = combinedJs.replace(/<\/script>/gi, '<\\/script>');

      const srcDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    ${combinedCss}
  </style>
  <script>
    (function() {
      function forwardLog(level, args) {
        try {
          var formatted = Array.from(args).map(function(arg) {
            if (typeof arg === 'object' && arg !== null) {
              try { return JSON.stringify(arg, null, 2); } catch(e) { return String(arg); }
            }
            return String(arg);
          }).join(' ');

          window.parent.postMessage({
            type: 'FETCHLY_IDE_LOG',
            level: level,
            message: formatted,
            timestamp: new Date().toLocaleTimeString()
          }, '*');
        } catch(e) {}
      }

      var _log = console.log;
      var _warn = console.warn;
      var _error = console.error;
      var _info = console.info;

      console.log = function() { forwardLog('log', arguments); _log.apply(console, arguments); };
      console.warn = function() { forwardLog('warn', arguments); _warn.apply(console, arguments); };
      console.error = function() { forwardLog('error', arguments); _error.apply(console, arguments); };
      console.info = function() { forwardLog('info', arguments); _info.apply(console, arguments); };

      window.onerror = function(msg, src, line) {
        forwardLog('error', [msg + ' (Line ' + line + ')']);
        return false;
      };
    })();
  <\/script>
</head>
<body>
  ${htmlFile.content}
  <script>
    try {
      ${sanitizedJs}
    } catch(err) {
      console.error(err.message);
    }
  <\/script>
</body>
</html>`;

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Executed in ${duration}ms`);
      context.onLog('system', `Preview refreshed successfully in ${duration}ms`, duration);

      return {
        success: true,
        durationMs: duration,
        previewSrcDoc: srcDoc,
      };
    } catch (err: any) {
      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('error', err.message || 'Execution error');
      context.onLog('error', `Execution failed: ${err.message}`);
      return {
        success: false,
        durationMs: duration,
        error: err.message,
      };
    }
  },
};
