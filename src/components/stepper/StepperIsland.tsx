import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [rightHeight, setRightHeight] = useState<number | null>(null);

  // Sync left list height exactly with right visual height on desktop
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateHeight = () => {
      if (window.innerWidth >= 1024 && rightColRef.current) {
        const h = rightColRef.current.offsetHeight;
        if (h > 0) setRightHeight(h);
      } else {
        setRightHeight(null);
      }
    };

    updateHeight();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && rightColRef.current) {
      ro = new ResizeObserver(() => updateHeight());
      ro.observe(rightColRef.current);
    }

    window.addEventListener('resize', updateHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  // Start automatically when scrolled into view without needing any clicks
  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Advance to next step (loops: 0 -> 1 -> 2 -> 3 -> 4 -> 0 continuously)
  const handleAnimationEnd = useCallback(() => {
    setActiveStep((prev) => (prev + 1) % STEPS.length);
    setBarKey((prev) => prev + 1);
  }, []);

  // Jump to step on user click and restart the progress bar immediately
  const handleUserSelect = useCallback((index: number) => {
    setActiveStep(index);
    setBarKey((prev) => prev + 1);
  }, []);

  // Only pause on actual desktop mouse hover, NEVER freeze on mobile touch
  const handlePointerEnter = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setIsPaused(true);
    }
  };

  const handlePointerLeave = () => {
    setIsPaused(false);
  };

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
      handleUserSelect(targetIndex);
      tabRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className="w-full flex flex-col lg:flex-row lg:items-stretch lg:justify-between gap-8 lg:gap-[8%]"
    >
      {/* Left Column: Steps List (~44%) - EXACT height matching right image */}
      <div
        className="w-full lg:w-[44%] flex-shrink-0 flex flex-col justify-between"
        style={{ height: rightHeight ? `${rightHeight}px` : undefined }}
      >
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label="How Fetchly works steps"
          className="flex flex-col w-full h-full border-t border-[var(--border)] justify-between"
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
                onClick={() => handleUserSelect(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`group relative w-full text-left border-b border-[var(--border)] flex flex-col justify-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 ${
                  rightHeight ? 'h-[20%] py-2' : 'py-5 sm:py-6 flex-1'
                }`}
              >
                {/* Step Title: 26px, weight 400 */}
                <div
                  className={`text-[22px] sm:text-[24px] lg:text-[26px] font-normal tracking-[-0.01em] leading-tight transition-colors duration-200 ${
                    isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted-strong)]'
                  }`}
                >
                  {step.title}
                </div>

                {/* Step Description: 15px / 1.5 */}
                <div
                  className={`text-[14px] sm:text-[15px] leading-[1.5] mt-1.5 max-w-[36ch] tracking-normal transition-colors duration-200 ${
                    isActive ? 'text-[var(--text-muted)]' : 'text-[var(--text-muted-strong)]'
                  }`}
                >
                  {step.description}
                </div>

                {/* The Blue Progress Bar: overlays the bottom border line of the active step, fills smoothly from left to right */}
                {isActive && (
                  <span
                    key={`bar-${activeStep}-${barKey}`}
                    className="absolute -bottom-[1px] left-0 right-0 h-[2px] bg-[var(--accent)] origin-left pointer-events-none"
                    style={{
                      animation: isInView ? 'stepProgressBar 7s linear forwards' : 'none',
                      animationPlayState: isPaused ? 'paused' : 'running',
                      transformOrigin: 'left',
                    }}
                    onAnimationEnd={handleAnimationEnd}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Column: Visual Viewport (~48%, aspect 1.05/1, radius 10px) */}
      <div
        ref={rightColRef}
        className="w-full lg:w-[48%] flex-shrink-0 mt-8 lg:mt-0 aspect-[1.05/1] rounded-[10px] overflow-hidden relative bg-[var(--surface-2)] shadow-sm"
      >
        {/* Continuous vertical track: height 500%, slides via translateY */}
        <div
          className="w-full h-[500%] flex flex-col [will-change:transform] transition-transform duration-700 [transition-timing-function:cubic-bezier(0.65,0,0.35,1)]"
          style={{
            transform: `translate3d(0, calc(${activeStep} * -20%), 0)`,
          }}
        >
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
                className="relative w-full h-[20%] overflow-hidden flex-shrink-0"
              >
                {/* Image */}
                <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
                  {images[i]}
                </div>

                {/* Dark Code Card: centered in image */}
                <div
                  className="stepper-code-card absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[72%] max-w-[420px] rounded-[16px] p-[16px_20px] bg-[var(--code-bg)] border border-[var(--code-border)] shadow-2xl font-mono text-[12px] leading-[1.55] overflow-hidden select-none z-10"
                >
                  <div
                    className="stepper-code-block font-mono text-[var(--code-text)] text-[12px] leading-[1.55] overflow-hidden"
                    dangerouslySetInnerHTML={{ __html: cards[i]?.codeHtml || '' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
