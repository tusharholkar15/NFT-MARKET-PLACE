/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Deeper, richer Dark theme palette
        dark: {
          900: "#030308",
          800: "#080812",
          700: "#0c0d1a",
          600: "#131428",
          500: "#1a1b36",
          400: "#22244a",
          300: "#2f3166",
        },
        // Softer, premium Light theme palette
        light: {
          50: "#fafafa",
          100: "#f4f4f5",
          200: "#e4e4e7",
          300: "#d4d4d8",
          400: "#a1a1aa",
          500: "#71717a",
          600: "#52525b",
          700: "#3f3f46",
        },
        // Cyber/Neon Accent colors
        accent: {
          purple: "#9d4edd",
          blue: "#3a86ff",
          cyan: "#00f5d4",
          pink: "#ff006e",
          amber: "#ffbe0b",
        },
        // Surface colors for cards
        surface: {
          DEFAULT: "#0b0c16", // default dark surface
          light: "#121324",
          border: "#1f2140",
          white: "#ffffff", // light mode surface
        },
      },
      fontFamily: {
        sans: ["Outfit", "system-ui", "-apple-system", "sans-serif"],
        display: ["Space Grotesk", "sans-serif"],
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-gradient": "linear-gradient(135deg, #030308 0%, #0c0d1a 50%, #131428 100%)",
        "hero-light": "linear-gradient(135deg, #fafafa 0%, #f4f4f5 50%, #e4e4e7 100%)",
        "card-gradient": "linear-gradient(145deg, rgba(157,78,221,0.05) 0%, rgba(58,134,255,0.05) 100%)",
        "accent-gradient": "linear-gradient(135deg, #9d4edd 0%, #3a86ff 50%, #00f5d4 100%)",
        "accent-gradient-hover": "linear-gradient(135deg, #b175ff 0%, #5ba4ff 50%, #2cfbe1 100%)",
      },
      boxShadow: {
        glow: "0 0 20px rgba(157, 78, 221, 0.4)",
        "glow-lg": "0 0 40px rgba(157, 78, 221, 0.6)",
        "glow-cyan": "0 0 20px rgba(0, 245, 212, 0.4)",
        card: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.05)",
        "card-light": "0 8px 32px rgba(0, 0, 0, 0.04), inset 0 1px 1px rgba(255, 255, 255, 0.5)",
        "card-hover": "0 12px 48px rgba(157, 78, 221, 0.25), inset 0 1px 1px rgba(255, 255, 255, 0.1)",
      },
      animation: {
        "fade-in": "fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
        "slide-up": "slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
        "pulse-glow": "pulseGlow 3s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "float-delayed": "float 6s ease-in-out infinite 3s",
        shimmer: "shimmer 2.5s linear infinite",
        aurora: "aurora 20s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", filter: "blur(4px)" },
          "100%": { opacity: "1", filter: "blur(0px)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(30px)", filter: "blur(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)", filter: "blur(0px)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(157, 78, 221, 0.2)" },
          "50%": { boxShadow: "0 0 45px rgba(157, 78, 221, 0.6)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) scale(1)" },
          "50%": { transform: "translateY(-15px) scale(1.02)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        aurora: {
          "0%": { backgroundPosition: "0% 0%" },
          "50%": { backgroundPosition: "100% 100%" },
          "100%": { backgroundPosition: "0% 0%" },
        },
      },
      backdropBlur: {
        xs: "2px",
        md: "12px",
        xl: "24px",
      },
    },
  },
  plugins: [],
};
