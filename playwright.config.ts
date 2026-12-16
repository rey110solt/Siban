import { defineConfig } from '@playwright/test';

export default defineConfig({
  reporter: [
['list'],
['html', { open: 'never' }],
['./src/reporters/elastic-reporter.ts'] // کاستوم ریپورتر الاستیک
  ],
  use: {
trace: 'on-first-retry',
screenshot: 'only-on-failure',
  },
});