/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "../index.html",
    "../*.html",
    "!../dev-tools/**",
    "../**/*.html",
    "!../dev-tools/node_modules/**",
    "../generate-geo-pages.mjs",
  ],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#337E83", dark: "#275B60", deep: "#1E4C4F", tint: "#E4F1F1" },
        navy: { DEFAULT: "#38538D", dark: "#2C4170", deep: "#101B30", tint: "#E9EDF5" },
        gold: { DEFAULT: "#E0A32B", dark: "#A97A14", tint: "#FBF3DF" },
        ink: "#16263A",
        muted: "#5B6B7B",
        surface: "#F6F9F9",
        line: "#E3EBEB",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        nav: "0 2px 20px rgba(22,38,58,.08)",
        soft: "0 10px 30px -12px rgba(22,38,58,.18)",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};