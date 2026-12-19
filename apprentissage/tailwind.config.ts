import type { Config } from 'tailwindcss'

// Palette de la plateforme. Les couleurs "sémantiques" (bg, surface, ink…)
// passent par des variables CSS pour gérer le mode sombre (voir index.css).
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Nunito', 'system-ui', 'sans-serif'], mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'] },
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        lavande: '#C9B8F0',
        menthe: '#A8E6CF',
        peche: '#FFC8A8',
        ciel: '#A8D8F0',
        rose: '#F4B8C8',
        beurre: '#FCE7A0',
      },
      borderRadius: { xl2: '1.25rem' },
      boxShadow: {
        doux: '0 2px 6px rgba(46,49,56,.05), 0 8px 24px rgba(46,49,56,.06)',
        douxlg: '0 4px 12px rgba(46,49,56,.07), 0 16px 40px rgba(46,49,56,.09)',
      },
    },
  },
  plugins: [],
} satisfies Config
