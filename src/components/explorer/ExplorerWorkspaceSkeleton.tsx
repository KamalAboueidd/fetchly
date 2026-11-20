import React from 'react';
import { useSnapshot } from 'valtio';
import { explorerStore } from './store';

export const ExplorerWorkspaceSkeleton: React.FC = () => {
  const snap = useSnapshot(explorerStore);

  return (
    <div
      className="explorer-workspace exp-skeleton-shimmer w-full h-full flex flex-col bg-[var(--exp-bg)] text-[var(--exp-text)] overflow-hidden font-sans select-none"
      data-theme={snap.theme}
      aria-busy="true"
      aria-label="Loading workspace..."
    >
      {/* Top Titlebar Skeleton */}
      <div className="h-[44px] px-3 sm:px-4 flex items-center justify-between border-b border-[var(--exp-border)] bg-[var(--exp-surface)] flex-shrink-0">
        <div className="flex items-center gap-3">
          {/* Logo block */}
          <div className="w-6 h-6 rounded-lg bg-[var(--exp-skeleton)]" />
          <div className="w-20 h-4 rounded-md bg-[var(--exp-skeleton)]" />
          <span className="text-[var(--exp-muted)] opacity-40">/</span>
          <div className="w-16 h-3.5 rounded-md bg-[var(--exp-skeleton)]" />
        </div>
        <div className="hidden md:flex items-center gap-2">
          <div className="w-16 h-3 rounded bg-[var(--exp-skeleton)] opacity-60" />
          <span className="text-[var(--exp-muted)] opacity-40">/</span>
          <div className="w-24 h-3 rounded bg-[var(--exp-skeleton)] opacity-80" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[var(--exp-skeleton)]" />
          <div className="w-8 h-8 rounded-lg bg-[var(--exp-skeleton)]" />
        </div>
      </div>

      {/* Main Workspace Body Skeleton */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Sidebar Skeleton (>= 1024px) */}
        <div className="hidden lg:flex w-[280px] h-full flex-col bg-[var(--exp-surface)] border-r border-[var(--exp-border)] flex-shrink-0">
          {/* Sidebar Header */}
          <div className="h-10 px-4 flex items-center justify-between border-b border-[var(--exp-border)]">
            <div className="w-28 h-3.5 rounded-md bg-[var(--exp-skeleton)]" />
            <div className="w-5 h-5 rounded-md bg-[var(--exp-skeleton)]" />
          </div>

          {/* Search Bar Skeleton */}
          <div className="p-2.5 border-b border-[var(--exp-border)]">
            <div className="h-8 w-full rounded-lg bg-[var(--exp-skeleton-card)] border border-[var(--exp-skeleton-card-border)] px-3 flex items-center gap-2">
              <div className="w-3.5 h-3.5 rounded-full bg-[var(--exp-skeleton)]" />
              <div className="w-28 h-2.5 rounded bg-[var(--exp-skeleton)] opacity-70" />
            </div>
          </div>

          {/* Sidebar Navigation Tree Skeleton */}
          <div className="flex-1 p-3 space-y-5 overflow-hidden">
            {/* Group 1: Collections */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-2 py-1">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded bg-[var(--exp-skeleton)]" />
                  <div className="w-24 h-3 rounded-md bg-[var(--exp-skeleton)]" />
                </div>
                <div className="w-4 h-3 rounded bg-[var(--exp-skeleton)] opacity-60" />
              </div>

              {/* Child items */}
              <div className="pl-6 space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center justify-between py-1 pr-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 rounded-md bg-[var(--exp-skeleton)] opacity-70" />
                      <div
                        className="h-3 rounded-md bg-[var(--exp-skeleton)]"
                        style={{ width: `${65 + (i * 15) % 45}px` }}
                      />
                    </div>
                    <div className="w-4 h-2.5 rounded bg-[var(--exp-skeleton)] opacity-50" />
                  </div>
                ))}
              </div>
            </div>

            {/* Group 2: Categories */}
            <div className="space-y-2 pt-3 border-t border-[var(--exp-border)]">
              <div className="flex items-center justify-between px-2 py-1">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 rounded bg-[var(--exp-skeleton)]" />
                  <div className="w-20 h-3 rounded-md bg-[var(--exp-skeleton)]" />
                </div>
                <div className="w-4 h-3 rounded bg-[var(--exp-skeleton)] opacity-60" />
              </div>

              {/* Category rows */}
              <div className="pl-6 space-y-2">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex items-center justify-between py-1 pr-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 rounded-md bg-[var(--exp-skeleton)] opacity-70" />
                      <div
                        className="h-3 rounded-md bg-[var(--exp-skeleton)]"
                        style={{ width: `${75 + (i * 18) % 40}px` }}
                      />
                    </div>
                    <div className="w-3 h-2.5 rounded bg-[var(--exp-skeleton)] opacity-50" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Editor Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--exp-bg)]">
          {/* Tabs Bar Skeleton */}
          <div className="h-10 flex items-center border-b border-[var(--exp-border)] bg-[var(--exp-surface)] px-3 gap-2 flex-shrink-0">
            <div className="h-7 w-36 rounded-lg bg-[var(--exp-skeleton-card)] border border-[var(--exp-skeleton-card-border)] flex items-center gap-2 px-3">
              <div className="w-3 h-3 rounded-full bg-[var(--exp-skeleton)]" />
              <div className="w-20 h-2.5 rounded bg-[var(--exp-skeleton)]" />
            </div>
            <div className="h-7 w-28 rounded-lg bg-[var(--exp-skeleton)] opacity-40 flex items-center gap-2 px-3">
              <div className="w-3 h-3 rounded-full bg-[var(--exp-skeleton)]" />
              <div className="w-14 h-2.5 rounded bg-[var(--exp-skeleton)]" />
            </div>
          </div>

          {/* Detail Area Skeleton matching reference visual hierarchy */}
          <div className="flex-1 p-5 sm:p-8 lg:p-10 overflow-y-auto dark-scroll space-y-8">
            {/* Top API Header & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[var(--exp-border)] pb-6">
              <div className="space-y-3">
                {/* Reference Header Block */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="h-8 w-48 rounded-lg bg-[var(--exp-skeleton)]" />
                  <div className="h-6 w-14 rounded-md bg-[var(--exp-skeleton)] opacity-80" />
                  <div className="h-6 w-28 rounded-md bg-[var(--exp-skeleton)] opacity-70" />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <div className="h-4 w-20 rounded-md bg-[var(--exp-skeleton)] opacity-70" />
                  <div className="h-4 w-16 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
                  <div className="h-4 w-16 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
                </div>
              </div>

              {/* Action Buttons on Right */}
              <div className="flex items-center gap-3">
                <div className="h-8 w-24 rounded-lg bg-[var(--exp-skeleton)] opacity-80" />
                <div className="h-8 w-28 rounded-lg bg-[var(--exp-skeleton)]" />
              </div>
            </div>

            {/* Layout Grid: Left docs & chips, Right large preview card (Direct reference layout) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Left Column (Reference left-side elements) */}
              <div className="xl:col-span-7 space-y-6">
                {/* 1. Header Pill / Section Label */}
                <div className="h-6 w-36 rounded-lg bg-[var(--exp-skeleton)]" />

                {/* 2. Four Multiline Description Bars (Exact Reference Rhythm: 100%, 92%, 84%, 64%) */}
                <div className="space-y-2.5 pt-1">
                  <div className="h-3 w-full rounded-md bg-[var(--exp-skeleton)]" />
                  <div className="h-3 w-[92%] rounded-md bg-[var(--exp-skeleton)]" />
                  <div className="h-3 w-[84%] rounded-md bg-[var(--exp-skeleton)]" />
                  <div className="h-3 w-[64%] rounded-md bg-[var(--exp-skeleton)]" />
                </div>

                {/* 3. Subtitle / Category Pill Badge (Exact Reference Pill) */}
                <div className="pt-2 flex items-center gap-2">
                  <div className="h-7 w-28 rounded-lg bg-[var(--exp-skeleton)]" />
                  <div className="h-7 w-20 rounded-lg bg-[var(--exp-skeleton)] opacity-70" />
                </div>

                {/* 4. Action Chips (Exact 4 Rounded Squares from Reference) */}
                <div className="flex items-center gap-3 pt-2">
                  <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
                  <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
                  <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
                  <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
                </div>

                {/* 5. Documented Parameters Table Skeleton */}
                <div className="space-y-3 pt-4">
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-44 rounded-md bg-[var(--exp-skeleton)]" />
                    <div className="h-4 w-20 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
                  </div>

                  <div className="rounded-2xl border border-[var(--exp-skeleton-card-border)] bg-[var(--exp-skeleton-card)] p-4 space-y-3">
                    <div className="h-7 w-full rounded-lg bg-[var(--exp-skeleton)]/50" />
                    <div className="h-6 w-full rounded-lg bg-[var(--exp-skeleton)]/40" />
                    <div className="h-6 w-full rounded-lg bg-[var(--exp-skeleton)]/40" />
                    <div className="h-6 w-full rounded-lg bg-[var(--exp-skeleton)]/40" />
                  </div>
                </div>
              </div>

              {/* Right Column: Large Rounded Card Container (Exact Reference Right-Side Card) */}
              <div className="xl:col-span-5 space-y-4">
                <div className="rounded-3xl border border-[var(--exp-skeleton-card-border)] bg-[var(--exp-skeleton-card)] p-6 space-y-5 min-h-[360px] flex flex-col justify-between shadow-sm">
                  <div className="space-y-4">
                    {/* Header row inside card */}
                    <div className="flex items-center justify-between border-b border-[var(--exp-skeleton-card-border)] pb-3">
                      <div className="h-4 w-32 rounded-md bg-[var(--exp-skeleton)]" />
                      <div className="h-4 w-16 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
                    </div>

                    {/* Interactive URL input bar skeleton */}
                    <div className="h-10 rounded-xl bg-[var(--exp-skeleton)]/40 border border-[var(--exp-skeleton-card-border)] px-3 flex items-center gap-2">
                      <div className="h-4 w-12 rounded bg-[var(--exp-skeleton)]" />
                      <div className="h-3 w-40 rounded bg-[var(--exp-skeleton)] opacity-70" />
                    </div>

                    {/* Preview / Response Canvas */}
                    <div className="h-44 rounded-2xl bg-[var(--exp-skeleton)]/30 border border-[var(--exp-skeleton-card-border)] p-4 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="h-3 w-28 rounded bg-[var(--exp-skeleton)]" />
                        <div className="h-2.5 w-48 rounded bg-[var(--exp-skeleton)] opacity-60" />
                        <div className="h-2.5 w-36 rounded bg-[var(--exp-skeleton)] opacity-60" />
                      </div>
                      <div className="h-2.5 w-24 rounded bg-[var(--exp-skeleton)] opacity-40" />
                    </div>
                  </div>

                  {/* Card Action footer */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="h-8 w-24 rounded-lg bg-[var(--exp-skeleton)] opacity-70" />
                    <div className="h-9 w-28 rounded-xl bg-[var(--exp-skeleton)]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
