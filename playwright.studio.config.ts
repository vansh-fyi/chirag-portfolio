import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  outputDir: 'test-results/studio',
  testMatch: 'studio-live.spec.ts',
  timeout: 90_000,
  retries: 0,
  use: { ...base.use, trace: 'off', screenshot: 'off', video: 'off' },
});
