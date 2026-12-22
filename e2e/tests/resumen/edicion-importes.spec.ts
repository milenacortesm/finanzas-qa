import { test, expect, caso } from '../../fixtures';
import { euros, INITIAL } from '../../pages/PortalPage';
import { leo } from '../../test-data/users';

/**
 * Suite TestRay: Resumen del mes › Edición de importes. Historias FQ-11 y FQ-12.
 * Precondición de todos: sesión iniciada como Ana y Enero con sus valores iniciales.
 * Los importes cambiados se restauran solos al terminar cada test (fixture dataGuard).
 */
test.describe('Resumen del mes › Edición de importes', { tag: '@regresion' }, () => {
  test.beforeEach(async ({ asAna }) => {
    await test.step('1. Seleccionar Enero en la lista de meses', async () => {
      await asAna.selectMonth('Enero');
      await asAna.expectTotals(INITIAL.Enero);
      await expect(asAna.amountInput('Ana', 'AHORROS')).toHaveValue('300');
    });
  });

  test('FQ-57 · Recalcular los totales al editar un importe', caso('FQ-57', 'FQ-11', '@smoke'), async ({ asAna: portal }) => {
    await test.step('2. Ahorros de Ana de 300 a 350', async () => {
      await portal.editAmount('Ana', 'AHORROS', 350);
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
    });
    await test.step('3. Revisar el indicador Disponible', async () => {
      await expect(portal.metric('Disponible')).toHaveText(euros(1650));
    });
  });

  test('FQ-58 · Contar como 0 un importe vacío', caso('FQ-58', 'FQ-11'), async ({ asAna: portal }) => {
    await test.step('2. Borrar el importe de Ahorros de Ana y salir con Tab', async () => {
      await portal.editAmount('Ana', 'AHORROS', null);
      await expect(portal.error).toHaveCount(0);
    });
    await test.step('3. Revisar los indicadores', async () => {
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(200));
      await expect(portal.metric('Disponible')).toHaveText(euros(2000));
    });
  });

  test('FQ-59 · Mantener los totales si no se modifica el importe', caso('FQ-59', 'FQ-11'), async ({ asAna: portal, page }) => {
    const saves: string[] = [];
    page.on('request', r => { if (r.method() === 'PATCH') saves.push(r.url()); });

    for (const [step, owner, section] of [['2', 'Ana', 'AHORROS'], ['3', 'Leo', 'INGRESOS']] as const) {
      await test.step(`${step}. Clic en ${section} de ${owner} y salir con Tab sin cambiarlo`, async () => {
        const input = portal.amountInput(owner, section);
        await input.click();
        await input.press('Tab');
        await portal.expectTotals(INITIAL.Enero);
      });
    }
    expect(saves, 'no debe enviarse ningún guardado si el importe no cambia').toHaveLength(0);
  });

  test('FQ-60 · Avisar cuando falla el guardado de un importe', caso('FQ-60', 'FQ-11'), async ({ asAna: portal, page }) => {
    await test.step('2. Bloquear el guardado de importes', async () => {
      await page.route('**/entries/**', route => route.abort('connectionrefused'));
    });
    await test.step('3. Ahorros de Ana de 300 a 999', async () => {
      await portal.typeAmount('Ana', 'AHORROS', 999);
      await expect(portal.error, 'debe avisar de que el cambio no se ha guardado').toBeVisible();
    });
    await test.step('4. Desactivar el bloqueo, recargar y volver a Enero', async () => {
      await page.unroute('**/entries/**');
      await page.reload();
      await portal.selectMonth('Enero');
      await expect(portal.amountInput('Ana', 'AHORROS')).toHaveValue('300');
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(500));
    });
  });

  test('FQ-61 · Conservar un importe editado tras recargar', caso('FQ-61', 'FQ-12'), async ({ asAna: portal, page }) => {
    await test.step('2. Ahorros de Ana de 300 a 350', async () => {
      await portal.editAmount('Ana', 'AHORROS', 350);
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
    });
    await test.step('3. Recargar y seleccionar Enero', async () => {
      await page.reload();
      await portal.selectMonth('Enero');
      await expect(portal.amountInput('Ana', 'AHORROS')).toHaveValue('350');
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
    });
  });

  test('FQ-62 · Ver como Leo el cambio hecho por Ana', caso('FQ-62', 'FQ-12'), async ({ asAna: portal, loginPage }) => {
    await test.step('2. Ahorros de Ana de 300 a 350', async () => {
      await portal.editAmount('Ana', 'AHORROS', 350);
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
    });
    await test.step('3-5. Cerrar sesión y entrar como Leo', async () => {
      await portal.logout();
      await loginPage.clearFields();
      await loginPage.submitWith(leo);
      await portal.expectLoggedInAs(leo.name);
    });
    await test.step('6. Seleccionar Enero', async () => {
      await portal.selectMonth('Enero');
      await expect(portal.amountInput('Ana', 'AHORROS')).toHaveValue('350');
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
    });
  });

  test('FQ-63 · No modificar otros meses al editar un importe', caso('FQ-63', 'FQ-12'), async ({ asAna: portal }) => {
    await test.step('2. Ahorros de Ana de 300 a 350', async () => {
      await portal.editAmount('Ana', 'AHORROS', 350);
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
    });
    for (const month of ['Febrero', 'Marzo'] as const) {
      await test.step(`Seleccionar ${month}`, async () => {
        await portal.selectMonth(month);
        await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(INITIAL[month].savings));
        await expect(portal.metric('Disponible')).toHaveText(euros(INITIAL[month].available));
      });
    }
  });
});
