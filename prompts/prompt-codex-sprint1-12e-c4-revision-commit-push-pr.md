# Prompt Codex Sprint 1 — Paso 12E-C4 — Revisión final, commit, push y PR

**Herramienta:** Codex  
**Config:** esfuerzo Medium · cierre de rama · sin navegador.

## Objetivo

Cerrar 12E-C después de revisar el diff completo de la rama actual. Si el diff es coherente con el alcance validado y todos los checks siguen verdes:

1. preparar el commit final de código;
2. hacer push de la rama;
3. abrir el PR;
4. no hacer merge.

No uses navegador.

## Estado validado

Rama:

`codex/feat/us10-products-ui-integration`

12E-C ya pasó smoke manual:

- Product create real;
- atributos reales por categoría;
- persistencia tras reload;
- edición por `productId`;
- `Crear producto` en create;
- `Guardar cambios` en edit;
- create completo redirige a `/admin/products`;
- update permanece en edición y persiste;
- browser → Cloudinary directo;
- ProductPhoto registrada;
- DELETE ProductPhoto corregido y validado `204`;
- foto ausente tras reload;
- cleanup Product original `204`;
- cleanup Product temporal `204`;
- cleanup Category `204`;
- sin errores de consola.

Últimos checks reportados:

- 123/123 tests;
- lint correcto;
- TypeScript correcto;
- build correcto;
- `git diff --check` correcto.

## 1. Revisión completa obligatoria antes de commit

Inspecciona:

- `git status --short`;
- `git diff --stat`;
- `git diff`;
- archivos untracked;
- cambios desde la base de la rama.

Comprueba que el diff completo de 12E-C corresponde solamente a:

- integración real de `/admin/products`;
- cliente/BFF de Products/ProductPhotos;
- RHF/Zod y validación de Attributes;
- categorías/AttributeDefinitions reales;
- browser → Cloudinary directo;
- registro/listado/soft-delete ProductPhoto;
- estados de fallo parcial e idempotencia de reintento;
- UX create/edit;
- fix DELETE vacío;
- ProductPhoto persistida en solo lectura;
- tests relacionados.

## 2. Bloqueadores

DETENTE y NO hagas commit/push/PR si encuentras cualquiera de estos casos:

- secretos, credenciales, cookies, tokens o valores Cloudinary;
- archivos temporales de browser/E2E;
- imágenes de prueba;
- fixtures persistentes;
- cambios de backend o infraestructura no autorizados;
- cambios ajenos a US10/12E-C;
- un prompt `.md` incluido accidentalmente en el commit de código;
- código muerto evidente;
- tests deshabilitados;
- `skip`, `only`, mocks permanentes o bypasses inseguros;
- rutas por slug en lugar de `productId`;
- binary proxy a través de Next;
- regresión que vuelva a crear Product tras fallo parcial.

Si hay un problema menor y claramente mecánico, corrígelo de forma mínima y vuelve a ejecutar checks. Si cambia comportamiento funcional, detente y reporta.

## 3. Prompts

Los archivos de prompts no forman parte del commit de código de 12E-C.

Si existen como untracked:

- déjalos fuera del staging;
- no los borres;
- no los muevas;
- no los incluyas en el PR de código.

Se rastrearán aparte.

## 4. Revisión específica de contratos

Confirma en el diff final:

### DELETE ProductPhoto
- DELETE vacío real permitido;
- request con 0 bytes no se interpreta como body;
- body real → `415 BODY_NOT_ALLOWED`;
- backend recibe DELETE sin body ni `Content-Type` innecesario;
- `204/404/409` se preservan.

### Cloudinary
- browser sube directamente a Cloudinary;
- Next/BFF nunca recibe binario;
- API secret nunca está en frontend;
- solo metadata se registra en backend.

### Create/Edit
- create usa `POST`;
- edit usa `PUT`;
- create completo redirige al listado;
- fallo parcial conserva `productId`;
- reintento no vuelve a crear Product;
- update exitoso permanece en edición;
- rutas dinámicas usan `productId`.

### ProductPhoto persistida
- `PartLabel` y `SortOrder` se presentan como solo lectura;
- local/pending conserva edición antes de persistir;
- no existe falso PUT/PATCH de ProductPhoto.

## 5. Checks finales

Ejecuta desde `frontend`:

- `pnpm lint`;
- `pnpm test`;
- `pnpm exec tsc --noEmit --incremental false`;
- `pnpm build`.

Desde raíz:

- `git diff --check`.

No uses navegador ni realices E2E otra vez.

## 6. Commit

Solo si todo está correcto.

Stagea exclusivamente los archivos de código/tests/documentación funcional pertenecientes a 12E-C.

No stagear prompts.

Usa Conventional Commit:

`feat(products): integrate admin product workflow`

Si ya existe una razón técnica fuerte para otro mensaje equivalente y más preciso, puedes usarlo, pero no hagas múltiples commits innecesarios.

## 7. Push

Haz push de:

`codex/feat/us10-products-ui-integration`

al remoto `origin`.

No fuerces push.

## 8. Pull Request

Abre PR hacia `main`.

Título recomendado:

`feat(products): integrate admin product workflow`

El cuerpo debe ser conciso e incluir:

- integración Product CRUD real;
- atributos dinámicos;
- ProductPhoto + Cloudinary direct upload;
- BFF/CSRF/auth;
- manejo de fallo parcial;
- fix DELETE vacío;
- create/edit UX;
- ProductPhoto persistida solo lectura;
- tests/checks;
- smoke manual completado por el usuario;
- fuera de alcance: US11.

No afirmar que Codex realizó el smoke de navegador.

No hacer merge.

## 9. Salida final

Devuelve únicamente:

1. Resultado de revisión del diff completo.
2. Archivos incluidos en el commit.
3. Archivos excluidos/untracked relevantes.
4. Confirmación de ausencia de secretos/binarios/fixtures.
5. Total final de tests.
6. Resultado lint.
7. Resultado TypeScript.
8. Resultado build.
9. Resultado `git diff --check`.
10. Commit hash y mensaje.
11. Rama pusheada.
12. URL/número del PR.
13. Resumen breve del PR.
14. Confirmación de que no se usó navegador.
15. Confirmación de que no se hizo merge.
16. Estado final de `git status`.
17. Cualquier riesgo residual real.

No muestres secretos.
