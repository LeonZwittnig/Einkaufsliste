import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/lib/**/*.test.ts'],
    exclude: ['tests/rules/**', 'e2e/**', 'node_modules/**'],
  },
});
