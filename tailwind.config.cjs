module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#C8102E', 950: '#141414', 900: '#C8102E', 800: '#A50D25', 700: '#2B2B2B', 600: '#E0283F' },
        mint: { DEFAULT: '#F6DDE0', 50: '#FBF4F5', 100: '#F8EAEC', 200: '#F6DDE0', 300: '#EEC3C9', 400: '#E58E99' },
        ink: { DEFAULT: '#111111', 700: '#3A3A3A', 500: '#646464', 400: '#8A8A8A', 300: '#BDBDBD' },
        line: '#E6E6E6',
        surface: '#F5F5F5',
        sun: '#E9A83A',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,20,20,.06), 0 4px 16px rgba(20,20,20,.06)',
        lift: '0 2px 4px rgba(20,20,20,.08), 0 12px 32px rgba(20,20,20,.12)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0.001, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
        pop: { '0%': { transform: 'scale(.6)', opacity: 0 }, '70%': { transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)', opacity: 1 } },
        scan: { '0%': { top: '-15%' }, '100%': { top: '100%' } },
        drive: { '0%': { offsetDistance: '0%' }, '100%': { offsetDistance: '100%' } },
      },
      animation: { fadeUp: 'fadeUp .35s ease-out both', pop: 'pop .45s ease-out both', scan: 'scan 1.1s ease-in-out infinite alternate' },
    },
  },
};
