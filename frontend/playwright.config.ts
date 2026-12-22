import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:4200';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Reaproveita o `npm start` já em execução; sem ele, sobe o servidor de desenvolvimento.
  webServer: {
    command: 'npm start',
    url: baseURL,
    reuseExistingServer: true,
  },
});
