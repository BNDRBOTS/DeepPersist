/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        void: {
          50:  '#f0f0ff',
          100: '#e0e0f5',
          200: '#b8b8d8',
          300: '#8888aa',
          400: '#555570',
          500: '#2a2a42',
          600: '#18182e',
          700: '#10101e',
          800: '#0c0c1a',
          900: '#07070f',
          950: '#040409',
        },
        magenta: {
          50:  '#fff0f6',
          100: '#ffe0ed',
          200: '#ffb3d1',
          300: '#ff6aa8',
          400: '#f0337e',
          500: '#c4175e',
          600: '#9e1049',
          700: '#7a0d38',
          800: '#560927',
          900: '#330518',
        },
        glass: {
          white:  'rgba(255, 255, 255, 0.04)',
          border: 'rgba(255, 255, 255, 0.07)',
          bright: 'rgba(255, 255, 255, 0.12)',
          hover:  'rgba(255, 255, 255, 0.06)',
        }
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in':    'fadeIn 0.2s ease-out',
        'slide-up':   'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'cursor':     'cursorBlink 1.1s step-end infinite',
        'scan':       'scanLine 3s linear infinite',
      },
      keyframes: {
        fadeIn:    { '0%': { opacity: '0' },              '100%': { opacity: '1' } },
        slideUp:   { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        glowPulse: { '0%, 100%': { boxShadow: '0 0 12px rgba(196,23,94,0.3)' }, '50%': { boxShadow: '0 0 28px rgba(196,23,94,0.6)' } },
        cursorBlink: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0' } },
        scanLine:  { '0%': { backgroundPosition: '0 -100%' }, '100%': { backgroundPosition: '0 200%' } },
      },
      backdropBlur: { glass: '20px' },
      boxShadow: {
        'magenta':     '0 0 20px rgba(196,23,94,0.35), 0 0 60px rgba(196,23,94,0.12)',
        'magenta-sm':  '0 0 8px rgba(196,23,94,0.25)',
        'void':        '0 8px 32px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.4)',
        'panel':       'inset 0 1px 0 rgba(255,255,255,0.04), 0 1px 3px rgba(0,0,0,0.4)',
      }
    },
  },
  plugins: [],
}
