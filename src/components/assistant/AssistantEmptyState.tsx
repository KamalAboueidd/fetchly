import React from 'react';
import logo from '../../assets/logo.webp';

interface Props {
  onSelectSuggestion: (text: string) => void;
}

const logoSrc =
  typeof logo === 'object' && logo !== null && 'src' in logo
    ? (logo as { src: string }).src
    : (logo as unknown as string);

const SUGGESTIONS = [
  {
    label: 'E-commerce mock API with products',
    query: 'Recommend an e-commerce mock API with product listings and checkout simulation'
  },
  {
    label: 'Weather API without API keys',
    query: 'Find a free weather API that requires no API key and works without signup'
  },
  {
    label: 'Countries and geodata for Flutter',
    query: 'What is the best country and city API for a Flutter mobile app?'
  },
  {
    label: 'Free AI chatbot endpoints',
    query: 'Show free APIs suitable for building an AI chatbot or quiz app'
  }
];

export const AssistantEmptyState: React.FC<Props> = ({ onSelectSuggestion }) => {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-center items-center p-4 sm:p-6 text-center select-none">
      {/* Brand mark small (28 px) */}
      <img
        src={logoSrc}
        alt="Fetchly Logo"
        width={28}
        height={28}
        className="w-7 h-7 object-contain select-none pointer-events-none mb-3 shrink-0"
      />

      {/* One title line */}
      <h3 className="text-sm font-semibold text-[var(--text)] tracking-tight mb-1">
        Ask Fetchly
      </h3>

      {/* Subtitle */}
      <p className="text-xs text-[var(--text-muted)] max-w-xs leading-relaxed mb-6">
        Ask about free APIs, or anything about building your app.
      </p>

      {/* 4 suggestion chips in a 2x2 grid (one column on narrow screens) */}
      <div className="w-full max-w-sm grid grid-cols-1 sm:grid-cols-2 gap-2">
        {SUGGESTIONS.map((item, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectSuggestion(item.query)}
            className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-xs text-left hover:border-[var(--text-muted)] transition-colors duration-150 cursor-pointer"
          >
            <span className="line-clamp-2 leading-snug">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default AssistantEmptyState;
