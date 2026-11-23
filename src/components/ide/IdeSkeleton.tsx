import React from 'react';

export const IdeSkeleton: React.FC = () => {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none bg-[#080808]">
      {/* Nav Skeleton */}
      <div className="h-[44px] px-4 flex items-center justify-between border-b border-white/[0.06] bg-[#060606] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 bg-[#161616] rounded-sm animate-pulse" />
          <div className="h-3 w-14 bg-[#131313] rounded-sm" />
          <div className="h-3 w-8 bg-[#131313] rounded-sm" />
        </div>
        <div className="hidden md:block h-6 w-48 bg-[#0E0E0E] border border-white/[0.04] rounded-sm" />
        <div className="flex items-center gap-2">
          <div className="h-6 w-14 bg-[#1A1A1A] rounded-sm" />
          <div className="h-5 w-5 bg-[#0E0E0E] rounded-sm" />
          <div className="h-5 w-5 bg-[#0E0E0E] rounded-sm" />
        </div>
      </div>

      {/* Main Workspace Skeleton */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Activity Bar Skeleton */}
        <div className="w-12 bg-[#060606] border-r border-white/[0.06] flex flex-col items-center py-3 gap-2 shrink-0">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="w-7 h-7 rounded-sm bg-[#111111] animate-pulse" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>

        {/* File Explorer Skeleton */}
        <div className="w-[200px] border-r border-white/[0.06] bg-[#080808] flex flex-col shrink-0">
          <div className="h-9 px-3 border-b border-white/[0.06] bg-[#0A0A0A] flex items-center">
            <div className="h-2.5 w-10 bg-[#141414] rounded-sm" />
          </div>
          <div className="p-3 space-y-3">
            {[60, 45, 55, 70, 40].map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-3 h-2.5 bg-[#141414] shrink-0 rounded-sm" />
                <div className="h-2.5 bg-[#0E0E0E] rounded-sm" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        </div>

        {/* Editor Skeleton */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#080808]">
          <div className="h-9 border-b border-white/[0.06] bg-[#060606] flex items-stretch">
            <div className="w-28 h-full border-r border-white/[0.06] bg-[#080808] flex items-center px-4">
              <div className="h-2.5 w-16 bg-[#181818] rounded-sm" />
            </div>
            <div className="w-24 h-full border-r border-white/[0.06] flex items-center px-4">
              <div className="h-2.5 w-12 bg-[#111111] rounded-sm" />
            </div>
          </div>
          <div className="flex-1 p-4 space-y-2.5 overflow-hidden">
            {[70, 35, 60, 85, 48, 70, 25, 80, 40, 65, 50, 42, 88, 30, 62].map((w, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-5 text-right text-[11px] text-[#1A1A1A] select-none shrink-0">{i + 1}</div>
                <div className="h-2.5 bg-[#0E0E0E] rounded-sm animate-pulse" style={{ width: `${w}%`, animationDelay: `${i * 70}ms` }} />
              </div>
            ))}
          </div>
        </div>

        {/* Preview Skeleton with Fetchly Logo Watermark */}
        <div className="w-[380px] border-l border-white/[0.06] bg-[#080808] flex flex-col shrink-0">
          <div className="h-9 px-3 border-b border-white/[0.06] bg-[#0A0A0A] flex items-center">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#141414]" />
              <div className="h-2.5 w-14 bg-[#141414] rounded-sm" />
            </div>
          </div>
          {/* Large Fetchly arrow logo watermark in center */}
          <div className="flex-1 flex items-center justify-center bg-[#0A0A0A]">
            <img
              src="/fetchly-arrow-logo.png"
              alt=""
              className="w-28 h-28 object-contain select-none pointer-events-none"
              style={{ opacity: 0.04, filter: 'invert(1)' }}
              draggable={false}
            />
          </div>
        </div>
      </div>

      {/* Terminal Skeleton */}
      <div className="h-[160px] border-t border-white/[0.06] bg-[#080808] flex flex-col shrink-0">
        <div className="h-8 px-3 border-b border-white/[0.06] bg-[#0A0A0A] flex items-center gap-2">
          <div className="w-3.5 h-3.5 bg-[#141414] rounded-sm" />
          <div className="h-2.5 w-24 bg-[#141414] rounded-sm" />
        </div>
        <div className="p-3 space-y-2">
          <div className="h-2.5 w-52 bg-[#0E0E0E] rounded-sm animate-pulse" />
          <div className="h-2.5 w-36 bg-[#0E0E0E] rounded-sm animate-pulse" style={{ animationDelay: '200ms' }} />
        </div>
      </div>
    </div>
  );
};
