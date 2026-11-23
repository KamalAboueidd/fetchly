import React from 'react';

export const IdeSkeleton: React.FC = () => {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none bg-[#080808] text-[#FFFFFF]">
      {/* 1. Navigation Bar Skeleton */}
      <div className="h-[44px] px-4 flex items-center justify-between border-b border-white/10 bg-[#060606] shrink-0">
        <div className="flex items-center gap-3">
          {/* Subtle gray skeleton placeholder for Fetchly logo */}
          <div className="w-4 h-4 bg-[#222222] animate-pulse" />
          <div className="h-3.5 w-14 bg-[#171717]" />
          <span className="text-[#222222]">/</span>
          <div className="h-3.5 w-8 bg-[#171717]" />
          <div className="h-3.5 w-px bg-white/5 mx-1" />
          <div className="h-6 w-36 bg-[#111111] border border-white/5" />
        </div>

        {/* Center Quick open bar */}
        <div className="hidden md:block h-6 w-56 bg-[#111111] border border-white/5" />

        {/* Right buttons */}
        <div className="flex items-center gap-2">
          <div className="h-6 w-14 bg-[#222222]" />
          <div className="h-3.5 w-px bg-white/5 mx-1" />
          <div className="h-6 w-6 bg-[#111111]" />
          <div className="h-6 w-6 bg-[#111111]" />
          <div className="h-6 w-6 bg-[#111111]" />
        </div>
      </div>

      {/* 2. Main Workspace Skeleton (Explorer | Editor | Preview) */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: File Explorer Skeleton */}
        <div className="w-[230px] border-r border-white/10 bg-[#080808] flex flex-col shrink-0">
          <div className="h-9 px-3 border-b border-white/10 bg-[#0A0A0A] flex items-center justify-between">
            <div className="h-3 w-12 bg-[#171717]" />
            <div className="h-3 w-3 bg-[#171717]" />
          </div>
          <div className="p-3 space-y-2.5">
            {[70, 50, 65, 80, 45, 60].map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-3.5 h-3 bg-[#171717] shrink-0" />
                <div className="h-3 bg-[#111111]" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        </div>

        {/* Middle: Code Editor Skeleton */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#080808]">
          {/* Editor Tab Bar Skeleton (Sharp Explorer tabs) */}
          <div className="h-9 border-b border-white/10 bg-[#060606] flex items-stretch">
            <div className="w-28 h-full border-r border-white/10 bg-[#080808] flex items-center px-4">
              <div className="h-3 w-16 bg-[#222222]" />
            </div>
            <div className="w-24 h-full border-r border-white/10 bg-transparent flex items-center px-4">
              <div className="h-3 w-12 bg-[#171717]" />
            </div>
            <div className="w-24 h-full border-r border-white/10 bg-transparent flex items-center px-4">
              <div className="h-3 w-14 bg-[#171717]" />
            </div>
          </div>

          {/* Code lines placeholders */}
          <div className="flex-1 p-4 font-mono space-y-2.5 overflow-hidden">
            {[80, 40, 65, 90, 55, 75, 30, 85, 45, 70, 60, 50, 95, 35, 70].map((w, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-5 text-right text-[11px] text-[#222222] select-none shrink-0">
                  {i + 1}
                </div>
                <div
                  className="h-3 bg-[#111111] animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite]"
                  style={{ width: `${w}%` }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Preview Panel Skeleton */}
        <div className="w-[460px] border-l border-white/10 bg-[#080808] flex flex-col shrink-0">
          <div className="h-9 px-3 border-b border-white/10 bg-[#0A0A0A] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#171717]" />
              <div className="h-3 w-14 bg-[#171717]" />
            </div>
            <div className="flex gap-2">
              <div className="h-3.5 w-3.5 bg-[#171717]" />
              <div className="h-3.5 w-3.5 bg-[#171717]" />
              <div className="h-3.5 w-3.5 bg-[#171717]" />
            </div>
          </div>
          <div className="flex-1 p-4 flex items-center justify-center">
            <div className="w-full max-w-sm h-64 border border-white/5 bg-[#0C0C0C] p-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="h-4 w-12 bg-[#171717]" />
                <div className="h-5 w-3/4 bg-[#171717]" />
                <div className="h-3 w-1/2 bg-[#111111]" />
              </div>
              <div className="h-10 w-full bg-[#171717]" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Terminal Panel Skeleton */}
      <div className="h-[180px] border-t border-white/10 bg-[#080808] flex flex-col shrink-0">
        <div className="h-8 px-3 border-b border-white/10 bg-[#0A0A0A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 bg-[#171717]" />
            <div className="h-3 w-28 bg-[#171717]" />
          </div>
          <div className="h-3.5 w-3.5 bg-[#171717]" />
        </div>
        <div className="p-3 space-y-2 font-mono">
          <div className="h-3 w-64 bg-[#111111]" />
          <div className="h-3 w-48 bg-[#111111]" />
        </div>
      </div>
    </div>
  );
};
