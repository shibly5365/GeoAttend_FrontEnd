/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sand: "#f8f4ec",
        ink: "#09121f",
        lagoon: {
          50: "#edfdfa",
          100: "#d4f8f2",
          200: "#aaf0e5",
          300: "#6ce3d6",
          400: "#2cd0c0",
          500: "#13b3a7",
          600: "#0f8f88",
          700: "#126f6c",
          800: "#145957",
          900: "#154a49"
        },
        ember: {
          100: "#fef3c7",
          300: "#fcd34d",
          500: "#f59e0b",
          700: "#b45309"
        }
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "sans-serif"],
        display: ["Space Grotesk", "Manrope", "sans-serif"]
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(circle at top left, rgba(19,179,167,0.24), transparent 42%), radial-gradient(circle at top right, rgba(245,158,11,0.18), transparent 32%), linear-gradient(135deg, rgba(255,255,255,0.88), rgba(244,247,250,0.82))"
      },
      boxShadow: {
        soft: "0 20px 50px -25px rgba(9,18,31,0.35)"
      },
      keyframes: {
        "fade-in-up": {
          "0%": {
            opacity: "0",
            transform: "translateY(18px)"
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)"
          }
        },
        float: {
          "0%, 100%": {
            transform: "translateY(0px)"
          },
          "50%": {
            transform: "translateY(-8px)"
          }
        }
      },
      animation: {
        "fade-in-up": "fade-in-up 0.5s ease-out both",
        float: "float 6s ease-in-out infinite"
      }
    }
  },
  plugins: []
};
