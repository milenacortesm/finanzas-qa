import { test, expect } from '../../fixtures';
import { ana, leo } from '../../test-data/users';

/**
 * Suite TestRay: Acceso · Casos smoke.
 * Cada test lleva en su nombre la clave del caso en Jira y repite sus pasos con test.step.
 */
test.describe('Acceso', { tag: '@smoke' }, () => {
  for (const user of [
    { key: 'FQ-25', ...ana },
    { key: 'FQ-26', ...leo },
  ]) {
    test(`${user.key} · Iniciar sesión como ${user.name} con credenciales válidas`, {
      annotation: [
        { type: 'testray', description: user.key },
        { type: 'requirement', description: 'FQ-4' },
      ],
    }, async ({ loginPage, portalPage }) => {
      await test.step('1. Abrir la web', async () => {
        await loginPage.goto();
        await loginPage.expectVisible();
      });

      await test.step('2. Borrar el correo y la contraseña que aparecen rellenos', async () => {
        await loginPage.clearFields();
        await expect(loginPage.email).toHaveValue('');
        await expect(loginPage.password).toHaveValue('');
      });

      await test.step(`3. Escribir el correo y la contraseña de ${user.name}`, async () => {
        await loginPage.fill(user);
        await expect(loginPage.email).toHaveValue(user.email);
        await expect(loginPage.password).toHaveAttribute('type', 'password');
      });

      await test.step('4. Pulsar Entrar', async () => {
        await loginPage.submit.click();
        await portalPage.expectLoggedInAs(user.name);
      });

      await test.step('5. Revisar el mes seleccionado', async () => {
        await expect(portalPage.selectedMonth).toHaveText('Marzo');
        await expect(portalPage.monthTitle).toHaveText('Marzo');
        await expect(portalPage.metric('Ingresos familiares')).toBeVisible();
      });
    });
  }

  test('FQ-40 · Cerrar sesión y volver a la pantalla de acceso', {
    annotation: [
      { type: 'testray', description: 'FQ-40' },
      { type: 'requirement', description: 'FQ-7' },
    ],
  }, async ({ asAna, loginPage, page }) => {
    await test.step('1. Pulsar Cerrar sesión en el menú lateral', async () => {
      await asAna.logout();
      await loginPage.expectVisible();
    });

    await test.step('2. Revisar el almacenamiento local del navegador', async () => {
      const token = await page.evaluate(() => window.localStorage.getItem('finanzas_token'));
      expect(token, 'no debe existir la clave finanzas_token').toBeNull();
    });
  });
});
