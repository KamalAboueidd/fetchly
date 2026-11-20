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
      <div
        ref={containerRef}
        className="w-[190px] sm:w-[230px] aspect-[5/4] cursor-pointer [&_svg]:w-full [&_svg]:h-full"
      />
    </div>
  );
};

export default AboutHairlineFigure;
