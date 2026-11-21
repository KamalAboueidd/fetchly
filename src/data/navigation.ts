import type { NavLink, MegaMenuData } from '../types/navigation';

export const navLinks: NavLink[] = [
  { label: 'Browse', href: '/browse', hasMegaMenu: true },
  { label: 'Collections', href: '/collections' },
  { label: 'Explorer', href: '/explorer' },
  { label: 'Compare', href: '/compare' },
  { label: 'Docs', href: '/docs' },
  { label: 'Status', href: '/status' },
  { label: 'Support', href: '/support/fetchly/donation', external: true },
  { label: 'GitHub', href: 'https://github.com/KamalAboueidd/fetchly', external: true },
];

export const megaMenuData: MegaMenuData = {
  stacks: [
    {
      title: 'Web',
      description: 'React, Next.js, Vue',
      href: '/explorer/jsonplaceholder',
    },
    {
      title: 'Mobile',
      description: 'Flutter, Android, iOS',
      href: '/explorer/open-meteo',
    },
    {
      title: 'AI apps',
      description: 'Free LLMs, OCR, speech',
      href: '/explorer/supabase',
    },
    {
      title: 'Backend',
      description: 'Auth, email, storage',
      href: '/explorer/httpbin',
    },
  ],
  categories: [
    { name: 'Weather', href: '/explorer/open-meteo' },
    { name: 'Maps & Geo', href: '/explorer/nominatim' },
    { name: 'Finance', href: '/explorer/frankfurter' },
    { name: 'Crypto', href: '/explorer/coingecko' },
    { name: 'Images & Media', href: '/explorer/picsum' },
    { name: 'Dev Tools', href: '/explorer/github-rest' },
    { name: 'Mock Data', href: '/explorer/dummyjson' },
    { name: 'Space', href: '/explorer/nasa-apod' },
    { name: 'News', href: '/explorer/hacker-news' },
    { name: 'Entertainment', href: '/explorer/pokeapi' },
  ],
  seeAllCategoriesHref: '/explorer',
};
