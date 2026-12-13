import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EAF3FF",
          100: "#D3E6FF",
          200: "#A8CDFF",
          500: "#0672E1",
          600: "#0560BF",
          700: "#0B4EA2",
          900: "#0A2A52",
        },
        sun: { 400: "#FFC93C", 500: "#F5B000" },
        ink: "#12263F",
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
