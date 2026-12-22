import { expect, type Locator, type Page } from '@playwright/test';

export type Metric = 'Ingresos familiares' | 'Gastos del hogar' | 'Ahorro conjunto' | 'Disponible';
export type Owner = 'Ana' | 'Leo' | 'Compartidos';
export type FamilyTotals = { income: number; household: number; savings: number; available: number };

/** Portal: menú lateral con usuario, meses y Cerrar sesión; indicadores y Datos del mes. */
export class PortalPage {
  readonly sidebar: Locator;
  readonly userName: Locator;
  readonly monthSelect: Locator;
  readonly selectedMonth: Locator;
  readonly monthTitle: Locator;
  readonly logoutButton: Locator;
  readonly metricCards: Locator;
  readonly summaryValues: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.sidebar = page.locator('aside');
    this.userName = this.sidebar.locator('.user-name');
    this.monthSelect = this.sidebar.locator('select');
    this.selectedMonth = this.monthSelect.locator('option:checked');
    this.monthTitle = page.locator('main header h1');
    this.logoutButton = page.getByRole('button', { name: 'Cerrar sesión' });
    this.metricCards = page.locator('.metric-card');
    this.summaryValues = page.locator('.summary-card dd');
    this.error = page.locator('.portal .error');
  }

  async expectLoggedInAs(name: string) {
    await expect(this.userName).toHaveText(name);
  }

  async selectMonth(name: string) {
    await this.monthSelect.selectOption({ label: name });
    await expect(this.monthTitle).toHaveText(name);
  }

  /** Valor mostrado en una tarjeta de indicador, p. ej. "3600,00 €". */
  metric(label: Metric): Locator {
    return this.metricCards.filter({ hasText: label }).locator('strong');
  }

  /** Comprueba los cuatro indicadores de la familia. */
  async expectTotals({ income, household, savings, available }: FamilyTotals) {
    await expect(this.metric('Ingresos familiares')).toHaveText(euros(income));
    await expect(this.metric('Gastos del hogar')).toHaveText(euros(household));
    await expect(this.metric('Ahorro conjunto')).toHaveText(euros(savings));
    await expect(this.metric('Disponible')).toHaveText(euros(available));
  }

  /** Campo Importe de una fila de "Datos del mes" (grupo + sección, p. ej. Ana · AHORROS). */
  amountInput(owner: Owner, section: string): Locator {
    return this.page
      .locator('.entry-group')
      .filter({ has: this.page.getByRole('heading', { name: owner, exact: true }) })
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell', { name: section, exact: true }) })
      .locator('input[type="number"]');
  }

  /** Escribe un importe (null = vacío) y sale con Tab. No espera a que se guarde. */
  async typeAmount(owner: Owner, section: string, value: number | null) {
    const input = this.amountInput(owner, section);
    await input.fill(value === null ? '' : String(value));
    await input.press('Tab');
  }

  /** Escribe un importe, sale con Tab y comprueba que la web lo guarda. */
  async editAmount(owner: Owner, section: string, value: number | null) {
    const saved = this.page.waitForResponse(
      r => r.request().method() === 'PATCH' && r.url().includes('/entries/'),
    );
    await this.typeAmount(owner, section, value);
    expect((await saved).ok(), 'el importe debe guardarse').toBeTruthy();
  }

  async logout() {
    await this.logoutButton.click();
  }
}

/** Formato de importe de la web: es-ES con dos decimales, sin separador de miles en 4 cifras. */
export const euros = (value: number) =>
  new RegExp(`^${value.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\./g, '\\.')}\\s€$`);

/** Cualquier importe en euros con dos decimales: "3400,00 €", "1.234,50 €", "-20,00 €". */
export const EURO_FORMAT = /^-?\d{1,3}(\.?\d{3})*,\d{2}\s€$/;

/** Totales de partida de cada mes (datos de npm run db:setup). */
export const INITIAL: Record<'Enero' | 'Febrero' | 'Marzo', FamilyTotals> = {
  Enero: { income: 3400, household: 1200, savings: 500, available: 1700 },
  Febrero: { income: 3500, household: 1200, savings: 600, available: 1700 },
  Marzo: { income: 3600, household: 1200, savings: 700, available: 1700 },
};
