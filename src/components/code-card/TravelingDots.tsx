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
      const anchorLeft = document.getElementById('code-anchor-left');
      const anchorRight = document.getElementById('code-anchor-right');
      const dotOut1 = document.getElementById('dot-output-1');
      const dotOut2 = document.getElementById('dot-output-2');

      if (!dotIn1 || !dotIn2 || !anchorLeft || !anchorRight || !dotOut1 || !dotOut2) return;

      const rIn1 = dotIn1.getBoundingClientRect();
      const rIn2 = dotIn2.getBoundingClientRect();
      const rAL = anchorLeft.getBoundingClientRect();
      const rAR = anchorRight.getBoundingClientRect();
      const rOut1 = dotOut1.getBoundingClientRect();
      const rOut2 = dotOut2.getBoundingClientRect();

      // Relative coordinates centered on each connector circle
      const pIn1 = { x: rIn1.left + rIn1.width / 2 - cRect.left, y: rIn1.top + rIn1.height / 2 - cRect.top };
      const pIn2 = { x: rIn2.left + rIn2.width / 2 - cRect.left, y: rIn2.top + rIn2.height / 2 - cRect.top };
      const pAL = { x: rAL.left + rAL.width / 2 - cRect.left, y: rAL.top + rAL.height / 2 - cRect.top };
      const pAR = { x: rAR.left + rAR.width / 2 - cRect.left, y: rAR.top + rAR.height / 2 - cRect.top };
      const pOut1 = { x: rOut1.left + rOut1.width / 2 - cRect.left, y: rOut1.top + rOut1.height / 2 - cRect.top };
      const pOut2 = { x: rOut2.left + rOut2.width / 2 - cRect.left, y: rOut2.top + rOut2.height / 2 - cRect.top };

      // Elegant converging S-curves that match the reference site exactly
      const dxIn1 = (pAL.x - pIn1.x) * 0.55;
      const pathIn1 = `M ${pIn1.x} ${pIn1.y} C ${pIn1.x + dxIn1} ${pIn1.y}, ${pAL.x - dxIn1} ${pAL.y}, ${pAL.x} ${pAL.y}`;

      const dxIn2 = (pAL.x - pIn2.x) * 0.55;
      const pathIn2 = `M ${pIn2.x} ${pIn2.y} C ${pIn2.x + dxIn2} ${pIn2.y}, ${pAL.x - dxIn2} ${pAL.y}, ${pAL.x} ${pAL.y}`;

      const dxOut1 = (pOut1.x - pAR.x) * 0.55;
      const pathOut1 = `M ${pAR.x} ${pAR.y} C ${pAR.x + dxOut1} ${pAR.y}, ${pOut1.x - dxOut1} ${pOut1.y}, ${pOut1.x} ${pOut1.y}`;

      const dxOut2 = (pOut2.x - pAR.x) * 0.55;
      const pathOut2 = `M ${pAR.x} ${pAR.y} C ${pAR.x + dxOut2} ${pAR.y}, ${pOut2.x - dxOut2} ${pOut2.y}, ${pOut2.x} ${pOut2.y}`;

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
        <defs>
          <path id="path-in-1" d={paths.in1} />
          <path id="path-in-2" d={paths.in2} />
          <path id="path-out-1" d={paths.out1} />
          <path id="path-out-2" d={paths.out2} />
        </defs>

        {/* Visible, warm light gray curved connector wires matching Omni reference */}
        <use href="#path-in-1" fill="none" stroke="#D1D0CA" strokeWidth="1.75" />
        <use href="#path-in-2" fill="none" stroke="#D1D0CA" strokeWidth="1.75" />
        <use href="#path-out-1" fill="none" stroke="#D1D0CA" strokeWidth="1.75" />
        <use href="#path-out-2" fill="none" stroke="#D1D0CA" strokeWidth="1.75" />

        {/* Glowing traveling dots with soft blue halo, smoothly riding along mpath */}
        {isVisible && (
          <>
            {/* Input 1 Particle - moving into code card */}
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="0s">
                <mpath href="#path-in-1" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="0s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="1.4s">
                <mpath href="#path-in-1" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="1.4s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>

            {/* Input 2 Particle - moving into code card */}
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="0.7s">
                <mpath href="#path-in-2" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="0.7s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="2.1s">
                <mpath href="#path-in-2" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="2.1s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>

            {/* Output 1 Particle - moving out from code card */}
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="0.35s">
                <mpath href="#path-out-1" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="0.35s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="1.75s">
                <mpath href="#path-out-1" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="1.75s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>

            {/* Output 2 Particle - moving out from code card */}
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="1.05s">
                <mpath href="#path-out-2" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="1.05s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>
            <g opacity="0">
              <animateMotion dur="2.8s" repeatCount="indefinite" begin="2.45s">
                <mpath href="#path-out-2" />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.8s" repeatCount="indefinite" begin="2.45s" />
              <circle r="7.5" fill="var(--accent)" fillOpacity="0.25" />
              <circle r="3.5" fill="var(--accent)" />
            </g>
          </>
        )}
      </svg>
    </div>
  );
};

export default TravelingDots;
