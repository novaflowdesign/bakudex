/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the app from https://<user>.github.io/bakudex/,
// so production assets must be prefixed with the repo name.
// In dev we keep '/' so localhost:5173 works as usual.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/bakudex/' : '/',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
}))
