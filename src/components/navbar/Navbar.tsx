import React, { useState, useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, Menu, X } from 'lucide-react';
import { uiState, uiActions } from '../../stores/ui';
import { navLinks } from '../../data/navigation';
import { MegaMenu } from './MegaMenu';
import { MobileMenu } from './MobileMenu';
import { Button } from '../ui/Button';
import logo from '../../assets/logo.webp';

const clsx = (...classes: (string | boolean | undefined | null)[]) => classes.filter(Boolean).join(' ');

interface NavbarProps {
  border?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ border = true }) => {
  const snap = useSnapshot(uiState);
  const navRef = useRef<HTMLElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Reliable local state for instant hover reaction
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isHeroExpanded, setIsHeroExpanded] = useState(false);
  const [hasHeroOnPage, setHasHeroOnPage] = useState(true);

  // Logo source resolution
  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  // Smooth expanding frame trigger
  useEffect(() => {
    const heroExists = Boolean(document.getElementById('hero') || document.getElementById('hero-wrapper'));
    setHasHeroOnPage(heroExists);

    if (!heroExists) {
      setIsHeroExpanded(true);
      return;
    }

    const triggerExpansion = () => {
      setIsHeroExpanded(true);
      uiActions.setHeroExpanded(true);
      const wrapper = document.getElementById('hero-wrapper');
      const hero = document.getElementById('hero');
      if (wrapper) wrapper.classList.add('hero-is-expanded');
      if (hero) hero.classList.add('hero-is-expanded');
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      triggerExpansion();
      return;
    }

    // Auto expand smoothly after 1.5 seconds (exact Engine behavior)
    const timer = setTimeout(triggerExpansion, 1500);

    const handleScroll = () => {
      const scrolled = window.scrollY > 30;
      uiActions.setScrolled(scrolled);
      if (scrolled) {
        triggerExpansion();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('touchstart', triggerExpansion, { passive: true, once: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Hover handlers for smooth desktop mega menu open & close
  const openMega = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsMegaOpen(true);
    uiActions.setMegaMenuOpen(true);
  };

  const closeMega = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = setTimeout(() => {
      setIsMegaOpen(false);
      uiActions.setMegaMenuOpen(false);
    }, 160);
  };

  // Close triggers: Escape, outside click, route changes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMegaOpen(false);
        uiActions.closeAll();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setIsMegaOpen(false);
        uiActions.closeAll();
      }
    };

    const handleRouteChange = () => {
      setIsMegaOpen(false);
      uiActions.closeAll();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    document.addEventListener('astro:page-load', handleRouteChange);
    document.addEventListener('astro:after-swap', handleRouteChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
      document.removeEventListener('astro:page-load', handleRouteChange);
      document.removeEventListener('astro:after-swap', handleRouteChange);
    };
  }, []);

  // Solid background state: when mega menu is open, mobile menu open, or on interior pages without a hero
  const isSolid = isMegaOpen || snap.isMobileMenuOpen || !hasHeroOnPage;
  const isFramed = hasHeroOnPage && !isHeroExpanded && !isMegaOpen;

  return (
    <header
      ref={navRef}
      className={`absolute z-50 transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isFramed
          ? 'top-2 sm:top-4 left-2 sm:left-4 right-2 sm:right-4 max-w-[calc(100%-16px)] sm:max-w-[calc(100%-32px)] mx-auto rounded-t-[20px] sm:rounded-t-[28px]'
          : 'top-0 left-0 right-0 w-full rounded-none'
      } ${
        isSolid
          ? `bg-[var(--bg)] text-[var(--text)] ${border ? 'border-b border-[var(--border)]' : 'border-b-0'}`
          : 'bg-transparent text-[var(--on-hero)] border-b border-transparent'
      }`}
    >
      <div className={clsx('max-w-[1200px]', 'mx-auto', 'px-4', 'sm:px-6', 'lg:px-8', 'h-14', 'sm:h-16', 'flex', 'items-center', 'justify-between')}>
        {/* Left: Brand Logo + Wordmark (just icon + "Fetchly") */}
        <div className={clsx('flex', 'items-center', 'gap-7', 'sm:gap-9')}>
          <a
            href="/"
            aria-label="Fetchly Home"
            onClick={() => {
              setIsMegaOpen(false);
              uiActions.closeAll();
            }}
            className={clsx('flex', 'items-center', 'gap-2.5', 'focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-[var(--accent)]', 'focus-visible:ring-offset-2', 'rounded')}
          >
            <img
              src={logoSrc}
              width={26}
              height={26}
              alt=""
              className={clsx('w-6', 'h-6', 'sm:w-7', 'sm:h-7', 'flex-shrink-0')}
            />
            <span
              className={`text-[17px] sm:text-[19px] font-bold tracking-tight leading-none transition-colors duration-150 ${
                isSolid ? 'text-[var(--text)]' : 'text-[var(--on-hero)]'
              }`}
            >
              Fetchly
            </span>
          </a>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Main Navigation"
            className={clsx('hidden', 'md:flex', 'items-center', 'gap-7')}
          >
            {navLinks.map((link) => {
              if (link.hasMegaMenu) {
                return (
                  <div
                    key={link.label}
                    className={clsx('relative', 'h-16', 'flex', 'items-center')}
                    onMouseEnter={openMega}
                    onMouseLeave={closeMega}
                  >
                    <button
                      type="button"
                      onClick={() => setIsMegaOpen((prev: boolean) => !prev)}
                      aria-expanded={isMegaOpen}
                      aria-controls="mega-menu"
                      className={`inline-flex items-center gap-1.5 text-[15px] font-medium tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded py-1 ${
                        isSolid
                          ? isMegaOpen
                            ? 'text-[var(--text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                          : 'text-white/90 hover:text-white'
                      }`}
                    >
                      <span>{link.label}</span>
                      {isMegaOpen ? (
                        <ChevronUp
                          className={clsx('w-3.5', 'h-3.5')}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronDown
                          className={clsx('w-3.5', 'h-3.5')}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                );
              }

              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  onClick={() => {
                    setIsMegaOpen(false);
                    uiActions.closeAll();
                  }}
                  className={`text-[15px] font-medium tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded py-1 ${
                    isSolid
                      ? 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      : 'text-white/90 hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
        </div>

        {/* Right Actions: Desktop (Sign in removed, shared Button 36px) */}
        <div className={clsx('hidden', 'md:flex', 'items-center')}>
          <Button
            href="/explorer"
            size="sm"
            variant={isSolid ? 'black' : 'white'}
          >
            Open Explorer
          </Button>
        </div>

        {/* Right Actions: Mobile (Shared Button 36px + menu trigger) */}
        <div className={clsx('flex', 'md:hidden', 'items-center', 'gap-2')}>
          <Button
            href="/explorer"
            size="sm"
            variant={isSolid ? 'black' : 'white'}
          >
            Open Explorer
          </Button>
          <button
            type="button"
            onClick={() => uiActions.toggleMobileMenu()}
            aria-expanded={snap.isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={snap.isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            className={`h-[36px] w-[36px] rounded-[10px] flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              isSolid
                ? 'bg-black/5 text-[var(--text)] hover:bg-black/10'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {snap.isMobileMenuOpen ? (
              <X className={clsx('w-4', 'h-4')} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className={clsx('w-4', 'h-4')} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mega Menu Dropdown */}
      <MegaMenu
        isOpen={isMegaOpen}
        onMouseEnter={openMega}
        onMouseLeave={closeMega}
      />

      {/* Mobile Full-Screen Menu */}
      <AnimatePresence>
        {snap.isMobileMenuOpen && <MobileMenu key="mobilemenu" />}
      </AnimatePresence>
    </header>
  );
};
export default Navbar;
