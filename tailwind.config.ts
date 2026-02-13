import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1B4332",
        secondary: "#2D6A4F",
        accent: "#40916C",
        light: "#52B788",
        lighter: "#74C69D",
        background: "#F8F9FA",
      },
    },
  },
  plugins: [],
};
export default config;
