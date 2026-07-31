/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#1C1917',
          alt: '#211D1B',
        },
        surface: {
          DEFAULT: '#2A2624',
          hover: '#332E2B',
          soft: '#3A3531',
        },
        line: {
          DEFAULT: 'rgba(255,255,255,0.08)',
          strong: 'rgba(255,255,255,0.16)',
        },
        ink: {
          DEFAULT: '#FAFAF9',
          muted: '#A8A29E',
          faint: '#7D7670',
        },
        accent: {
          DEFAULT: '#F5A70B',
          hover: '#D97706',
          soft: 'rgba(245,158,11,0.12)',
        },
        danger: {
          DEFAULT: '#F87171',
          hover: '#EF4444',
          soft: 'rgba(248,113,113,0.12)',
        },
        success: {
          DEFAULT: '#4ADE80',
          soft: 'rgba(74,222,128,0.12)',
        },
        info: {
          DEFAULT: '#38BDF8',
          soft: 'rgba(56,189,248,0.12)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.35), 0 10px 28px rgba(0,0,0,0.22)',
        panel: '0 1px 2px rgba(0,0,0,0.35), 0 16px 48px rgba(0,0,0,0.28)',
        glow: '0 0 0 1px rgba(245,158,11,0.25), 0 10px 30px rgba(245,158,11,0.14)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'scale-in': 'scale-in 0.15s ease-out',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
