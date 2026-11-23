import React, { useState, useRef, useEffect } from 'react';
import { useSnapshot } from 'valtio';
import { X, Settings as SettingsIcon, Sliders, Palette, Play, Eye, RotateCcw, ChevronDown, Check } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';
import type {
  IdeSettings,
  FontFamilyOption,
  LineNumbersOption,
  ShowWhitespaceOption,
  CursorStyleOption,
  CursorBlinkingOption,
  IndentationOption,
  JsTimeoutOption,
  ScreenReaderOption,
} from './store/settings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  const modalRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);
  const [resetConfirming, setResetConfirming] = useState(false);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [fontDropdownOpen, setFontDropdownOpen] = useState(false);
  const fontDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(e.target as Node)) {
        setFontDropdownOpen(false);
      }
    };
    if (fontDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [fontDropdownOpen]);

  // Capture trigger element on open and restore on close
  useEffect(() => {
    if (isOpen) {
      triggerElementRef.current = document.activeElement as HTMLElement;
      setResetConfirming(false);
    } else {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      setResetConfirming(false);
      triggerElementRef.current?.focus();
    }
  }, [isOpen]);

  // Focus trap and Escape handling
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Exact IDE tokens and existing palette
  const bg = isDark ? '#080808' : '#FFFFFF';
  const headerBg = isDark ? '#0D0D0D' : '#F8F8F8';
  const sectionBg = isDark ? '#0A0A0A' : '#FAFAFA';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const textFaint = isDark ? '#71717A' : '#999999';
  const buttonBg = isDark ? '#141414' : '#F4F4F5';

  const handleReset = () => {
    if (!resetConfirming) {
      setResetConfirming(true);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        setResetConfirming(false);
      }, 5000);
    } else {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
      setResetConfirming(false);
      ideActions.resetSettings();
    }
  };

  const handleRadioKeyDown = <T extends string | number>(
    e: React.KeyboardEvent,
    currentIndex: number,
    options: readonly T[],
    setter: (val: T) => void
  ) => {
    let nextIndex = currentIndex;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % options.length;
      setter(options[nextIndex]);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + options.length) % options.length;
      setter(options[nextIndex]);
    }
  };

  // Reusable Switch Component
  const RenderSwitch = ({
    checked,
    onChange,
    label,
    description,
  }: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    description: string;
  }) => (
    <div className="flex items-center justify-between py-2.5">
      <div className="pr-4">
        <label className="text-xs font-medium block" style={{ color: text }}>
          {label}
        </label>
        <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
          {description}
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] focus-visible:outline-offset-2"
        style={{
          background: checked ? '#F2481B' : isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)',
        }}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-dialog-title"
        className="w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden transition-all"
        style={{
          background: bg,
          border: `1px solid ${border}`,
          color: text,
          fontFamily: "'Inter Tight', system-ui, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="h-12 px-5 flex items-center justify-between shrink-0"
          style={{ background: headerBg, borderBottom: `1px solid ${border}` }}
        >
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-4 h-4 text-[#F2481B]" />
            <h2 id="settings-dialog-title" className="text-xs font-bold tracking-tight">
              Editor Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B]"
            style={{ color: textMuted }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 ide-scrollbar text-xs">
          {/* SECTION 1: APPEARANCE */}
          <section aria-labelledby="heading-appearance" className="space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b" style={{ borderColor: border }}>
              <Palette className="w-3.5 h-3.5 text-[#F2481B]" />
              <h3 id="heading-appearance" className="text-[11px] font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                Appearance
              </h3>
            </div>

            {/* Font Family */}
            <div className="py-2">
              <label htmlFor="settings-font-family" className="font-medium block" style={{ color: text }}>
                Font family
              </label>
              <span className="text-[11px] block mt-0.5 mb-2 leading-snug" style={{ color: textMuted }}>
                Monospace typeface used across the editor (bundled and system fonts)
              </span>
              <div className="relative" ref={fontDropdownRef}>
                <button
                  type="button"
                  id="settings-font-family"
                  aria-haspopup="listbox"
                  aria-expanded={fontDropdownOpen}
                  onClick={() => setFontDropdownOpen((prev) => !prev)}
                  className="w-full px-3 py-2 rounded-lg border text-xs font-mono flex items-center justify-between transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B]"
                  style={{ background: buttonBg, borderColor: fontDropdownOpen ? '#F2481B' : border, color: text }}
                >
                  <span>
                    {(() => {
                      const fonts: Record<string, string> = {
                        "'JetBrains Mono', monospace": 'JetBrains Mono (Bundled)',
                        "'Fira Code', monospace": 'Fira Code (Bundled/System)',
                        "'Consolas', monospace": 'Consolas (System Monospace)',
                        "'Courier New', monospace": 'Courier New (Generic Monospace)',
                        monospace: 'System Default Monospace',
                      };
                      return fonts[snap.settings.fontFamily] || snap.settings.fontFamily;
                    })()}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 shrink-0 ml-2 ${
                      fontDropdownOpen ? 'rotate-180 text-[#F2481B]' : 'text-zinc-400'
                    }`}
                  />
                </button>

                {fontDropdownOpen && (
                  <div
                    role="listbox"
                    aria-label="Font family options"
                    className="absolute left-0 right-0 mt-1 rounded-xl border shadow-2xl p-1 z-50 overflow-hidden"
                    style={{ background: isDark ? '#141414' : '#FFFFFF', borderColor: border }}
                  >
                    {[
                      { label: 'JetBrains Mono (Bundled)', value: "'JetBrains Mono', monospace" as FontFamilyOption },
                      { label: 'Fira Code (Bundled/System)', value: "'Fira Code', monospace" as FontFamilyOption },
                      { label: 'Consolas (System Monospace)', value: "'Consolas', monospace" as FontFamilyOption },
                      { label: 'Courier New (Generic Monospace)', value: "'Courier New', monospace" as FontFamilyOption },
                      { label: 'System Default Monospace', value: 'monospace' as FontFamilyOption },
                    ].map((opt) => {
                      const isSelected = snap.settings.fontFamily === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            ideActions.updateSettings('fontFamily', opt.value);
                            setFontDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-lg text-xs font-mono flex items-center justify-between text-left transition-colors cursor-pointer border-0"
                          style={{
                            background: isSelected ? 'rgba(242, 72, 27, 0.12)' : 'transparent',
                            color: isSelected ? '#F2481B' : text,
                            fontWeight: isSelected ? 700 : 500,
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) (e.currentTarget as HTMLElement).style.background = isDark ? '#1F1F1F' : '#F4F4F5';
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
                          }}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#F2481B] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Line Height */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Line height
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Vertical line height spacing for code lines in pixels
                </span>
              </div>
              <div role="radiogroup" aria-label="Line height" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {[20, 22, 24, 28].map((lh, idx, arr) => {
                  const isSelected = snap.settings.lineHeight === lh;
                  return (
                    <button
                      key={lh}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('lineHeight', lh)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('lineHeight', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {lh}px
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Line Numbers */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Line numbers
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Display line numbers along the editor gutter
                </span>
              </div>
              <div role="radiogroup" aria-label="Line numbers" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {(['on', 'off', 'relative'] as const).map((opt, idx, arr) => {
                  const isSelected = snap.settings.lineNumbers === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('lineNumbers', opt)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('lineNumbers', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Show Whitespace */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Show whitespace
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Render visible glyphs for space and tab characters
                </span>
              </div>
              <div role="radiogroup" aria-label="Show whitespace" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {(['none', 'boundary', 'all'] as const).map((ws, idx, arr) => {
                  const isSelected = snap.settings.showWhitespace === ws;
                  return (
                    <button
                      key={ws}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('showWhitespace', ws)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('showWhitespace', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {ws}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cursor Style */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Cursor style
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Visual shape of the editor insertion cursor
                </span>
              </div>
              <div role="radiogroup" aria-label="Cursor style" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {(['line', 'block', 'underline'] as const).map((style, idx, arr) => {
                  const isSelected = snap.settings.cursorStyle === style;
                  return (
                    <button
                      key={style}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('cursorStyle', style)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('cursorStyle', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {style}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cursor Blinking */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Cursor blinking
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Animation behavior (defaults to solid when reduced motion is preferred)
                </span>
              </div>
              <div role="radiogroup" aria-label="Cursor blinking" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {(['blink', 'smooth', 'solid'] as const).map((blink, idx, arr) => {
                  const isSelected = snap.settings.cursorBlinking === blink;
                  return (
                    <button
                      key={blink}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('cursorBlinking', blink)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('cursorBlinking', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {blink}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bracket Pair Colorization */}
            <div className="border-t" style={{ borderColor: border }}>
              <RenderSwitch
                label="Bracket pair colorization"
                description="Colorize matching pairs of brackets with distinct hues"
                checked={snap.settings.bracketPairColorization}
                onChange={(val) => ideActions.updateSettings('bracketPairColorization', val)}
              />
            </div>
          </section>

          {/* SECTION 2: BEHAVIOR */}
          <section aria-labelledby="heading-behavior" className="space-y-3 pt-2">
            <div className="flex items-center gap-2 pb-1.5 border-b" style={{ borderColor: border }}>
              <Sliders className="w-3.5 h-3.5 text-[#F2481B]" />
              <h3 id="heading-behavior" className="text-[11px] font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                Behavior
              </h3>
            </div>

            {/* Auto Close Brackets & Quotes */}
            <RenderSwitch
              label="Auto-close brackets and quotes"
              description="Automatically insert matching closing brackets and quotes when typing"
              checked={snap.settings.autoCloseBracketsQuotes}
              onChange={(val) => ideActions.updateSettings('autoCloseBracketsQuotes', val)}
            />

            {/* Format on Paste */}
            <div className="border-t" style={{ borderColor: border }}>
              <RenderSwitch
                label="Format on paste"
                description="Automatically re-indent and format pasted code snippets"
                checked={snap.settings.formatOnPaste}
                onChange={(val) => ideActions.updateSettings('formatOnPaste', val)}
              />
            </div>

            {/* Indentation with Tabs */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Indentation
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Indentation character and width for new lines and tab keys
                </span>
              </div>
              <div role="radiogroup" aria-label="Indentation" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {(['2 spaces', '4 spaces', 'tabs'] as const).map((ind, idx, arr) => {
                  const isSelected = snap.settings.indentation === ind;
                  return (
                    <button
                      key={ind}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('indentation', ind)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('indentation', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {ind}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Separate Mobile Font Size */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Mobile font size
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Dedicated editor font size applied on mobile screens under 768px
                </span>
              </div>
              <div role="radiogroup" aria-label="Mobile font size" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {[12, 13, 14, 15, 16].map((size, idx, arr) => {
                  const isSelected = snap.settings.mobileFontSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('mobileFontSize', size)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('mobileFontSize', val))}
                      className="px-2 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 3: RUN */}
          <section aria-labelledby="heading-run" className="space-y-3 pt-2">
            <div className="flex items-center gap-2 pb-1.5 border-b" style={{ borderColor: border }}>
              <Play className="w-3.5 h-3.5 text-[#F2481B]" />
              <h3 id="heading-run" className="text-[11px] font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                Run
              </h3>
            </div>

            {/* Clear output before each run */}
            <RenderSwitch
              label="Clear output before run"
              description="Erase previous console output when executing a new program"
              checked={snap.settings.clearOutputBeforeRun}
              onChange={(val) => ideActions.updateSettings('clearOutputBeforeRun', val)}
            />

            {/* JavaScript run timeout (3, 5, 10, 30s) */}
            <div className="flex items-center justify-between py-2 border-t" style={{ borderColor: border }}>
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  JavaScript run timeout
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Maximum execution duration allowed by sandbox watchdog
                </span>
              </div>
              <div role="radiogroup" aria-label="JavaScript run timeout" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {([3, 5, 10, 30] as const).map((sec, idx, arr) => {
                  const isSelected = snap.settings.jsExecutionTimeoutSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('jsExecutionTimeoutSeconds', sec)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('jsExecutionTimeoutSeconds', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 4: ACCESSIBILITY */}
          <section aria-labelledby="heading-accessibility" className="space-y-3 pt-2">
            <div className="flex items-center gap-2 pb-1.5 border-b" style={{ borderColor: border }}>
              <Eye className="w-3.5 h-3.5 text-[#F2481B]" />
              <h3 id="heading-accessibility" className="text-[11px] font-bold uppercase tracking-wider" style={{ color: textMuted }}>
                Accessibility
              </h3>
            </div>

            {/* Screen Reader Optimization */}
            <div className="flex items-center justify-between py-2">
              <div>
                <label className="font-medium block" style={{ color: text }}>
                  Screen reader optimization
                </label>
                <span className="text-[11px] block mt-0.5 leading-snug" style={{ color: textMuted }}>
                  Configure editor navigation and focus for assistive screen readers
                </span>
              </div>
              <div role="radiogroup" aria-label="Screen reader optimization" className="inline-flex rounded-lg p-0.5 border shrink-0" style={{ background: buttonBg, borderColor: border }}>
                {(['auto', 'on', 'off'] as const).map((sr, idx, arr) => {
                  const isSelected = snap.settings.screenReaderOptimization === sr;
                  return (
                    <button
                      key={sr}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => ideActions.updateSettings('screenReaderOptimization', sr)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx, arr, (val) => ideActions.updateSettings('screenReaderOptimization', val))}
                      className="px-2.5 py-1 text-xs rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B] cursor-pointer"
                      style={{
                        background: isSelected ? (isDark ? '#222222' : '#FFFFFF') : 'transparent',
                        color: isSelected ? (isDark ? '#FFFFFF' : '#18181B') : textMuted,
                        fontWeight: isSelected ? 600 : 400,
                      }}
                    >
                      {sr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* High Contrast Theme */}
            <div className="border-t" style={{ borderColor: border }}>
              <RenderSwitch
                label="High contrast theme"
                description="Increase border and token contrast for maximum legibility"
                checked={snap.settings.highContrast}
                onChange={(val) => ideActions.updateSettings('highContrast', val)}
              />
            </div>
          </section>
        </div>

        {/* Footer with Reset to Defaults */}
        <div
          className="p-4 flex items-center justify-between shrink-0"
          style={{ background: headerBg, borderTop: `1px solid ${border}` }}
        >
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2481B]"
            style={{
              background: resetConfirming ? (isDark ? 'rgba(242,72,27,0.15)' : 'rgba(242,72,27,0.1)') : buttonBg,
              borderColor: resetConfirming ? '#F2481B' : border,
              color: resetConfirming ? '#F2481B' : textMuted,
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{resetConfirming ? 'Click again to confirm reset (5s)' : 'Reset to defaults'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#F2481B] hover:bg-[#d83a12] text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
