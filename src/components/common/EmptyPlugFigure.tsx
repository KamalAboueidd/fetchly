import React, { useEffect, useRef, useState } from 'react';

interface EmptyPlugFigureProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-[104px]',
  md: 'w-[144px]',
  lg: 'w-[184px]',
};

function detectIsDark(el: HTMLElement | null): boolean {
  if (!el) return false;
  const themedAncestor = el.closest('[data-theme], [data-ide-theme]');
  if (themedAncestor) {
    const val =
      themedAncestor.getAttribute('data-theme') ||
      themedAncestor.getAttribute('data-ide-theme');
    if (val === 'dark') return true;
    if (val === 'light') return false;
  }
  return Boolean(el.closest('.dark'));
}

export const EmptyPlugFigure: React.FC<EmptyPlugFigureProps> = ({
  size = 'md',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateTheme = () => setIsDark(detectIsDark(el));
    updateTheme();

    const themedAncestor = el.closest('[data-theme], [data-ide-theme]') || document.documentElement;
    const observer = new MutationObserver(updateTheme);
    observer.observe(themedAncestor, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-ide-theme', 'class'],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let fig: { destroy: () => void } | null = null;
    let isMounted = true;

    import('@lucasmarkes/hairline')
      .then(({ plug }) => {
        if (!isMounted || !containerRef.current || typeof plug !== 'function') return;
        fig = plug(containerRef.current, {
          play: true,
          intensity: 0.5,
          theme: isDark ? 'dark' : 'light',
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
  }, [isDark]);

  return (
    <div className={`inline-flex items-center justify-center select-none ${className}`}>
      <style>{`
        .hairline-plug-light {
          --hairline-plate: #FFFFFF;
          --hairline-mid: #9CA3AF;
          --hairline-hi: #111111;
          --hairline-edge: #D4D4D8;
          --hairline-lo: #E4E4E7;
        }
        .hairline-plug-dark {
          --hairline-plate: #0C0C0C;
          --hairline-mid: #71717A;
          --hairline-hi: #FFFFFF;
          --hairline-edge: #3F3F46;
          --hairline-lo: #27272A;
        }
      `}</style>
      <div
        ref={containerRef}
        className={`aspect-[5/4] [&_svg]:w-full [&_svg]:h-full [&_svg]:block ${
          isDark ? 'hairline-plug-dark' : 'hairline-plug-light'
        } ${SIZE_CLASSES[size]}`}
      />
    </div>
  );
};

export default EmptyPlugFigure;
