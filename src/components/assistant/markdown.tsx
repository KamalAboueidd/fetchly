import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { stripEmoji, renderInlineMarkdown, normalizeHtmlToMarkdown } from './markdownUtils.js';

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
    <div className="my-3 rounded-xl overflow-hidden border border-[var(--code-border)] bg-[var(--code-bg)] text-[var(--code-text)] text-xs font-mono shadow-sm" dir="ltr">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[var(--code-surface)] border-b border-[var(--code-border)] text-[11px] text-[var(--code-muted)] select-none">
        <div className="flex items-center gap-1.5 font-medium lowercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
          <span className="font-semibold text-[var(--code-text)] opacity-90">{language || 'code'}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-sans text-[var(--code-muted)] hover:text-[var(--code-text)] hover:bg-[var(--code-border)] transition-colors duration-150 cursor-pointer p-0 bg-transparent border-0"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check size={12} className="text-[var(--ok)]" />
              <span className="text-[var(--ok)]">Copied!</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="p-3.5 overflow-x-auto dark-scroll leading-relaxed text-[12px] font-mono select-text text-[var(--code-text)] bg-[var(--code-bg)]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const TableBlock: React.FC<{ rows: string[][] }> = ({ rows }) => {
  if (rows.length === 0) return null;
  const [header, ...body] = rows;

  return (
    <div className="my-3 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm dark-scroll">
      <table className="w-full text-xs border-collapse text-start">
        <thead>
          <tr className="bg-[var(--surface-2)]">
            {header.map((cell, idx) => (
              <th
                key={idx}
                dir="auto"
                className="px-3 py-2 font-semibold text-[var(--text)] border-b border-[var(--border)] text-start whitespace-nowrap"
                dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(cell.trim()) }}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rIdx) => (
            <tr
              key={rIdx}
              className={`border-b border-[var(--border)] last:border-b-0 ${rIdx % 2 === 1 ? 'bg-[var(--surface-2)]/30' : ''}`}
            >
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  dir="auto"
                  className="px-3 py-2 text-[var(--text)] align-top leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(cell.trim()) }}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const isSeparatorRow = (cells: string[]) => cells.length > 0 && cells.every((c) => /^[\s\-:]+$/.test(c));

export const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const clean = normalizeHtmlToMarkdown(stripEmoji(content || ''));
  const proseOnly = clean.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const arCount = (proseOnly.match(/[\u0600-\u06FF]/g) || []).length;
  const enCount = (proseOnly.match(/[A-Za-z]/g) || []).length;
  const isDocRtl = arCount > 0 && arCount >= enCount * 0.35;
  const textDir: 'rtl' | 'ltr' = isDocRtl ? 'rtl' : 'ltr';
  const lines = clean.split('\n');
  const elements: React.ReactNode[] = [];

  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];

  let inTable = false;
  let tableRows: string[][] = [];

  let listType: 'ul' | 'ol' | null = null;
  let listItems: string[] = [];

  const flushTable = (keyPrefix: string) => {
    if (inTable && tableRows.length > 0) {
      elements.push(<TableBlock key={`table-${keyPrefix}`} rows={tableRows} />);
    }
    inTable = false;
    tableRows = [];
  };

  const flushList = (keyPrefix: string) => {
    if (listType && listItems.length > 0) {
      const ListTag = listType;
      elements.push(
        <ListTag
          key={`list-${keyPrefix}`}
          dir={textDir}
          className={`${listType === 'ul' ? 'list-disc' : 'list-decimal'} list-inside space-y-1 my-1.5 text-xs text-[var(--text)] leading-[1.7]`}
        >
          {listItems.map((item, idx) => (
            <li
              key={idx}
              dir={textDir}
              dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(item) }}
            />
          ))}
        </ListTag>
      );
    }
    listType = null;
    listItems = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      flushTable(`pre-${i}`);
      flushList(`pre-${i}`);
      if (!inCode) {
        inCode = true;
        codeLang = trimmed.slice(3).trim();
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

    // Markdown table detection (standard `| a | b |` or `a | b` followed by `--- | ---`)
    const nextLineTrimmed = (lines[i + 1] || '').trim();
    const looksLikeHeaderWithoutOuterPipes =
      !inTable &&
      trimmed.includes('|') &&
      nextLineTrimmed.includes('|') &&
      isSeparatorRow(nextLineTrimmed.replace(/^\|/, '').replace(/\|$/, '').split('|'));

    const isTableLine =
      (trimmed.startsWith('|') && trimmed.includes('|', 1)) ||
      (inTable && trimmed.includes('|')) ||
      looksLikeHeaderWithoutOuterPipes;

    if (isTableLine) {
      flushList(`tbl-${i}`);
      const cleanLine = trimmed.replace(/^\|/, '').replace(/\|$/, '');
      const cells = cleanLine.split('|');
      if (isSeparatorRow(cells)) {
        inTable = true;
        continue;
      }
      inTable = true;
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      flushTable(`${i}`);
    }

    if (trimmed.length === 0) {
      flushList(`empty-${i}`);
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        flushList(`ul-${i}`);
        listType = 'ul';
      }
      listItems.push(ulMatch[1]);
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        flushList(`ol-${i}`);
        listType = 'ol';
      }
      listItems.push(olMatch[1]);
      continue;
    }

    flushList(`p-${i}`);

    if (/^#{1,4}\s+/.test(line)) {
      const headingText = line.replace(/^#{1,4}\s+/, '');
      elements.push(
        <h3
          key={`h-${i}`}
          dir={textDir}
          className="text-sm font-bold text-[var(--text)] mt-2.5 mb-1"
          dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(headingText) }}
        />
      );
      continue;
    }

    if (line.startsWith('>')) {
      const quoteText = line.replace(/^>\s?/, '');
      elements.push(
        <blockquote
          key={`bq-${i}`}
          dir={textDir}
          className="border-s-2 border-[var(--border)] ps-3 my-2 text-[var(--text-muted)] italic text-xs"
          dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(quoteText) }}
        />
      );
      continue;
    }

    const html = renderInlineMarkdown(line);
    elements.push(
      <p
        key={`p-${i}`}
        dir={textDir}
        className="my-1 text-xs leading-[1.75] text-[var(--text)]"
        style={{
          fontFamily: 'var(--font-sans, "Noto Sans Arabic", "Segoe UI", Tahoma, system-ui, sans-serif)'
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  // Handle unclosed streaming code block gracefully
  if (inCode && codeLines.length > 0) {
    elements.push(
      <CodeBlock
        key="code-stream"
        code={codeLines.join('\n')}
        language={codeLang}
      />
    );
  }

  flushTable('end');
  flushList('end');

  return <div dir={textDir} className="space-y-1 w-full">{elements}</div>;
};

export default MarkdownRenderer;
