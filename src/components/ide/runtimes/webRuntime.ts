import type { RuntimeAdapter, ExecutionContext, RuntimeResult } from './types';

function stripCommentsAndStrings(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`/g, '""');
}

function validateJavaScript(code: string, fileName: string): string | null {
  if (!code || !code.trim()) return null;

  // Check for Arabic or unexpected non-ASCII identifiers outside strings & comments
  const codeWithoutStrings = stripCommentsAndStrings(code);
  if (/[\u0600-\u06FF]/.test(codeWithoutStrings)) {
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const match = stripCommentsAndStrings(lines[i]).match(/[\u0600-\u06FF]+/);
      if (match) {
        return `SyntaxError: Unexpected token '${match[0]}' (${fileName}:${i + 1}:${(match.index || 0) + 1})`;
      }
    }
  }

  // Syntax compilation check (skip for .ts files containing type syntax)
  if (!fileName.endsWith('.ts') && !/^\s*(import|export)\s+/m.test(code)) {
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

function validateCss(css: string, fileName: string): string | null {
  const cleanCss = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  const opens = (cleanCss.match(/\{/g) || []).length;
  const closes = (cleanCss.match(/\}/g) || []).length;
  if (opens !== closes) {
    return `CSS SyntaxError: Mismatched curly braces in ${fileName} (opened: ${opens}, closed: ${closes})`;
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
      const htmlFile = context.entryFile?.name.toLowerCase().endsWith('.html')
        ? context.entryFile
        : context.files.find((f) => f.name.toLowerCase().endsWith('.html'));
      const cssFiles = context.files.filter((f) => f.name.toLowerCase().endsWith('.css'));
      const jsFiles = context.files.filter((f) => f.name.toLowerCase().endsWith('.js') || f.name.toLowerCase().endsWith('.ts'));

      // 1. Strict Syntax Pre-Validation for CSS
      for (const c of cssFiles) {
        const cssErr = validateCss(c.content, c.name);
        if (cssErr) {
          const duration = Math.round(performance.now() - startTime);
          context.onStatusChange('error', cssErr);
          context.onLog('error', cssErr);
          return { success: false, durationMs: duration, error: cssErr, errorLocation: { file: c.name, line: 1 } };
        }
      }

      // 2. Strict Syntax Pre-Validation for JS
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
            errorLocation: { file: file.name, line: 1 },
          };
        }
      }

      const combinedCss = cssFiles.map((c) => c.content).join('\n\n').replace(/<\/style/gi, '<\\/style');
      const combinedJs = jsFiles.map((j) => j.content).join('\n\n');
      const safeJs = combinedJs.replace(/<\/script/gi, '<\\/script');

      // Console & Error Interceptor injected into the frame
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
        'window.onerror=function(msg,url,line,col,err){',
        'var fullMsg=msg;',
        'if(err&&err.stack){fullMsg=err.stack;}',
        'else if(line){fullMsg+=" (line "+line+(col?":"+col:"")+")";}',
        'send("error",[fullMsg]);',
        'return true;',
        '};',
        'window.addEventListener("unhandledrejection",function(ev){',
        'var m=(ev&&ev.reason&&(ev.reason.message||ev.reason.stack))?ev.reason.message:String(ev.reason);',
        'send("error",["Unhandled Promise Rejection: "+m]);',
        '});',
        '})();',
      ].join('');

      let doc: string;

      if (htmlFile) {
        let rawHtml = htmlFile.content;

        // Strip only local relative <script src="..."> and <link rel="stylesheet" href="..."> tags (keep https:// CDNs)
        rawHtml = rawHtml.replace(/<script\b[^>]*\bsrc\s*=\s*["'](?!https?:\/\/|\/\/)[^"']*["'][^>]*>\s*<\/script>/gi, '');
        rawHtml = rawHtml.replace(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*href\s*=\s*["'](?!https?:\/\/|\/\/)[^"']*["'][^>]*>/gi, '');

        if (/<html\b|<!doctype\b/i.test(rawHtml)) {
          if (/<head\b[^>]*>/i.test(rawHtml)) {
            rawHtml = rawHtml.replace(/<head\b[^>]*>/i, (m) => `${m}<script>${interceptor}</scr` + 'ipt>');
          } else {
            rawHtml = rawHtml.replace(/<html\b[^>]*>/i, (m) => `${m}<head><script>${interceptor}</scr` + 'ipt></head>');
          }

          if (combinedCss) {
            if (/<\/head>/i.test(rawHtml)) {
              rawHtml = rawHtml.replace(/<\/head>/i, () => `<style>${combinedCss}</style></head>`);
            } else {
              rawHtml = `<style>${combinedCss}</style>` + rawHtml;
            }
          }

          if (safeJs) {
            const wrappedScript = '<script>\ntry {\n' + safeJs + '\n} catch(err) { console.error(err.name + ": " + err.message); }\n</scr' + 'ipt>';
            if (/<\/body>/i.test(rawHtml)) {
              rawHtml = rawHtml.replace(/<\/body>/i, () => wrappedScript + '</body>');
            } else {
              rawHtml += wrappedScript;
            }
          }

          doc = rawHtml;
        } else {
          doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"><script>' + interceptor + '</scr' + 'ipt>'
            + (combinedCss ? '<style>' + combinedCss + '</style>' : '')
            + '</head><body>' + rawHtml
            + (safeJs ? '<script>\ntry {\n' + safeJs + '\n} catch(err) { console.error(err.name + ": " + err.message); }\n</scr' + 'ipt>' : '')
            + '</body></html>';
        }
      } else {
        doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"><script>' + interceptor + '</scr' + 'ipt>'
          + (combinedCss ? '<style>' + combinedCss + '</style>' : '')
          + '</head><body>'
          + (safeJs ? '<script>\ntry {\n' + safeJs + '\n} catch(err) { console.error(err.name + ": " + err.message); }\n</scr' + 'ipt>' : '')
          + '</body></html>';
      }

      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('success', `Executed in ${duration}ms (Exit 0)`);

      return { success: true, durationMs: duration, previewSrcDoc: doc };
    } catch (err: any) {
      const duration = Math.round(performance.now() - startTime);
      context.onStatusChange('error', err.message || 'Execution error');
      context.onLog('error', `Execution failed: ${err.message}`);
      return { success: false, durationMs: duration, error: err.message };
    }
  },
};
