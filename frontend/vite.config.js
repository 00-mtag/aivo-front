import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // In development, API and public storage requests go to Laravel (php artisan serve).
  server: { proxy: { '/api': 'http://localhost:8000', '/storage': 'http://localhost:8000' } },
})
