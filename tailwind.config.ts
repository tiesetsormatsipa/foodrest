import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#E05A28',
          50:  '#FFF2EC',
          100: '#FFE1D0',
          200: '#FFC2A1',
          300: '#FF9E6B',
          400: '#F5773A',
          500: '#E05A28',
          600: '#C44A1E',
          700: '#9A3917',
          800: '#6E280F',
          900: '#3D1607',
          950: '#1F0B04',
        },
        surface: '#FDFCFB',
        dark: '#0F0A07',
        muted: '#78716C',
        border: '#E7E3E0',
        gold: '#F59E0B',
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
        info: '#2563EB',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.07), 0 1px 2px -1px rgb(0 0 0 / 0.07)',
        'card-hover': '0 4px 12px 0 rgb(0 0 0 / 0.10), 0 2px 6px -2px rgb(0 0 0 / 0.08)',
        'card-lg': '0 8px 24px -4px rgb(0 0 0 / 0.12), 0 4px 10px -4px rgb(0 0 0 / 0.08)',
        drawer: '-4px 0 24px 0 rgb(0 0 0 / 0.15)',
        'inner-sm': 'inset 0 1px 3px 0 rgb(0 0 0 / 0.08)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { transform: 'translateY(12px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        slideInRight: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        pulseSoft: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
        float: { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-8px)' } },
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      screens: {
        'xs': '480px',
        '3xl': '1920px',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(135deg, #0F0A07 0%, #1A0E08 50%, #0F0A07 100%)',
        'brand-gradient': 'linear-gradient(135deg, #E05A28 0%, #C44A1E 100%)',
        'card-gradient': 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.65) 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
