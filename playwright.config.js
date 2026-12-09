import { defineConfig, devices } from '@playwright/test';

// Tests de bout en bout : un vrai navigateur sur le vrai front et la vraie API, branchée sur la base de TEST.
// `npm run test:e2e` à la racine. Ne pas lancer en même temps que `npm test` du serveur (même base).
const API_PORT = 3101;
const FRONT_PORT = 5181;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.js',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${FRONT_PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: 'node --env-file=.env.test src/server.js',
      cwd: './server',
      env: { PORT: String(API_PORT) },
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx vite --port ${FRONT_PORT} --strictPort`,
      cwd: './client',
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      url: `http://localhost:${FRONT_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
