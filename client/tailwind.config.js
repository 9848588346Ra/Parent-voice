/** @type {import('tailwindcss').Config} */

// Palette sampled directly from the approved Lovable design screenshots.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0D2644',
          50: '#F1F5FA',
          100: '#DCE4EF',
          200: '#C3D0E2',
          300: '#94A9C6',
          400: '#4F6E96',
          500: '#1F4675',
          600: '#16385D',
          700: '#112F51',
          800: '#0D2644',
          900: '#0A1F38',
        },
        cream: {
          DEFAULT: '#FCF9F4',
          100: '#F8F3EF',
          200: '#EFE8DF',
        },
        // Brand accent — reserved for destructive actions, errors and critical alerts.
        crimson: {
          DEFAULT: '#CB1627',
          50: '#FCF3F4',
          100: '#F8DFE2',
          600: '#B01223',
          700: '#9C1020',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13, 38, 68, 0.06), 0 1px 3px rgba(13, 38, 68, 0.04)',
        panel: '0 18px 40px rgba(13, 38, 68, 0.12)',
      },
    },
  },
  plugins: [],
};
