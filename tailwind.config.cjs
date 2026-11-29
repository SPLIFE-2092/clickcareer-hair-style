/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#D4A04E', // Warm Gold
          hover: '#B88636',   // Deep Gold
          light: '#F5E7CD'
        },
        charcoal: {
          DEFAULT: '#2F2F2F', // Primary Dark
          dark: '#1C1C1C',
          light: '#4A4A4A'
        },
        ivory: '#FAF8F5'       // Warm Ivory Background
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
