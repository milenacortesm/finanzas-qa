import { test, expect } from '../../fixtures';
import { euros } from '../../pages/PortalPage';
import { ana } from '../../test-data/users';

/** Suite TestRay: Resumen del mes · Casos smoke. */
test.describe('Resumen del mes', { tag: '@smoke' }, () => {
  test('FQ-53 · Abrir marzo por defecto al entrar al portal', {
    annotation: [
      { type: 'testray', description: 'FQ-53' },
      { type: 'requirement', description: 'FQ-10' },
    ],
  }, async ({ loginPage, portalPage }) => {
    await test.step('1-4. Entrar como Ana', async () => {
      await loginPage.loginAs(ana);
      await portalPage.expectLoggedInAs(ana.name);
    });

    await test.step('5. Revisar el mes seleccionado y los indicadores', async () => {
      await expect(portalPage.selectedMonth).toHaveText('Marzo');
      await expect(portalPage.metric('Ingresos familiares')).toHaveText(euros(3600));
      await expect(portalPage.metric('Gastos del hogar')).toHaveText(euros(1200));
      await expect(portalPage.metric('Ahorro conjunto')).toHaveText(euros(700));
      await expect(portalPage.metric('Disponible')).toHaveText(euros(1700));
    });
  });

  test('FQ-57 · Recalcular los totales al editar un importe', {
    annotation: [
      { type: 'testray', description: 'FQ-57' },
      { type: 'requirement', description: 'FQ-11' },
    ],
  }, async ({ asAna: portal }) => {
    await test.step('1. Seleccionar Enero en la lista de meses', async () => {
      await portal.selectMonth('Enero');
      await expect(portal.metric('Ingresos familiares')).toHaveText(euros(3400));
      await expect(portal.metric('Gastos del hogar')).toHaveText(euros(1200));
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(500));
      await expect(portal.metric('Disponible')).toHaveText(euros(1700));
      await expect(portal.amountInput('Ana', 'AHORROS')).toHaveValue('300');
    });

    try {
      await test.step('2. Cambiar los Ahorros de Ana de 300 a 350 y salir con Tab', async () => {
        await portal.editAmount('Ana', 'AHORROS', 350);
        await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550));
      });

      await test.step('3. Revisar el indicador Disponible', async () => {
        await expect(portal.metric('Disponible')).toHaveText(euros(1650));
      });
    } finally {
      // Limpieza: deja el dato como estaba para que el resto de casos parta de los valores iniciales (R-38).
      await test.step('Limpieza · Restaurar los Ahorros de Ana a 300', async () => {
        if ((await portal.amountInput('Ana', 'AHORROS').inputValue()) !== '300') {
          await portal.editAmount('Ana', 'AHORROS', 300);
        }
      });
    }
  });
});
