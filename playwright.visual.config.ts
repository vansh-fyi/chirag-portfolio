import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({
  ...base,
  outputDir: 'test-results/visual-run',
  testMatch: 'visual-reference.spec.ts',
  timeout: 60000,
  use: { ...base.use, baseURL: 'http://localhost:3002' },
});
