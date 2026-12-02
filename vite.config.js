import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    outDir: 'dist',
    // Ship source maps: without them a production stack trace is unreadable
    // ("N is not a function" at index-abc.js:8:96269) and impossible to act on.
    // They are separate .map files, fetched only when devtools is open.
    sourcemap: true,
  },
})
