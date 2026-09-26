# Prompt Codex Sprint 1 — Paso 12B.1 — Migración Product Core a Neon Production y verificación estructural

**Herramienta:** Codex  
**Config:** esfuerzo High · infraestructura/migración productiva · ejecución estrictamente controlada.

## Objetivo

Aplicar de forma explícita y segura en **Neon Production** la migración:

`20260926175237_AddProductCore`

y verificar que el esquema productivo resultante coincide con Product Core.

Este paso es **operacional**. No debe modificar código funcional, no debe crear nuevas migraciones y no debe ejecutar todavía el E2E funcional con datos de prueba.

---

## 0. Estado esperado antes de comenzar

Ya están fusionados en `main`:

- PR #14 — Product Core;
- PR #15 — bloqueo de soft delete de Category con Products activos.

US-10 sigue EN PROGRESO.

La migración Product Core ya fue validada localmente:

- instalación desde cero;
- upgrade desde el esquema anterior;
- PostgreSQL real;
- CI verde.

Producción usa:

- Render para backend;
- Neon PostgreSQL;
- migraciones explícitas;
- NUNCA migraciones automáticas en startup.

---

## 1. Precondiciones obligatorias

Antes de tocar Production:

1. Cambia a `main`.
2. `git fetch origin`.
3. `git pull --ff-only origin main`.
4. Confirma working tree limpio.
5. Lee `AGENTS.md` y `PROGRESS.md`.
6. Confirma que existen en `main`:
   - `20260826224016_InitialIdentity`;
   - `20260826233338_AddRefreshTokens`;
   - `AddCategoriesAndAttributeDefinitions`;
   - `20260926175237_AddProductCore`.
7. Confirma que PR #15 también está contenido en `main`.
8. Ejecuta build Release y, como mínimo, la suite backend si no hay evidencia local reciente suficiente.

Si alguna condición falla, DETENTE.

---

## 2. Credencial de Neon

NO abras ni automatices el dashboard de Neon.

NO escribas secretos en:

- archivos;
- commits;
- prompts;
- logs persistentes;
- PROGRESS.md.

Usa únicamente una conexión productiva ya disponible de forma segura en el entorno local.

Debe ser la conexión **directa** de Neon apropiada para migraciones, no una URL inventada.

Si la conexión productiva no está disponible en una variable segura del entorno o mecanismo local equivalente:

- DETENTE;
- indica exactamente qué variable necesita el usuario configurar manualmente;
- no pidas que pegue la contraseña en la conversación;
- no continúes hasta que exista.

No modifiques secretos de Render, Vercel ni Neon.

---

## 3. Verificación previa de la base productiva

Antes de aplicar nada, consulta Neon Production y registra únicamente información no sensible.

Comprueba:

1. contenido de `__EFMigrationsHistory`;
2. última migración aplicada;
3. que `20260926175237_AddProductCore` todavía NO esté aplicada;
4. que no haya migraciones inesperadas posteriores;
5. que existan las tablas de Identity, RefreshTokens, Categories y AttributeDefinitions esperadas.

### Regla de seguridad

Continúa solo si la base está exactamente en un estado compatible con aplicar Product Core.

Si:

- Product Core ya está aplicada → NO reaplicar; pasar a verificación estructural;
- falta alguna migración anterior → DETENTE;
- aparece una migración desconocida/posterior → DETENTE;
- el historial no coincide con el repositorio → DETENTE.

---

## 4. Generar e inspeccionar SQL antes de ejecutar

Genera el SQL que EF Core aplicaría desde la migración inmediatamente anterior hasta:

`20260926175237_AddProductCore`

No ejecutes todavía.

Inspecciona que el SQL:

- crea Product/Products según naming real;
- agrega `CategoryId`;
- agrega `Name`;
- agrega `Slug`;
- agrega `Description`;
- agrega `Attributes` como `jsonb`;
- agrega `IsDeleted`;
- agrega `DeletedAt`;
- crea FK hacia Category con delete behavior restrictivo/no cascade;
- crea índice por `CategoryId`;
- crea índice único global por `Slug`;
- crea GIN sobre `Attributes`;
- no elimina ni renombra tablas previas;
- no borra datos;
- no introduce seed Product;
- no modifica Identity/Auth;
- no modifica AttributeDefinition salvo lo estrictamente derivado del modelo si fuese necesario.

Si detectas SQL destructivo o no esperado, DETENTE y reporta.

No guardes el script con secretos embebidos.

---

## 5. Aplicación controlada

Solo después de pasar los pasos anteriores:

Aplica explícitamente la base hasta:

`20260926175237_AddProductCore`

No uses:

- `database update` sin target si hay cualquier duda sobre migraciones pendientes;
- `Migrate()` en startup;
- SQL manual alternativo si EF puede aplicar la migración versionada;
- `EnsureCreated`;
- borrado/recreación de base.

El comando debe apuntar intencionalmente al target Product Core.

Registra:

- hora aproximada;
- migración objetivo;
- exit code;
- mensaje final no sensible.

Si falla:

- NO reintentes a ciegas;
- captura el error;
- consulta nuevamente `__EFMigrationsHistory`;
- determina si la migración quedó no aplicada, aplicada o parcialmente ejecutada;
- DETENTE antes de cualquier reparación manual.

---

## 6. Verificación estructural post-migración

Después del éxito, verifica en Neon Production:

### Historial

- `20260926175237_AddProductCore` aparece exactamente una vez en `__EFMigrationsHistory`.

### Product

Confirma el esquema real:

- PK UUID;
- `CategoryId` UUID;
- `Name`;
- `Slug`;
- `Description`;
- `Attributes` tipo PostgreSQL `jsonb`;
- `IsDeleted`;
- `DeletedAt`.

### Índices

Confirma:

- índice `CategoryId`;
- unique index global de `Slug`;
- índice GIN de `Attributes`.

No basta con comprobar que "hay índices"; identifica su definición/tipo real.

### FK

Confirma:

- Product → Category;
- delete behavior no es cascade físico.

### Estado previo

Confirma que:

- Categories sigue existiendo;
- AttributeDefinitions siguen existiendo;
- Identity/Auth sigue intacto;
- ninguna tabla previa fue eliminada;
- no existe seed Product accidental.

---

## 7. Smoke test de backend sin crear datos

Verifica el backend productivo existente:

`https://muebleria-api-7gde.onrender.com`

Comprueba:

- `/health` → estado saludable;
- el proceso arranca sin error de schema;
- no aparecen errores de migración automática.

No ejecutes todavía POST/PUT/DELETE de Product.

Si existe una forma segura de hacer GET administrativo sin introducir nuevas credenciales ni exponer tokens, puede comprobarse; de lo contrario, dejarlo para 12B.2.

---

## 8. No modificar repositorio

Este paso NO requiere cambios de código.

No modificar:

- backend;
- frontend;
- tests;
- migraciones;
- Dockerfile;
- CI;
- AGENTS.md;
- variables productivas;
- Render;
- Vercel.

No crear rama/commit/PR para una operación puramente productiva.

`PROGRESS.md` tampoco debe modificarse todavía; se actualizará después del E2E 12B.2 para documentar el bloque completo con evidencia.

El working tree debe terminar limpio.

---

## 9. Límites estrictos

NO:

- crear Product de prueba;
- editar Product;
- soft-delete Product;
- probar slug duplicado;
- probar Attributes inválidos;
- probar cambio de Category;
- probar bloqueo de AttributeDefinition;
- probar bloqueo Category/Product;
- tocar Cloudinary;
- crear ProductPhoto;
- implementar BFF;
- desplegar manualmente Render/Vercel;
- generar otra migración;
- ejecutar downgrade.

Eso pertenece al siguiente paso 12B.2.

---

## 10. Criterios de terminación

12B.1 termina únicamente si:

1. `main` está actualizado y limpio.
2. el historial productivo fue comprobado.
3. solo Product Core estaba pendiente o ya aplicada.
4. el SQL fue inspeccionado antes de ejecutar.
5. no se detectó SQL destructivo.
6. `20260926175237_AddProductCore` quedó aplicada exactamente una vez.
7. `Attributes` es `jsonb` real.
8. GIN existe.
9. unique global de Slug existe.
10. índice CategoryId existe.
11. FK Category no usa cascade físico.
12. tablas previas permanecen intactas.
13. `/health` del backend productivo sigue saludable.
14. no se creó ningún dato Product.
15. no se modificó el repositorio.
16. no se desplegó manualmente ninguna aplicación.

---

## Salida final de Codex

Devuelve únicamente:

1. Estado inicial de `__EFMigrationsHistory`.
2. Confirmación de la inspección del SQL y si era no destructivo.
3. Comando/tipo de operación usado para aplicar el target, ocultando toda credencial.
4. Resultado de la aplicación de `20260926175237_AddProductCore`.
5. Estado final del historial.
6. Verificación de columnas y tipo `jsonb`.
7. Verificación de unique Slug, índice CategoryId y GIN.
8. Verificación de FK/delete behavior.
9. Confirmación de que tablas/datos previos quedaron intactos.
10. Resultado de `/health`.
11. Confirmación de que no se crearon Products de prueba ni se modificó código/repositorio.
12. Cualquier anomalía que deba resolverse antes de 12B.2.

Nunca muestres connection strings, passwords, tokens ni secretos.
