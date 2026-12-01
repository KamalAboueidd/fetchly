import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { navLinks, megaMenuData } from '../../data/navigation';
import { uiActions } from '../../stores/ui';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';

export const MobileMenu: React.FC = () => {
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  return (
    <motion.div
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed inset-x-0 top-[56px] sm:top-[64px] bottom-0 h-[calc(100dvh-56px)] sm:h-[calc(100dvh-64px)] bg-[var(--bg)] z-50 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5"
    >
      <div className="w-full max-w-[560px] mx-auto flex flex-col gap-5">
        {/* Top 2-Column Section: Main Navigation + By Stack (Side by Side) */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 items-start">
          {/* Column 1: Main Pages / Navigation */}
          <div>
            <span className="block text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-2.5">
              Menu
            </span>
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1.5">
              {navLinks
                .filter((link) => !link.hasMegaMenu)
                .map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target={link.external ? '_blank' : undefined}
                    rel={link.external ? 'noopener noreferrer' : undefined}
                    onClick={() => uiActions.closeAll()}
                    className="text-[15px] font-medium text-[var(--text)] hover:text-[var(--accent)] py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded truncate"
                  >
                    {link.label}
                  </a>
                ))}
            </nav>
          </div>

          {/* Column 2: By Collection */}
          <div>
            <span className="block text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-2.5">
              By collection
            </span>
            <div className="flex flex-col gap-2.5">
              {megaMenuData.stacks.map((stack) => (
                <a
                  key={stack.title}
                  href={stack.href}
                  onClick={() => uiActions.closeAll()}
                  className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] py-0.5"
                >
                  <span className="block text-[14px] font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors duration-150 truncate">
                    {stack.title}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                    {stack.description}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="h-px bg-[var(--border)] w-full" />

        {/* Section 2: By category */}
        <div>
          <span className="block text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-2.5">
            By category
          </span>
          <div className="grid grid-cols-2 gap-y-2 gap-x-4">
            {megaMenuData.categories.map((cat) => (
              <a
                key={cat.name}
                href={cat.href}
                onClick={() => uiActions.closeAll()}
                className="text-[13px] text-[var(--text)] hover:text-[var(--accent)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded py-0.5 truncate"
              >
                {cat.name}
              </a>
            ))}
          </div>

          <div className="mt-3.5 pt-2.5 border-t border-[var(--border)]">
            <a
              href={megaMenuData.seeAllCategoriesHref}
              onClick={() => uiActions.closeAll()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:opacity-85 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
            >
              <span>See all categories</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Mobile bottom actions: Open Explorer */}
        <div className="pt-1 pb-4">
          <Button
            href="/explorer"
            variant="black"
            onClick={() => uiActions.closeAll()}
            className="w-full text-xs py-2.5"
          >
            Open Explorer
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default MobileMenu;
