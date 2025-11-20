/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // enable dark mode via class
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      keyframes: {
        rain: {
          '0%': { backgroundPosition: '0 -10px' },
          '100%': { backgroundPosition: '0 100%' },
        },
        snow: {
          '0%': { backgroundPosition: '0 -10px' },
          '100%': { backgroundPosition: '0 100%' },
        },
      },
      animation: {
        rain: 'rain 0.5s linear infinite',
        snow: 'snow 2s linear infinite',
      },
    },
  },
  plugins: [],
}
