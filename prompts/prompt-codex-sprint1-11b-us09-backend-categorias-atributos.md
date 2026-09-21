# Prompt Codex Sprint 1 — Paso 11B — US-09 backend: categorías y atributos

Config: modelo flagship recomendado · esfuerzo High · categoría dominio/aplicación/persistencia/API/migraciones.

## Objetivo

Implementa la primera mitad de US-09 en el backend: agregado `Category` con sus `AttributeDefinition`, persistencia EF Core/PostgreSQL, migración explícita, capa de aplicación, endpoints administrativos protegidos y pruebas.

Este paso NO implementa todavía la interfaz administrativa de Next.js. La UI/BFF de gestión se realizará en el paso siguiente, después de validar este contrato backend.

US-09 es:

> Como administrador, quiero crear/editar/eliminar lógicamente categorías y sus atributos filtrables.

Criterio resumido de aceptación de la arquitectura v3:

> CRUD completo con soft delete.

Dependencia: US-08 ya completada. TD-01 CSRF signed double-submit ya debe estar integrado y validado en producción antes de comenzar.

## 0. Precondiciones

Antes de modificar código:

1. Lee `AGENTS.md` y `PROGRESS.md`.
2. Verifica que `main` esté actualizado con `origin/main`.
3. Confirma que:
   - Sprint 0 está cerrado;
   - PR de TD-01 CSRF está integrado;
   - `PROGRESS.md` registra TD-01 como cerrado/validado;
   - no hay trabajo de otra feature sin integrar que afecte este alcance.
4. Si TD-01 no está integrado o `main` está desactualizado, reporta y detente.

Si todo está correcto:

- crea rama `feat/us09-backend-categories-attributes`;
- no hagas merge a `main`.

No uses navegador ni automatización sobre GitHub, Vercel, Render o Neon.

## 1. Fuente de verdad arquitectónica

Respeta estas decisiones ya fijadas:

- Backend: ASP.NET Core 8 + Clean Architecture.
- Domain no depende de otras capas.
- Application depende solo de Domain.
- Infrastructure y Api dependen de Application.
- No aplicar CQRS.
- `DbContext` actúa como Unit of Work; no crear wrapper adicional.
- Repository solo para agregados complejos, incluyendo `Category`.
- Validación backend con FluentValidation.
- PostgreSQL + EF Core/Npgsql.
- Migraciones EF explícitas; nunca migrar automáticamente al arrancar.
- Autorización administrativa por rol `Admin`.
- `Category` es aggregate root.
- `AttributeDefinition` es value object perteneciente a `Category`.
- Relación conceptual: `Category` 1 → N `AttributeDefinition`.
- Cada definición indica nombre, tipo de dato y si es filtrable.
- Convención de código: PascalCase.
- URLs/slugs: kebab-case.
- `Category.Slug` tiene índice único.
- `Category` usa soft delete mediante `IsDeleted` + `DeletedAt`.
- El soft delete se aplica mediante filtro global EF Core para excluir categorías eliminadas.
- `AttributeDefinition` NO se convierte en aggregate root ni repository independiente.
- `AttributeDefinition` NO recibe soft delete propio salvo que exista una decisión previa explícita en el repositorio; como value object, se agrega/actualiza/retira a través de `Category`.
- En el futuro `Product.Attributes` será JSONB y se validará contra las definiciones de la categoría.
- Regla futura ya fijada: una definición no podrá retirarse si existen productos activos que la usan. Como `Product` aún no existe en este paso, deja preparada la capa de aplicación para incorporar esa verificación sin inventar productos ni una tabla temporal.

No implementes Product, ProductPhoto, GalleryItem, Cloudinary ni catálogo público en este paso.

## 2. Inspección antes de diseñar

Antes de crear clases nuevas, inspecciona:

- solución/proyectos backend actuales;
- `MuebleriaDbContext`;
- convenciones EF existentes;
- configuraciones de Identity;
- patrón actual de DI;
- controladores/endpoints actuales;
- validadores FluentValidation existentes;
- pruebas Domain/Application/Api;
- migraciones existentes;
- `Program.cs`;
- configuración de autorización;
- convención actual de IDs (`Guid`, `string`, etc.);
- manejo de errores/status codes ya existente;
- naming convention real de PostgreSQL.

No cambies retrospectivamente las tablas Identity ni renombres tablas existentes para imponer snake_case si eso no está ya configurado.

Reutiliza los patrones reales del repositorio cuando sean compatibles con la arquitectura.

## 3. Modelo de dominio

### Category

Implementa `Category` como aggregate root.

Debe cubrir como mínimo:

- identificador siguiendo la convención existente del dominio;
- `Name`;
- `Slug`;
- colección encapsulada de `AttributeDefinition`;
- `IsDeleted`;
- `DeletedAt`.

No uses setters públicos indiscriminados si el proyecto ya usa encapsulación de dominio.

Reglas mínimas:

- nombre obligatorio;
- nombre normalizado para evitar valores vacíos/solo espacios;
- slug obligatorio, normalizado en kebab-case y estable según la estrategia elegida;
- una categoría eliminada no debe aceptar mutaciones normales;
- soft delete idempotente o protegido de forma explícita;
- `DeletedAt` se establece al aplicar soft delete;
- no hay borrado físico desde los casos de uso de US-09.

### AttributeDefinition

Mantén `AttributeDefinition` como value object de `Category`.

La arquitectura solo fija explícitamente:

- nombre;
- tipo de dato;
- si es filtrable.

Para poder usar estas definiciones como claves estables del futuro `Product.Attributes` JSONB y permitir cambiar el texto visible sin romper datos, usa una clave técnica/semántica estable dentro del value object:

- `Key`: kebab-case, única dentro de la categoría e inmutable una vez creada;
- `Name`: etiqueta visible editable;
- `DataType`;
- `IsFilterable`.

Esta `Key` no convierte el value object en entidad independiente ni justifica repository propio.

Tipos de datos iniciales:

- `Text`
- `Number`
- `Boolean`

Si el repositorio ya contiene una enumeración/contrato previo más específico, reutilízalo. No agregues `Select`, listas de opciones, rangos, unidades u otros tipos no definidos todavía.

Reglas:

- `Key` obligatoria, kebab-case;
- `Name` obligatorio;
- `DataType` válido;
- no permitir dos definiciones con la misma `Key` dentro de una categoría;
- agregar/editar/retirar definiciones únicamente mediante métodos del aggregate `Category`;
- editar una definición no puede cambiar su `Key`;
- retirar una definición remueve el value object del aggregate; NO se crea `IsDeleted` para `AttributeDefinition`.

Documenta brevemente en código o pruebas la razón de la `Key`: identidad lógica estable para el esquema dinámico futuro, sin convertir el value object en entidad.

## 4. Persistencia EF Core

Mapea `Category` y la colección de `AttributeDefinition` respetando su semántica de aggregate/value object.

Preferencia:

- `Category` como tabla propia;
- `AttributeDefinition` como owned collection/owned type persistido en tabla dependiente si EF Core lo permite limpiamente con la versión actual;
- no crear `DbSet<AttributeDefinition>` público si no es necesario;
- no crear repository independiente.

Si EF Core requiere una clave interna para materializar la colección owned, puede utilizarse una clave técnica de persistencia/shadow key sin convertirla en identidad de dominio.

Requisitos:

- FK dependiente a Category;
- unicidad de `Category.Slug`;
- unicidad de `AttributeDefinition.Key` por categoría;
- query filter global sobre `Category.IsDeleted`;
- comportamiento de cascada coherente con aggregate;
- ningún trigger SQL;
- ninguna migración automática en startup.

No implementes todavía tablas Product.

## 5. Repository y Application Service

Implementa `ICategoryRepository` en Application y su implementación EF Core en Infrastructure siguiendo la arquitectura existente.

No introduzcas generic repository si no existe.

Implementa un Service Layer/casos de uso simples para:

- listar categorías activas;
- obtener una categoría activa por id;
- crear categoría;
- editar datos de categoría;
- soft-delete categoría;
- agregar AttributeDefinition;
- editar AttributeDefinition por su `Key` estable;
- retirar AttributeDefinition por su `Key`.

Las operaciones deben pasar por el aggregate root.

No permitas acceso accidental a categorías soft-deleted desde los casos normales.

No implementes aún papelera/restauración.

Prepara el punto de extensión de la regla futura "no retirar atributo usado por productos activos" mediante una abstracción o comentario técnico mínimo únicamente si es necesario para evitar acoplamiento futuro. No inventes `Product` ni una dependencia falsa hoy.

## 6. DTOs y FluentValidation

Define DTOs/request models explícitos para la API.

Usa FluentValidation para reglas de entrada y espeja las invariantes importantes del dominio sin confiar solo en el cliente.

Valida, como mínimo:

- Name no vacío;
- Slug válido si el cliente lo envía;
- Key de atributo válida;
- DataType perteneciente al conjunto permitido;
- Name de atributo no vacío.

Evita duplicar lógica de normalización de slug/key en múltiples capas. Define una única estrategia reusable dentro de la capa apropiada.

No aceptes `IsDeleted`/`DeletedAt` directamente desde payloads del cliente.

## 7. Contrato API administrativo

Implementa endpoints bajo el espacio administrativo versionado existente. Si no existe uno, usa coherentemente:

`/api/v1/admin/categories`

Contrato mínimo:

- `GET /api/v1/admin/categories`
- `GET /api/v1/admin/categories/{id}`
- `POST /api/v1/admin/categories`
- `PUT /api/v1/admin/categories/{id}`
- `DELETE /api/v1/admin/categories/{id}` → soft delete
- `POST /api/v1/admin/categories/{id}/attributes`
- `PUT /api/v1/admin/categories/{id}/attributes/{key}`
- `DELETE /api/v1/admin/categories/{id}/attributes/{key}`

Todos estos endpoints son solo `Admin`.

No crees endpoints públicos de catálogo todavía.

Status codes esperados, ajustados a las convenciones reales del proyecto:

- create correcto: 201;
- lecturas/updates correctos: 200 o 204 según convención existente;
- delete correcto: 204;
- recurso inexistente: 404;
- conflicto de slug/key duplicado: 409 cuando corresponda;
- validación inválida: 400;
- anónimo: 401;
- usuario autenticado sin rol requerido: 403.

No devuelvas entidades EF directamente.

No expongas `DeletedAt` salvo que el DTO administrativo lo necesite justificadamente.

## 8. Seguridad y CSRF

El backend mantiene autorización real por rol `Admin`.

No implementes CSRF adicional dentro del backend si TD-01 ya determinó que Browser → BFF es la frontera CSRF.

En este paso no se implementan aún los Route Handlers Next.js para estos endpoints; por tanto, las pruebas backend validan autorización, no el flujo browser CSRF.

El paso frontend siguiente deberá crear `/api/admin/...` same-origin y quedará automáticamente cubierto por el middleware deny-by-default de TD-01.

No abras CORS ni cambies cookies/JWT.

## 9. Migración EF Core

Crea una migración explícita con nombre claro, preferentemente:

`AddCategoriesAndAttributeDefinitions`

Debe contener únicamente lo requerido por este modelo.

Antes de finalizar:

1. inspecciona la migración generada;
2. confirma que no altera ni elimina tablas Identity existentes;
3. confirma índices/constraints esperados;
4. confirma que no contiene cambios accidentales;
5. valida que puede aplicarse a una base PostgreSQL local/efímera desde cero junto con migraciones anteriores.

Puedes aplicar la migración únicamente contra la base local de desarrollo o una base efímera de pruebas/CI.

PROHIBIDO:

- aplicar la migración a Neon producción;
- cambiar connection strings de producción;
- usar Render/Vercel/Neon UI;
- introducir `Database.Migrate()` al startup.

La aplicación a producción se realizará después del merge mediante el procedimiento explícito ya establecido.

## 10. Pruebas obligatorias

### Domain

Prueba como mínimo:

- creación de Category válida;
- rechazo de Name inválido;
- slug/key normalizados según decisión implementada;
- add AttributeDefinition;
- rechazo de Key duplicada;
- update de atributo conserva Key;
- remove de atributo;
- soft delete establece estado/fecha;
- categoría eliminada no admite mutaciones normales.

### Application

Prueba:

- create/update/delete de categoría;
- add/update/remove de atributos;
- not found;
- conflicto de slug;
- conflicto de key;
- repository utilizado a través del aggregate;
- query normal no devuelve soft-deleted.

### Infrastructure/API

Prueba como mínimo:

- migración/modelo EF puede inicializar PostgreSQL de prueba;
- índice único de Category.Slug;
- unicidad de key por Category;
- filtro global excluye soft-deleted;
- Admin puede ejecutar endpoints;
- anónimo obtiene 401;
- no-Admin obtiene 403 si la infraestructura de tests permite crear ese escenario;
- payload inválido 400;
- duplicado 409;
- delete es lógico y no físico;
- GET posterior al soft delete devuelve 404 en contrato normal.

No uses Neon/Render reales en pruebas.

No agregues mocks innecesarios cuando una prueba de dominio pura sea suficiente.

## 11. Validaciones antes de finalizar

Ejecuta y reporta resultados exactos:

Backend:

- `dotnet restore`
- `dotnet build --configuration Release`
- `dotnet test`

Migraciones:

- listado de migraciones;
- validación de aplicación contra PostgreSQL local/efímero;
- si existe script/procedimiento CI actual para migraciones, úsalo.

Frontend:

Este paso no modifica funcionalidad frontend. Si tocaste accidentalmente frontend, revisa el alcance. Solo ejecuta frontend lint/test/build si un archivo frontend fue modificado por una necesidad justificada; en principio no debe ocurrir.

Revisa:

- `git diff`;
- archivos nuevos;
- migración;
- ausencia de secretos;
- ausencia de connection strings reales;
- que no haya modificaciones preexistentes ajenas incluidas en el commit.

## 12. Documentación

Actualiza `PROGRESS.md` de forma concisa:

- US-09 iniciada;
- Paso 11B backend completado;
- modelo Category + AttributeDefinition;
- soft delete de Category;
- `AttributeDefinition` como value object sin soft delete propio;
- migración creada y validada local/CI;
- endpoints administrativos implementados;
- pruebas ejecutadas;
- producción aún NO migrada;
- siguiente paso: frontend/BFF administrativo de US-09.

No declares US-09 completa hasta que el frontend administrativo y validación E2E estén terminados.

## 13. Git

Si todas las validaciones pasan:

- commit sugerido: `feat(categories): add category and attribute backend`
- crea PR hacia `main`;
- no hagas merge.

No hagas deploy.

## 14. Criterios de terminación del paso 11B

Este paso termina solo si:

1. Category existe como aggregate root.
2. AttributeDefinition permanece value object.
3. Category tiene soft delete + query filter global.
4. Slug de Category es único.
5. AttributeDefinition tiene Key estable única por Category.
6. CRUD backend de Category está implementado.
7. Gestión backend de atributos está implementada a través de Category.
8. Endpoints requieren rol Admin.
9. FluentValidation está aplicado.
10. Migración explícita está creada e inspeccionada.
11. Migración se valida contra PostgreSQL local/efímero, nunca producción.
12. Tests Domain/Application/API pasan.
13. No hay Product ni UI admin implementados.
14. No hay secretos.
15. PROGRESS.md deja US-09 como iniciada, no completada.
16. PR queda abierto sin merge.

## Salida final de Codex

Devuelve únicamente:

1. Resumen técnico del modelo y decisiones.
2. Archivos creados/modificados.
3. Endpoints implementados y status codes.
4. Nombre de la migración y validación realizada.
5. Resultado exacto de build/tests.
6. Confirmación de que no se tocó producción, Neon, Render ni Vercel.
7. Confirmación de que no hay secretos ni cambios fuera de alcance.
8. Rama, commit y PR creados.
9. Riesgos o decisiones que deban revisarse antes del frontend US-09.

No pegues diffs completos ni archivos enteros.
