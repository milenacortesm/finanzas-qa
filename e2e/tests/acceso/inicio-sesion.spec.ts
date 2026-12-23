import { test, expect, caso } from '../../fixtures';
import { ana, leo } from '../../test-data/users';

/**
 * Suite TestRay: Acceso › Inicio de sesión.
 * Historias FQ-4 (iniciar sesión), FQ-5 (mensajes de error) y FQ-6 (proceso de acceso).
 */
const WRONG_8 = 'Abc12345'; // contraseña incorrecta de 8 caracteres
const SHORT_7 = 'Abc1234'; // contraseña de 7 caracteres
const BAD_CREDENTIALS = 'Correo o contraseña incorrectos.';
const INVALID = 'Credenciales inválidas.';

test.describe('Acceso › Inicio de sesión', { tag: '@regresion' }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await test.step('Abrir la web y borrar los datos precargados', async () => {
      await loginPage.goto();
      await loginPage.expectVisible();
      await loginPage.clearFields();
      await expect(loginPage.email).toHaveValue('');
      await expect(loginPage.password).toHaveValue('');
    });
  });

  for (const user of [{ key: 'FQ-25', ...ana }, { key: 'FQ-26', ...leo }]) {
    test(`${user.key} · Iniciar sesión como ${user.name} con credenciales válidas`, caso(user.key, 'FQ-4', '@smoke'),
      async ({ loginPage, portalPage }) => {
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
          await expect(portalPage.metricCards).toHaveCount(4);
        });
      });
  }

  test('FQ-27 · Rechazar una contraseña incorrecta de 8 caracteres', caso('FQ-27', 'FQ-4'), async ({ loginPage, page }) => {
    await test.step('3-4. Escribir el correo de Ana con una contraseña incorrecta y pulsar Entrar', async () => {
      await loginPage.submitWith({ email: ana.email, password: WRONG_8 });
      await expect(loginPage.error).toHaveText(BAD_CREDENTIALS);
      await loginPage.expectVisible();
    });
    await test.step('5. Revisar el almacenamiento local', async () => {
      expect(await page.evaluate(() => localStorage.getItem('finanzas_token'))).toBeNull();
    });
  });

  test('FQ-28 · Rechazar una contraseña de 7 caracteres', caso('FQ-28', 'FQ-4'), async ({ loginPage }) => {
    await test.step('3-4. Escribir el correo de Ana con una contraseña de 7 caracteres y pulsar Entrar', async () => {
      await loginPage.submitWith({ email: ana.email, password: SHORT_7 });
      await expect(loginPage.error).toHaveText(INVALID);
      await loginPage.expectVisible();
    });
  });

  test('FQ-30 · Avisar al enviar el formulario con los campos vacíos', caso('FQ-30', 'FQ-5'), async ({ loginPage, portalPage }) => {
    await test.step('3. Pulsar Entrar', async () => {
      await loginPage.submit.click();
      await expect(loginPage.error).toBeVisible();
      await expect(portalPage.sidebar).toBeHidden();
    });
  });

  test('FQ-31 · Avisar de un correo con formato no válido', caso('FQ-31', 'FQ-5'), async ({ loginPage, portalPage }) => {
    await test.step('3-4. Escribir "ana" como correo y pulsar Entrar', async () => {
      await loginPage.submitWith({ email: 'ana', password: ana.password });
      // El aviso es la validación nativa del navegador (campo type="email").
      const message = await loginPage.email.evaluate((el: HTMLInputElement) => el.validationMessage);
      expect(message, 'debe avisar de que el correo no es válido').not.toBe('');
      await expect(portalPage.sidebar).toBeHidden();
    });
  });

  test('FQ-32 · No revelar si un correo no registrado existe', caso('FQ-32', 'FQ-5'), async ({ loginPage }) => {
    await test.step('3-4. Correo no registrado', async () => {
      await loginPage.submitWith({ email: 'nadie@example.test', password: ana.password });
      await expect(loginPage.error).toHaveText(BAD_CREDENTIALS);
    });
    await test.step('5. Correo de Ana con contraseña incorrecta: mismo aviso', async () => {
      await loginPage.submitWith({ email: ana.email, password: WRONG_8 });
      await expect(loginPage.error).toHaveText(BAD_CREDENTIALS);
    });
  });

  test('FQ-33 · Mostrar un mensaje comprensible si el servidor no responde', caso('FQ-33', 'FQ-5'), async ({ loginPage, portalPage, page }) => {
    await test.step('2. Bloquear la petición de inicio de sesión', async () => {
      await page.route('**/api/auth/login', route => route.abort('connectionrefused'));
    });
    await test.step('4. Entrar como Ana', async () => {
      await loginPage.submitWith(ana);
      await expect(loginPage.error).toBeVisible();
      await expect(loginPage.error, 'mensaje en español, no un error técnico').not.toHaveText(/failed|fetch|network|typeerror/i);
      await expect(loginPage.error, 'debe explicar que no se pudo conectar').toHaveText(/conect|conexión|servidor/i);
    });
    await test.step('5. Comprobar el botón Entrar', async () => {
      await expect(loginPage.submit).toHaveText('Entrar');
      await expect(loginPage.submit).toBeEnabled();
    });
    await test.step('6. Desactivar el bloqueo y pulsar Entrar de nuevo', async () => {
      await page.unroute('**/api/auth/login');
      await loginPage.submit.click();
      await portalPage.expectLoggedInAs(ana.name);
    });
  });

  test('FQ-34 · Conservar el correo escrito tras un error de acceso', caso('FQ-34', 'FQ-5'), async ({ loginPage }) => {
    await test.step('3. Correo de Ana con contraseña incorrecta', async () => {
      await loginPage.submitWith({ email: ana.email, password: WRONG_8 });
      await expect(loginPage.error).toHaveText(BAD_CREDENTIALS);
    });
    await test.step('4. Revisar el campo Correo', async () => {
      await expect(loginPage.email).toHaveValue(ana.email);
    });
  });

  test('FQ-35 · Mostrar "Entrando…" mientras se procesa el acceso', caso('FQ-35', 'FQ-6'), async ({ loginPage, portalPage, page }) => {
    await test.step('2. Simular una conexión lenta', async () => {
      await page.route('**/api/auth/login', async route => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        await route.continue();
      });
    });
    await test.step('4. Entrar como Ana: el botón muestra "Entrando…" y está desactivado', async () => {
      await loginPage.submitWith(ana);
      await expect(loginPage.submit).toHaveText('Entrando…');
      await expect(loginPage.submit).toBeDisabled();
    });
    await test.step('5. Esperar la respuesta', async () => {
      await portalPage.expectLoggedInAs(ana.name);
    });
  });

  test('FQ-36 · Evitar envíos duplicados del inicio de sesión', caso('FQ-36', 'FQ-6'), async ({ loginPage, portalPage, page }) => {
    const logins: string[] = [];
    await test.step('2. Simular una conexión lenta y contar las peticiones de login', async () => {
      page.on('request', r => { if (r.method() === 'POST' && r.url().includes('/api/auth/login')) logins.push(r.url()); });
      await page.route('**/api/auth/login', async route => {
        await new Promise(resolve => setTimeout(resolve, 1500));
        await route.continue();
      });
    });
    await test.step('4. Escribir los datos de Ana y pulsar Entrar tres veces seguidas', async () => {
      await loginPage.fill(ana);
      // force: pulsa aunque el botón ya esté desactivado, como haría una persona con prisa.
      for (let i = 0; i < 3; i++) await loginPage.submit.click({ force: true });
    });
    await test.step('5. Esperar la respuesta', async () => {
      await portalPage.expectLoggedInAs(ana.name);
      expect(logins, 'solo una petición POST a /api/auth/login').toHaveLength(1);
    });
  });

  test('FQ-37 · Restaurar el botón Entrar tras un error', caso('FQ-37', 'FQ-6'), async ({ loginPage, portalPage }) => {
    await test.step('3. Correo de Ana con contraseña incorrecta', async () => {
      await loginPage.submitWith({ email: ana.email, password: WRONG_8 });
      await expect(loginPage.error).toHaveText(BAD_CREDENTIALS);
    });
    await test.step('4. Revisar el botón', async () => {
      await expect(loginPage.submit).toHaveText('Entrar');
      await expect(loginPage.submit).toBeEnabled();
    });
    await test.step('5. Escribir la contraseña correcta y pulsar Entrar', async () => {
      await loginPage.submitWith(ana);
      await portalPage.expectLoggedInAs(ana.name);
    });
  });

  test('FQ-38 · Limpiar el error anterior al reenviar el formulario', caso('FQ-38', 'FQ-6'), async ({ loginPage, portalPage, page }) => {
    await test.step('3. Contraseña incorrecta', async () => {
      await loginPage.submitWith({ email: ana.email, password: WRONG_8 });
      await expect(loginPage.error).toHaveText(BAD_CREDENTIALS);
    });
    await test.step('4. Contraseña de 7 caracteres: solo se ve el aviso nuevo', async () => {
      await loginPage.submitWith({ email: ana.email, password: SHORT_7 });
      await expect(loginPage.error).toHaveCount(1);
      await expect(loginPage.error).toHaveText(INVALID);
    });
    await test.step('5. Contraseña correcta: sin avisos y portal abierto', async () => {
      await loginPage.submitWith(ana);
      await portalPage.expectLoggedInAs(ana.name);
      await expect(page.locator('.error')).toHaveCount(0);
    });
  });

  test('FQ-39 · Enviar el formulario de acceso con la tecla Intro', caso('FQ-39', 'FQ-6'), async ({ loginPage, portalPage }) => {
    await test.step('3. Escribir el correo y la contraseña de Ana', async () => {
      await loginPage.fill(ana);
    });
    await test.step('4. Pulsar Intro en el campo Contraseña', async () => {
      await loginPage.password.press('Enter');
      await portalPage.expectLoggedInAs(ana.name);
    });
  });
});

test.describe('Acceso › Inicio de sesión · con sesión iniciada', { tag: '@regresion' }, () => {
  test('FQ-29 · Mantener la sesión al recargar la página', caso('FQ-29', 'FQ-4'), async ({ asAna, page, context }) => {
    await test.step('1. Recargar la página', async () => {
      await page.reload();
      await asAna.expectLoggedInAs(ana.name);
    });
    await test.step('2. Abrir la web en una pestaña nueva', async () => {
      const tab = await context.newPage();
      await tab.goto('/');
      await expect(tab.locator('aside .user-name')).toHaveText(ana.name);
    });
  });
});
