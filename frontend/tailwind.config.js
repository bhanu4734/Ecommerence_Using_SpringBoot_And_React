import colors from 'tailwindcss/colors'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        // Warm neutrals everywhere the app uses `slate`.
        slate: colors.stone,
        // Brand accent: terracotta clay.
        primary: {
          50: '#fdf5f0',
          100: '#fbe6d9',
          200: '#f6c9ae',
          300: '#efa67f',
          400: '#e6804f',
          500: '#d9622f',
          600: '#bf4f22',
          700: '#9e3e1c',
          800: '#7f331b',
          900: '#682c19',
        },
        ink: {
          DEFAULT: '#1f1a17',
          soft: '#2b2420',
          muted: '#3a312c',
        },
        paper: '#faf7f2',
        sage: { 100: '#e5ece4', 500: '#5f7d5b', 700: '#3f5a3c' },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        glass: '0 1px 2px rgba(31, 26, 23, 0.04), 0 4px 16px rgba(31, 26, 23, 0.04)',
        'glass-lg': '0 2px 4px rgba(31, 26, 23, 0.05), 0 12px 32px rgba(31, 26, 23, 0.08)',
        'glass-xl': '0 24px 64px rgba(31, 26, 23, 0.16)',
        glow: '0 6px 20px -6px rgba(191, 79, 34, 0.45)',
        'glow-lg': '0 10px 28px -6px rgba(191, 79, 34, 0.55)',
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite',
        marquee: 'marquee 40s linear infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
}
