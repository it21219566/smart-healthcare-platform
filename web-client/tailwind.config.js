/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-serif)", "Georgia", "serif"],
      },
      colors: {
        surface: {
          page: "var(--surface-page)",
          card: "var(--surface-card)",
          subtle: "var(--surface-subtle)",
        },
        border: {
          mineral: "var(--border-mineral)",
          strong: "var(--border-strong)",
        },
        ink: {
          primary: "var(--ink-primary)",
          muted: "var(--ink-muted)",
        },
        clinical: {
          teal: "var(--accent-teal)",
          "teal-hover": "var(--accent-teal-hover)",
          "teal-soft": "var(--accent-teal-soft)",
        },
      },
    },
  },
  plugins: [],
};