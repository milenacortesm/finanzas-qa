# Finanzas familiares · QA local

Descomprime en una carpeta nueva. Usa Node 22.12+ o 24 y npm. Desde la carpeta donde está este README ejecuta en PowerShell

    npm ci
    npm run db:setup
    npm run dev

Abre http://127.0.0.1:5188 y deja la terminal abierta. La API usa el puerto 4088.
Usa solo datos ficticios. El entorno es local y las claves de demostración son públicas.

| Perfil | Correo | Clave |
|---|---|---|
| Administradora | ana@example.test | AnaDemo77! |
| Miembro | leo@example.test | LeoDemo77! |

## Prueba inicial

Desde otra terminal en la misma carpeta ejecuta `node smoke.mjs` antes de editar. Comprueba el rechazo de una clave incorrecta, ambas cuentas y los resúmenes vía API a través del proxy web.

| Mes de 2027 | Ingresos € | Hogar € | Ahorros € |
|---|---:|---:|---:|
| Enero | 3400 | 1200 | 500 |
| Febrero | 3500 | 1200 | 600 |
| Marzo | 3600 | 1200 | 700 |

La web abre marzo. Selecciona enero, cambia Ahorros de Ana de 300 a 350 y comprueba que el total pasa a 550. Recarga, vuelve a enero y verifica la persistencia con Leo. Febrero debe seguir mostrando 600. Los totales dependen del nombre de cada concepto.

Para restablecer los valores iniciales detén el servidor con Ctrl+C y repite `npm run db:setup`. Se borrarán los cambios de la familia demo en apps/api/prisma/sandbox-qa.db. Arranca de nuevo y vuelve a iniciar sesión. No se incluye importación de Excel.
