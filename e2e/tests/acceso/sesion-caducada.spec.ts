import { test, expect, caso } from '../../fixtures';
import { euros, INITIAL } from '../../pages/PortalPage';
import { ana } from '../../test-data/users';

/**
 * Suite TestRay: Acceso › Sesión y caducidad. Historias FQ-8 y FQ-9.
 * Precondición: sesión iniciada como Ana.
 * "Caducar la sesión" = cambiar finanzas_token por un valor no válido, como en los casos manuales.
 */
test.describe('Acceso › Sesión y caducidad', { tag: '@regresion' }, () => {
  test('FQ-44 · Entrar directamente con una sesión vigente', caso('FQ-44', 'FQ-8'), async ({ asAna, page, context }) => {
    await test.step('1. Cerrar la pestaña de la web', async () => {
      await asAna.expectLoggedInAs(ana.name);
      await page.close();
    });
    await test.step('2. Abrir la web en una pestaña nueva', async () => {
      const tab = await context.newPage();
      await tab.goto('/');
      await expect(tab.locator('aside .user-name')).toHaveText(ana.name);
    });
  });

  test('FQ-45 · Pedir acceso al recargar con la sesión caducada', caso('FQ-45', 'FQ-8'), async ({ asAna, page, loginPage }) => {
    await expireSession(page);
    await test.step('3. Recargar la página', async () => {
      await page.reload();
      await loginPage.expectVisible();
      await expect(asAna.metricCards).toHaveCount(0);
    });
  });

  test('FQ-46 · Avisar al cambiar de mes con la sesión caducada', caso('FQ-46', 'FQ-8'), async ({ asAna, page, loginPage }) => {
    await expireSession(page);
    await test.step('3. Sin recargar, seleccionar Enero', async () => {
      await asAna.monthSelect.selectOption({ label: 'Enero' });
      await expect(page.locator('.error'), 'debe avisar de que la sesión ha caducado').toHaveText(/sesión/i);
      await loginPage.expectVisible();
    });
  });

  test('FQ-47 · Avisar al editar un importe con la sesión caducada', caso('FQ-47', 'FQ-8'), async ({ asAna, page, loginPage }) => {
    await test.step('1. Seleccionar Enero', async () => {
      await asAna.selectMonth('Enero');
      await asAna.expectTotals(INITIAL.Enero);
    });
    await expireSession(page);
    await test.step('4. Cambiar los Ahorros de Ana de 300 a 350 y salir con Tab', async () => {
      await asAna.typeAmount('Ana', 'AHORROS', 350);
      await expect(page.locator('.error'), 'debe avisar de que el cambio no se ha guardado').toBeVisible();
    });
    await test.step('5. Iniciar sesión de nuevo como Ana y seleccionar Enero', async () => {
      await page.reload();
      await loginPage.clearFields();
      await loginPage.submitWith(ana);
      await asAna.selectMonth('Enero');
      await expect(asAna.amountInput('Ana', 'AHORROS')).toHaveValue('300');
      await expect(asAna.metric('Ahorro conjunto')).toHaveText(euros(500));
    });
  });

  test('FQ-48 · Volver a entrar después de que caduque la sesión', caso('FQ-48', 'FQ-8'), async ({ asAna, page, loginPage }) => {
    await expireSession(page);
    await test.step('3. Recargar la página', async () => {
      await page.reload();
      await loginPage.expectVisible();
    });
    await test.step('4-5. Entrar como Ana', async () => {
      await loginPage.clearFields();
      await loginPage.submitWith(ana);
      await asAna.expectLoggedInAs(ana.name);
      await expect(asAna.selectedMonth).toHaveText('Marzo');
      await asAna.expectTotals(INITIAL.Marzo);
    });
    await test.step('6. Revisar el almacenamiento local', async () => {
      const token = await page.evaluate(() => localStorage.getItem('finanzas_token'));
      expect(token).toBeTruthy();
      expect(token).not.toBe('invalido');
    });
  });

  test('FQ-49 · Mostrar solo la pantalla de acceso sin sesión', caso('FQ-49', 'FQ-9'), async ({ asAna, page, loginPage }) => {
    await test.step('1-2. Eliminar la clave finanzas_token', async () => {
      await page.evaluate(() => localStorage.removeItem('finanzas_token'));
    });
    await test.step('3. Recargar la página', async () => {
      await page.reload();
      await loginPage.expectVisible();
      await expect(asAna.sidebar).toBeHidden();
      await expect(asAna.metricCards).toHaveCount(0);
    });
  });
});

/** Pasos 1-2 de los casos de caducidad: sustituir el token por "invalido". */
async function expireSession(page: import('@playwright/test').Page) {
  await test.step('1-2. Cambiar el valor de finanzas_token a "invalido"', async () => {
    const before = await page.evaluate(() => localStorage.getItem('finanzas_token'));
    expect(before, 'debe existir un token antes de caducarlo').toBeTruthy();
    await page.evaluate(() => localStorage.setItem('finanzas_token', 'invalido'));
  });
}
