import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { defineConfig } from '@playwright/test';

const localEnvPath = join(__dirname, '.env.local');
if (existsSync(localEnvPath)) {
  loadEnvFile(localEnvPath);
}

export default defineConfig({
  use: {
    baseURL: 'https://finance-manager-whwh.onrender.com',
  },
});
