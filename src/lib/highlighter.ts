import { createHighlighter, createJavaScriptRegexEngine, type Highlighter } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

export async function getSharedHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['vitesse-dark'],
      langs: ['yaml', 'bash', 'javascript', 'typescript', 'tsx', 'dart', 'json'],
      engine: createJavaScriptRegexEngine(),
    }).catch(async (err) => {
      console.warn('[Shiki] JavaScriptRegexEngine fallback to standard engine:', err);
      return createHighlighter({
        themes: ['vitesse-dark'],
        langs: ['yaml', 'bash', 'javascript', 'typescript', 'tsx', 'dart', 'json'],
      });
    });
  }
  return highlighterPromise;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function highlightCodeSafe(
  code: string,
  lang: string,
  theme: string = 'vitesse-dark'
): Promise<string> {
  try {
    const highlighter = await getSharedHighlighter();
    return highlighter.codeToHtml(code, {
      lang,
      theme,
      structure: 'classic',
    });
  } catch (error) {
    console.warn(`[Shiki] Highlighting failed for lang "${lang}", using safe fallback:`, error);
    const escaped = escapeHtml(code);
    const lines = escaped
      .split('\n')
      .map((line) => `<span class="line">${line || ' '}</span>`)
      .join('');
    return `<pre class="shiki vitesse-dark"><code>${lines}</code></pre>`;
  }
}

