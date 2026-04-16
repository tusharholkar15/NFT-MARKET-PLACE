/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Dark theme palette
        dark: {
          900: "#050510",
          800: "#0a0a1a",
          700: "#0f0f24",
          600: "#16162e",
          500: "#1e1e3a",
          400: "#2a2a4a",
          300: "#3a3a5c",
        },
        // Light theme palette
        light: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
        },
        // Accent colors
        accent: {
          purple: "#7c3aed",
          blue: "#3b82f6",
          cyan: "#06b6d4",
          pink: "#ec4899",
        },
        // Surface colors for cards
        surface: {
          DEFAULT: "#111128", // default dark surface
          light: "#1a1a3e",
          border: "#2a2a4a",
          white: "#ffffff", // light mode surface
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-gradient":
          "linear-gradient(135deg, #0a0a1a 0%, #16162e 50%, #1e1e3a 100%)",
        "hero-light":
          "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)",
        "card-gradient":
          "linear-gradient(180deg, rgba(124,58,237,0.08) 0%, rgba(59,130,246,0.04) 100%)",
        "accent-gradient":
          "linear-gradient(135deg, #7c3aed 0%, #3b82f6 50%, #06b6d4 100%)",
        "accent-gradient-hover":
          "linear-gradient(135deg, #8b5cf6 0%, #60a5fa 50%, #22d3ee 100%)",
      },
      boxShadow: {
        glow: "0 0 20px rgba(124, 58, 237, 0.3)",
        "glow-lg": "0 0 40px rgba(124, 58, 237, 0.4)",
        "glow-blue": "0 0 20px rgba(59, 130, 246, 0.3)",
        card: "0 4px 30px rgba(0, 0, 0, 0.4)",
        "card-light": "0 4px 20px rgba(0, 0, 0, 0.05)",
        "card-hover": "0 8px 40px rgba(124, 58, 237, 0.2)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
        "slide-down": "slideDown 0.3s ease-out",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "pulse-urgent": "pulseUrgent 1s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
        "spin-slow": "spin 3s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(124, 58, 237, 0.2)" },
          "50%": { boxShadow: "0 0 40px rgba(124, 58, 237, 0.5)" },
        },
        pulseUrgent: {
          "0%, 100%": { transform: "scale(1)", boxShadow: "0 0 0px rgba(239, 68, 68, 0)" },
          "50%": { transform: "scale(1.05)", boxShadow: "0 0 20px rgba(239, 68, 68, 0.5)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
