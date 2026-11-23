import React, { useEffect, useRef } from 'react';
import { RefreshCw, Play, Terminal, Smartphone, Tablet, Monitor } from 'lucide-react';

interface IdePreviewProps {
  mode: 'web' | 'js' | 'dart';
  html: string;
  css: string;
  js: string;
  dart: string;
  previewDevice: 'desktop' | 'tablet' | 'mobile';
  runTrigger: number;
  theme: 'dark' | 'light';
  onRefresh: () => void;
}

export const IdePreview: React.FC<IdePreviewProps> = ({
  mode,
  html,
  css,
  js,
  dart,
  previewDevice,
  runTrigger,
  theme,
  onRefresh,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isDark = theme === 'dark';

  // Build the sandboxed execution payload
  const buildSrcDoc = () => {
    if (mode === 'web') {
      const sanitizedJs = js.replace(/<\/script>/gi, '<\\/script>');

      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      ${css}
    </style>
    <script>
      (function() {
        function forwardLog(level, args) {
          try {
            const formatted = Array.from(args).map(arg => {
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
          } catch(err) {}
        }

        const _log = console.log;
        const _warn = console.warn;
        const _error = console.error;
        const _info = console.info;

        console.log = function(...args) { forwardLog('log', args); _log.apply(console, args); };
        console.warn = function(...args) { forwardLog('warn', args); _warn.apply(console, args); };
        console.error = function(...args) { forwardLog('error', args); _error.apply(console, args); };
        console.info = function(...args) { forwardLog('info', args); _info.apply(console, args); };

        window.onerror = function(message, source, lineno) {
          forwardLog('error', [message + ' (line ' + lineno + ')']);
          return false;
        };
      })();
    <\/script>
  </head>
  <body>
    ${html}
    <script>
      try {
        ${sanitizedJs}
      } catch (err) {
        console.error(err.message);
      }
    <\/script>
  </body>
</html>`;
    }

    if (mode === 'js') {
      const sanitizedJs = js.replace(/<\/script>/gi, '<\\/script>');

      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      body {
        margin: 0;
        padding: 24px;
        background: #000000;
        color: #ffffff;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 13px;
        line-height: 1.6;
      }
      .badge {
        display: inline-block;
        background: rgba(252, 70, 40, 0.15);
        color: #fc4628;
        font-size: 11px;
        font-weight: 700;
        padding: 4px 8px;
        border-radius: 4px;
        margin-bottom: 12px;
      }
      h2 { margin: 0 0 6px 0; font-size: 16px; color: #fff; }
      p { margin: 0 0 16px 0; color: #a1a1aa; font-size: 12px; }
      #terminal {
        background: #0c0c0c;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 0;
        padding: 16px;
        min-height: 200px;
        white-space: pre-wrap;
        word-break: break-all;
      }
      .term-line { margin-bottom: 4px; }
      .term-log { color: #98c379; }
      .term-err { color: #e06c75; }
      .term-info { color: #61afef; }
    </style>
    <script>
      (function() {
        const term = () => document.getElementById('terminal');

        function appendOutput(level, text) {
          const el = term();
          if (el) {
            const div = document.createElement('div');
            div.className = 'term-line ' + (level === 'error' ? 'term-err' : level === 'info' ? 'term-info' : 'term-log');
            div.textContent = '> ' + text;
            el.appendChild(div);
          }
        }

        function forwardLog(level, args) {
          try {
            const formatted = Array.from(args).map(arg => {
              if (typeof arg === 'object' && arg !== null) {
                try { return JSON.stringify(arg, null, 2); } catch(e) { return String(arg); }
              }
              return String(arg);
            }).join(' ');

            appendOutput(level, formatted);

            window.parent.postMessage({
              type: 'FETCHLY_IDE_LOG',
              level: level,
              message: formatted,
              timestamp: new Date().toLocaleTimeString()
            }, '*');
          } catch(err) {}
        }

        console.log = function(...args) { forwardLog('log', args); };
        console.warn = function(...args) { forwardLog('warn', args); };
        console.error = function(...args) { forwardLog('error', args); };
        console.info = function(...args) { forwardLog('info', args); };

        window.onerror = function(message, source, lineno) {
          forwardLog('error', [message + ' (line ' + lineno + ')']);
          return false;
        };
      })();
    <\/script>
  </head>
  <body>
    <div class="badge">JAVASCRIPT RUNTIME</div>
    <h2>Pure JavaScript Execution</h2>
    <p>Script executed in sandboxed environment. Output streams live below:</p>
    <div id="terminal"></div>
    <script>
      try {
        console.info('Starting script execution...');
        ${sanitizedJs}
        console.info('Execution completed.');
      } catch (err) {
        console.error(err.message);
      }
    <\/script>
  </body>
</html>`;
    }

    if (mode === 'dart') {
      // Dart simulation runner
      // Parses Dart print(...) statements and simple logic
      const dartPrints = (dart.match(/print\s*\((.*?)\);/g) || []).map(p => {
        const content = p.replace(/print\s*\(/, '').replace(/\);$/, '').trim();
        return content;
      });

      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      body {
        margin: 0;
        padding: 24px;
        background: #000000;
        color: #ffffff;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 13px;
        line-height: 1.6;
      }
      .badge {
        display: inline-block;
        background: rgba(0, 180, 171, 0.15);
        color: #00b4ab;
        font-size: 11px;
        font-weight: 700;
        padding: 4px 8px;
        border-radius: 4px;
        margin-bottom: 12px;
      }
      h2 { margin: 0 0 6px 0; font-size: 16px; color: #fff; }
      p { margin: 0 0 16px 0; color: #a1a1aa; font-size: 12px; }
      #terminal {
        background: #0c0c0c;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 0;
        padding: 16px;
        min-height: 200px;
        white-space: pre-wrap;
      }
      .dart-term { color: #00b4ab; }
    </style>
    <script>
      (function() {
        const prints = ${JSON.stringify(dartPrints)};
        window.addEventListener('DOMContentLoaded', () => {
          const term = document.getElementById('terminal');
          prints.forEach(msg => {
            const clean = msg.replace(/^['"\`]|['"\`]$/g, '');
            const div = document.createElement('div');
            div.className = 'dart-term';
            div.textContent = '> [Dart VM] ' + clean;
            term.appendChild(div);

            window.parent.postMessage({
              type: 'FETCHLY_IDE_LOG',
              level: 'info',
              message: '[Dart VM] ' + clean,
              timestamp: new Date().toLocaleTimeString()
            }, '*');
          });
        });
      })();
    <\/script>
  </head>
  <body>
    <div class="badge">DART & FLUTTER VM</div>
    <h2>Dart Sandbox Environment</h2>
    <p>Simulating Dart runtime execution. Ready to copy into your Flutter project:</p>
    <div id="terminal"></div>
  </body>
</html>`;
    }

    return '';
  };

  useEffect(() => {
    if (iframeRef.current) {
      iframeRef.current.srcdoc = buildSrcDoc();
    }
  }, [runTrigger, html, css, js, dart, mode]);

  const getContainerStyle = () => {
    if (mode !== 'web') return 'w-full h-full';
    if (previewDevice === 'mobile') return 'max-w-[375px] h-[667px] shadow-2xl rounded-2xl border';
    if (previewDevice === 'tablet') return 'max-w-[768px] h-[90%] shadow-xl rounded-xl border';
    return 'w-full h-full';
  };

  return (
    <div className="h-full flex flex-col overflow-hidden select-none bg-[var(--ide-bg)]">
      {/* Subheader Toolbar */}
      <div className="h-10 border-b border-[var(--ide-border)] bg-[var(--ide-panel)] px-3 sm:px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse" />
          <span className="text-xs font-semibold text-[var(--ide-text)] tracking-tight">
            {mode === 'web'
              ? 'Web Viewport'
              : mode === 'js'
              ? 'JS Virtual Console'
              : 'Dart Sandbox'}
          </span>
          {mode === 'web' && (
            <span className="hidden sm:inline text-[10px] font-mono px-1.5 py-0.5 rounded font-bold bg-[var(--ide-surface)] text-[var(--ide-text-muted)] border border-[var(--ide-border)]">
              {previewDevice === 'mobile'
                ? '375 x 667'
                : previewDevice === 'tablet'
                ? '768 x 1024'
                : 'Responsive'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          title="Reload Sandbox"
          className="p-1 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>

      {/* Frame Stage */}
      <div className="flex-1 overflow-auto p-2 sm:p-4 flex items-center justify-center ide-scrollbar">
        <div
          className={`w-full transition-all duration-200 overflow-hidden flex flex-col border-[var(--ide-border)] ${getContainerStyle()}`}
        >
          <iframe
            ref={iframeRef}
            title="Fetchly Sandbox Preview"
            sandbox="allow-scripts"
            className="w-full h-full border-0 bg-transparent"
          />
        </div>
      </div>
    </div>
  );
};
