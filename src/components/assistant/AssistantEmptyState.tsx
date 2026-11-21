import React, { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import logo from '../../assets/logo.webp';

interface Props {
  onSelectSuggestion: (text: string) => void;
}

const logoSrc = typeof logo === 'object' && logo !== null && 'src' in logo 
  ? (logo as { src: string }).src 
  : (logo as unknown as string);

const SUGGESTIONS = [
  { label: 'E-commerce mock API with products', query: 'Recommend an e-commerce mock API with product listings and checkout simulation' },
  { label: 'Weather API without API keys', query: 'Find a free weather API that requires no API key and works without signup' },
  { label: 'Countries & geodata for Flutter', query: 'What is the best country and city API for a Flutter mobile app?' },
  { label: 'Free AI chatbot endpoints', query: 'Show free APIs suitable for building an AI chatbot or quiz app' }
];

export const AssistantEmptyState: React.FC<Props> = ({ onSelectSuggestion }) => {
  const [showPrivacyNote, setShowPrivacyNote] = useState(true);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-center items-center p-4 sm:p-5 text-center space-y-3 select-none">
      {/* Fetchly Transparent Logo from About Section */}
      <img
        src={logoSrc}
        alt="Fetchly Logo"
        className="w-9 h-9 object-contain select-none pointer-events-none drop-shadow-[0_2px_8px_rgba(252,70,40,0.35)] shrink-0"
      />

      <div className="space-y-0.5 shrink-0">
        <h3 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--code-text)' }}>
          Ask Fetchly
        </h3>
        <p className="text-xs max-w-xs leading-relaxed" style={{ color: 'var(--code-muted)' }}>
          Discover vetted free APIs for your web, mobile, or desktop application.
        </p>
      </div>

      {showPrivacyNote && (
        <div 
          className="flex items-start gap-2 p-2 rounded text-[11px] text-left max-w-sm shrink-0"
          style={{
            backgroundColor: 'var(--code-surface)',
            border: '1px solid var(--code-border)',
            color: 'var(--code-muted)'
          }}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--ok)' }} />
          <div className="flex-1 leading-snug">
            Fetchly never logs or retains your message contents, images, or audio. Recommendations are strictly validated against verified catalog entries.
          </div>
          <button
            type="button"
            onClick={() => setShowPrivacyNote(false)}
            className="text-[10px] p-0.5 rounded transition-colors duration-150 cursor-pointer"
            style={{ color: 'var(--code-muted)' }}
            aria-label="Dismiss note"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="w-full max-w-sm pt-0.5 space-y-1 text-left shrink-0">
        <span className="text-[11px] font-medium block" style={{ color: 'var(--code-muted)' }}>
          Suggested starting prompts:
        </span>
        <div className="grid grid-cols-1 gap-1">
          {SUGGESTIONS.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectSuggestion(item.query)}
              className="p-2 rounded text-xs text-left border transition-all duration-150 flex items-center justify-between cursor-pointer"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                borderColor: 'var(--code-border)',
                color: 'var(--code-text)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.borderColor = 'var(--accent)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.02)';
                e.currentTarget.style.borderColor = 'var(--code-border)';
              }}
            >
              <span>{item.label}</span>
              <span className="text-[10px]" style={{ color: 'var(--accent)' }}>→</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
