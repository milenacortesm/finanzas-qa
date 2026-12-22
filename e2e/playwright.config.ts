import { defineConfig, devices } from '@playwright/test';

/**
 * Configuración de Playwright para finanzas-qa.
 *
 * - BASE_URL: entorno contra el que se ejecuta (QA, Staging...).
 *   Sin BASE_URL, Playwright arranca la web local del repositorio (npm run dev) o usa la que ya esté abierta.
 * - workers: 1 porque todos los tests comparten la misma base de datos de prueba
 *   y FQ-57 modifica un importe.
 */
const LOCAL_URL = 'http://127.0.0.1:5188';
const baseURL = process.env.BASE_URL ?? LOCAL_URL;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    baseURL,
    locale: 'es-ES',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Opcional: usar un Chrome ya instalado en lugar del que descarga "npx playwright install".
        ...(process.env.CHROME_PATH && { launchOptions: { executablePath: process.env.CHROME_PATH } }),
      },
    },
  ],

  // Solo en local: arranca API y web desde la raíz del repositorio.
  webServer: process.env.BASE_URL ? undefined : {
    command: 'npm run dev',
    cwd: '..',
    url: LOCAL_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
