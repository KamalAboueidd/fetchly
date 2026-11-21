import React, { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';

interface Props {
  onSelectSuggestion: (text: string) => void;
}

const SUGGESTIONS = [
  { label: 'E-commerce mock API with products', query: 'Recommend an e-commerce mock API with product listings and checkout simulation' },
  { label: 'Weather API without API keys', query: 'Find a free weather API that requires no API key and works without signup' },
  { label: 'Countries & geodata for Flutter', query: 'What is the best country and city API for a Flutter mobile app?' },
  { label: 'Free AI chatbot endpoints', query: 'Show free APIs suitable for building an AI chatbot or quiz app' }
];

export const AssistantEmptyState: React.FC<Props> = ({ onSelectSuggestion }) => {
  const [showPrivacyNote, setShowPrivacyNote] = useState(true);

  return (
    <div className="flex-1 flex flex-col justify-center items-center p-6 text-center space-y-4">
      {/* Fetchly Logo Mark without any background circle */}
      <img
        src="/favicon.svg"
        alt="Fetchly Logo"
        className="w-10 h-10 object-contain select-none"
      />

      <div className="space-y-1">
        <h3 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
          Ask Fetchly
        </h3>
        <p className="text-xs max-w-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Discover vetted free APIs for your web, mobile, or desktop application.
        </p>
      </div>

      {showPrivacyNote && (
        <div 
          className="flex items-start gap-2 p-2.5 rounded text-[11px] text-left max-w-sm"
          style={{
            backgroundColor: 'var(--surface-2)',
            border: '1px solid var(--border)',
            color: 'var(--text-muted)'
          }}
        >
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--ok)' }} />
          <div className="flex-1 leading-snug">
            Fetchly never logs or retains your message contents, images, or audio. Recommendations are strictly validated against verified catalog entries.
          </div>
          <button
            type="button"
            onClick={() => setShowPrivacyNote(false)}
            className="text-[10px] p-0.5 rounded transition-colors duration-150"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Dismiss note"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="w-full max-w-sm pt-2 space-y-2 text-left">
        <span className="text-[11px] font-medium block" style={{ color: 'var(--text-muted)' }}>
          Suggested starting prompts:
        </span>
        <div className="grid grid-cols-1 gap-1.5">
          {SUGGESTIONS.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectSuggestion(item.query)}
              className="p-2 rounded text-xs text-left border transition-colors duration-150 flex items-center justify-between"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--text-muted)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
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
