import { expect, type APIRequestContext } from '@playwright/test';
import type { TestUser } from '../test-data/users';

export type Month = { id: string; name: string };
export type Entry = { id: string; owner: 'ANA' | 'LEO' | 'SHARED'; section: string; label: string; amount: number | null };

/**
 * Cliente mínimo de la API de finanzas-qa.
 * Lo usan los tests de API (FQ-50 a FQ-52) y la limpieza automática de datos.
 */
export class FinanzasApi {
  private token: string | null = null;

  constructor(private readonly request: APIRequestContext) {}

  private get auth(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  async login(user: TestUser) {
    const res = await this.request.post('/api/auth/login', { data: { email: user.email, password: user.password } });
    expect(res.ok(), `login de ${user.name} por API`).toBeTruthy();
    this.token = (await res.json()).token;
  }

  async months(): Promise<Month[]> {
    const res = await this.request.get('/api/months', { headers: this.auth });
    expect(res.ok()).toBeTruthy();
    return res.json();
  }

  async entries(monthId: string): Promise<Entry[]> {
    const res = await this.request.get(`/api/months/${monthId}`, { headers: this.auth });
    expect(res.ok()).toBeTruthy();
    return (await res.json()).entries;
  }

  async setAmount(monthId: string, entryId: string, amount: number | null) {
    const res = await this.request.patch(`/api/months/${monthId}/entries/${entryId}`, {
      headers: this.auth,
      data: { amount },
    });
    expect(res.ok()).toBeTruthy();
  }

  /** Foto de todos los importes de todos los meses. */
  async snapshot() {
    const snapshot: { monthId: string; entries: Entry[] }[] = [];
    for (const month of await this.months()) {
      snapshot.push({ monthId: month.id, entries: await this.entries(month.id) });
    }
    return snapshot;
  }

  /** Devuelve a su valor de la foto los importes que hayan cambiado. Devuelve cuántos restauró. */
  async restore(snapshot: Awaited<ReturnType<FinanzasApi['snapshot']>>) {
    let restored = 0;
    for (const { monthId, entries } of snapshot) {
      const current = await this.entries(monthId);
      for (const before of entries) {
        const now = current.find(e => e.id === before.id);
        if (now && now.amount !== before.amount) {
          await this.setAmount(monthId, before.id, before.amount);
          restored++;
        }
      }
    }
    return restored;
  }
}
