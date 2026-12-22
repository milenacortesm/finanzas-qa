import { test as base, expect, type TestDetails } from '@playwright/test';
import { FinanzasApi } from './api/FinanzasApi';
import { LoginPage } from './pages/LoginPage';
import { PortalPage } from './pages/PortalPage';
import { ana } from './test-data/users';

type Fixtures = {
  loginPage: LoginPage;
  portalPage: PortalPage;
  finanzasApi: FinanzasApi;
  /** Precondición "sesión iniciada como Ana": entra antes del test y deja el portal abierto. */
  asAna: PortalPage;
  /** Automática: guarda los importes antes de cada test y restaura los que cambien (R-38). */
  dataGuard: void;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  portalPage: async ({ page }, use) => {
    await use(new PortalPage(page));
  },
  finanzasApi: async ({ request }, use) => {
    await use(new FinanzasApi(request));
  },
  asAna: async ({ loginPage, portalPage }, use) => {
    await loginPage.loginAs(ana);
    await portalPage.expectLoggedInAs(ana.name);
    await use(portalPage);
  },
  dataGuard: [async ({ request }, use) => {
    const api = new FinanzasApi(request);
    await api.login(ana);
    const snapshot = await api.snapshot();
    await use();
    await api.restore(snapshot);
  }, { auto: true }],
});

/**
 * Datos de un caso de TestRay para test(): etiquetas de Jira y anotaciones con la clave y la historia.
 * Ejemplo: test('FQ-25 · ...', caso('FQ-25', 'FQ-4', '@smoke'), async () => {...})
 */
export function caso(key: string, requirement: string, ...tags: `@${string}`[]): TestDetails {
  return {
    tag: tags,
    annotation: [
      { type: 'testray', description: key },
      { type: 'requirement', description: requirement },
    ],
  };
}

export { expect };
