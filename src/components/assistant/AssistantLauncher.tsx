import React from 'react';
import { MessageSquareText } from 'lucide-react';

interface Props {
  onClick: () => void;
  isOpen: boolean;
}

export const AssistantLauncher: React.FC<Props> = ({ onClick, isOpen }) => {
  if (isOpen) return null;

  const [isExplorer, setIsExplorer] = React.useState(false);

  React.useEffect(() => {
    const checkPath = () => {
      if (typeof window !== 'undefined') {
        setIsExplorer(window.location.pathname.startsWith('/explorer'));
      }
    };
    checkPath();
    window.addEventListener('popstate', checkPath);
    return () => window.removeEventListener('popstate', checkPath);
  }, []);

  return (
    <button
      id="assistant-launcher-btn"
      type="button"
      onClick={onClick}
      className={`fixed bottom-4 right-4 z-40 items-center gap-2 px-3.5 py-2.5 rounded-full shadow-xl border text-xs font-semibold cursor-pointer select-none ${
        isExplorer ? 'hidden md:inline-flex' : 'inline-flex'
      }`}
      style={{
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E4DF',
        color: '#111111',
        bottom: 'max(1rem, env(safe-area-inset-bottom, 1rem))'
      }}
      aria-label="Open Ask Fetchly assistant"
    >
      <MessageSquareText className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
      <span>Ask Fetchly</span>
    </button>
  );
};
