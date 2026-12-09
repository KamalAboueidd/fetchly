import React, { useEffect, useRef } from 'react';

export type HairlineFigureName =
  | 'padlock'
  | 'plot'
  | 'terrain'
  | 'loupe'
  | 'turntable'
  | 'dish'
  | 'riffle'
  | 'stack'
  | 'hub'
  | 'terminal'
  | 'branches'
  | 'sieve'
  | 'query';

interface IdeasHairlineFigureProps {
  figure: HairlineFigureName;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const FIGURE_SIZES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[140px] sm:w-[165px]',
  md: 'w-[240px] sm:w-[300px]',
  lg: 'w-[280px] sm:w-[360px] lg:w-[400px]',
};

export const IdeasHairlineFigure: React.FC<IdeasHairlineFigureProps> = ({
  figure,
  label,
  size = 'sm',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let instance: { destroy: () => void } | null = null;
    let isMounted = true;

    import('@lucasmarkes/hairline')
      .then((mod) => {
        const fn = (mod as Record<string, any>)[figure];
        if (!isMounted || !containerRef.current || typeof fn !== 'function') return;
        instance = fn(containerRef.current, {
          play: true,
          intensity: 0.5,
          theme: 'light',
          label: label || figure,
        });
      })
      .catch(() => {
        // fail silently if hairline cannot mount
      });

    return () => {
      isMounted = false;
      instance?.destroy();
    };
  }, [figure, label]);

  return (
    <div className="relative flex items-center justify-center select-none shrink-0">
      <style>{`
        .hairline-ideas-clean {
          --hairline-plate: #FFFFFF;
          --hairline-mid: #9CA3AF;
          --hairline-hi: #111111;
          --hairline-edge: #D4D4D8;
          --hairline-lo: #E4E4E7;
        }
      `}</style>
      <div
        ref={containerRef}
        className={`hairline-ideas-clean ${FIGURE_SIZES[size]} aspect-[5/4] cursor-pointer [&_svg]:w-full [&_svg]:h-full [&_svg]:block`}
      />
    </div>
  );
};

export default IdeasHairlineFigure;
