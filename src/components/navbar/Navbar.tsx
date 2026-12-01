import React, { useState, useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, Menu, X } from 'lucide-react';
import { uiState, uiActions } from '../../stores/ui';
import { navLinks } from '../../data/navigation';
import { MegaMenu } from './MegaMenu';
import { MobileMenu } from './MobileMenu';
import logo from '../../assets/logo.webp';

const clsx = (...classes: (string | boolean | undefined | null)[]) => classes.filter(Boolean).join(' ');

interface NavbarProps {
  border?: boolean;
  isHomepage?: boolean;
  hasHero?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  border = false,
  isHomepage: propIsHomepage,
  hasHero: propHasHero,
}) => {
  const snap = useSnapshot(uiState);
  const navRef = useRef<HTMLElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check if we are on the homepage (where the dark hero lives)
  const isHomepage =
    propIsHomepage !== undefined
      ? propIsHomepage
      : typeof window !== 'undefined'
      ? window.location.pathname === '/' || window.location.pathname === ''
      : false;

  const initialHasHero = propHasHero !== undefined ? propHasHero : isHomepage;

  // Reliable local state for instant hover reaction
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isHeroExpanded, setIsHeroExpanded] = useState(!initialHasHero);
  const [hasHeroOnPage, setHasHeroOnPage] = useState(initialHasHero);

  // Logo source resolution
  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  // Smooth expanding frame trigger (only on pages with a hero)
  useEffect(() => {
    const checkHero = () => {
      const heroExists = Boolean(document.getElementById('hero') || document.getElementById('hero-wrapper'));
      setHasHeroOnPage(heroExists);

      if (!heroExists) {
        setIsHeroExpanded(true);
      }
    };

    checkHero();
    document.addEventListener('astro:page-load', checkHero);
    document.addEventListener('astro:after-swap', checkHero);
    window.addEventListener('popstate', checkHero);
    window.addEventListener('hashchange', checkHero);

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
      return () => {
        document.removeEventListener('astro:page-load', checkHero);
        document.removeEventListener('astro:after-swap', checkHero);
        window.removeEventListener('popstate', checkHero);
        window.removeEventListener('hashchange', checkHero);
      };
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
      document.removeEventListener('astro:page-load', checkHero);
      document.removeEventListener('astro:after-swap', checkHero);
      window.removeEventListener('popstate', checkHero);
      window.removeEventListener('hashchange', checkHero);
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
      const heroExists = Boolean(document.getElementById('hero') || document.getElementById('hero-wrapper'));
      setHasHeroOnPage(heroExists);
      if (!heroExists) {
        setIsHeroExpanded(true);
      }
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
  const isFramed = hasHeroOnPage && !isHeroExpanded && !isMegaOpen && !snap.isMobileMenuOpen;

  return (
    <header
      ref={navRef}
      className={`${snap.isMobileMenuOpen ? 'fixed top-0 left-0 right-0' : 'absolute'} z-50 ${
        hasHeroOnPage
          ? 'transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
          : 'transition-none duration-0'
      } ${
        isFramed
          ? 'top-2 sm:top-4 left-2 sm:left-4 right-2 sm:right-4 max-w-[calc(100%-16px)] sm:max-w-[calc(100%-32px)] mx-auto rounded-t-[20px] sm:rounded-t-[28px]'
          : 'top-0 left-0 right-0 w-full rounded-none'
      } ${
        isSolid
          ? 'bg-[var(--bg)] text-[var(--text)] border-b-0'
          : 'bg-transparent text-[var(--on-hero)] border-b-0'
      }`}
    >
      <div className={clsx('max-w-[1200px]', 'mx-auto', 'px-4', 'sm:px-6', 'lg:px-8', 'h-14', 'sm:h-16', 'flex', 'items-center', 'justify-between')}>
        {/* Left: Brand Logo + Wordmark */}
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

        {/* Right: Desktop Navigation Links + GitHub Icon */}
        <nav
          aria-label="Main Navigation"
          className={clsx('hidden', 'md:flex', 'items-center', 'gap-6', 'lg:gap-7')}
        >
          {navLinks.map((link) => {
            if (link.label === 'GitHub') {
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className={`flex items-center justify-center p-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded ${
                    isSolid
                      ? 'text-[var(--text-muted)] hover:text-[var(--accent)]'
                      : 'text-white/70 hover:text-[var(--accent)]'
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                    className="w-[17px] h-[17px]"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                    />
                  </svg>
                </a>
              );
            }

            if (link.hasMegaMenu) {
              return (
                <div
                  key={link.label}
                  className={clsx('relative', 'h-14 sm:h-16', 'flex', 'items-center')}
                  onMouseEnter={openMega}
                  onMouseLeave={closeMega}
                >
                  <button
                    type="button"
                    onClick={() => setIsMegaOpen((prev: boolean) => !prev)}
                    aria-expanded={isMegaOpen}
                    aria-controls="mega-menu"
                    className={`inline-flex items-center gap-1 text-[13.5px] font-normal tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded py-1 ${
                      isSolid
                        ? isMegaOpen
                          ? 'text-[var(--text)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        : isMegaOpen
                          ? 'text-white'
                          : 'text-white/70 hover:text-white'
                    }`}
                  >
                    <span>{link.label}</span>
                    {isMegaOpen ? (
                      <ChevronUp
                        className="w-3 h-3"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronDown
                        className="w-3 h-3"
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
                className={`text-[13.5px] font-normal tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded py-1 ${
                  isSolid
                    ? 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right Actions: Mobile (Menu trigger only) */}
        <div className={clsx('flex', 'md:hidden', 'items-center')}>
          <button
            type="button"
            onClick={() => uiActions.toggleMobileMenu()}
            aria-expanded={snap.isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={snap.isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            className={`h-[36px] w-[36px] flex items-center justify-center transition-colors duration-150 focus-visible:outline-none ${
              isSolid
                ? 'text-[var(--text)] hover:text-[var(--accent)]'
                : 'text-white hover:opacity-80'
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
