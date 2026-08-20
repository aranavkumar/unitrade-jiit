import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#0E1626",
          900: "#141F38",
          800: "#1B2A4A",
          700: "#243660",
          600: "#33477C",
        },
        paper: "#F7F6F2",
        mist: "#E7E6E0",
        gold: {
          400: "#E9B84B",
          500: "#DFA22E",
          600: "#C0871F",
        },
      },
      fontFamily: {
        display: ["var(--font-sora)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        card: "14px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(20, 31, 56, 0.06), 0 8px 24px -12px rgba(20, 31, 56, 0.18)",
      },
    },
  },
  plugins: [],
};
export default config;
