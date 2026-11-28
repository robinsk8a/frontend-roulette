import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  // Relative base keeps the static build host-agnostic (any subpath works later).
  base: './',
  plugins: [react()],
  // Fixed ports: localStorage is per-origin, so a drifting port would "lose" the project log.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
})
