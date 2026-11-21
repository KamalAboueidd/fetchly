import React, { useState } from 'react';
import type { Recommendation } from './types.ts';
import { ExternalLink, Code2, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  recommendation: Recommendation;
}

function generateSnippet(lang: 'js' | 'curl' | 'python' | 'dart', url: string, method: string = 'GET'): string {
  const cleanMethod = (method || 'GET').toUpperCase();
  switch (lang) {
    case 'curl':
      return `curl -X ${cleanMethod} "${url}"`;
    case 'python':
      return `import requests\n\nresponse = requests.${cleanMethod.toLowerCase()}("${url}")\ndata = response.json()\nprint(data)`;
    case 'dart':
      return `import 'package:http/http.dart' as http;\nimport 'dart:convert';\n\nfinal res = await http.${cleanMethod.toLowerCase()}(Uri.parse('${url}'));\nif (res.statusCode == 200) {\n  final data = jsonDecode(res.body);\n  print(data);\n}`;
    case 'js':
    default:
      return `const res = await fetch("${url}");\nif (!res.ok) {\n  throw new Error(\`HTTP error \${res.status}\`);\n}\nconst data = await res.json();\nconsole.log(data);`;
  }
}

export const AssistantRecommendationCard: React.FC<Props> = ({ recommendation: rec }) => {
  const [showCode, setShowCode] = useState(false);
  const [codeLang, setCodeLang] = useState<'js' | 'curl' | 'python' | 'dart'>('js');
  const [copied, setCopied] = useState(false);

  const endpointUrl = rec.docs || `https://fetchly.kamaal.online/explorer?api=${rec.id}`;
  const snippet = generateSnippet(codeLang, endpointUrl);

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      dir="ltr"
      className="rounded-lg p-3 text-xs flex flex-col gap-2 transition-colors duration-150 text-left"
      style={{
        backgroundColor: 'var(--code-surface)',
        border: '1px solid var(--code-border)',
        color: 'var(--code-text)'
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm" style={{ color: 'var(--code-text)' }}>
            {rec.name}
          </span>
          <span 
            className="px-1.5 py-0.5 rounded text-[10px] uppercase font-mono tracking-wider"
            style={{ backgroundColor: 'var(--code-bg)', border: '1px solid var(--code-border)', color: 'var(--code-muted)' }}
          >
            {rec.category}
          </span>
          <span 
            className="px-1.5 py-0.5 rounded text-[10px]"
            style={{ backgroundColor: 'var(--code-bg)', border: '1px solid var(--code-border)', color: 'var(--code-muted)' }}
          >
            Auth: {rec.auth}
          </span>
        </div>

        <a
          href={`/explorer?api=${rec.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium transition-colors duration-150 text-[11px]"
          style={{ color: 'var(--accent)' }}
        >
          <span>Open in Explorer</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {rec.reason && (
        <p className="leading-relaxed text-[11.5px]" style={{ color: 'var(--code-muted)' }}>
          {rec.reason}
        </p>
      )}

      {rec.start_steps && rec.start_steps.length > 0 && (
        <div className="mt-1 flex flex-col gap-1 text-left">
          <span className="font-medium text-[11px]" style={{ color: 'var(--code-text)' }}>
            Start steps:
          </span>
          <ol className="list-decimal list-inside space-y-0.5 text-left" style={{ color: 'var(--code-muted)' }}>
            {rec.start_steps.map((step, idx) => (
              <li key={idx} className="leading-tight">
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="pt-1 mt-1 border-t" style={{ borderColor: 'var(--code-border)' }}>
        <button
          type="button"
          onClick={() => setShowCode(!showCode)}
          className="inline-flex items-center gap-1.5 font-medium py-1 text-[11px] transition-colors duration-150 cursor-pointer"
          style={{ color: 'var(--code-text)' }}
        >
          <Code2 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          <span>{showCode ? 'Hide code snippet' : 'Show code snippet'}</span>
          {showCode ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        {showCode && (
          <div 
            className="mt-2 rounded p-2 text-[11px] font-mono relative overflow-hidden"
            style={{
              backgroundColor: 'var(--code-bg)',
              color: 'var(--code-text)',
              border: '1px solid var(--code-border)'
            }}
          >
            <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b" style={{ borderColor: 'var(--code-border)' }}>
              <div className="flex gap-2">
                {(['js', 'curl', 'python', 'dart'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setCodeLang(lang)}
                    className="px-1.5 py-0.5 rounded text-[10px] uppercase transition-colors duration-150 cursor-pointer"
                    style={{
                      backgroundColor: codeLang === lang ? 'var(--code-surface)' : 'transparent',
                      color: codeLang === lang ? 'var(--code-text)' : 'var(--code-muted)',
                      border: codeLang === lang ? '1px solid var(--code-border)' : '1px solid transparent'
                    }}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded transition-colors duration-150 cursor-pointer"
                style={{
                  backgroundColor: 'var(--code-surface)',
                  color: copied ? 'var(--ok)' : 'var(--code-text)',
                  border: '1px solid var(--code-border)'
                }}
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <pre className="overflow-x-auto whitespace-pre p-1">
              <code>{snippet}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
