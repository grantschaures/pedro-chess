import { defineConfig } from 'vite'

// Cache the in-memory line catalog separately from the trainer and UI.
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          repertoire: ['./src/variations.ts', './src/plans.ts'],
          liveBook: ['./src/liveBook.ts'],
          chess: ['chess.js'],
        },
      },
    },
  },
})
