/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // клиент и сервер на одном origin, поэтому CORS не нужен
    proxy: {
      '/ws': { target: 'ws://localhost:8080', ws: true },
      '/api':  { target: 'http://localhost:8080', changeOrigin: true },
      '/socket.io': { target: 'ws://localhost:8081', ws: true },
    },
  },
  test: {
    environment: 'node',
  },
})
