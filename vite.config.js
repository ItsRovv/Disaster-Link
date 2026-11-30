import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The API (Express + Socket.IO) runs on 4000; Vite proxies REST and websockets to it.
const API_TARGET = process.env.VITE_PROXY_TARGET || 'http://localhost:4000'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/socket.io': { target: API_TARGET, ws: true, changeOrigin: true },
    },
  },
})
