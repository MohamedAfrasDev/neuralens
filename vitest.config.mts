import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Browser tests belong to Playwright.
  test: { exclude: ['node_modules/**', 'tests/e2e/**'] },
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
});
