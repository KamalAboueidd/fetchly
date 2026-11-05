import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause } from 'lucide-react';
import type { StepperCodeCard } from '../../lib/stepper-data';

export interface StepperIslandProps {
  cards: StepperCodeCard[];
  image0?: React.ReactNode;
  image1?: React.ReactNode;
  image2?: React.ReactNode;
  image3?: React.ReactNode;
  image4?: React.ReactNode;
}

const STEPS = [
  {
    title: 'Search',
    description: 'Find an API by name, category or use case. Press Ctrl+K from anywhere.',
  },
  {
    title: 'Read the notes',
    description: 'See key, CORS and free-limit details before you commit.',
  },
  {
    title: 'Try it',
    description: 'Send a real request from the page and read the response.',
  },
  {
    title: 'Copy code',
    description: 'Take the same call in JavaScript, React, Flutter or cURL.',
  },
  {
    title: 'Stay current',
    description: 'Daily checks show whether an API is still alive.',
  },
];

export default function StepperIsland({
  cards,
  image0,
  image1,
  image2,
  image3,
  image4,
}: StepperIslandProps) {
  const images = [image0, image1, image2, image3, image4];

  const [activeStep, setActiveStep] = useState(0);
  const [barKey, setBarKey] = useState(0);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // 1. Viewport >= 1024px check
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    setIsDesktop(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // 2. Prefers-reduced-motion check
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // 3. Tab visibility check
  useEffect(() => {
    if (typeof document === 'undefined') return;
    setIsTabVisible(document.visibilityState === 'visible');
    const handler = () => setIsTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);

  // 4. Section in view (IntersectionObserver threshold 0.4)
  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting && entry.intersectionRatio >= 0.4);
      },
      { threshold: 0.4 }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Autoplay enabled only when all conditions are strictly satisfied
  const isAutoplayActive =
    isDesktop &&
    isInView &&
    isTabVisible &&
    !isHovered &&
    !hasFocus &&
    !isManuallyPaused &&
    !prefersReducedMotion;

  const isPaused = !isAutoplayActive;

  const handleStepSelect = useCallback((index: number) => {
    setActiveStep(index);
    setBarKey((prev) => prev + 1);
  }, []);

  const handleAnimationEnd = useCallback(() => {
    if (!isPaused) {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
      setBarKey((prev) => prev + 1);
    }
  }, [isPaused]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let targetIndex = -1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      targetIndex = (index + 1) % STEPS.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      targetIndex = (index - 1 + STEPS.length) % STEPS.length;
    } else if (e.key === 'Home') {
      e.preventDefault();
      targetIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      targetIndex = STEPS.length - 1;
    }

    if (targetIndex !== -1) {
      handleStepSelect(targetIndex);
      tabRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full flex flex-col lg:flex-row lg:items-start lg:gap-[8%]"
    >
      {/* Left Column: Steps List (about 40%) */}
      <div
        className="w-full lg:w-[40%] flex-shrink-0"
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setHasFocus(false);
          }
        }}
      >
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label="How Fetchly works steps"
          className="flex flex-col w-full"
        >
          {STEPS.map((step, index) => {
            const isActive = activeStep === index;
            return (
              <button
                key={index}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`step-tab-${index}`}
                role="tab"
                type="button"
                aria-selected={isActive}
                aria-controls={`step-panel-${index}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => handleStepSelect(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`group relative w-full text-left py-[28px] border-t border-[var(--border)] ${
                  index === STEPS.length - 1 ? 'border-b border-[var(--border)]' : ''
                } transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2`}
              >
                <div
                  className={`text-[32px] font-normal tracking-[-0.01em] leading-tight transition-colors duration-200 ${
                    isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted-strong)]'
                  }`}
                >
                  {step.title}
                </div>
                <div
                  className={`text-[17px] leading-[1.5] mt-[10px] max-w-[36ch] tracking-normal transition-colors duration-200 ${
                    isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted-strong)]'
                  }`}
                >
                  {step.description}
                </div>

                {/* Blue progress bar on ACTIVE step only */}
                {isActive && (
                  <span
                    key={`bar-${activeStep}-${barKey}`}
                    className="absolute -bottom-[1px] left-0 right-0 h-[2px] bg-[var(--accent)] origin-left pointer-events-none animate-step-progress"
                    style={{
                      animationPlayState: isPaused ? 'paused' : 'running',
                    }}
                    onAnimationEnd={handleAnimationEnd}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Small Pause/Play button under the list */}
        <div className="pt-6">
          <button
            type="button"
            onClick={() => setIsManuallyPaused((prev) => !prev)}
            aria-label={isManuallyPaused ? 'Play autoplay' : 'Pause autoplay'}
            className="inline-flex items-center gap-2 text-[15px] font-normal text-[var(--text-muted)] hover:text-[var(--text)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded-md py-1 px-1.5"
          >
            {isManuallyPaused ? (
              <>
                <Play className="w-[15px] h-[15px]" strokeWidth={2} aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="w-[15px] h-[15px]" strokeWidth={2} aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Column: Visual Container (about 52%, aspect-ratio 1.06/1, radius 8px, overflow hidden) */}
      <div className="w-full lg:w-[52%] flex-shrink-0 mt-8 lg:mt-0 aspect-[1.06/1] rounded-[8px] overflow-hidden relative bg-[var(--surface-2)]">
        {STEPS.map((_, i) => {
          const isCurrent = activeStep === i;
          return (
            <div
              key={i}
              id={`step-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`step-tab-${i}`}
              tabIndex={isCurrent ? 0 : -1}
              aria-hidden={!isCurrent}
              inert={!isCurrent ? true : undefined}
              className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {/* Stacked Image */}
              <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
                {images[i]}
              </div>

              {/* Code Card on top of image: left 10%, right 0, top 33%, radius 24px, padding 20px 24px, crossfade 400ms */}
              <div
                className={`absolute left-[10%] right-0 top-[33%] rounded-[24px] p-[20px_24px] bg-[var(--code-bg)] border border-[var(--code-border)] shadow-2xl font-mono text-[13px] leading-[1.7] overflow-hidden select-none transition-opacity duration-400 ${
                  isCurrent ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {/* Row 1: Muted comment */}
                <div className="text-[var(--code-muted)] select-none font-mono text-[13px] leading-[1.7] mb-0.5">
                  {cards[i]?.comment}
                </div>

                {/* Rows 2+: Shiki highlighted code lines */}
                <div
                  className="stepper-code-block font-mono text-[var(--code-text)] text-[13px] leading-[1.7] overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: cards[i]?.codeHtml || '' }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

