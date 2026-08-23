/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        risk: {
          low: '#22c55e',
          medium: '#f97316',
          high: '#ef4444',
        },
        status: {
          pending: '#6b7280',
          confirmed: '#22c55e',
          rejected: '#ef4444',
          filed: '#3b82f6',
        },
      },
    },
  },
  plugins: [],
}
