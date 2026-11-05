import React from 'react';
import { motion } from 'motion/react';
import { navLinks, megaMenuData } from '../../data/navigation';
import { uiActions } from '../../stores/ui';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';

export const MobileMenu: React.FC = () => {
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
      className="fixed inset-x-0 top-[64px] bottom-0 bg-[var(--bg)] z-40 overflow-y-auto border-t border-[var(--border)] px-6 py-6"
    >
      <div className="max-w-[480px] mx-auto flex flex-col gap-6">
        {/* Main Nav Links */}
        <nav aria-label="Mobile Navigation" className="flex flex-col gap-2">
          {navLinks
            .filter((link) => !link.hasMegaMenu)
            .map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                onClick={() => uiActions.closeAll()}
                className="text-lg font-medium text-[var(--text)] hover:text-black py-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded"
              >
                {link.label}
              </a>
            ))}
        </nav>

        <div className="h-px bg-[var(--border)] w-full" />

        {/* Section 1: By stack */}
        <div>
          <span className="block text-[14px] text-[var(--text-muted)] font-medium mb-3">
            By stack
          </span>
          <div className="flex flex-col gap-3">
            {megaMenuData.stacks.map((stack) => (
              <a
                key={stack.title}
                href={stack.href}
                onClick={() => uiActions.closeAll()}
                className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 py-1"
              >
                <span className="block text-[18px] font-medium text-[var(--text)] group-hover:text-black transition-colors duration-150">
                  {stack.title}
                </span>
                <span className="block text-sm text-[var(--text-muted)] mt-0.5">
                  {stack.description}
                </span>
              </a>
            ))}
          </div>
        </div>

        <div className="h-px bg-[var(--border)] w-full" />

        {/* Section 2: By category */}
        <div>
          <span className="block text-[14px] text-[var(--text-muted)] font-medium mb-3">
            By category
          </span>
          <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
            {megaMenuData.categories.map((cat) => (
              <a
                key={cat.name}
                href={cat.href}
                onClick={() => uiActions.closeAll()}
                className="text-base text-[var(--text)] hover:text-black transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded py-0.5"
              >
                {cat.name}
              </a>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border)]">
            <a
              href={megaMenuData.seeAllCategoriesHref}
              onClick={() => uiActions.closeAll()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:opacity-85 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded"
            >
              <span>See all categories</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="h-px bg-[var(--border)] w-full" />

        {/* Mobile bottom actions: Sign in removed */}
        <div className="flex flex-col gap-3 pt-2 pb-6">
          <Button
            href="/explorer"
            variant="black"
            onClick={() => uiActions.closeAll()}
            className="w-full"
          >
            Open Explorer
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
