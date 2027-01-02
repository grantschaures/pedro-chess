import { defineConfig } from 'vite'

// Cache the in-memory line catalog and piece artwork separately from the trainer.
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          repertoire: ['./src/variations.ts', './src/plans.ts'],
          liveBook: ['./src/liveBook.ts'],
          pieces: ['./src/Piece.tsx'],
          chess: ['chess.js'],
        },
      },
    },
  },
})
