# Prompt Codex Sprint 1 — Paso 12A — US-10 Product Core backend

**Herramienta:** Codex  
**Config:** modelo flagship recomendado · esfuerzo High · arquitectura/backend/dominio/migración/reglas de negocio.

## Objetivo

Implementar el núcleo backend de US-10 para productos, **sin fotos ni Cloudinary todavía**.

Este paso debe dejar funcionando:

- agregado `Product`;
- persistencia PostgreSQL con `Attributes` JSONB;
- validación dinámica de atributos contra `AttributeDefinition` de la categoría;
- CRUD administrativo;
- soft delete;
- restricciones cruzadas Category/Product necesarias ahora que existen productos reales;
- migración EF Core;
- pruebas de Domain/Application/API/Infrastructure relevantes.

No implementar frontend, BFF, Cloudinary, `ProductPhoto`, catálogo público ni US-11.

US-10 continúa en progreso después de este paso.

---

## 0. Precondiciones

Antes de modificar archivos:

1. Lee `AGENTS.md`.
2. Lee `PROGRESS.md`.
3. Verifica que `main` esté actualizado con `origin/main`.
4. Confirma que:
   - US-09 figura completada;
   - PR #13 documental está integrado si ya corresponde;
   - TD-01 CSRF y el fix de binding a `muebleria_access` están en `main`;
   - las migraciones actuales de Identity, RefreshTokens y Categories/AttributeDefinitions están presentes;
   - no existen cambios locales ajenos.
5. Inspecciona la implementación real de `Category`, `AttributeDefinition`, sus casos de uso/repositorios y tests antes de diseñar `Product`.

Si el código actual contradice alguna decisión de este prompt, detente y reporta la discrepancia antes de inventar una variante.

Crea una rama:

`feat/us10-product-core`

No hagas merge.

No navegues ni modifiques Vercel, Render, Neon ni GitHub UI.

No apliques migraciones a producción en este paso.

---

## 1. Fuente de verdad arquitectónica

Respeta estas decisiones ya fijadas por el proyecto:

- Clean Architecture: Domain → nada; Application → Domain; Infrastructure/Api → Application.
- `Product` es aggregate root.
- `Category` es aggregate root.
- `AttributeDefinition` pertenece a `Category`.
- `Product.Attributes` se persiste como PostgreSQL `jsonb`.
- debe existir índice GIN sobre `Product.Attributes`.
- `Product.Slug` tiene unicidad global.
- `Product.CategoryId` debe estar indexado.
- soft delete usa `IsDeleted` + `DeletedAt` y query filter global.
- Repository aplica específicamente a `Product` y `Category`.
- Service Layer/casos de uso; NO introducir CQRS/MediatR.
- Factory se usa para resolver el validador de cada tipo de atributo.
- Strategy sigue reservado al chatbot; NO crear una Strategy para Product attributes.
- EF Core `DbContext` sigue actuando como Unit of Work; NO crear wrapper UnitOfWork.
- migraciones explícitas; nunca `Migrate()` automático en startup.

---

## 2. Alcance exacto de Product Core

Modela `Product` con el contrato mínimo fijado:

- `Id` UUID/Guid;
- `CategoryId` UUID/Guid;
- `Name`;
- `Slug`;
- `Description`;
- `Attributes`;
- `IsDeleted`;
- `DeletedAt`.

No agregues todavía:

- fotos;
- portada;
- precio;
- stock;
- SKU;
- disponibilidad;
- dimensiones fijas;
- material fijo;
- SEO fields;
- WhatsApp fields;
- GalleryItems;
- auditoría avanzada;
- restore/papelera.

Los datos variables por tipo de mueble deben vivir en `Attributes`, no multiplicarse como columnas estáticas.

### Description

Trátala según el contrato más simple coherente con el código y arquitectura actuales.

Si no existe una regla previa más estricta:

- permitir texto plano;
- no aceptar HTML enriquecido;
- validar longitud solo si el proyecto ya tiene una convención explícita o una regla documentada;
- no inventar límites arbitrarios.

---

## 3. Slug

`Product.Slug` debe ser único **globalmente**, no por categoría.

La URL pública futura tendrá un único namespace de productos.

La unicidad debe permanecer aplicable incluso si un producto está soft-deleted: un slug usado queda reservado.

No crees un índice parcial que excluya `IsDeleted`.

Si la implementación real de `Category.Slug` demuestra una política diferente, reporta la diferencia; no cambies Category como parte de este ticket.

Duplicado de slug debe producir conflicto de negocio consistente, preferentemente `409 Conflict` según el patrón de US-09.

---

## 4. Contrato de `Attributes`

`Attributes` representa un objeto JSON plano.

Conceptualmente:

`Key -> string | number | boolean`

Reglas obligatorias:

- solo propiedades de primer nivel;
- no arrays;
- no objetos anidados;
- no `null`;
- no keys desconocidas;
- la Key debe coincidir con un `AttributeDefinition.Key` de la categoría;
- `Text` acepta JSON string;
- `Number` acepta JSON number;
- `Boolean` acepta JSON boolean;
- únicamente existen los DataTypes reales actuales:
  - `Text`
  - `Number`
  - `Boolean`.

NO introduzcas:

- Enum;
- Date;
- Select;
- multiselect;
- unidades;
- rangos;
- arrays;
- objetos anidados;
- `IsRequired`.

Actualmente `AttributeDefinition` no tiene noción de required.

Por tanto:

- una Key definida puede omitirse;
- si está presente, debe cumplir su tipo.

No normalices silenciosamente tipos:

- `"123"` NO es Number;
- `"true"` NO es Boolean;
- `1` NO es Boolean.

No normalices silenciosamente keys desconocidas.

---

## 5. Representación de JSON en capas

Elige la representación técnica mínima y robusta después de inspeccionar el stack actual de EF Core/Npgsql.

Restricciones:

- PostgreSQL debe recibir una columna real `jsonb`;
- no uses `text` fingiendo JSONB;
- no expongas tipos específicos de Npgsql/EF dentro de Domain;
- no permitas que la representación elegida abra la puerta a objetos/arrays arbitrarios;
- conserva valores primitivos con su tipo JSON real;
- API DTOs deben serializar/deserializar de forma predecible.

Si usas tipos BCL de `System.Text.Json`, mantén cualquier preocupación de proveedor/persistencia fuera de Domain y justifica la elección en la salida final.

No sobre-diseñes un modelo EAV.

---

## 6. Validación en dos niveles

### 6.1 FluentValidation — forma barata

Mantén FluentValidation para validar forma del comando/DTO antes de consultas semánticas, según el patrón del proyecto.

Como mínimo, valida solo reglas reales existentes o claramente necesarias:

- Ids con forma válida;
- `Name` requerido si ese es el contrato actual;
- `Slug` requerido/formato conforme al patrón ya usado en Category;
- `Attributes` con forma JSON aceptable.

No inventes restricciones no documentadas.

### 6.2 Validación semántica — Application

Después de superar la validación estructural, el caso de uso debe validar `Attributes` contra la categoría real.

Crea una responsabilidad clara en Application para:

1. cargar la Category activa;
2. obtener sus `AttributeDefinition`;
3. verificar keys;
4. verificar DataType;
5. devolver errores deterministas y testeables.

La validación semántica NO debe vivir:

- en Controller;
- en EF configuration;
- en PostgreSQL trigger;
- en frontend;
- en Domain dependiendo de repositorios.

---

## 7. Factory de validadores de atributos

Respeta el patrón fijado en la arquitectura: **Factory**, no Strategy.

Debe existir una forma única de resolver el validador adecuado según `AttributeDataType`.

Ejemplos conceptuales:

- Text → valida string;
- Number → valida number;
- Boolean → valida boolean.

Evita repetir `switch`/`if` de DataType en múltiples casos de uso.

No conviertas esto en una jerarquía excesiva si una Factory pequeña y testeable resuelve el problema.

La Factory debe fallar de forma explícita ante un tipo no soportado; no aceptar silenciosamente valores desconocidos.

---

## 8. Cambio de categoría de un Product

Se permite actualizar `CategoryId`.

Pero la operación solo es válida si el **conjunto completo de `Attributes` que quedará persistido** es válido contra la nueva Category.

Reglas:

- nueva Category debe existir y estar activa;
- no conservar silenciosamente atributos de la categoría anterior que no existan en la nueva;
- no convertir tipos automáticamente;
- no borrar silenciosamente keys incompatibles para "hacer pasar" la validación;
- si el request final es incompatible, rechazar la actualización con error de validación útil.

El backend sigue siendo la autoridad.

La futura UI será responsable de reconstruir visualmente los campos cuando cambie Category, pero eso queda fuera de este paso.

---

## 9. Restricciones Category/AttributeDefinition activadas por Product

Ahora que existirán productos reales, revisa la implementación de US-09 y completa únicamente las reglas que dependían de Product.

### 9.1 Eliminar/retirar AttributeDefinition

Si existen productos activos de esa Category cuyo JSONB contiene esa `Key`, debe bloquearse el retiro del atributo.

Resultado esperado:

- no mutar Category;
- devolver conflicto de negocio coherente, preferentemente `409`.

Si no hay productos activos que usen la Key, conservar el comportamiento actual de retiro.

### 9.2 Cambiar DataType

Si existen productos activos que usan esa `Key`, bloquear el cambio de `DataType`.

Motivo: cambiar por ejemplo Text → Number invalidaría datos ya persistidos.

Permitir cambios que no rompan los Product attributes, como:

- `Name`;
- `IsFilterable`.

`Key` sigue siendo inmutable por la regla ya existente.

No implementes migración automática de JSON de productos.

### 9.3 Editar Category

No bloquees cambios inocuos de Category como Name/Slug solo por existir Products.

No inventes restricciones adicionales.

### Consulta cruzada

La regla debe vivir en Application usando el puerto/repositorio apropiado.

No hagas que `Category` dependa directamente de Infrastructure o de EF Core.

---

## 10. IProductRepository

La arquitectura sí contempla Repository para Product.

Define solo operaciones que los casos de uso actuales necesitan.

Debe soportar, según sea necesario:

- obtener Product activo por Id;
- comprobar slug global duplicado, incluyendo soft-deleted si la unicidad queda reservada;
- agregar;
- persistir cambios mediante DbContext;
- consultar si existen Products activos que usan una `AttributeDefinition.Key`;
- listado administrativo mínimo requerido por CRUD.

No crees un GenericRepository.

No agregues Specification todavía salvo que sea estrictamente requerida por una consulta ya incluida en este paso.

Specification/Builder se reservan principalmente al filtrado dinámico combinable futuro.

---

## 11. CRUD administrativo API

Implementa endpoints versionados y protegidos por rol `Admin`, siguiendo las convenciones reales del proyecto.

Base esperada:

`/api/v1/admin/products`

Operaciones mínimas:

- `GET /api/v1/admin/products`
- `GET /api/v1/admin/products/{id}`
- `POST /api/v1/admin/products`
- `PUT /api/v1/admin/products/{id}`
- `DELETE /api/v1/admin/products/{id}`

Ajusta detalles al estilo real de los controladores existentes.

### Estados

Mantén semántica consistente:

- GET/list/detail → `200`;
- create → `201`;
- update → `200` o patrón existente;
- soft delete → `204`;
- validación → `400`;
- no autenticado → `401`;
- no autorizado → `403`;
- Product/Category inexistente → `404`;
- slug/conflicto de reglas cruzadas → `409`.

No filtres reglas HTTP dentro de Domain.

---

## 12. Listado administrativo y frontera con US-11

US-10 necesita capacidad CRUD, pero **US-11 sigue siendo una historia separada**.

En este paso NO implementes:

- obligación de aplicar filtro previo;
- búsqueda avanzada;
- filtros dinámicos del panel;
- "no cargar todo por defecto";
- UX de filtrado;
- Specification para combinaciones de filtros;
- comportamiento del catálogo público.

Si hace falta un GET de colección para soportar CRUD, mantenlo mínimo y seguro, siguiendo las convenciones existentes.

No declares US-11 iniciada/completada por ese endpoint.

---

## 13. Persistencia EF Core

Configura:

### Product

- PK UUID;
- FK `CategoryId`;
- relación Category 1 → N Product;
- `Attributes` como `jsonb`;
- query filter `!IsDeleted`;
- índice único global `Slug`;
- índice `CategoryId`;
- índice GIN sobre `Attributes`.

El índice GIN debe formar parte de esta migración aunque el filtrado que lo aproveche llegue después.

### Soft delete

`DELETE Product`:

- `IsDeleted = true`;
- `DeletedAt = UTC`;
- no eliminación física;
- queries normales excluyen eliminados.

No implementes restore.

### FK / delete behavior

Evita cascadas que permitan borrar físicamente productos por borrar Category.

Category ya usa soft delete; respeta ese modelo.

---

## 14. Migración

Genera una migración EF Core descriptiva para Product Core.

La migración debe contener únicamente cambios requeridos por este ticket.

Valida:

- tabla/estructura Product;
- FK CategoryId;
- jsonb;
- GIN;
- unique Slug;
- índice CategoryId;
- soft-delete fields.

No apliques la migración a Neon Production.

No cambies el mecanismo actual de despliegue/migraciones.

No introduzcas migraciones automáticas en startup.

---

## 15. Pruebas Domain

Añade pruebas de invariantes puras reales de Product.

Como mínimo según el diseño que resulte:

- creación válida;
- soft delete;
- no doble mutación destructiva si aplica al patrón actual;
- actualización de campos mediante métodos de Domain si ese es el estilo existente.

No intentes probar EF/JSONB desde Domain.

---

## 16. Pruebas Application

Cobertura alta aquí.

### Dynamic Attributes

Prueba al menos:

- Text con string → válido;
- Text con number → inválido;
- Number con number → válido;
- Number con string numérico → inválido;
- Boolean con boolean → válido;
- Boolean con `"true"` → inválido;
- key desconocida → inválido;
- key omitida → válida;
- `null` → inválido;
- array → inválido;
- object → inválido;
- Category inexistente → error;
- Category soft-deleted/no disponible → error coherente;
- múltiples atributos válidos simultáneamente.

### Update CategoryId

- cambio a nueva Category con Attributes válidos → válido;
- cambio con keys anteriores incompatibles → rechazado;
- cambio con tipo incompatible → rechazado;
- no eliminación silenciosa de atributos.

### Slug

- slug duplicado activo → conflicto;
- slug de Product soft-deleted sigue reservado → conflicto.

### AttributeDefinition en uso

Con Product activo que usa Key:

- retirar AttributeDefinition → conflicto;
- cambiar DataType → conflicto;
- cambiar Name → permitido;
- cambiar IsFilterable → permitido.

Con Product soft-deleted:

- no debe contar como "producto activo" para esta restricción, salvo que el código existente documente otra política; si difiere, reporta antes de asumir.

---

## 17. Pruebas Infrastructure/EF

Añade pruebas donde el patrón actual lo permita para demostrar:

- `Attributes` realmente se persiste como jsonb;
- valores string/number/boolean conservan tipo;
- query filter excluye soft-deleted;
- slug unique incluye filas soft-deleted;
- FK Category funciona;
- índice CategoryId existe en migración/modelo;
- índice GIN existe y apunta a Attributes;
- consulta "active products using Key" funciona sobre JSONB y no cuenta Product soft-deleted.

No dependas de SQLite para comportamiento PostgreSQL JSONB.

Usa PostgreSQL efímero/local según el patrón que ya usa CI.

---

## 18. Pruebas API

Cubre al menos:

- Admin autorizado puede listar;
- detail válido;
- create válido;
- update válido;
- delete devuelve 204;
- anónimo → 401;
- rol insuficiente → 403 si existe fixture/patrón;
- Category inexistente → 404;
- Product inexistente → 404;
- slug duplicado → 409;
- attributes inválidos → 400;
- reglas AttributeDefinition en uso → conflicto por endpoint de Category donde corresponda.

No pruebes frontend/BFF.

---

## 19. Validación de migración desde cero y actualización

Antes de finalizar, valida la migración en PostgreSQL compatible con producción.

Debe comprobarse al menos:

### Base desde cero

Aplicar todas las migraciones:

- Identity;
- RefreshTokens;
- Categories/AttributeDefinitions;
- Product Core.

Resultado: schema válido.

### Upgrade

Partir del schema inmediatamente anterior a Product Core y aplicar solo la nueva migración.

Resultado:

- datos/tables anteriores intactos;
- nueva tabla/índices correctos;
- sin seed Product accidental.

No uses Neon Production para estas verificaciones.

---

## 20. Seguridad y límites

Conserva:

- `[Authorize(Roles = "Admin")]` o patrón equivalente actual;
- JWT/auth existentes;
- CORS existente;
- rate limiting existente;
- Serilog existente;
- secretos fuera del repo.

Este paso NO necesita:

- `CSRF_SECRET` en backend;
- cambios al BFF;
- Cloudinary credentials;
- nuevas variables productivas.

CSRF pertenece al Browser → Next BFF y se abordará cuando exista BFF de Product.

---

## 21. Fuera de alcance estricto

NO implementar:

- `ProductPhoto`;
- Cloudinary;
- firma de upload;
- upload binario;
- límites de fotos;
- PartLabel;
- SortOrder;
- BFF Next.js para Product;
- UI admin Product;
- Antigravity;
- Zod frontend de Product;
- catálogo público;
- ficha pública;
- filtros de US-01;
- US-11 filtro previo;
- Specification/Builder del catálogo;
- WhatsApp;
- SEO Product;
- ISR/webhooks;
- GalleryItem;
- restore/papelera;
- deploy;
- migración Neon Production.

---

## 22. `PROGRESS.md`

Actualiza de forma mínima y factual:

- US-10 pasa a `EN PROGRESO` o nomenclatura equivalente existente;
- Paso 12A Product Core backend completado localmente si todos los checks pasan;
- Product agregado con JSONB + validación dinámica;
- Factory de validadores implementada;
- restricciones AttributeDefinition/Product cubiertas;
- migración generada pero NO aplicada a producción;
- fotos/Cloudinary siguen pendientes;
- BFF/UI/E2E siguen pendientes;
- US-11 sigue pendiente.

### Sprint

No reescribas el roadmap ni el Capacity Planning en este ticket.

Existe una discrepancia documental aún por verificar entre el roadmap inicial v3 y un posible Capacity Planning posterior sobre si toda US-10 pertenece al Sprint 1.

Este ticket es un paso técnico de US-10 y NO debe resolver esa discrepancia sin la fuente documental correspondiente.

---

## 23. Validaciones finales

Ejecuta:

- `dotnet restore`
- `dotnet build`
- suite backend completa;
- pruebas PostgreSQL/migración pertinentes;
- validación de migraciones desde cero;
- validación upgrade desde schema anterior;
- `dotnet format` o chequeo equivalente si ya forma parte del flujo del repo.

Si el CI local existente tiene un comando único equivalente, puedes usarlo adicionalmente.

Revisa:

- `git diff`;
- dependencias entre capas;
- no Npgsql/EF filtrado a Domain;
- no GenericRepository;
- no CQRS/MediatR;
- no Cloudinary;
- no ProductPhoto;
- no secretos;
- no migración automática;
- no modificación frontend accidental.

---

## 24. Git

Si todo pasa:

- commit sugerido:
  `feat(products): implement product core`
- push de la rama;
- crea PR hacia `main`;
- no hagas merge.

No despliegues producción.

No apliques migraciones productivas.

---

## 25. Criterios de terminación

12A termina únicamente si:

1. Product existe como aggregate root.
2. Product referencia Category.
3. Attributes se persiste como jsonb.
4. Attributes acepta solo primitivas Text/Number/Boolean según schema Category.
5. keys desconocidas se rechazan.
6. keys omitidas se permiten.
7. cambio CategoryId revalida el conjunto completo.
8. Factory centraliza validación por DataType.
9. Slug es único global y permanece reservado tras soft delete.
10. soft delete Product funciona.
11. query filter excluye Product eliminado.
12. GIN de Attributes existe.
13. índice CategoryId existe.
14. retirar AttributeDefinition usado por Product activo se bloquea.
15. cambiar DataType usado por Product activo se bloquea.
16. Name/IsFilterable de AttributeDefinition pueden cambiar sin romper Products.
17. CRUD Admin funciona a nivel backend.
18. pruebas Domain/Application/API/PostgreSQL relevantes pasan.
19. migración desde cero pasa.
20. upgrade desde schema anterior pasa.
21. no se implementaron fotos/Cloudinary.
22. no se implementó US-11.
23. no se tocó frontend.
24. no se aplicó migración a producción.
25. US-10 sigue en progreso.

---

## Salida final de Codex

Devuelve únicamente:

1. Resumen de Product Core implementado.
2. Modelo final de Product y representación elegida para Attributes.
3. Cómo funciona la validación dinámica y la Factory.
4. Reglas de cambio de CategoryId y de AttributeDefinition en uso.
5. Endpoints y status codes implementados.
6. Migración generada e índices incluidos.
7. Pruebas añadidas y resultado exacto de restore/build/tests/migration validation.
8. Archivos principales creados/modificados.
9. Confirmación de que frontend, ProductPhoto, Cloudinary, US-11, Neon Production y deploy no fueron modificados.
10. Rama, commit y PR creados.
11. Riesgos/decisiones detectadas que deban resolverse antes del paso de migración/E2E backend.

No pegues archivos completos, secretos ni diffs extensos.
