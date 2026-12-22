import { expect, type Locator, type Page } from '@playwright/test';
import type { TestUser } from '../test-data/users';

/** Pantalla de acceso: "Finanzas familiares" con Correo, Contraseña y Entrar. */
export class LoginPage {
  readonly title: Locator;
  // Las etiquetas Correo y Contraseña no están asociadas a sus campos (no tienen htmlFor),
  // así que getByLabel no funciona y se localizan por tipo de campo.
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByRole('heading', { name: 'Finanzas familiares' });
    this.email = page.locator('input[type="email"]');
    this.password = page.locator('input[type="password"]');
    this.submit = page.locator('.login-card button');
    this.error = page.locator('.login-card .error');
  }

  async goto() {
    await this.page.goto('/');
  }

  async expectVisible() {
    await expect(this.title).toBeVisible();
    await expect(this.email).toBeVisible();
    await expect(this.password).toBeVisible();
  }

  /** La web trae los datos de Ana precargados: se vacían antes de escribir. */
  async clearFields() {
    await this.email.clear();
    await this.password.clear();
  }

  async fill(user: { email: string; password: string }) {
    await this.email.fill(user.email);
    await this.password.fill(user.password);
  }

  /** Escribe los datos y pulsa Entrar, sin comprobar el resultado. */
  async submitWith(user: { email: string; password: string }) {
    await this.fill(user);
    await this.submit.click();
  }

  async loginAs(user: TestUser) {
    await this.goto();
    await this.clearFields();
    await this.submitWith(user);
  }
}
