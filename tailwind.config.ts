import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        bg: "var(--bg)",
        card: "var(--card)",
        ink: "var(--text)",
        subtle: "var(--sub)",
        border: "var(--bd)",
        ac: "var(--ac)",
      },
    },
  },
} satisfies Config;
