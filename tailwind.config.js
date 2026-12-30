/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#07111C',
          900: '#0B1B2B',
          800: '#132A40',
          700: '#1D3B57',
        },
        gold: {
          50: '#FBF7EC',
          100: '#F5ECCF',
          200: '#EBD79E',
          300: '#DFBF6D',
          400: '#D4AC54',
          500: '#C8A252',
          600: '#A68236',
          700: '#826326',
        },
        sand: {
          50: '#FAF8F4',
          100: '#F3EFE6',
          200: '#E8E0D0',
          300: '#D6CBB4',
        },
        emerald: {
          700: '#0F766E',
          800: '#0D5E58',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Cairo"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Cairo"', 'system-ui', 'sans-serif'],
        arabic: ['"Cairo"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px -6px rgba(11, 27, 43, 0.08), 0 1px 4px -1px rgba(11, 27, 43, 0.04)',
        elevated: '0 18px 50px -12px rgba(11, 27, 43, 0.16)',
        gold: '0 10px 28px -8px rgba(200, 162, 82, 0.45)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        shimmer: 'shimmer 2.4s linear infinite',
        float: 'float 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
