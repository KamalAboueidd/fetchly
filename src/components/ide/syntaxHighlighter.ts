// High-performance CodeSandbox / One Dark Pro syntax tokenizer for HTML, CSS, JS, and Dart

export function highlightCode(code: string, lang: 'html' | 'css' | 'js' | 'dart'): string {
  if (!code) return '';

  if (lang === 'html') {
    return highlightHtml(code);
  } else if (lang === 'css') {
    return highlightCss(code);
  } else if (lang === 'js') {
    return highlightJs(code);
  } else if (lang === 'dart') {
    return highlightDart(code);
  }
  return escapeHtml(code);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightHtml(code: string): string {
  const tokenRegex = /(<!--[\s\S]*?-->)|(<!DOCTYPE[\s\S]*?>)|(<\/?)([a-zA-Z0-9\-]+)([\s\S]*?)(\/?>)|([^<]+)/g;

  return code.replace(tokenRegex, (match, comment, doctype, openTag, tagName, attrs, closeTag, text) => {
    if (comment) {
      return `<span class="syn-comment">${escapeHtml(comment)}</span>`;
    }
    if (doctype) {
      return `<span class="syn-meta">${escapeHtml(doctype)}</span>`;
    }
    if (tagName) {
      let highlightedAttrs = '';
      if (attrs) {
        // highlight attributes: name="value" or name
        const attrRegex = /([a-zA-Z0-9\-:@]+)(?:(=)(".*?"|'.*?'|[^\s>]+))?/g;
        highlightedAttrs = attrs.replace(attrRegex, (_m: string, aName: string, eq: string, aVal: string) => {
          let res = `<span class="syn-attr">${escapeHtml(aName)}</span>`;
          if (eq) {
            res += `<span class="syn-punct">=</span>`;
            if (aVal) {
              res += `<span class="syn-string">${escapeHtml(aVal)}</span>`;
            }
          }
          return res;
        });
      }
      return `${escapeHtml(openTag)}<span class="syn-tag">${escapeHtml(tagName)}</span>${highlightedAttrs}${escapeHtml(closeTag)}`;
    }
    if (text) {
      return escapeHtml(text);
    }
    return escapeHtml(match);
  });
}

function highlightCss(code: string): string {
  const tokenRegex = /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|([@#\.\:][\w\-]+)|([a-zA-Z\-]+)(?=\s*:)|(#[0-9a-fA-F]{3,8})|(\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|ms|s|deg)?\b)|([{}:;(),])/g;

  return code.replace(tokenRegex, (match, comment, str, selector, prop, hex, num, punct) => {
    if (comment) return `<span class="syn-comment">${escapeHtml(comment)}</span>`;
    if (str) return `<span class="syn-string">${escapeHtml(str)}</span>`;
    if (selector) return `<span class="syn-selector">${escapeHtml(selector)}</span>`;
    if (prop) return `<span class="syn-prop">${escapeHtml(prop)}</span>`;
    if (hex) return `<span class="syn-number">${escapeHtml(hex)}</span>`;
    if (num) return `<span class="syn-number">${escapeHtml(num)}</span>`;
    if (punct) return `<span class="syn-punct">${escapeHtml(punct)}</span>`;
    return escapeHtml(match);
  });
}

function highlightJs(code: string): string {
  const tokenRegex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b(?:async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|let|new|return|super|switch|this|throw|try|typeof|var|void|while|with|yield)\b)|(\b(?:true|false|null|undefined|NaN|Infinity)\b)|(\b(?:console|document|window|fetch|Promise|Array|Object|String|Number|JSON|Math|Date|Set|Map)\b)|(\b[a-zA-Z_$][\w$]*(?=\s*\())|(\b\d+(?:\.\d+)?\b)|([=+\-*/%&|^!~<>?:;,.{}()\[\]])/g;

  return code.replace(tokenRegex, (match, comment, str, keyword, bool, builtin, fn, num, punct) => {
    if (comment) return `<span class="syn-comment">${escapeHtml(comment)}</span>`;
    if (str) return `<span class="syn-string">${escapeHtml(str)}</span>`;
    if (keyword) return `<span class="syn-keyword">${escapeHtml(keyword)}</span>`;
    if (bool) return `<span class="syn-constant">${escapeHtml(bool)}</span>`;
    if (builtin) return `<span class="syn-builtin">${escapeHtml(builtin)}</span>`;
    if (fn) return `<span class="syn-fn">${escapeHtml(fn)}</span>`;
    if (num) return `<span class="syn-number">${escapeHtml(num)}</span>`;
    if (punct) return `<span class="syn-punct">${escapeHtml(punct)}</span>`;
    return escapeHtml(match);
  });
}

function highlightDart(code: string): string {
  const tokenRegex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:abstract|as|assert|async|await|break|case|catch|class|const|continue|covariant|default|deferred|do|dynamic|else|enum|export|extends|extension|external|factory|false|final|finally|for|Function|get|hide|if|implements|import|in|interface|is|late|library|mixin|new|null|of|on|operator|part|rethrow|return|set|show|static|super|switch|sync|this|throw|true|try|typedef|var|void|while|with|yield)\b)|(\b(?:int|double|String|bool|List|Map|Set|Future|Stream|Widget|StatelessWidget|StatefulWidget|State|BuildContext|Text|Container|Column|Row|Uri|http)\b)|(\b[a-zA-Z_$][\w$]*(?=\s*\())|(\b\d+(?:\.\d+)?\b)|([=+\-*/%&|^!~<>?:;,.{}()\[\]])/g;

  return code.replace(tokenRegex, (match, comment, str, keyword, type, fn, num, punct) => {
    if (comment) return `<span class="syn-comment">${escapeHtml(comment)}</span>`;
    if (str) return `<span class="syn-string">${escapeHtml(str)}</span>`;
    if (keyword) return `<span class="syn-keyword">${escapeHtml(keyword)}</span>`;
    if (type) return `<span class="syn-builtin">${escapeHtml(type)}</span>`;
    if (fn) return `<span class="syn-fn">${escapeHtml(fn)}</span>`;
    if (num) return `<span class="syn-number">${escapeHtml(num)}</span>`;
    if (punct) return `<span class="syn-punct">${escapeHtml(punct)}</span>`;
    return escapeHtml(match);
  });
}
