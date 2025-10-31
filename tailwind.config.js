/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'theme-orbitron': ['Orbitron', 'sans-serif'],
        'theme-press-start-2p': ['"Press Start 2P"', 'cursive'],
        'theme-vt323': ['VT323', 'monospace'],
        'theme-share-tech-mono': ['"Share Tech Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
