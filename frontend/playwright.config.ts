import { defineConfig, devices } from '@playwright/test';

// PRUMO_E2E_PORT permite rodar quando a 4200 está ocupada por outra cópia do projeto.
const port = process.env['PRUMO_E2E_PORT'] ?? '4200';
const baseURL = `http://localhost:${port}`;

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
    command: `npm start -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: true,
  },
});
