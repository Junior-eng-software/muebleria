# Prompt Codex Sprint 1 — Paso 12A.1 — Cierre de integridad Category/Product

**Herramienta:** Codex  
**Config:** esfuerzo High · ajuste de reglas de negocio e integridad antes de fusionar PR #14.

## Objetivo

Corregir una única brecha de integridad detectada después de implementar Product Core y dejar documentada la decisión sobre concurrencia.

Trabaja sobre la rama existente:

`feat/us10-product-core`

y actualiza el PR #14 existente.

NO crees una nueva rama ni un nuevo PR.

NO hagas merge.

---

## 0. Contexto confirmado

Product Core ya existe con:

- `Product` aggregate root;
- `CategoryId`;
- `Attributes` JSONB;
- validación contra `AttributeDefinition`;
- soft delete;
- slug global;
- GIN;
- restricciones sobre retirar AttributeDefinition/cambiar DataType cuando existen Products activos;
- 53 pruebas backend verdes;
- migración `20260926175237_AddProductCore`;
- CI del PR #14 verde.

El análisis posterior detectó dos temas:

1. qué ocurre si se intenta soft-delete de una Category que todavía tiene Products activos;
2. carrera teórica entre cambios del esquema de atributos y escrituras simultáneas de Product.

Este paso debe resolver el punto 1 y documentar, sin sobre-diseñar, el punto 2.

---

## 1. Precondiciones

Antes de modificar:

1. Lee `AGENTS.md`.
2. Lee `PROGRESS.md`.
3. Revisa el diff completo del PR #14.
4. Inspecciona:
   - Category service/caso de uso de soft delete;
   - `IProductRepository`;
   - `ProductRepository`;
   - query filters;
   - tests Category/Product actuales.
5. Confirma que estás en `feat/us10-product-core`.
6. Confirma que no hay cambios locales ajenos.

Si el comportamiento ya bloquea correctamente el borrado de Category con Products activos, no dupliques lógica: demuestra la cobertura existente y limita el cambio a tests/documentación si hace falta.

---

## 2. Regla nueva: Category con Products activos

Una `Category` NO puede ser soft-deleted mientras existan `Product` activos asociados a ella.

Motivo:

- Category y Product tienen soft delete independiente;
- ocultar Category dejando Products activos produciría datos semánticamente inconsistentes;
- no se desea cascade soft delete implícito;
- el administrador debe retirar/reasignar/eliminar lógicamente los Products antes de retirar la Category.

### Comportamiento esperado

Al intentar DELETE de una Category con al menos un Product activo:

- no mutar la Category;
- no mutar Products;
- devolver conflicto de negocio consistente;
- HTTP esperado: `409 Conflict`;
- mensaje/código de error útil y coherente con el estilo actual.

Products soft-deleted NO deben bloquear el soft delete de Category.

No implementes cascade soft delete.

No implementes restore.

No cambies la FK ni la migración salvo que exista una razón técnica real demostrada.

---

## 3. Repositorio

Reutiliza `IProductRepository`.

Añade solo la consulta mínima necesaria si no existe ya, por ejemplo conceptualmente:

- existencia de Products activos por `CategoryId`.

La consulta debe:

- respetar que Product soft-deleted no cuenta como activo;
- ser eficiente;
- no cargar colecciones completas si basta `Any`.

No crees GenericRepository.

No hagas que Domain dependa de Infrastructure.

---

## 4. Application

La regla debe vivir en Application antes de mutar `Category`.

Flujo:

1. cargar Category activa según el comportamiento existente;
2. consultar si tiene Products activos;
3. si existen, devolver conflicto;
4. solo si no existen, ejecutar soft delete actual.

No pongas la regla en Controller.

No uses trigger SQL.

No introduzcas cascade de EF.

---

## 5. API

Conserva el endpoint actual de Category.

Agrega/corrige el mapeo para que el conflicto resulte en:

`409 Conflict`

siguiendo el formato de error que ya utiliza US-09/US-10.

No cambies contratos no relacionados.

---

## 6. Pruebas obligatorias

Añade pruebas que demuestren:

### Application

- Category con Product activo → delete bloqueado;
- Category no queda marcada como eliminada;
- Product activo no cambia;
- Category con solo Products soft-deleted → delete permitido;
- Category sin Products → comportamiento previo permitido.

### API

- DELETE Category con Product activo → 409;
- DELETE Category sin Products activos → status previo correcto, normalmente 204.

### Repository/Infrastructure

Si la consulta se agrega o modifica:

- Product activo por Category cuenta;
- Product soft-deleted por Category no cuenta.

No hace falta crear nuevas pruebas PostgreSQL pesadas si la query ya queda cubierta por el patrón de tests existente, pero si depende de query filter/EF real, usa PostgreSQL y no SQLite.

---

## 7. Concurrencia: decisión explícita, sin sobre-diseño

NO introduzcas en este paso:

- `RowVersion`;
- `xmin`;
- locks pesimistas;
- `SELECT FOR UPDATE`;
- isolation level SERIALIZABLE;
- distributed locks;
- nueva abstracción de transacciones;
- retries globales.

Razón actual:

- MVP con un único administrador;
- no existe evidencia de contención real;
- añadir coordinación transaccional cruzada ahora elevaría mucho la complejidad.

Mantén las validaciones actuales contra estado fresco de base de datos dentro de cada request.

Documenta brevemente en `PROGRESS.md` como riesgo técnico conocido:

- existe una ventana de carrera muy estrecha si dos escrituras administrativas concurrentes modifican al mismo tiempo el esquema de `AttributeDefinition` y un Product;
- se acepta temporalmente por el modelo de un solo administrador;
- si aparecen múltiples administradores o evidencia real de concurrencia, reevaluar concurrencia optimista/transacciones serializables.

No marques esto como defecto bloqueante de US-10.

---

## 8. Migración

No generes una migración nueva si el cambio es exclusivamente Application/repository/query/API.

La migración `AddProductCore` debe permanecer intacta salvo que Codex detecte un error real de schema.

Si crees necesaria una migración, detente y explica primero por qué; no la generes automáticamente.

No aplicar nada a Neon Production.

---

## 9. PROGRESS.md

Actualiza mínimamente:

- 12A sigue completado localmente;
- regla Category/Product agregada: Category con Products activos no puede soft-delete;
- conflicto esperado 409;
- Products soft-deleted no bloquean;
- decisión de concurrencia documentada como riesgo aceptado del MVP;
- US-10 sigue EN PROGRESO;
- ProductPhoto/Cloudinary/BFF/UI/E2E siguen pendientes.

No alteres Capacity Planning ni roadmap.

---

## 10. Validación final

Ejecuta:

- `dotnet build --configuration Release`;
- suite backend completa;
- `dotnet format` o chequeo equivalente del repo;
- `git diff --check`.

Confirma además:

- no frontend modificado;
- no nueva migración salvo justificación previa;
- no Cloudinary/ProductPhoto;
- no cambios en Neon/Render/Vercel;
- no mecanismos nuevos de concurrencia;
- PR #14 actualizado, no fusionado.

---

## 11. Git

Añade el cambio sobre la misma rama y PR.

Commit sugerido:

`fix(categories): block delete with active products`

Push a:

`feat/us10-product-core`

Actualiza PR #14.

No hagas merge.

---

## Salida final de Codex

Devuelve únicamente:

1. Si el defecto existía realmente y cómo estaba ocurriendo.
2. Regla final implementada para soft delete de Category.
3. Consulta/repositorio usado.
4. Status/error API resultante.
5. Pruebas añadidas y resultado exacto de build/tests/format/diff-check.
6. Confirmación de que Products soft-deleted no bloquean.
7. Confirmación de que no hubo cascade soft delete.
8. Decisión documentada sobre concurrencia y por qué no se sobre-diseñó ahora.
9. Archivos modificados.
10. Commit agregado y estado actualizado del PR #14.
11. Confirmación de que no hubo frontend, Cloudinary, ProductPhoto, migración productiva ni deploy.

No pegues archivos completos ni diffs extensos.
