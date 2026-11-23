/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Tight"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        text: 'var(--text)',
        'text-muted': 'var(--text-muted)',
        border: 'var(--border)',
        accent: 'var(--accent)',
        'code-bg': 'var(--code-bg)',
        'code-text': 'var(--code-text)',
        'on-hero': 'var(--on-hero)',
        'on-hero-muted': 'var(--on-hero-muted)',
      },
      letterSpacing: {
        tightest: '-0.03em',
      },
      lineHeight: {
        tighter: '1.05',
      },
      maxWidth: {
        content: '1200px',
      },
      transitionDuration: {
        150: '150ms',
      },
    },
  },
  plugins: [],
};
