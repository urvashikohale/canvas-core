import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  root: 'demo',
  resolve: {
    alias: {
      'canvas-core': resolve(__dirname, 'src/index.ts'),
    },
  },
  build: {
    outDir: '../dist/demo',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    open: true,
  },
})
