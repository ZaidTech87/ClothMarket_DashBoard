/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Same orange as the Android app's accent colour.
        brand: { DEFAULT: "#F97316", dark: "#EA580C", soft: "#FFF1E6" },
      },
    },
  },
  plugins: [],
};
