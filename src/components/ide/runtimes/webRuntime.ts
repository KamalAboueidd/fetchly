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
      const htmlFile = context.files.find((f) => f.name.endsWith('.html'));
      const cssFiles = context.files.filter((f) => f.name.endsWith('.css'));
      const jsFiles = context.files.filter((f) => f.name.endsWith('.js') || f.name.endsWith('.ts'));

      const combinedCss = cssFiles.map((c) => c.content).join('\n\n');
      const combinedJs = jsFiles.map((j) => j.content).join('\n\n');

      // Build the console interceptor script that forwards logs to parent
      const consoleInterceptor = `
(function(){
  var _log = console.log;
  var _warn = console.warn;
  var _error = console.error;
  var _info = console.info;

  function send(level, args) {
    try {
      var parts = [];
      for (var i = 0; i < args.length; i++) {
        var a = args[i];
        if (a && typeof a === 'object') {
          try { parts.push(JSON.stringify(a, null, 2)); } catch(e) { parts.push(String(a)); }
        } else {
          parts.push(String(a));
        }
      }
      window.parent.postMessage({
        type: 'FETCHLY_IDE_LOG',
        level: level,
        message: parts.join(' ')
      }, '*');
    } catch(e) {}
  }

  console.log = function() { send('log', arguments); _log.apply(console, arguments); };
  console.warn = function() { send('warn', arguments); _warn.apply(console, arguments); };
  console.error = function() { send('error', arguments); _error.apply(console, arguments); };
  console.info = function() { send('info', arguments); _info.apply(console, arguments); };

  window.onerror = function(msg, src, line, col, err) {
    send('error', [msg + ' (line ' + line + ')']);
    return false;
  };

  window.addEventListener('unhandledrejection', function(e) {
    send('error', ['Unhandled Promise Rejection: ' + (e.reason ? e.reason.message || e.reason : 'unknown')]);
  });
})();`;

      let htmlContent = '';
      let bodyContent = '';

      if (htmlFile) {
        // If we have an HTML file, inject CSS and JS into it
        htmlContent = htmlFile.content;
        
        // Check if HTML already has full structure
        if (htmlContent.includes('<html') || htmlContent.includes('<!DOCTYPE')) {
          // Full HTML document - inject our console interceptor and combined assets
          const styleTag = combinedCss ? `<style>\n${combinedCss}\n</style>` : '';
          const scriptTag = combinedJs ? `<script>\ntry {\n${combinedJs}\n} catch(err) { console.error(err.message); }\n<\/script>` : '';
          
          // Inject interceptor right after <head> or at beginning
          if (htmlContent.includes('<head>')) {
            htmlContent = htmlContent.replace('<head>', `<head>\n<script>${consoleInterceptor}<\/script>`);
          } else if (htmlContent.includes('<html')) {
            htmlContent = htmlContent.replace(/<html[^>]*>/, `$&\n<head><script>${consoleInterceptor}<\/script></head>`);
          }

          // If CSS files exist separately (not linked), inject style before </head>
          if (combinedCss && !htmlContent.includes('<link')) {
            htmlContent = htmlContent.replace('</head>', `${styleTag}\n</head>`);
          } else if (combinedCss) {
            // Has link tags - still inject combined CSS
            htmlContent = htmlContent.replace('</head>', `${styleTag}\n</head>`);
          }

          // If JS files exist separately (not script-src'd), inject before </body>
          if (combinedJs && !htmlContent.includes('<script src=')) {
            htmlContent = htmlContent.replace('</body>', `${scriptTag}\n</body>`);
          } else if (combinedJs) {
            // Has script src - replace with inline combined JS
            // Remove old script src references and add inline
            htmlContent = htmlContent.replace(/<script\s+src=["'][^"']*["']\s*>\s*<\/script>/gi, '');
            htmlContent = htmlContent.replace('</body>', `${scriptTag}\n</body>`);
          }
        } else {
          // Partial HTML (just body content)
          htmlContent = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<script>${consoleInterceptor}<\/script>
<style>${combinedCss}</style>
</head>
<body>
${htmlFile.content}
<script>
try {
${combinedJs}
} catch(err) { console.error(err.message); }
<\/script>
</body>
</html>`;
        }
      } else {
        // No HTML file - create a minimal wrapper for JS/TS only execution
        htmlContent = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<script>${consoleInterceptor}<\/script>
${combinedCss ? `<style>${combinedCss}</style>` : ''}
</head>
<body>
<script>
try {
${combinedJs}
} catch(err) { console.error(err.message); }
<\/script>
</body>
</html>`;
      }

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Executed in ${duration}ms`);
      context.onLog('system', `Preview refreshed successfully in ${duration}ms`, duration);

      return {
        success: true,
        durationMs: duration,
        previewSrcDoc: htmlContent,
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
