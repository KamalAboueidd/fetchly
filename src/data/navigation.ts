import type { NavLink, MegaMenuData } from '../types/navigation';

export const navLinks: NavLink[] = [
  { label: 'Browse', href: '/explorer', hasMegaMenu: true },
  { label: 'Collections', href: '/collections' },
  { label: 'Explorer', href: '/explorer' },
  { label: 'Compiler', href: '/code/compiler/ide', external: true },
  { label: 'Tools', href: '/tools' },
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
    { name: 'Dev Tools', href: '/categories/dev-tools' },
    { name: 'Geography', href: '/categories/geography' },
    { name: 'Finance', href: '/categories/finance' },
    { name: 'Data', href: '/categories/data' },
    { name: 'Entertainment', href: '/categories/entertainment' },
    { name: 'Crypto', href: '/categories/crypto' },
    { name: 'Weather', href: '/categories/weather' },
    { name: 'Science', href: '/categories/science' },
    { name: 'AI & ML', href: '/categories/ai-and-ml' },
    { name: 'News & Media', href: '/categories/news-and-media' },
  ],
  seeAllCategoriesHref: '/explorer',
};
