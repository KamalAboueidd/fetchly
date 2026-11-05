import React, { useEffect, useRef, useState } from 'react';

export const TravelingDots: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<{
    in1: string;
    in2: string;
    out1: string;
    out2: string;
  }>({
    in1: '',
    in2: '',
    out1: '',
    out2: '',
  });

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only calculate and show on desktop (>= 1024px)
    if (window.innerWidth < 1024) return;

    const updatePaths = () => {
      const container = containerRef.current;
      if (!container) return;
      const cRect = container.getBoundingClientRect();

      const dotIn1 = document.getElementById('dot-input-1');
      const dotIn2 = document.getElementById('dot-input-2');
      const anchorLeft1 = document.getElementById('code-anchor-left-1');
      const anchorLeft2 = document.getElementById('code-anchor-left-2');
      const anchorRight1 = document.getElementById('code-anchor-right-1');
      const anchorRight2 = document.getElementById('code-anchor-right-2');
      const dotOut1 = document.getElementById('dot-output-1');
      const dotOut2 = document.getElementById('dot-output-2');

      if (!dotIn1 || !dotIn2 || !anchorLeft1 || !anchorLeft2 || !anchorRight1 || !anchorRight2 || !dotOut1 || !dotOut2) return;

      const rIn1 = dotIn1.getBoundingClientRect();
      const rIn2 = dotIn2.getBoundingClientRect();
      const rAL1 = anchorLeft1.getBoundingClientRect();
      const rAL2 = anchorLeft2.getBoundingClientRect();
      const rAR1 = anchorRight1.getBoundingClientRect();
      const rAR2 = anchorRight2.getBoundingClientRect();
      const rOut1 = dotOut1.getBoundingClientRect();
      const rOut2 = dotOut2.getBoundingClientRect();

      // Relative coordinates
      const pIn1 = { x: rIn1.left + rIn1.width / 2 - cRect.left, y: rIn1.top + rIn1.height / 2 - cRect.top };
      const pIn2 = { x: rIn2.left + rIn2.width / 2 - cRect.left, y: rIn2.top + rIn2.height / 2 - cRect.top };
      const pAL1 = { x: rAL1.left - cRect.left, y: rAL1.top - cRect.top };
      const pAL2 = { x: rAL2.left - cRect.left, y: rAL2.top - cRect.top };
      const pAR1 = { x: rAR1.left - cRect.left, y: rAR1.top - cRect.top };
      const pAR2 = { x: rAR2.left - cRect.left, y: rAR2.top - cRect.top };
      const pOut1 = { x: rOut1.left + rOut1.width / 2 - cRect.left, y: rOut1.top + rOut1.height / 2 - cRect.top };
      const pOut2 = { x: rOut2.left + rOut2.width / 2 - cRect.left, y: rOut2.top + rOut2.height / 2 - cRect.top };

      // Generate clean horizontal S-curves that never loop or touch card corners
      const dx1 = (pAL1.x - pIn1.x) * 0.55;
      const pathIn1 = `M ${pIn1.x} ${pIn1.y} C ${pIn1.x + dx1} ${pIn1.y}, ${pAL1.x - dx1} ${pAL1.y}, ${pAL1.x} ${pAL1.y}`;

      const dx2 = (pAL2.x - pIn2.x) * 0.55;
      const pathIn2 = `M ${pIn2.x} ${pIn2.y} C ${pIn2.x + dx2} ${pIn2.y}, ${pAL2.x - dx2} ${pAL2.y}, ${pAL2.x} ${pAL2.y}`;

      const dx3 = (pOut1.x - pAR1.x) * 0.55;
      const pathOut1 = `M ${pAR1.x} ${pAR1.y} C ${pAR1.x + dx3} ${pAR1.y}, ${pOut1.x - dx3} ${pOut1.y}, ${pOut1.x} ${pOut1.y}`;

      const dx4 = (pOut2.x - pAR2.x) * 0.55;
      const pathOut2 = `M ${pAR2.x} ${pAR2.y} C ${pAR2.x + dx4} ${pAR2.y}, ${pOut2.x - dx4} ${pOut2.y}, ${pOut2.x} ${pOut2.y}`;

      setPaths({ in1: pathIn1, in2: pathIn2, out1: pathOut1, out2: pathOut2 });
    };

    updatePaths();

    // IntersectionObserver to pause/start animation only when in view
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(updatePaths);
    });

    const rootEl = document.getElementById('code-section-wrapper');
    if (rootEl) ro.observe(rootEl);

    window.addEventListener('resize', updatePaths);

    return () => {
      observer.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', updatePaths);
    };
  }, []);

  if (!paths.in1) {
    return <div ref={containerRef} className="absolute inset-0 pointer-events-none hidden lg:block" aria-hidden="true" />;
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none hidden lg:block overflow-visible z-10"
      aria-hidden="true"
    >
      <svg className="w-full h-full overflow-visible">
        {/* Smooth continuous curved connector lines matching Omni */}
        <path d={paths.in1} fill="none" stroke="rgba(0, 0, 0, 0.12)" strokeWidth="1.2" />
        <path d={paths.in2} fill="none" stroke="rgba(0, 0, 0, 0.12)" strokeWidth="1.2" />
        <path d={paths.out1} fill="none" stroke="rgba(0, 0, 0, 0.12)" strokeWidth="1.2" />
        <path d={paths.out2} fill="none" stroke="rgba(0, 0, 0, 0.12)" strokeWidth="1.2" />
      </svg>

      {/* Traveling small dots (4px, var(--accent)), CSS offset-path animated */}
      {isVisible && (
        <>
          <div
            className="travel-dot travel-dot-in1"
            style={{ offsetPath: `path("${paths.in1}")` }}
          />
          <div
            className="travel-dot travel-dot-in2"
            style={{ offsetPath: `path("${paths.in2}")` }}
          />
          <div
            className="travel-dot travel-dot-out1"
            style={{ offsetPath: `path("${paths.out1}")` }}
          />
          <div
            className="travel-dot travel-dot-out2"
            style={{ offsetPath: `path("${paths.out2}")` }}
          />
        </>
      )}

      <style>{`
        .travel-dot {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background-color: var(--accent);
          box-shadow: 0 0 8px rgba(47, 69, 255, 0.4);
          pointer-events: none;
          top: -3px;
          left: -3px;
        }

        .travel-dot-in1 {
          animation: travelAlong 3.6s cubic-bezier(0.45, 0, 0.2, 1) infinite;
        }
        .travel-dot-in2 {
          animation: travelAlong 3.6s cubic-bezier(0.45, 0, 0.2, 1) 0.8s infinite;
        }
        .travel-dot-out1 {
          animation: travelAlong 3.6s cubic-bezier(0.45, 0, 0.2, 1) 1.8s infinite;
        }
        .travel-dot-out2 {
          animation: travelAlong 3.6s cubic-bezier(0.45, 0, 0.2, 1) 2.6s infinite;
        }

        @keyframes travelAlong {
          0% {
            offset-distance: 0%;
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            offset-distance: 100%;
            opacity: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .travel-dot {
            animation: none !important;
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default TravelingDots;
