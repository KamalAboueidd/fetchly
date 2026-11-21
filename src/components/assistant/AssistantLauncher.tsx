import React from 'react';
import { MessageSquareText } from 'lucide-react';

interface Props {
  onClick: () => void;
  isOpen: boolean;
}

export const AssistantLauncher: React.FC<Props> = ({ onClick, isOpen }) => {
  if (isOpen) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full shadow-lg border text-xs font-medium transition-colors duration-150 cursor-pointer"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--text)',
      }}
      aria-label="Open Ask Fetchly assistant"
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'var(--accent)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'var(--border)';
      }}
    >
      <MessageSquareText className="w-4 h-4" style={{ color: 'var(--accent)' }} />
      <span>Ask Fetchly</span>
    </button>
  );
};

