import {
  type NavLink,
  type MegaMenuData,
  NavLinkSchema,
  MegaMenuDataSchema,
} from '../types/navigation';
import { z } from 'zod';

const rawNavLinks: NavLink[] = [
  { label: 'Browse', href: '/browse', hasMegaMenu: true },
  { label: 'Collections', href: '/collections' },
  { label: 'Explorer', href: '/explorer' },
  { label: 'Status', href: '/status' },
  { label: 'GitHub', href: 'https://github.com', external: true },
];

const rawMegaMenuData: MegaMenuData = {
  stacks: [
    {
      title: 'Web',
      description: 'React, Next.js, Vue',
      href: '/stack/web',
    },
    {
      title: 'Mobile',
      description: 'Flutter, Android, iOS',
      href: '/stack/mobile',
    },
    {
      title: 'AI apps',
      description: 'Free LLMs, OCR, speech',
      href: '/stack/ai',
    },
    {
      title: 'Backend',
      description: 'Auth, email, storage',
      href: '/stack/backend',
    },
  ],
  categories: [
    { name: 'Weather', href: '/categories/weather' },
    { name: 'Maps & Geo', href: '/categories/maps' },
    { name: 'Finance', href: '/categories/finance' },
    { name: 'Images & Media', href: '/categories/media' },
    { name: 'Dev Tools', href: '/categories/devtools' },
    { name: 'Mock Data', href: '/categories/mockdata' },
    { name: 'News', href: '/categories/news' },
    { name: 'Entertainment', href: '/categories/entertainment' },
  ],
  seeAllCategoriesHref: '/categories',
};

// Strict validation with Zod
export const navLinks: NavLink[] = z.array(NavLinkSchema).parse(rawNavLinks);
export const megaMenuData: MegaMenuData = MegaMenuDataSchema.parse(rawMegaMenuData);
