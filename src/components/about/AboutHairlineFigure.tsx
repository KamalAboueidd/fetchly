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
        .hairline-riffle-brand svg path {
          stroke: #FC4628 !important;
        }
        .hairline-riffle-brand svg .fo {
          fill: rgba(252, 70, 40, 0.22) !important;
          stroke: #FC4628 !important;
        }
        .hairline-riffle-brand svg .sil {
          fill: var(--surface) !important;
        }
        .hairline-riffle-brand svg .dot.m,
        .hairline-riffle-brand svg circle.m {
          fill: #FC4628 !important;
          stroke: #FC4628 !important;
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
