# Prompt Codex Sprint 1 — Paso 12D.1 — Migración ProductPhoto a Neon Production

**Herramienta:** Codex  
**Config:** esfuerzo High · infraestructura/migración productiva · ejecución estrictamente controlada.

## Objetivo

Preparar y, tras autorización explícita del usuario, aplicar de forma segura en **Neon Production** la migración:

`20260926201822_AddProductPhotos`

Este paso debe verificar que la base productiva queda preparada para `ProductPhoto` sin tocar todavía Render, Cloudinary real, BFF, UI ni datos E2E.

No modificar código funcional.
No crear nuevas migraciones.
No configurar secretos de Cloudinary.
No desplegar aplicaciones.

## 0. Estado esperado

Ya están fusionados en `main`:
- Product Core;
- integridad Category/Product;
- ProductPhoto + Cloudinary backend del PR #16.

En Neon Production ya está aplicada:
- `20260926175237_AddProductCore`.

La migración nueva esperada es:
- `20260926201822_AddProductPhotos`.

Cloudinary ya fue creado y sus credenciales están guardadas por el usuario, pero **todavía no deben configurarse en Render en este paso**.

## 1. Precondiciones obligatorias

Antes de tocar Production:
1. Cambia a `main`.
2. `git fetch origin`.
3. `git pull --ff-only origin main`.
4. Confirma working tree limpio.
5. Lee `AGENTS.md`.
6. Lee `PROGRESS.md`.
7. Confirma que PR #16 está contenido en `main`.
8. Confirma que existen en el repo las migraciones:
   - `20260826224016_InitialIdentity`;
   - `20260826233338_AddRefreshTokens`;
   - `AddCategoriesAndAttributeDefinitions`;
   - `20260926175237_AddProductCore`;
   - `20260926201822_AddProductPhotos`.
9. Ejecuta build Release y suite backend si no existe evidencia reciente suficiente.

Si alguna condición falla, DETENTE.

## 2. Conexión productiva

Usa únicamente la conexión directa de Neon ya verificada para migraciones.

No abras/automatices dashboard de Neon.

No muestres connection string, password, tokens ni secretos.

Si la conexión segura ya no está disponible en el entorno local:
- DETENTE;
- indica únicamente qué variable/local secret debe configurar manualmente el usuario;
- no pidas que pegue secretos en el chat.

No modifiques secretos de Render, Vercel o Cloudinary.

## 3. Verificación previa de `__EFMigrationsHistory`

Consulta Neon Production antes de ejecutar.

Confirma:
1. existen exactamente las migraciones previas esperadas;
2. `20260926175237_AddProductCore` está aplicada;
3. `20260926201822_AddProductPhotos` está pendiente;
4. no hay migraciones inesperadas posteriores;
5. la tabla `Products` existe;
6. Product Core sigue íntegro.

Si ProductPhotos ya está aplicada:
- NO reaplicar;
- pasar directamente a verificación estructural.

Si falta Product Core o aparece una migración desconocida:
- DETENTE.

## 4. Generar e inspeccionar SQL

Genera el SQL desde:

`20260926175237_AddProductCore`

hasta:

`20260926201822_AddProductPhotos`

No ejecutes todavía.

Inspecciona que el SQL:
- crea la tabla real de ProductPhoto/ProductPhotos según naming actual;
- incluye PK UUID;
- incluye `ProductId`;
- incluye `SecureUrl`;
- incluye `PublicId`;
- incluye `PartLabel`;
- incluye `SortOrder`;
- incluye `IsDeleted`;
- incluye `DeletedAt`;
- crea FK hacia Products;
- FK no usa cascade físico destructivo;
- crea índice por ProductId;
- crea índice/orden adicional si la migración lo define;
- crea restricción/índice único de `PublicId`;
- no modifica datos Product;
- no elimina/renombra tablas existentes;
- no modifica Categories/AttributeDefinitions/Auth;
- no crea seed ProductPhoto.

Si detectas SQL destructivo o inesperado:
- DETENTE;
- no apliques la migración.

## 5. Confirmación obligatoria antes de ejecutar

Por tratarse de una migración productiva, **NO ejecutes todavía** después de la inspección.

Primero devuelve al usuario un resumen corto con:
- estado de `__EFMigrationsHistory`;
- confirmación de que Product Core está aplicado;
- confirmación de que `AddProductPhotos` está pendiente;
- resultado de inspección del SQL;
- confirmación de que no es destructivo;
- confirmación de que la conexión directa productiva está lista.

Y pregunta explícitamente si autoriza ejecutar:

`dotnet ef database update 20260926201822_AddProductPhotos`

contra Neon Production.

No continúes hasta recibir autorización explícita.

## 6. Aplicación tras autorización

Solo después de autorización explícita:

Ejecuta:

`dotnet ef database update 20260926201822_AddProductPhotos`

usando la conexión directa verificada.

No uses:
- target implícito;
- `Migrate()` en startup;
- `EnsureCreated`;
- downgrade;
- SQL manual alternativo;
- recreación de base.

Registra únicamente información no sensible:
- hora aproximada;
- target;
- exit code;
- resultado final.

Si falla:
1. no reintentes a ciegas;
2. consulta de nuevo `__EFMigrationsHistory`;
3. determina si quedó aplicada o no;
4. no hagas reparación manual;
5. DETENTE y reporta.

## 7. Verificación post-migración

Después del éxito, comprueba:

### Historial
- `20260926201822_AddProductPhotos` aparece exactamente una vez.

### Tabla ProductPhoto
Confirma:
- PK UUID;
- `ProductId` UUID;
- `SecureUrl`;
- `PublicId`;
- `PartLabel`;
- `SortOrder`;
- `IsDeleted`;
- `DeletedAt`.

### FK
Confirma:
- ProductPhoto → Product;
- no cascade físico destructivo.

### Índices y constraints
Confirma:
- índice ProductId;
- unique global de PublicId;
- índice de orden adicional si existe en la migración;
- definiciones reales, no solo nombres.

### Estado previo
Confirma:
- Products sigue intacta;
- Product Core sigue operativo;
- Categories/AttributeDefinitions/Auth siguen intactos;
- ningún dato previo fue eliminado;
- no se crearon ProductPhotos automáticamente.

## 8. Smoke test de backend

Todavía NO configures Cloudinary ni hagas deploy.

Solo verifica:
- `/health` productivo sigue respondiendo `200 healthy`.

No pruebes endpoints ProductPhoto todavía, porque Render todavía puede estar sirviendo una versión previa o sin secretos Cloudinary.

No hagas Manual Deploy.

## 9. Repositorio

Este paso es operacional.

NO modificar:
- backend;
- frontend;
- tests;
- migraciones;
- Dockerfile;
- CI;
- README;
- `AGENTS.md`;
- `PROGRESS.md`.

No crear rama.
No crear commit.
No crear PR.

El working tree debe terminar limpio.

## 10. Fuera de alcance

NO:
- configurar `Cloudinary__CloudName`;
- configurar `Cloudinary__ApiKey`;
- configurar `Cloudinary__ApiSecret`;
- tocar Render;
- desplegar backend;
- crear ProductPhoto;
- subir imágenes;
- probar firma;
- probar Admin API Cloudinary;
- implementar BFF;
- implementar UI;
- modificar frontend;
- probar US-11;
- hacer E2E Cloudinary real;
- ejecutar limpieza/purge.

## 11. Criterios de terminación

12D.1 termina si:
1. `main` está actualizado y limpio.
2. historial productivo fue inspeccionado.
3. Product Core está aplicado.
4. `AddProductPhotos` estaba pendiente o ya aplicada.
5. SQL fue generado e inspeccionado.
6. no había operaciones destructivas.
7. se pidió confirmación antes de ejecutar.
8. tras autorización, `AddProductPhotos` quedó aplicada exactamente una vez.
9. ProductPhoto table existe con columnas correctas.
10. unique PublicId existe.
11. índice ProductId existe.
12. FK no usa cascade físico destructivo.
13. Product Core permanece intacto.
14. `/health` sigue `200 healthy`.
15. no se configuró Cloudinary.
16. no se desplegó Render.
17. no se modificó el repo.

## Salida final tras la ejecución

Devuelve únicamente:
1. Estado inicial del historial.
2. Resultado de inspección SQL.
3. Confirmación de autorización recibida.
4. Comando/tipo de operación usado, sin credenciales.
5. Exit code y resultado.
6. Estado final de `__EFMigrationsHistory`.
7. Verificación de columnas ProductPhoto.
8. Verificación de FK.
9. Verificación de índices/unique PublicId.
10. Confirmación de que datos/tablas previas quedaron intactos.
11. Resultado de `/health`.
12. Confirmación de que no configuraste Cloudinary, no desplegaste Render y no modificaste código.
13. Cualquier anomalía que bloquee 12D.2.

Nunca muestres secretos.
