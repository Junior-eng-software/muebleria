Continuamos con el Sprint 0 del proyecto Mueblería.

El backend del Paso 1 ya compila correctamente. Ahora trabaja exclusivamente en preparar y validar el entorno del frontend.

OBJETIVO

Dejar funcionando correctamente:

- Node.js
- pnpm
- instalación de dependencias del frontend
- build de Next.js
- ejecución local básica

GESTOR DE PAQUETES OFICIAL

A partir de este momento el proyecto frontend utilizará exclusivamente `pnpm`.

No utilizar `npm` ni `yarn` para instalar dependencias del proyecto.

PASOS

1. Inspecciona primero el estado actual del equipo:
   - `node --version`
   - `npm --version`
   - `pnpm --version`
   - `corepack --version`, si existe.

2. Si Node.js no está instalado:
   - instala una versión LTS compatible con Next.js 14+;
   - utiliza preferentemente un mecanismo estándar de Windows disponible en el equipo;
   - evita instalaciones manuales innecesarias.

3. Configura `pnpm`.
   - Preferir Corepack si la versión instalada de Node lo permite adecuadamente.
   - Si Corepack no está disponible o no es conveniente en esa instalación, instala pnpm mediante un método oficial.
   - Verifica al finalizar con `pnpm --version`.

4. Revisa el `package.json` existente del frontend antes de modificar nada.

5. Configura el proyecto para dejar constancia de que pnpm es el gestor oficial, utilizando el campo `packageManager` de `package.json` si corresponde.

6. Revisa si existe alguno de estos archivos:
   - `package-lock.json`
   - `yarn.lock`
   - `pnpm-lock.yaml`

   El proyecto debe utilizar únicamente `pnpm-lock.yaml`.

   Si existe un lockfile generado por otro gestor y todavía no contiene dependencias importantes que deban preservarse, elimínalo de forma segura.

7. Desde la carpeta actual del frontend (`fronted`), ejecuta:

   `pnpm install`

8. Después ejecuta las validaciones disponibles en el proyecto, incluyendo como mínimo:

   `pnpm build`

   y, si existe el script correspondiente:

   `pnpm lint`

9. Si el build falla:
   - identifica la causa real;
   - corrige únicamente problemas relacionados con la configuración inicial del frontend;
   - no ocultes errores deshabilitando TypeScript, ESLint o reglas importantes;
   - vuelve a ejecutar el build hasta comprobar el resultado.

10. Comprueba que Next.js pueda iniciar localmente, pero no dejes procesos innecesarios ejecutándose de forma permanente.

RESTRICCIONES

No avances todavía a:

- PostgreSQL
- Entity Framework Core
- ASP.NET Core Identity
- JWT
- autenticación
- Cloudinary
- Docker
- GitHub Actions
- Vercel
- Render
- lógica de negocio
- Product
- Category
- CRUD
- páginas definitivas de la mueblería

IMPORTANTE

La carpeta fronted se cambió el nombre a frontend

AL FINAL REPORTA

1. Versión instalada de Node.js.
2. Versión instalada/configurada de pnpm.
3. Cambios realizados en `package.json`.
4. Lockfile definitivo.
5. Resultado de `pnpm install`.
6. Resultado de `pnpm build`.
7. Resultado de `pnpm lint`, si existe.
8. Cualquier advertencia o problema detectado.
9. Archivos creados, eliminados o modificados.

No continúes con el siguiente paso del Sprint 0 hasta que estos puntos estén verificados.