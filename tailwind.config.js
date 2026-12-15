/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // FSO Insider Theme (from Reference Images 1 & 2)
        primary: {
          DEFAULT: '#6246EA', // Professional violet
          hover: '#5235D8',
          light: '#EFEAFE',
        },
        navy: {
          DEFAULT: '#1E293B', // Deep navy navigation
          primary: '#1E293B',
          deep: '#101A35',
          dark: '#172033',
          hover: '#2A3650',
        },
        // Legacy Support
        golden: {
          DEFAULT: '#F9E66B', // CTA yellow
          light: '#FDF4B8',
        },
        teal: {
          DEFAULT: '#6246EA', // Map to primary violet
          light: '#EFEAFE',
        },
        // Section Backgrounds
        surface: {
          DEFAULT: '#FFFFFF',
          bg: '#FFFFFF', // Main background
          cream: '#FFF8EB', // Warm cream for study materials
          blue: '#F0F7FF', // Light blue for courses
          mint: '#EEFBF6', // Pale mint for updates
        },
        border: {
          DEFAULT: '#E2E8F0',
        },
        text: {
          primary: '#172033', // Dark charcoal
          secondary: '#667085', // Muted slate gray
          muted: '#8896AB',
        },
        // Accent Colors
        accent: {
          violet: '#6246EA',
          blue: '#DCEBFF',
          yellow: '#F9E66B',
        },
        // Status Colors
        success: {
          DEFAULT: '#16A34A',
          light: '#DCFCE7',
          dark: '#15803D',
        },
        warning: {
          DEFAULT: '#F97316',
          light: '#FFEDD5',
          dark: '#C2410C',
        },
        danger: {
          DEFAULT: '#DC2626',
          light: '#FEE2E2',
          dark: '#B91C1C',
        },
        highlight: {
          DEFAULT: '#F9E66B',
          light: '#FDF4B8',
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


