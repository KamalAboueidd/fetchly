import React, { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onToggle: () => void;
}

export const AssistantLauncher: React.FC<Props> = ({ isOpen, onToggle }) => {
  const [bottomOffset, setBottomOffset] = useState<number>(24);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updatePosition = () => {
      const baseBottom = window.innerWidth < 640 ? 16 : 24;
      const footers = document.querySelectorAll('footer');
      const footer = footers.length > 0 ? footers[footers.length - 1] : null;

      if (!footer) {
        setBottomOffset(baseBottom);
        return;
      }

      const rect = footer.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      if (rect.top < viewportHeight) {
        const visibleFooterHeight = viewportHeight - rect.top;
        setBottomOffset(baseBottom + visibleFooterHeight);
      } else {
        setBottomOffset(baseBottom);
      }
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, { passive: true });
    window.addEventListener('resize', updatePosition, { passive: true });

    return () => {
      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
    };
  }, []);

  const handleClick = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fetchly:close-help'));
    }
    onToggle();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      style={{ bottom: `${bottomOffset}px` }}
      className={`fixed right-4 sm:right-6 z-40 p-[1.5px] overflow-hidden rounded-full shadow-md bg-[var(--hairline)] cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-95 transition-[opacity,transform] duration-200 ${
        isOpen ? 'opacity-0 pointer-events-none scale-90' : 'opacity-100 scale-100'
      }`}
      aria-label="Open Fetchly"
      title="Fetchly"
    >
      {/* Animated rotating border beam (small tracer spinning along the border) */}
      <span
        aria-hidden="true"
        className="absolute inset-[-150%] animate-[spin_3.5s_linear_infinite] motion-reduce:animate-none bg-[conic-gradient(from_0deg_at_50%_50%,transparent_0%,transparent_75%,var(--accent)_100%)] pointer-events-none"
      />

      {/* Pill Content (Fetchly in English, zero hover movement/action) */}
      <div className="relative flex items-center gap-2 rounded-full bg-[var(--surface)] px-3.5 py-2 text-xs sm:text-[13px] font-medium text-[var(--text)] transition-colors duration-150">
        <MessageSquare size={15} className="text-[var(--accent)] shrink-0" />
        <span className="font-semibold tracking-tight">Fetchly</span>
      </div>
    </button>
  );
};

export default AssistantLauncher;
