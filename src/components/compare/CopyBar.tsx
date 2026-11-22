import React, { useState, useEffect, useRef } from 'react';
import { Share2, Check } from 'lucide-react';
import type { ApiEntry } from '../../types/api';

interface CopyBarProps {
  selectedApis: ApiEntry[];
  isDropdownOpen: boolean;
  isLoading?: boolean;
  onShowToast: (message: string) => void;
  className?: string;
}

export const CopyBar: React.FC<CopyBarProps> = ({
  selectedApis,
  isDropdownOpen,
  isLoading = false,
  onShowToast,
  className = '',
}) => {
  const [copiedShare, setCopiedShare] = useState(false);
  const [justEnabled, setJustEnabled] = useState(false);
  const prevCanActRef = useRef(false);

  // Criteria:
  // 1. At least 2 APIs selected
  // 2. All distinct
  // 3. No dropdown open
  // 4. No data loading
  // 5. No slot in error state
  const hasMinApis = selectedApis.length >= 2;
  const isDistinct =
    new Set(selectedApis.map((a) => a.id)).size === selectedApis.length;
  const canAct =
    hasMinApis && isDistinct && !isDropdownOpen && !isLoading;

  // Single subtle pulse when transitioning from disabled to enabled
  useEffect(() => {
    if (canAct && !prevCanActRef.current) {
      setJustEnabled(true);
      const timer = setTimeout(() => setJustEnabled(false), 1000);
      return () => clearTimeout(timer);
    }
    prevCanActRef.current = canAct;
  }, [canAct]);

  // Dynamic disabled tooltip message
  const getDisabledTooltip = () => {
    if (canAct) return '';
    if (isDropdownOpen || isLoading) {
      return 'Finish choosing to share';
    }
    if (!hasMinApis) {
      return 'Select at least 2 APIs to share';
    }
    return 'Finish choosing to share';
  };

  const disabledTooltip = getDisabledTooltip();

  const handleCopyShare = async () => {
    if (!canAct) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      onShowToast('Comparison link copied to clipboard');
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      onShowToast('Failed to copy share URL');
    }
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Share Comparison Link Button */}
      <div className="relative group/share">
        <button
          type="button"
          onClick={handleCopyShare}
          disabled={!canAct}
          aria-disabled={!canAct}
          aria-label={!canAct ? disabledTooltip : 'Share comparison link'}
          className={`inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-xl border border-[var(--border)] text-xs font-semibold select-none min-h-[44px] sm:min-h-[36px] bg-transparent transition-colors duration-150 ${
            canAct
              ? copiedShare
                ? 'text-[var(--accent)] cursor-pointer'
                : 'text-[var(--text)] hover:text-[var(--accent)] cursor-pointer'
              : 'text-[var(--text-muted)] opacity-50 cursor-not-allowed'
          } ${justEnabled ? 'animate-[pulse_1s_ease-in-out_1]' : ''}`}
        >
          {copiedShare ? (
            <>
              <Check size={14} className="text-[var(--accent)] flex-shrink-0" />
              <span className="text-[var(--accent)]">Copied URL!</span>
            </>
          ) : (
            <>
              <Share2 size={13} className="flex-shrink-0 transition-colors" />
              <span>Share Comparison</span>
            </>
          )}
        </button>

        {!canAct && (
          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/share:block z-30 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] text-xs font-medium whitespace-nowrap shadow-xl pointer-events-none">
            {disabledTooltip}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[var(--border)]" />
          </div>
        )}
      </div>
    </div>
  );
};
