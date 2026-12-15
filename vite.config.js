import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite is the dev server + bundler. The React plugin adds JSX support
// and fast refresh (the page updates when you save a file).
export default defineConfig({
  plugins: [react()],
  server: {
    // Send API calls and the live chat connection to the backend on port 4000,
    // so the browser only ever talks to one address (no CORS, and the login cookie just works).
    proxy: {
      '/api': 'http://localhost:4000',
      '/socket.io': { target: 'http://localhost:4000', ws: true }, // ws: also forward the live connection
    },
  },
})
