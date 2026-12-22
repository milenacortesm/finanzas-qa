import { test, expect, caso } from '../../fixtures';
import { euros, EURO_FORMAT, INITIAL } from '../../pages/PortalPage';
import { ana } from '../../test-data/users';

/** Suite TestRay: Resumen del mes › Indicadores. Historia FQ-10. */
test.describe('Resumen del mes › Indicadores', { tag: '@regresion' }, () => {
  test('FQ-53 · Abrir marzo por defecto al entrar al portal', caso('FQ-53', 'FQ-10', '@smoke'), async ({ loginPage, portalPage }) => {
    await test.step('1-4. Entrar como Ana', async () => {
      await loginPage.loginAs(ana);
      await portalPage.expectLoggedInAs(ana.name);
    });
    await test.step('5. Revisar el mes seleccionado y los indicadores', async () => {
      await expect(portalPage.selectedMonth).toHaveText('Marzo');
      await portalPage.expectTotals(INITIAL.Marzo);
    });
  });

  test('FQ-54 · Mostrar los datos del mes seleccionado', caso('FQ-54', 'FQ-10'), async ({ asAna: portal }) => {
    const income = { Enero: [1800, 1600], Febrero: [1900, 1600] } as const;
    for (const month of ['Enero', 'Febrero'] as const) {
      await test.step(`Seleccionar ${month} y revisar sus indicadores`, async () => {
        await portal.selectMonth(month);
        await portal.expectTotals(INITIAL[month]);
      });
      await test.step(`Revisar Datos del mes de ${month}`, async () => {
        await expect(portal.amountInput('Ana', 'INGRESOS')).toHaveValue(String(income[month][0]));
        await expect(portal.amountInput('Leo', 'INGRESOS')).toHaveValue(String(income[month][1]));
      });
    }
    await test.step('5. Seleccionar Marzo', async () => {
      await portal.selectMonth('Marzo');
      await portal.expectTotals(INITIAL.Marzo);
    });
  });

  test('FQ-55 · Calcular el disponible de cada mes', caso('FQ-55', 'FQ-10'), async ({ asAna: portal }) => {
    for (const month of ['Enero', 'Febrero', 'Marzo'] as const) {
      const { income, household, savings } = INITIAL[month];
      await test.step(`${month}: ${income} - ${household} - ${savings}`, async () => {
        await portal.selectMonth(month);
        await expect(portal.metric('Disponible')).toHaveText(euros(income - household - savings));
      });
    }
    await test.step('4. Enero: Ahorros de Ana de 300 a 400', async () => {
      await portal.selectMonth('Enero');
      await portal.editAmount('Ana', 'AHORROS', 400);
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(600));
      await expect(portal.metric('Disponible')).toHaveText(euros(1600));
    });
  });

  test('FQ-56 · Mostrar los importes en euros con dos decimales', caso('FQ-56', 'FQ-10'), async ({ asAna: portal }) => {
    await test.step('1. Seleccionar Enero', async () => {
      await portal.selectMonth('Enero');
      await portal.expectTotals(INITIAL.Enero);
    });
    await test.step('2. Revisar el formato de los cuatro indicadores', async () => {
      for (const value of await portal.metricCards.locator('strong').allTextContents()) {
        expect(value).toMatch(EURO_FORMAT);
      }
    });
    await test.step('3. Ahorros de Ana de 300 a 350.5', async () => {
      await portal.editAmount('Ana', 'AHORROS', 350.5);
      await expect(portal.metric('Ahorro conjunto')).toHaveText(euros(550.5));
      await expect(portal.metric('Disponible')).toHaveText(euros(1649.5));
    });
    await test.step('4. Revisar los resúmenes de Ana y de Leo', async () => {
      const values = await portal.summaryValues.allTextContents();
      expect(values).toHaveLength(10);
      for (const value of values) expect(value).toMatch(EURO_FORMAT);
    });
  });
});
