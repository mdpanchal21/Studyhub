/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#FAF9F5',
          alt: '#F3F1EA',
        },
        surface: {
          DEFAULT: '#EEECE3',
          hover: '#E6E3D8',
          soft: '#F5F3EC',
        },
        line: {
          DEFAULT: 'rgba(13,14,11,0.12)',
          strong: 'rgba(13,14,11,0.24)',
        },
        ink: {
          DEFAULT: '#0D0E0B',
          muted: '#4A5B4C',
          faint: '#7D8778',
        },
        accent: {
          DEFAULT: '#1A452F',
          hover: '#123524',
          soft: 'rgba(26,69,47,0.10)',
        },
        danger: {
          DEFAULT: '#B32925',
          hover: '#93211E',
          soft: 'rgba(179,41,37,0.10)',
        },
        success: {
          DEFAULT: '#427558',
          soft: 'rgba(66,117,88,0.12)',
        },
        info: {
          DEFAULT: '#345F7C',
          soft: 'rgba(52,95,124,0.12)',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,14,11,0.05)',
        panel: '0 1px 2px rgba(13,14,11,0.06), 0 8px 24px rgba(13,14,11,0.06)',
        glow: '0 0 0 1px rgba(26,69,47,0.12), 0 4px 12px rgba(26,69,47,0.10)',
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
