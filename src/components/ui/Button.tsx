import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  href?: string;
  target?: string;
  rel?: string;
  variant?: 'white' | 'outline' | 'black' | 'accent';
  size?: 'default' | 'sm';
  children: React.ReactNode;
  className?: string;
}

export const Button: React.FC<ButtonProps> = ({
  href,
  target,
  rel,
  variant = 'white',
  size = 'default',
  children,
  className = '',
  ...rest
}) => {
  // Height and padding matching Omni reference buttons
  const sizeClasses = size === 'sm' ? 'h-[36px] px-[18px] text-[14px]' : 'h-[44px] px-[22px] text-[15px]';

  const variantClass = {
    white: 'bg-[#ffffff] text-[#111111] border-[#ffffff] hover:bg-[#f0efea] hover:border-[#f0efea]',
    outline: 'bg-black/25 text-[#ffffff] border-[rgba(255,255,255,0.7)] hover:bg-white/10 hover:border-white',
    black: 'bg-[#111111] text-[#ffffff] border-[#111111] hover:bg-[#222222] hover:border-[#222222]',
    accent: 'bg-[var(--accent)] text-[#ffffff] border-[var(--accent)] hover:opacity-90',
  }[variant];

  // Exactly matching font, weight (600 semibold), tracking, with 10px border-radius
  const baseClasses = `inline-flex items-center justify-center font-['Inter',sans-serif] font-semibold tracking-[-0.01em] rounded-[10px] border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 select-none ${sizeClasses} ${variantClass} ${className}`;

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        className={baseClasses}
        onClick={rest.onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
      >
        {children}
      </a>
    );
  }

  return (
    <button className={baseClasses} {...rest}>
      {children}
    </button>
  );
};

export default Button;
