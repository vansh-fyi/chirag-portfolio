import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// Starts a disposable in-memory backend and its own app. Never touches the real project.
const app = 'http://localhost:3011';
const backend = 'http://127.0.0.1:4181';
export default defineConfig({
  ...base,
  outputDir: 'test-results/studio',
  testMatch: 'studio.spec.ts',
  timeout: 60_000,
  retries: 0,
  use: { ...base.use, baseURL: app },
  webServer: [
    {
      command: 'node scripts/local-backend.mjs',
      url: `${backend}/health`,
      env: { LOCAL_BACKEND_PORT: '4181' },
    },
    {
      command: 'npx next dev --port 3011',
      url: `${app}/admin/login`,
      timeout: 120_000,
      env: {
        NEXT_DIST_DIR: '.next-e2e',
        NEXT_PUBLIC_SUPABASE_URL: backend,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'local-key',
        NEXT_PUBLIC_SITE_URL: app,
        SUPABASE_SECRET_KEY: '',
      },
    },
  ],
});
