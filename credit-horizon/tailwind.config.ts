import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          950: "#4a0f2e",
          900: "#651a41",
          800: "#83224f",
          700: "#a32c62",
          600: "#c0407a",
          500: "#de6b9d",
          400: "#ec95bb",
          300: "#f5bdd4",
          100: "#fbe1ec",
          50: "#fdf2f7",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(131,34,79,0.07), 0 4px 16px rgba(131,34,79,0.07)",
      },
    },
  },
  plugins: [],
} satisfies Config;
