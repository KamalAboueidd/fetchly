import React, { useEffect, useRef } from 'react';

interface EmptyPlugFigureProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[104px]',
  md: 'w-[144px]',
  lg: 'w-[184px]',
};

export const EmptyPlugFigure: React.FC<EmptyPlugFigureProps> = ({
  size = 'md',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let fig: { destroy: () => void } | null = null;
    let isMounted = true;

    import('@lucasmarkes/hairline')
      .then(({ plug }) => {
        if (!isMounted || !containerRef.current || typeof plug !== 'function') return;
        const isDarkContainer = Boolean(
          containerRef.current.closest('[data-theme="dark"], .dark, [data-ide-theme="dark"]')
        );
        fig = plug(containerRef.current, {
          play: true,
          intensity: 0.5,
          theme: isDarkContainer ? 'dark' : 'light',
          label: 'No results found',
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
    <div className={`inline-flex items-center justify-center select-none ${className}`}>
      <div
        ref={containerRef}
        className={`aspect-[5/4] [&_svg]:w-full [&_svg]:h-full [&_svg]:block ${SIZE_CLASSES[size]}`}
      />
    </div>
  );
};

export default EmptyPlugFigure;
