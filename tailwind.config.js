/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#062C45',
          primary: '#062C45',
          deep: '#032235',
          dark: '#032235',
        },
        golden: {
          DEFAULT: '#F5C542',
          light: '#F7D870',
        },
        teal: {
          DEFAULT: '#168C91',
          light: '#1FA8AE',
        },
      },
      fontFamily: {
        heading: ['Merriweather', 'serif'],
        body: ['DM Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
