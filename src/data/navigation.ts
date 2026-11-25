import type { NavLink, MegaMenuData } from '../types/navigation';

export const navLinks: NavLink[] = [
  { label: 'Browse', href: '/browse', hasMegaMenu: true },
  { label: 'Collections', href: '/collections' },
  { label: 'Explorer', href: '/explorer' },
  { label: 'Compiler', href: '/code/compiler/ide', external: true },
  { label: 'Compare', href: '/compare' },
  { label: 'Ideas', href: '/ideas' },
  { label: 'Guide', href: '/guide' },
  { label: 'Docs', href: '/docs' },
  { label: 'GitHub', href: 'https://github.com/KamalAboueidd/fetchly', external: true },
];

export const megaMenuData: MegaMenuData = {
  stacks: [
    {
      title: 'Web & Mobile Apps',
      description: 'React, Next.js, Flutter, iOS',
      href: '/collections#flutter',
    },
    {
      title: 'Booking & Travel',
      description: 'Maps, live weather, timezones',
      href: '/collections#booking',
    },
    {
      title: 'E-Commerce',
      description: 'Products, carts, currencies',
      href: '/collections#ecommerce',
    },
    {
      title: 'AI & Chatbots',
      description: 'LLMs, NLP, knowledge bases',
      href: '/collections#ai-chatbot',
    },
  ],
  categories: [
    { name: 'Dev Tools', href: '/explorer?category=Dev%20Tools' },
    { name: 'Geography', href: '/explorer?category=Geography' },
    { name: 'Finance', href: '/explorer?category=Finance' },
    { name: 'Data', href: '/explorer?category=Data' },
    { name: 'Entertainment', href: '/explorer?category=Entertainment' },
    { name: 'Crypto', href: '/explorer?category=Crypto' },
    { name: 'Weather', href: '/explorer?category=Weather' },
    { name: 'Science', href: '/explorer?category=Science' },
    { name: 'AI & ML', href: '/explorer?category=AI%20%26%20ML' },
    { name: 'News & Media', href: '/explorer?category=News%20%26%20Media' },
  ],
  seeAllCategoriesHref: '/explorer',
};
