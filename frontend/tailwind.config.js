/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        spinex: {
          bg: "#070a0f",
          panel: "#0d1219",
          line: "#1a2332",
          cyan: "#00f0ff",
          violet: "#a855f7",
          rose: "#fb7185",
          warn: "#fbbf24",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Outfit", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        neon: "0 0 20px rgba(0, 240, 255, 0.25)",
      },
    },
  },
  plugins: [],
};
