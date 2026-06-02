import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'CanvasCore',
      fileName: (format) => `canvas-core.${format}.js`,
      formats: ['es', 'cjs'],
    },
    outDir: 'dist/lib',
    emptyOutDir: true,
    rollupOptions: {
      external: [],
    },
  },
})
