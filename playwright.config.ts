import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    baseURL: 'https://finance-manager-whwh.onrender.com',
  },
});
