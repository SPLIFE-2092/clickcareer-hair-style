/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#D4A04E', // Standard Primary Warm Gold
          hover: '#B88636',   // Standard Gold Hover
          light: '#F5E7CD'
        },
        charcoal: {
          DEFAULT: '#1C1C1C', // Standard Deep Charcoal
          dark: '#141414',
          body: '#2F2F2F',    // Standard Body Text
          light: '#4A4A4A'
        },
        crimson: {
          DEFAULT: '#C12828', // Standard Urgent Booking Crimson
          hover: '#A01F1F'
        },
        ivory: '#FAF8F5'       // Standard Warm Ivory Background
      },
      borderRadius: {
        control: '12px',      // Inputs & Buttons: rounded-xl
        card: '16px',         // Cards: rounded-2xl
        dialog: '20px'        // Modals & Drawers: rounded-3xl
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
