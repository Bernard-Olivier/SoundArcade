import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset URLs let the built site be served from any path.
  base: './',
  test: {
    include: ['tests/unit/**/*.test.ts'],
    passWithNoTests: true,
  },
});
