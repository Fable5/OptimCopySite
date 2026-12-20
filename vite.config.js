import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const sourcePath = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  root: 'app',
  publicDir: '../public',
  resolve: {
    alias: { '/src': sourcePath }
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true
  }
})
