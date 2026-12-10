import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://fetchly.kamaal.online',
  integrations: [
    react(),
    tailwind({
      applyBaseStyles: false,
    }),
    sitemap({
      filter: (page) =>
        !page.includes('/404') &&
        !page.includes('/review/') &&
        !page.includes('/admin/') &&
        !page.includes('/support/fetchly/') &&
        !page.includes('/fetchlyy/'),
      changefreq: 'daily',
      priority: 0.8,
      lastmod: new Date(),
      serialize(item) {
        if (item.url === 'https://fetchly.kamaal.online/' || item.url === 'https://fetchly.kamaal.online') {
          item.priority = 1.0;
          item.changefreq = 'daily';
        } else if (item.url.includes('/code/compiler/ide') || item.url.includes('/ide') || item.url.includes('/compiler')) {
          item.priority = 1.0;
          item.changefreq = 'daily';
        } else if (
          item.url.includes('/explorer') ||
          item.url.includes('/compare') ||
          item.url.includes('/collections') ||
          item.url.includes('/ideas') ||
          item.url.includes('/guide')
        ) {
          item.priority = 0.9;
          item.changefreq = 'daily';
        }
        return item;
      },
    }),
  ],
});
