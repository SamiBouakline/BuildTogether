import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#20252d",
        muted: "#77808d",
        line: "#e8ebef",
        canvas: "#f7f8fa",
        accent: "#5267d8"
      },
      boxShadow: {
        soft: "0 8px 30px rgba(22, 34, 51, 0.06)"
      }
    }
  },
  plugins: []
};

export default config;