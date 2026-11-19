import React from 'react';
import { megaMenuData } from '../../data/navigation';
import { uiActions } from '../../stores/ui';

interface MegaMenuProps {
  isOpen: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const MegaMenu: React.FC<MegaMenuProps> = ({ isOpen, onMouseEnter, onMouseLeave }) => {
  return (
    <div
      id="mega-menu"
      role="region"
      aria-label="API directory mega menu"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`absolute top-full left-0 w-full bg-[var(--bg)] border-b border-[var(--border)] transition-all duration-200 ease-out origin-top z-50 ${
        isOpen
          ? 'opacity-100 visible translate-y-0 pointer-events-auto'
          : 'opacity-0 invisible -translate-y-2 pointer-events-none'
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Column 1: By stack (matching 'By use case' in reference image) */}
          <div className="flex flex-col justify-between">
            <div>
              <span className="block text-[13px] text-[var(--text-muted)] font-normal mb-3.5">
                By stack
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                {megaMenuData.stacks.map((stack) => (
                  <a
                    key={stack.title}
                    href={stack.href}
                    onClick={() => uiActions.closeAll()}
                    className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <span className="block text-[15px] font-medium text-[var(--text)] group-hover:text-black transition-colors duration-150">
                      {stack.title}
                    </span>
                    <span className="block text-[13px] text-[var(--text-muted)] mt-0.5 transition-colors duration-150">
                      {stack.description}
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-2">
              <a
                href="/#how-fetchly-compares"
                onClick={() => uiActions.closeAll()}
                className="inline-block text-[13px] font-medium text-[var(--accent)] hover:opacity-85 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
              >
                Compare stacks & platforms
              </a>
            </div>
          </div>

          {/* Thin divider & Column 2: By category (matching 'By industry' in reference image) */}
          <div className="md:border-l md:border-[var(--border)] md:pl-8 lg:pl-12 flex flex-col justify-between">
            <div>
              <span className="block text-[13px] text-[var(--text-muted)] font-normal mb-3.5">
                By category
              </span>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                {megaMenuData.categories.map((cat) => (
                  <a
                    key={cat.name}
                    href={cat.href}
                    onClick={() => uiActions.closeAll()}
                    className="block text-[14px] font-medium text-[var(--text)] hover:text-black transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded py-0.5"
                  >
                    {cat.name}
                  </a>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-2">
              <a
                href={megaMenuData.seeAllCategoriesHref}
                onClick={() => uiActions.closeAll()}
                className="inline-block text-[13px] font-medium text-[var(--accent)] hover:opacity-85 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
              >
                See all categories
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
