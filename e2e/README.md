# e2e · Tests de Playwright

Tests end-to-end con [Playwright](https://playwright.dev) para la web **finanzas-qa**. Viven en el mismo repositorio que la aplicación, en esta carpeta `e2e/`, que es un workspace de npm más.

Automatizan la **batería de regresión** diseñada en TestRay (Jira): **un test por caso** (FQ-25 a FQ-63) y **un `test.step` por paso**, con la misma numeración.

## Organización

| Suite de TestRay | Archivo | Casos | Historias |
|---|---|---|---|
| Acceso › Inicio de sesión | `tests/acceso/inicio-sesion.spec.ts` | FQ-25 a FQ-39 | FQ-4, FQ-5, FQ-6 |
| Acceso › Cierre de sesión | `tests/acceso/cierre-sesion.spec.ts` | FQ-40 a FQ-43 | FQ-7 |
| Acceso › Sesión y caducidad | `tests/acceso/sesion-caducada.spec.ts` | FQ-44 a FQ-49 | FQ-8, FQ-9 |
| Acceso › Protección de la API | `tests/acceso/api.spec.ts` | FQ-50 a FQ-52 | FQ-9 |
| Resumen del mes › Indicadores | `tests/resumen/resumen-mes.spec.ts` | FQ-53 a FQ-56 | FQ-10 |
| Resumen del mes › Edición de importes | `tests/resumen/edicion-importes.spec.ts` | FQ-57 a FQ-63 | FQ-11, FQ-12 |

**Etiquetas = etiquetas de Jira (R-20):**
- `@regresion`: todos los casos.
- `@smoke`: FQ-25, FQ-26, FQ-40, FQ-53 y FQ-57.

Cada test lleva además dos anotaciones: `testray` con la clave del caso y `requirement` con su historia. Se ven en el informe HTML.

```
e2e/
├── playwright.config.ts   # entorno (BASE_URL), arranque de la web, informes, capturas y trazas
├── fixtures.ts            # páginas, precondiciones, limpieza de datos y caso() para etiquetar
├── api/FinanzasApi.ts     # cliente de la API: tests de API y restauración de datos
├── pages/                 # Page Objects: cómo se localiza y se usa cada pantalla
│   ├── LoginPage.ts
│   └── PortalPage.ts      # incluye los totales iniciales de cada mes (INITIAL)
├── test-data/users.ts     # usuarios de prueba (sobrescribibles con variables)
└── tests/
    ├── acceso/            # una carpeta por suite de TestRay, un archivo por subsuite
    └── resumen/
```

## Cómo se traducen los pasos manuales

| En el caso manual | En el test |
|---|---|
| Precondición "sesión iniciada como Ana" | Fixture `asAna` |
| F12 › Network › Throttling (conexión lenta) | `page.route` que retrasa la respuesta 1,5 s |
| F12 › Network › Block request URL | `page.route(...).abort()` |
| F12 › Application › Local Storage | `page.evaluate(() => localStorage...)` |
| Petición GET con cabecera Authorization | `request.get(...)` (fixture `request`) |
| Restaurar datos con `npm run db:setup` | Fixture automática `dataGuard` (ver abajo) |

## Datos de prueba

La fixture **`dataGuard`** se ejecuta en todos los tests: antes de empezar guarda por API todos los importes y, al terminar, restaura los que hayan cambiado, aunque el test falle. Así cada caso parte de los valores iniciales (R-38) sin depender del orden.

Los tests comparten la base de datos de la web, por eso se ejecutan de uno en uno (`workers: 1`).
Si los datos ya estaban alterados antes de empezar, ejecuta `npm run db:setup` en la raíz.

## Requisitos e instalación

Node.js 20 o superior. Desde la **raíz** del repositorio:

```bash
npm install
npx playwright install chromium
npm run db:setup
```

## Ejecución

Desde la **raíz**:

```bash
npm run test:regresion    # toda la regresión
npm run test:smoke        # solo los @smoke
npm run test:e2e          # todo lo que haya en e2e/
```

Desde **`e2e/`**:

```bash
npm run test:regresion
npm run test:smoke
npx playwright test tests/acceso          # una suite
npx playwright test -g "FQ-57"            # un caso por su clave
npm run test:headed                       # viendo el navegador
npm run test:ui                           # modo interactivo: paso a paso, con capturas de cada acción
npm run report                            # informe HTML del último run
```

No hace falta arrancar la web antes: si no hay `BASE_URL`, Playwright ejecuta `npm run dev` en la raíz y espera a que responda. Si ya la tienes abierta, la reutiliza.

Contra otro entorno (por ejemplo, Staging):

```bash
BASE_URL=https://staging.ejemplo.com npm run test:regresion
```

En Windows (PowerShell): `$env:BASE_URL="https://staging.ejemplo.com"; npm run test:regresion`

| Variable | Para qué | Por defecto |
|---|---|---|
| `BASE_URL` | Entorno a probar (con ella no se arranca la web local) | `http://127.0.0.1:5188` |
| `ANA_EMAIL`, `ANA_PASSWORD` | Usuaria Ana | Credenciales demo del README de finanzas-qa |
| `LEO_EMAIL`, `LEO_PASSWORD` | Usuario Leo | Credenciales demo del README de finanzas-qa |
| `CHROME_PATH` | Usar un Chrome instalado en lugar del de Playwright | — |

## Resultados

- **Consola:** lista de tests con su resultado.
- **Informe HTML** en `e2e/playwright-report/`: cada test con sus pasos numerados como en TestRay.
- **JUnit** en `e2e/test-results/junit.xml`: formato estándar para CI.
- **Si un test falla:** captura de pantalla y traza (`npx playwright show-trace <ruta>/trace.zip`). Sirven como evidencia del bug (R-36).

## Fallos conocidos

Estos casos fallan porque la aplicación no cumple el criterio de aceptación. No son errores del test:

| Caso | Qué pasa |
|---|---|
| FQ-33 | Sin conexión con el servidor muestra "Failed to fetch" en vez de un mensaje en español. |
| FQ-46 | Con la sesión caducada avisa "Sesión inválida o vencida.", pero no vuelve a la pantalla de acceso. |
| FQ-47 | Con la sesión caducada, editar un importe no avisa de que no se guardó. |
| FQ-60 | Si falla el guardado de un importe, no se avisa. |

Cuando estén registrados como bugs en Jira, se puede marcar cada test con `test.fail()` y una anotación `issue` con la clave del bug, para que la regresión siga en verde mientras el bug esté abierto y avise cuando se corrija.

## Notas de testabilidad para el equipo de desarrollo

- En el login, las etiquetas *Correo* y *Contraseña* no están asociadas a sus campos (falta `htmlFor`/`id`). Por eso los tests localizan los campos por tipo y no con `getByLabel`. Asociarlas mejora la accesibilidad y hace los tests más robustos.
- Los importes no tienen un identificador estable: se localizan por tabla (Ana, Leo, Compartidos) y sección (AHORROS...). Un `data-testid` por fila simplificaría los selectores.
- FQ-31 se apoya en la validación nativa del navegador (`type="email"`): el aviso es el globo del navegador, no un mensaje de la aplicación.
