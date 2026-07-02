import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blush: { 50: "#fff5f7", 100: "#ffe4ea", 400: "#f472a0", 600: "#d43d73" },
        lavender: { 50: "#f6f4ff", 100: "#e9e3ff", 400: "#9b87f5", 600: "#6c4fd6" },
        gold: { 50: "#fffaf0", 100: "#fdf0d5", 400: "#e0a94b", 600: "#b8822a" },
        sunset: { 50: "#fff4ed", 100: "#ffe3d1", 400: "#f2884b", 600: "#c65f2a" },
        skyfriend: { 50: "#f0f8ff", 100: "#dcefff", 400: "#4f9fe0", 600: "#2c73ad" },
        mono: { 50: "#fafafa", 100: "#efefef", 400: "#8a8a8a", 600: "#3a3a3a" },
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(0,0,0,0.15)",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
