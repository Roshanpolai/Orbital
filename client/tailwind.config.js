/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
        app: {
          base: 'var(--bg-base)',
          surface: 'var(--bg-surface)',
          sidebar: 'var(--bg-sidebar)',
          elevated: 'var(--bg-elevated)',
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          accent: 'var(--accent-primary)',
          'accent-fg': 'var(--accent-primary-fg)',
          ai: 'var(--accent-ai)',
        },
      },
    },
  },
  plugins: [],
};
