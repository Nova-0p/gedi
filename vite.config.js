import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite is the dev server + bundler. The React plugin adds JSX support
// and fast refresh (the page updates when you save a file).
export default defineConfig({
  plugins: [react()],
})
