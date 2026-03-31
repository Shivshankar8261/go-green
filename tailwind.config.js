/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#1a7a4a',
          gold: '#f59e0b',
        },
        ink: {
          950: '#111827',
          500: '#6b7280',
        },
        surface: {
          50: '#f9fafb',
          0: '#ffffff',
        },
        success: '#10b981',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 25px rgba(17, 24, 39, 0.08)',
      },
    },
  },
  plugins: [],
}

