import React from 'react';
import { statsData } from '../data/stats';
import { Button } from './ui/Button';

export const HeroEntrance: React.FC = () => {
  return (
    <div className="w-full flex flex-col items-center text-center">
      {/* Hero Headline: font-weight 500, letter-spacing -0.035em, line-height 1.04, clamp(44px, 6.6vw, 84px) */}
      <h1 className="hero-anim-1 text-[clamp(44px,6.6vw,84px)] font-medium tracking-[-0.035em] leading-[1.04] text-[var(--on-hero)] max-w-[1000px] mx-auto px-2">
        Every free API a<br className="hidden sm:inline" /> frontend dev needs.
      </h1>

      {/* Hero Subtext: weight 500, clamp(16px, 1.5vw, 20px), line-height 1.3, max-width 34ch, color var(--on-hero) */}
      <p className="hero-anim-2 mt-5 sm:mt-6 text-[clamp(16px,1.5vw,20px)] font-medium leading-[1.3] text-[var(--on-hero)] max-w-[34ch] mx-auto px-2">
        Fetchly is a curated reference of free APIs with live examples,
        ready-to-copy code for React, Flutter and more, and honest notes on keys,
        CORS and limits.
      </p>

      {/* Hero Buttons: Shared Button component (40px, rounded-[10px], font-medium 15px), gap 12px */}
      <div className="hero-anim-3 mt-7 sm:mt-8 flex flex-row items-center justify-center gap-[12px] w-full px-2">
        <Button href="/explorer" variant="white">
          Explore APIs
        </Button>
        <Button
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          variant="outline"
        >
          View on GitHub
        </Button>
      </div>

      {/* Stats Strip: Compact width (max-w-[820px]) with uniform thin dividers */}
      <div className="hero-anim-4 mt-12 sm:mt-16 md:mt-20 w-full max-w-[820px] mx-auto border-t border-white/20">
        <div className="grid grid-cols-2 md:grid-cols-4">
          {statsData.map((stat, idx) => (
            <div
              key={stat.label}
              className={`relative flex flex-col items-center justify-center py-[18px] sm:py-[20px] px-3 sm:px-4 text-center ${
                // Right border: on mobile for items 0, 2; on desktop for items 0, 1, 2 (all identical)
                idx % 2 === 0
                  ? 'border-r border-white/20'
                  : idx < 3
                  ? 'max-md:border-r-0 md:border-r md:border-white/20'
                  : 'border-r-0'
              } ${
                // Bottom border: on mobile for items 0, 1; never on desktop
                idx < 2 ? 'border-b border-white/20 md:border-b-0' : ''
              }`}
            >
              <span className="text-[clamp(20px,2vw,28px)] font-medium text-white tracking-[-0.02em] leading-none">
                {stat.value}
              </span>
              <span className="text-[13px] font-normal text-[var(--on-hero-muted)] mt-[4px] leading-tight">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroEntrance;
