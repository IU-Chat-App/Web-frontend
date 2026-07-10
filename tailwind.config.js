/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        'primary-blue': '#0084FF',
        'dark-blue': '#0066CC',
        'darker-blue': '#0052A3',
        'light-blue': '#E3F2FD',
        'purple': '#6366F1',
        'purple-dark': '#4F46E5',
        'text-dark': '#111827',
        'text-light': '#6B7280',
        'bg-light': '#F8FAFC',
        'bg-dark': '#0F172A',
        'brand': {
          start: '#5B4CFD',
          mid: '#7B61FF',
          end: '#A855F7',
        },
        'accent': {
          blue: '#3B82F6',
          green: '#22C55E',
          orange: '#F59E0B',
          pink: '#EC4899',
          cyan: '#06B6D4',
          purple: '#8B5CF6',
        },
        'border-light': '#E5E7EB',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
        '4xl': '1.25rem',
        'card': '1.125rem',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'gradient-brand': 'linear-gradient(135deg, #5B4CFD 0%, #7B61FF 50%, #A855F7 100%)',
        'gradient-brand-active': 'linear-gradient(135deg, #EC4899 0%, #A855F7 50%, #7B61FF 100%)',
        'gradient-sidebar': 'linear-gradient(180deg, #5B4CFD 0%, #7B61FF 45%, #A855F7 100%)',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.6s ease-out forwards',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'slide-in-left': 'slideInLeft 0.5s ease-out forwards',
        'slide-in-right': 'slideInRight 0.5s ease-out forwards',
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float 8s ease-in-out infinite',
        'float-delayed': 'float 7s ease-in-out 1s infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'ripple': 'ripple 0.6s ease-out',
        'shimmer': 'shimmer 1.5s ease-in-out infinite',
        'progress': 'progress 1.2s ease-out forwards',
        'count-up': 'countUp 0.8s ease-out forwards',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(40px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInLeft: {
          '0%': { opacity: '0', transform: 'translateX(-24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        ripple: {
          '0%': { transform: 'scale(0)', opacity: '0.5' },
          '100%': { transform: 'scale(2.5)', opacity: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        progress: {
          '0%': { width: '0%' },
          '100%': { width: 'var(--progress-width)' },
        },
        countUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'glow': '0 0 24px rgba(91, 76, 253, 0.25)',
        'glow-lg': '0 0 40px rgba(91, 76, 253, 0.35)',
        'soft': '0 2px 12px rgba(0, 0, 0, 0.04)',
        'soft-lg': '0 8px 32px rgba(0, 0, 0, 0.08)',
        'card': '0 4px 24px rgba(91, 76, 253, 0.06)',
        'card-hover': '0 12px 40px rgba(91, 76, 253, 0.12)',
        'nav': '0 1px 3px rgba(0, 0, 0, 0.05)',
      },
      transitionDuration: {
        '400': '400ms',
      },
    },
  },
  plugins: [],
}
