import React from 'react';
import logo from '../../assets/logo.webp';

interface Props {
  onSelectSuggestion?: (text: string) => void;
}

const logoSrc =
  typeof logo === 'object' && logo !== null && 'src' in logo
    ? (logo as { src: string }).src
    : (logo as unknown as string);

export const AssistantEmptyState: React.FC<Props> = () => {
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
      <p className="text-xs text-[var(--text-muted)] max-w-xs leading-relaxed">
        Ask about free APIs, or anything about building your app.
      </p>
    </div>
  );
};

export default AssistantEmptyState;
