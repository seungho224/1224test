/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#182230',
        muted: '#667085',
        brand: '#4f46e5',
      },
    },
  },
  plugins: [],
};
