import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset URLs let the built site be served from any path.
  base: './',
  // Three.js alone exceeds Vite's default warning limit.
  build: { chunkSizeWarningLimit: 700 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
