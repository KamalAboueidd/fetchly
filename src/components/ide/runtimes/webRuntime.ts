import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';

function validateJavaScript(code: string, fileName: string): string | null {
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

export const webRuntimeAdapter: RuntimeAdapter = {
  id: 'web-runtime',
  name: 'Browser Web Engine',
  supportedLanguages: ['html', 'css', 'javascript', 'typescript', 'json'],
  executionTarget: 'browser-web',

  async execute(context: ExecutionContext): Promise<RuntimeResult> {
    const startTime = performance.now();
    context.onStatusChange('running', 'Building sandbox...');

    try {
      const htmlFile = context.files.find((f) => f.name.endsWith('.html'));
      const cssFiles = context.files.filter((f) => f.name.endsWith('.css'));
      const jsFiles = context.files.filter((f) => f.name.endsWith('.js') || f.name.endsWith('.ts'));

      // 1. Strict Syntax Pre-Validation
      for (const file of jsFiles) {
        const syntaxErr = validateJavaScript(file.content, file.name);
        if (syntaxErr) {
          const duration = Math.round(performance.now() - startTime);
          context.onStatusChange('error', syntaxErr);
          context.onLog('error', syntaxErr);
          return {
            success: false,
            durationMs: duration,
            error: syntaxErr,
          };
        }
      }

      const combinedCss = cssFiles.map((c) => c.content).join('\n\n');
      const combinedJs = jsFiles.map((j) => j.content).join('\n\n');
      const safeJs = combinedJs.replace(/<\/script/gi, '<\\/script');

      // Console & Error Interceptor
      const interceptor = [
        '(function(){',
        'var o=console.log,w=console.warn,e=console.error,i=console.info;',
        'function send(l,args){try{var p=[];for(var x=0;x<args.length;x++){var v=args[x];',
        'if(v&&typeof v==="object"){try{p.push(JSON.stringify(v,null,2))}catch(ex){p.push(String(v))}}',
        'else{p.push(String(v))}}',
        'window.parent.postMessage({type:"FETCHLY_IDE_LOG",level:l,message:p.join(" ")},"*")',
        '}catch(ex){}}',
        'console.log=function(){send("log",arguments);o.apply(console,arguments)};',
        'console.warn=function(){send("warn",arguments);w.apply(console,arguments)};',
        'console.error=function(){send("error",arguments);e.apply(console,arguments)};',
        'console.info=function(){send("info",arguments);i.apply(console,arguments)};',
        'window.addEventListener("error",function(ev){',
        'var m=(ev&&ev.message)?ev.message:"Script error";',
        'if(ev&&ev.lineno)m+=" (line "+ev.lineno+(ev.colno?":"+ev.colno:"")+")";',
        'send("error",[m]);',
        '});',
        'window.addEventListener("unhandledrejection",function(ev){',
        'var m=(ev&&ev.reason&&(ev.reason.message||ev.reason.stack))?ev.reason.message:String(ev.reason);',
        'send("error",["Unhandled Promise Rejection: "+m]);',
        '});',
        '})();',
      ].join('');

      let doc: string;

      if (htmlFile) {
        let rawHtml = htmlFile.content;

        // Strip any existing <script src="..."></script> tags so browser doesn't 404
        rawHtml = rawHtml.replace(/<script\s+src\s*=\s*["'][^"']*["']\s*>\s*<\/script>/gi, '');

        if (rawHtml.includes('<html') || rawHtml.includes('<!DOCTYPE') || rawHtml.includes('<!doctype')) {
          // Inject interceptor after <head>
          if (rawHtml.includes('<head>')) {
            rawHtml = rawHtml.replace('<head>', '<head><script>' + interceptor + '</scr' + 'ipt>');
          } else {
            rawHtml = rawHtml.replace(/<html[^>]*>/, '$&<head><script>' + interceptor + '</scr' + 'ipt></head>');
          }

          // Inject CSS before </head>
          if (combinedCss) {
            rawHtml = rawHtml.replace('</head>', '<style>' + combinedCss + '</style></head>');
          }

          // Inject safeJs inside <script> right before </body>
          if (safeJs) {
            if (rawHtml.includes('</body>')) {
              rawHtml = rawHtml.replace('</body>', '<script>' + safeJs + '</scr' + 'ipt></body>');
            } else {
              rawHtml += '<script>' + safeJs + '</scr' + 'ipt>';
            }
          }

          doc = rawHtml;
        } else {
          // Fragment HTML
          doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"><script>' + interceptor + '</scr' + 'ipt>'
            + (combinedCss ? '<style>' + combinedCss + '</style>' : '')
            + '</head><body>' + rawHtml
            + (safeJs ? '<script>' + safeJs + '</scr' + 'ipt>' : '')
            + '</body></html>';
        }
      } else {
        // Pure JS fallback in webRuntime: DO NOT put JS in body as raw text!
        doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"><script>' + interceptor + '</scr' + 'ipt>'
          + (combinedCss ? '<style>' + combinedCss + '</style>' : '')
          + '</head><body>'
          + (safeJs ? '<script>' + safeJs + '</scr' + 'ipt>' : '')
          + '</body></html>';
      }

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Executed in ${duration}ms`);

      return { success: true, durationMs: duration, previewSrcDoc: doc };
    } catch (err: any) {
      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('error', err.message || 'Execution error');
      context.onLog('error', `Execution failed: ${err.message}`);
      return { success: false, durationMs: duration, error: err.message };
    }
  },
};
