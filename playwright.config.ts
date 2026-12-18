import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  use: {
    headless: false,
    channel: 'chrome', // یا 'msedge' اگر اج استفاده می‌کنی
    screenshot: 'only-on-failure',
  },
});
