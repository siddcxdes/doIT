import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// This tells Vite to forward /api calls to our backend
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000'
    }
  }
})
