/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Institutional blue — primary chrome for a government service */
        gov: {
          50:  '#eff5fb',
          100: '#dbe8f5',
          200: '#bcd3ea',
          300: '#92b5da',
          400: '#628fc5',
          500: '#3f6fae',
          600: '#2c5590',
          700: '#1f4275',
          800: '#17355e',
          900: '#112a4c',
          950: '#0a1c34',
        },
        /* Civic teal — verified / positive actions */
        civic: {
          50:  '#eef9f7',
          100: '#d5f0eb',
          200: '#ade2da',
          300: '#7bcdc2',
          400: '#48b0a4',
          500: '#2b9488',
          600: '#1f776e',
          700: '#1c6059',
          800: '#1a4d48',
          900: '#19413d',
        },
        /* Civic gold — official accents, rules and seals */
        gold: {
          100: '#f6eede',
          200: '#ecd9b6',
          300: '#dfbd82',
          400: '#cf9f52',
          500: '#b4832f',
          600: '#966a25',
          700: '#77521e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)',
        panel: '0 1px 3px rgba(15, 23, 42, 0.06), 0 8px 24px -12px rgba(15, 23, 42, 0.18)',
        lift: '0 2px 4px rgba(15, 23, 42, 0.04), 0 12px 32px -16px rgba(15, 23, 42, 0.28)',
        inset: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      },
      screens: {
        '3xl': '1920px',
      },
    },
  },
  plugins: [],
}
