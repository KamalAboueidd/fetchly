import React, { useEffect, useRef } from 'react';

export const AboutHairlineFigure: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let fig: { destroy: () => void } | null = null;
    let isMounted = true;

    // Dynamically load hairline in the browser to ensure zero SSR/Node issues
    import('@lucasmarkes/hairline')
      .then(({ riffle }) => {
        if (!isMounted || !containerRef.current) return;
        fig = riffle(containerRef.current, {
          play: true,
          intensity: 0.6,
          theme: 'auto',
          label: 'Riffle card stack',
        });
      })
      .catch((err) => {
        console.error('Failed to mount Hairline figure:', err);
      });

    return () => {
      isMounted = false;
      fig?.destroy();
    };
  }, []);

  return (
    <div className="relative flex items-center justify-center select-none">
      <style>{`
        .hairline-riffle-brand {
          --hairline-plate: var(--bg, #FAFAF8);
          --hairline-mid: #FC4628;
          --hairline-hi: #FC4628;
          --hairline-edge: #FC4628;
          --hairline-lo: rgba(252, 70, 40, 0.4);
        }
        .hairline-riffle-brand svg path {
          stroke: #FC4628 !important;
        }
        /* Tray front face (البتاع اللي شايل الورق): Solid Brand Identity Orange */
        .hairline-riffle-brand svg > g > path.fo {
          fill: #FC4628 !important;
          fill-opacity: 0.88 !important;
          stroke: #FC4628 !important;
        }
        /* Tray rear/side hull: rich orange tint creating 3D depth */
        .hairline-riffle-brand svg > g > path.sil {
          fill: rgba(252, 70, 40, 0.22) !important;
          stroke: #FC4628 !important;
        }
        /* Tray front handle cutout: crisp contrast */
        .hairline-riffle-brand svg > g > path.nf:nth-last-child(2),
        .hairline-riffle-brand svg > g > path.nf.lo:last-child {
          stroke: #FFFFFF !important;
        }
        /* Cards: match page background so there is zero stark white box */
        .hairline-riffle-brand svg g g path.sil,
        .hairline-riffle-brand svg g g path.lo {
          fill: var(--bg, #FAFAF8) !important;
        }
        .hairline-riffle-brand svg .dot.m,
        .hairline-riffle-brand svg circle.m {
          fill: #FC4628 !important;
          stroke: #FC4628 !important;
        }
        .hairline-riffle-brand svg .dot.off {
          fill: rgba(252, 70, 40, 0.3) !important;
        }
      `}</style>
      <div
        ref={containerRef}
        className="hairline-riffle-brand w-[190px] sm:w-[230px] aspect-[5/4] cursor-pointer [&_svg]:w-full [&_svg]:h-full"
      />
    </div>
  );
};

export default AboutHairlineFigure;
