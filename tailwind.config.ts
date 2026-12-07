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
        // Charcoal ink scale (text + dark surfaces)
        ink: {
          DEFAULT: "#17171A",
          900: "#17171A",
          700: "#3A3A40",
          600: "#55555C",
          500: "#6B6B72",
          400: "#9A9AA1",
        },
        // Warm neutral surfaces + hairlines
        paper: {
          DEFAULT: "#FFFFFF",
          50: "#FBFAF8",
          100: "#F7F6F3",
          200: "#EFEDE8",
        },
        line: {
          DEFAULT: "#E9E6DF",
          strong: "#D9D5CC",
        },
        // Champagne gold accent
        gold: {
          50: "#FBF6EA",
          100: "#F5EBD2",
          300: "#E4C687",
          DEFAULT: "#D4A853",
          500: "#D4A853",
          600: "#C49643",
          700: "#8A6A20",
        },
        // Dark world (landing / dark QR stand)
        night: {
          DEFAULT: "#0B0B0C",
          800: "#151517",
          700: "#232326",
        },
        // Muted status
        ok: { bg: "#EAF4EE", line: "#CBE3D4", fg: "#2D6E4E" },
        warn: { bg: "#FBF2DF", line: "#EEDBB0", fg: "#85601A" },
        bad: { bg: "#FBEDEA", line: "#F0CFC8", fg: "#A63D2D" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-sora)", "var(--font-inter)", "ui-sans-serif", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23, 23, 26, 0.04)",
        lift: "0 8px 24px -12px rgba(23, 23, 26, 0.14), 0 2px 4px rgba(23, 23, 26, 0.04)",
        pop: "0 24px 48px -16px rgba(23, 23, 26, 0.22)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fade: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        rise: "rise 240ms cubic-bezier(0.22, 1, 0.36, 1) both",
        fade: "fade 200ms ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;
