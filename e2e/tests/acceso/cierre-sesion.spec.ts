import { test, expect, caso } from '../../fixtures';
import { ana, leo } from '../../test-data/users';

/** Suite TestRay: Acceso › Cierre de sesión. Historia FQ-7. Precondición: sesión iniciada como Ana. */
test.describe('Acceso › Cierre de sesión', { tag: '@regresion' }, () => {
  test.beforeEach(async ({ asAna, loginPage }) => {
    await test.step('1. Pulsar Cerrar sesión en el menú lateral', async () => {
      await asAna.logout();
      await loginPage.expectVisible();
    });
  });

  test('FQ-40 · Cerrar sesión y volver a la pantalla de acceso', caso('FQ-40', 'FQ-7', '@smoke'), async ({ page }) => {
    await test.step('2. Revisar el almacenamiento local del navegador', async () => {
      const token = await page.evaluate(() => localStorage.getItem('finanzas_token'));
      expect(token, 'no debe existir la clave finanzas_token').toBeNull();
    });
  });

  test('FQ-41 · Mantener la sesión cerrada al recargar la página', caso('FQ-41', 'FQ-7'), async ({ page, context, loginPage }) => {
    await test.step('2. Recargar la página', async () => {
      await page.reload();
      await loginPage.expectVisible();
    });
    await test.step('3. Abrir la web en una pestaña nueva', async () => {
      const tab = await context.newPage();
      await tab.goto('/');
      await expect(tab.getByRole('heading', { name: 'Finanzas familiares' })).toBeVisible();
      await expect(tab.locator('aside')).toBeHidden();
    });
  });

  test('FQ-42 · No mostrar datos financieros al volver atrás tras cerrar sesión', caso('FQ-42', 'FQ-7'), async ({ page, portalPage, loginPage }) => {
    await test.step('2. Pulsar Atrás en el navegador', async () => {
      await page.goBack();
      await expect(portalPage.metricCards).toHaveCount(0);
    });
    await test.step('3. Pulsar Adelante y recargar', async () => {
      await page.goForward();
      await page.reload();
      await loginPage.expectVisible();
      await expect(portalPage.metricCards).toHaveCount(0);
    });
  });

  test('FQ-43 · Cambiar de usuario en el mismo navegador', caso('FQ-43', 'FQ-7'), async ({ loginPage, portalPage }) => {
    await test.step('2-3. Entrar como Leo', async () => {
      await loginPage.clearFields();
      await loginPage.submitWith(leo);
      await portalPage.expectLoggedInAs(leo.name);
    });
    await test.step('4. Revisar el menú lateral', async () => {
      await expect(portalPage.sidebar).not.toContainText(ana.name);
    });
  });
});
