import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { stripEmoji, renderInlineMarkdown } from './markdownUtils.js';

export { stripEmoji, renderInlineMarkdown };

const CodeBlock: React.FC<{ code: string; language: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="my-3 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--code-bg)] text-[var(--code-text)] text-xs font-mono" dir="ltr">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[var(--code-surface)] border-b border-[var(--code-border)] text-[11px] text-[var(--code-muted)] select-none">
        <span className="font-medium lowercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-[var(--code-text)] transition-colors duration-150 cursor-pointer p-0 bg-transparent border-0"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check size={12} className="text-[var(--ok)]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="p-3 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>

      <div className="px-3 py-1 border-t border-[var(--code-border)] text-[10px] text-[var(--code-muted)] bg-[var(--code-surface)]">
        Written by the assistant. Check it against the provider&#39;s docs.
      </div>
    </div>
  );
};

export const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const clean = stripEmoji(content || '');
  const lines = clean.split('\n');
  const elements: React.ReactNode[] = [];

  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (!inCode) {
        inCode = true;
        codeLang = line.trim().slice(3).trim();
        codeLines = [];
      } else {
        inCode = false;
        elements.push(
          <CodeBlock
            key={`code-${i}`}
            code={codeLines.join('\n')}
            language={codeLang}
          />
        );
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (line.trim().length === 0) {
      continue;
    }

    const html = renderInlineMarkdown(line);

    if (/^#{1,4}\s+/.test(line)) {
      elements.push(
        <h3
          key={`h-${i}`}
          dir="auto"
          className="text-sm font-bold text-[var(--text)] mt-2.5 mb-1"
          dangerouslySetInnerHTML={{ __html: html.replace(/^#{1,4}\s+/, '') }}
        />
      );
      continue;
    }

    if (line.startsWith('>')) {
      elements.push(
        <blockquote
          key={`bq-${i}`}
          dir="auto"
          className="border-l-2 border-[var(--border)] pl-3 my-2 text-[var(--text-muted)] italic text-xs"
          dangerouslySetInnerHTML={{ __html: html.replace(/^>\s?/, '') }}
        />
      );
      continue;
    }

    elements.push(
      <p
        key={`p-${i}`}
        dir="auto"
        className="my-1 text-xs leading-[1.75] text-[var(--text)]"
        style={{
          fontFamily: 'var(--font-sans, "Noto Sans Arabic", "Segoe UI", Tahoma, system-ui, sans-serif)',
          unicodeBidi: 'plaintext'
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return <div className="space-y-1 w-full">{elements}</div>;
};

export default MarkdownRenderer;
