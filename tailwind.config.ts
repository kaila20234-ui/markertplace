import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"]
      },
      colors: {
        ink: {
          50: "#f4f6f5",
          100: "#e3e8e6",
          200: "#c3cdc9",
          300: "#98a8a2",
          400: "#6d8179",
          500: "#4c6259",
          600: "#374d45",
          700: "#293a34",
          800: "#1b2723",
          900: "#0f1815",
          950: "#0a100e"
        },
        brass: {
          50: "#fbf6ea",
          100: "#f4e8c9",
          200: "#e8d093",
          300: "#dbb75d",
          400: "#c89b3c",
          500: "#a97e2c",
          600: "#8a6423",
          700: "#6b4c1c",
          800: "#4c3614",
          900: "#2f210c"
        },
        canvas: "#f7f5f0",
        surface: "#ffffff"
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 24, 21, 0.04), 0 4px 16px rgba(15, 24, 21, 0.06)"
      },
      borderRadius: {
        xl2: "1.25rem"
      }
    }
  },
  plugins: []
};

export default config;
