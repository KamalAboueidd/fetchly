const EMOJI_REGEX = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D]/gu;

export function stripEmoji(text) {
  if (!text) return '';
  return text.replace(EMOJI_REGEX, '');
}

export function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Converts HTML <table>...</table> blocks and common inline HTML tags
 * outside fenced code blocks into clean Markdown so raw HTML tags never leak into chat.
 */
export function normalizeHtmlToMarkdown(raw) {
  if (!raw) return '';

  // Split by fenced code blocks so we never touch HTML inside ```...```
  const segments = raw.split(/(```[\s\S]*?```)/g);

  return segments
    .map((seg, idx) => {
      // Odd indices are fenced code blocks
      if (idx % 2 === 1) return seg;

      let text = seg;

      const convertTableHtml = (tableHtml) => {
        const rows = [];
        const trMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];

        trMatches.forEach((tr) => {
          const cells = [];
          const cellRegex = /<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi;
          let m;
          while ((m = cellRegex.exec(tr)) !== null) {
            const cellText = m[2]
              .replace(/<br\s*\/?>/gi, ' ')
              .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
              .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
              .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
              .replace(/<[^>]+>/g, '')
              .replace(/\|/g, '\\|')
              .replace(/\s+/g, ' ')
              .trim();
            cells.push(cellText);
          }
          if (cells.length > 0) {
            rows.push(cells);
          }
        });

        if (rows.length === 0) return '';

        const colCount = Math.max(...rows.map((r) => r.length));
        const padRow = (r) => {
          const padded = [...r];
          while (padded.length < colCount) padded.push('');
          return `| ${padded.join(' | ')} |`;
        };

        const mdLines = [];
        mdLines.push(padRow(rows[0]));
        mdLines.push(`| ${Array(colCount).fill('---').join(' | ')} |`);
        for (let r = 1; r < rows.length; r++) {
          mdLines.push(padRow(rows[r]));
        }
        return `\n${mdLines.join('\n')}\n`;
      };

      // Convert complete <table>...</table> and in-progress streaming <table>...
      text = text.replace(/<table[\s\S]*?<\/table>/gi, convertTableHtml);
      text = text.replace(/<table[\s\S]*$/gi, convertTableHtml);

      // Clean common inline HTML tags outside code blocks
      text = text
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
        .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
        .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');

      return text;
    })
    .join('');
}

export function renderInlineMarkdown(raw) {
  if (!raw) return '';
  // Normalize <br> inside table cells or inline text before escaping
  const preCleaned = raw.replace(/<br\s*\/?>/gi, ' ');
  let s = escapeHtml(preCleaned);

  // Inline code: `code`
  s = s.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text)] font-mono text-[11px]">$1</code>');

  // Bold: **text** (non-whitespace bound)
  s = s.replace(/\*\*([^\s*](?:[^*]*[^\s*])?)\*\*/g, '<strong class="font-semibold text-[var(--text)]">$1</strong>');

  // Italic: *text* (must not have leading/trailing space inside asterisks)
  s = s.replace(/(^|[^*])\*([^\s*](?:[^*]*[^\s*])?)\*([^*]|$)/g, '$1<em class="italic">$2</em>$3');

  // Markdown links: [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label, href) => {
    const trimmed = href.trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
      return `<a href="${trimmed}" class="text-[var(--accent)] underline underline-offset-2 hover:opacity-80 transition-opacity">${label}</a>`;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return `<a href="${trimmed}" target="_blank" rel="noopener noreferrer" class="text-[var(--accent)] underline underline-offset-2 hover:opacity-80 transition-opacity">${label}</a>`;
    }
    return label;
  });

  return s;
}

export function renderMarkdownToHtml(rawText) {
  const clean = normalizeHtmlToMarkdown(stripEmoji(rawText || ''));
  const lines = clean.split('\n');
  const out = [];

  let inCode = false;
  let codeLang = '';
  let codeLines = [];
  let inList = null;
  let inTable = false;
  let tableRows = [];

  const closeList = () => {
    if (inList) {
      out.push(inList === 'ul' ? '</ul>' : '</ol>');
      inList = null;
    }
  };

  const closeTable = () => {
    if (inTable && tableRows.length > 0) {
      let tHtml = '<div class="overflow-x-auto my-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm dark-scroll"><table class="w-full text-xs text-start border-collapse">';
      tableRows.forEach((row, idx) => {
        const isHeader = idx === 0;
        const rowBg = isHeader ? 'bg-[var(--surface-2)] font-semibold' : (idx % 2 === 0 ? 'bg-[var(--surface-2)]/20' : 'bg-transparent');
        tHtml += `<tr class="${rowBg}">`;
        row.forEach((cell) => {
          const tag = isHeader ? 'th' : 'td';
          tHtml += `<${tag} class="border-b border-[var(--border)] px-3 py-2 text-start align-top">${renderInlineMarkdown(cell.trim())}</${tag}>`;
        });
        tHtml += '</tr>';
      });
      tHtml += '</table></div>';
      out.push(tHtml);
      inTable = false;
      tableRows = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Fenced code start/end
    if (line.trim().startsWith('```')) {
      closeList();
      closeTable();
      if (!inCode) {
        inCode = true;
        codeLang = line.trim().slice(3).trim();
        codeLines = [];
      } else {
        inCode = false;
        const codeContent = escapeHtml(codeLines.join('\n'));
        out.push(
          `<div class="my-3 rounded-xl overflow-hidden border border-[var(--code-border)] bg-[var(--code-bg)] text-[var(--code-text)] text-xs font-mono shadow-sm" dir="ltr">` +
          `<div class="flex items-center justify-between px-3.5 py-1.5 bg-[var(--code-surface)] border-b border-[var(--code-border)] text-[11px] text-[var(--code-muted)] select-none">` +
          `<div class="flex items-center gap-1.5 font-medium lowercase"><span class="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"></span><span class="font-semibold text-[var(--code-text)] opacity-90">${codeLang || 'code'}</span></div>` +
          `</div>` +
          `<pre class="p-3.5 overflow-x-auto dark-scroll leading-relaxed text-[12px] font-mono select-text text-[var(--code-text)] bg-[var(--code-bg)]"><code>${codeContent}</code></pre>` +
          `</div>`
        );
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    // Table row detection (supports standard | a | b | as well as wrapped rows with internal pipes)
    const trimmed = line.trim();
    const isTableLine = (trimmed.startsWith('|') && trimmed.includes('|', 1)) || (inTable && trimmed.includes('|'));

    if (isTableLine) {
      closeList();
      const cleanLine = trimmed.replace(/^\|/, '').replace(/\|$/, '');
      const cells = cleanLine.split('|');
      if (cells.every((c) => /^[\s\-:]+$/.test(c))) {
        inTable = true;
        continue;
      }
      inTable = true;
      tableRows.push(cells);
      continue;
    } else {
      closeTable();
    }

    // Headings
    if (/^#{1,4}\s+/.test(line)) {
      closeList();
      const text = line.replace(/^#{1,4}\s+/, '');
      out.push(`<h3 class="text-sm font-bold text-[var(--text)] mt-3 mb-1" dir="auto">${renderInlineMarkdown(text)}</h3>`);
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      closeList();
      const quoteText = line.replace(/^>\s?/, '');
      out.push(`<blockquote class="border-l-2 border-[var(--border)] pl-3 my-2 text-[var(--text-muted)] italic text-xs" dir="auto">${renderInlineMarkdown(quoteText)}</blockquote>`);
      continue;
    }

    // Unordered List (* or -)
    const ulMatch = line.match(/^(\s*)([-*])\s+(.+)$/);
    if (ulMatch) {
      if (inList !== 'ul') {
        closeList();
        inList = 'ul';
        out.push('<ul class="list-disc list-inside space-y-1 my-1.5 text-xs text-[var(--text)]">');
      }
      out.push(`<li dir="auto">${renderInlineMarkdown(ulMatch[3])}</li>`);
      continue;
    }

    // Ordered List (1. )
    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (olMatch) {
      if (inList !== 'ol') {
        closeList();
        inList = 'ol';
        out.push('<ol class="list-decimal list-inside space-y-1 my-1.5 text-xs text-[var(--text)]">');
      }
      out.push(`<li dir="auto">${renderInlineMarkdown(olMatch[3])}</li>`);
      continue;
    }

    // Regular line / Paragraph
    closeList();
    if (line.trim().length === 0) {
      continue;
    }

    out.push(`<p class="my-1.5 text-xs leading-[1.75] text-[var(--text)]" dir="auto" style="unicode-bidi: plaintext;">${renderInlineMarkdown(line)}</p>`);
  }

  closeList();
  closeTable();

  return out.join('\n');
}
