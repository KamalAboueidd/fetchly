import React, { useEffect, useRef } from 'react';

export const CollectionsTerrainFigure: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let fig: { destroy: () => void } | null = null;
    let isMounted = true;

    import('@lucasmarkes/hairline')
      .then(({ terrain }) => {
        if (!isMounted || !containerRef.current || typeof terrain !== 'function') return;
        fig = terrain(containerRef.current, {
          play: true,
          intensity: 0.5,
          theme: 'light',
          label: 'Interactive API collections terrain',
        });
      })
      .catch(() => {
        // fail silently if hairline cannot mount
      });

    return () => {
      isMounted = false;
      fig?.destroy();
    };
  }, []);

  return (
    <div className="relative flex items-center justify-center select-none w-full">
      <style>{`
        .hairline-terrain-clean {
          --hairline-plate: #FFFFFF;
          --hairline-mid: #9CA3AF;
          --hairline-hi: #111111;
          --hairline-edge: #D4D4D8;
          --hairline-lo: #E4E4E7;
        }
      `}</style>
      <div
        ref={containerRef}
        className="hairline-terrain-clean w-[280px] sm:w-[360px] lg:w-[420px] aspect-[5/4] cursor-pointer [&_svg]:w-full [&_svg]:h-full [&_svg]:block"
      />
    </div>
  );
};

export default CollectionsTerrainFigure;
