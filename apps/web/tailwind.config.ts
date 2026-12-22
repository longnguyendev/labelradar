import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#08130F',
          900: '#0C1C17',
          800: '#123128',
          700: '#184436',
        },
        moss: {
          50: '#F3F7F2',
          100: '#E4EEE1',
          200: '#C6DDC1',
          300: '#9BC593',
          400: '#6DA765',
          500: '#4A8A44',
          600: '#356E36',
          700: '#2A572D',
          800: '#234624',
          900: '#1D3A1F',
        },
        lime: {
          300: '#D7F57A',
          400: '#C4EB55',
          500: '#A9DC2D',
        },
        canvas: '#F4F6F2',
        sand: '#F6F1E7',
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          '"Noto Sans"',
          'sans-serif',
        ],
        display: [
          'ui-serif',
          'Georgia',
          'Cambria',
          '"Times New Roman"',
          'serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(12, 28, 23, 0.04), 0 8px 24px rgba(12, 28, 23, 0.04)',
        float: '0 24px 60px rgba(8, 19, 15, 0.16)',
      },
      backgroundImage: {
        'grid-soft':
          'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

export default config;
