/**
 * Usuarios de prueba.
 * Los valores por defecto son las credenciales de demostración del README de finanzas-qa.
 * En otro entorno se sobrescriben con variables (ANA_EMAIL, ANA_PASSWORD, LEO_EMAIL, LEO_PASSWORD).
 */
export type TestUser = { name: string; email: string; password: string };

export const ana: TestUser = {
  name: 'Ana',
  email: process.env.ANA_EMAIL ?? 'ana@example.test',
  password: process.env.ANA_PASSWORD ?? 'AnaDemo77!',
};

export const leo: TestUser = {
  name: 'Leo',
  email: process.env.LEO_EMAIL ?? 'leo@example.test',
  password: process.env.LEO_PASSWORD ?? 'LeoDemo77!',
};
