import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { defineConfig } from '@playwright/test';

// Resolve the optional local environment file relative to this config so CLI
// and VS Code runs load it from the same place.
const localEnvPath = join(__dirname, '.env.local');
if (existsSync(localEnvPath)) {
  loadEnvFile(localEnvPath);
}

export default defineConfig({
  reporter: [
    // Show each test result in the terminal.
    ['list'],
    // Write Allure results with named test.step() entries. Disable automatic
    // steps for low-level Playwright calls and assertions.
    ['allure-playwright', {
      resultsDir: process.env.PLAYWRIGHT_ALLURE_RESULTS_DIR ?? join(__dirname, 'allure-results'),
      detail: false,
    }],
  ],
  use: {
    // Resolve relative page URLs against the hosted app unless a spec overrides this.
    baseURL: 'https://finance-manager-1-ne76.onrender.com',
  },
});
