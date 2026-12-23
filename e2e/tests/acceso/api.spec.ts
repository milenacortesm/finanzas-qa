import { test, expect, caso } from '../../fixtures';

/** Suite TestRay: Acceso › Protección de la API. Historia FQ-9. */
test.describe('Acceso › Protección de la API', { tag: '@regresion' }, () => {
  test('FQ-50 · API: rechazar una petición de meses sin token', caso('FQ-50', 'FQ-9'), async ({ request }) => {
    const res = await test.step('1. GET /api/months sin cabecera Authorization', async () => {
      const res = await request.get('/api/months');
      expect(res.status()).toBe(401);
      return res;
    });
    await test.step('2. Revisar el cuerpo de la respuesta', async () => {
      expect(await res.json()).toEqual({ message: 'Autenticación requerida.' });
    });
  });

  test('FQ-51 · API: rechazar una petición con un token inventado', caso('FQ-51', 'FQ-9'), async ({ request }) => {
    const res = await test.step('1. GET /api/months con Bearer invalido', async () => {
      const res = await request.get('/api/months', { headers: { Authorization: 'Bearer invalido' } });
      expect(res.status()).toBe(401);
      return res;
    });
    await test.step('2. Revisar el cuerpo de la respuesta', async () => {
      expect(await res.json()).toEqual({ message: 'Sesión inválida o vencida.' });
    });
  });

  test('FQ-52 · API: devolver los meses con un token válido', caso('FQ-52', 'FQ-9'), async ({ asAna, page, request }) => {
    const token = await test.step('1-2. Copiar el valor de finanzas_token', async () => {
      await asAna.expectLoggedInAs('Ana');
      const token = await page.evaluate(() => localStorage.getItem('finanzas_token'));
      expect(token).toBeTruthy();
      return token!;
    });
    const res = await test.step('3. GET /api/months con el token copiado', async () => {
      const res = await request.get('/api/months', { headers: { Authorization: `Bearer ${token}` } });
      expect(res.status()).toBe(200);
      return res;
    });
    await test.step('4. Revisar el cuerpo de la respuesta', async () => {
      const months: { name: string }[] = await res.json();
      expect(months.map(m => m.name)).toEqual(['Enero', 'Febrero', 'Marzo']);
    });
  });
});
