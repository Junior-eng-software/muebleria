# Prompt Codex Sprint 1 — Paso 12E-C — Integración real UI Products/ProductPhotos + RHF/Zod + BFF + Cloudinary

**Herramienta:** Codex  
**Config:** esfuerzo High · integración frontend real · auth/CSRF · formularios dinámicos · upload firmado browser→Cloudinary.

## Objetivo

Convertir la UI visual aprobada en 12E-B en una implementación funcional de US-10, preservando su baseline visual y conectándola a:

- BFF real de Products/ProductPhotos;
- BFF real de Categories/AttributeDefinitions existente desde US-09;
- React Hook Form;
- Zod;
- flujo real browser → Cloudinary;
- registro/consulta/delete real de ProductPhoto.

Este ticket NO debe rediseñar la UI aprobada.

## 0. Estado base confirmado

El PR #21 de 12E-B ya fue fusionado y quedó manualmente validado.

También están fusionados:
- Product Core backend;
- ProductPhoto + Cloudinary backend;
- fix de firma Cloudinary PR #18;
- BFF Products/ProductPhotos PR #19;
- PR #20 de documentación de prompts.

La UI 12E-B fue validada manualmente en listado desktop, formulario create, atributos dinámicos, confirmación al cambiar categoría, conservación de atributos compatibles, cambios sin guardar, flujo visual de fotos, validación local MIME/tamaño/máximo 8, responsive móvil y accesibilidad por teclado.

Validaciones automatizadas finales reportadas:
- lint correcto;
- Vitest 110/110;
- build correcto;
- TypeScript 0 errores;
- `git diff --check` correcto.

La edición navega por **`productId`**, no por slug.

Los mocks desaparecen al recargar; eso era correcto en 12E-B y debe desaparecer como limitación en 12E-C mediante persistencia real.

## 1. Principio central

Preserva la UI aprobada.

No cambies gratuitamente estructura visual, copy, layout, responsive, dialogs, accesibilidad, estados de fotografía, comportamiento de confirmación de categoría, patrón de cards/listado ni navegación basada en `productId`.

Solo modifica UI cuando sea necesario para representar correctamente estados reales de carga, guardado, upload, error, persistencia y capacidades reales del backend.

## 2. Inspección obligatoria antes de implementar

Lee primero:
- `AGENTS.md`;
- `PROGRESS.md`;
- UI Product fusionada desde PR #21;
- `frontend/lib/admin/products.ts`;
- Route Handlers `/api/admin/products/**`;
- BFF Categories/AttributeDefinitions de US-09;
- helpers auth/CSRF/refresh;
- tests frontend existentes;
- contratos OpenAPI/backend actuales si hace falta confirmar DTOs.

Determina exactamente:
1. contrato Product create;
2. contrato Product update;
3. contrato Product detail;
4. contrato Product list;
5. contrato Category + AttributeDefinition consumible por UI;
6. contrato upload-signature;
7. contrato Cloudinary response necesario para registro;
8. contrato register ProductPhoto;
9. contrato list ProductPhoto;
10. contrato delete ProductPhoto.

No inventes campos.

## 3. Eliminar mocks de datos de negocio

Retira del runtime los fixtures usados para Products, Categories, AttributeDefinitions y ProductPhotos.

Los fixtures pueden permanecer únicamente en tests si están claramente aislados.

La UI real debe obtener los datos mediante los clientes BFF ya implementados.

No hagas `fetch` directo a Render.

Excepción intencional: el archivo sí se sube directamente desde el navegador a Cloudinary usando `uploadUrl` y parámetros firmados obtenidos mediante BFF.

## 4. Listado real de Products

Conecta `/admin/products` al BFF real.

Debe soportar:
- loading;
- error;
- empty;
- datos reales;
- editar por `productId`;
- soft delete real;
- confirmación de delete;
- feedback éxito/error.

No implementar US-11.

Después de delete exitoso, refresca estado/listado sin hard delete.

## 5. React Hook Form + Zod

Migra el formulario Product real a React Hook Form.

Usa Zod como validación frontend complementaria.

El backend sigue siendo autoridad.

### Attributes

Representación real:

`Record<string, string | number | boolean>`

Reglas:
- objeto plano;
- sin arrays;
- sin objetos anidados;
- sin null;
- Text → string;
- Number → number;
- Boolean → boolean;
- unknown keys → error frontend;
- claves definidas pero ausentes → permitidas porque no existe `IsRequired`.

NO usar `z.coerce.number()` ni `z.coerce.boolean()` de forma permisiva.

Para inputs Number usa una estrategia explícita de RHF, por ejemplo `valueAsNumber` o transformación controlada, para que el payload final contenga JSON number real.

Campos vacíos opcionales deben omitirse correctamente, no convertirse accidentalmente en `NaN`, `null` o cadenas incompatibles.

## 6. Categories y AttributeDefinitions reales

El selector Category debe cargar datos reales del BFF existente de US-09.

Al seleccionar Category:
- obtiene/usa AttributeDefinitions reales;
- renderiza Text, Number y Boolean.

No hardcodees Dormitorio/Sala/Comedor en runtime.

No inventes `IsRequired`, enums ni rangos.

## 7. Cambio real de categoría

Preserva la UX aprobada:
- si no hay datos de atributos, cambio directo;
- si hay valores, muestra confirmación;
- Cancelar mantiene Category y valores;
- Confirmar conserva únicamente atributos con mismo `key` y mismo `dataType`;
- elimina incompatibles/no existentes solo tras confirmación;
- incorpora nuevos campos vacíos/default visual;
- muestra `Categoría actualizada. Revisa los atributos del producto.`

El backend vuelve a realizar validación semántica completa al guardar.

## 8. Create Product real

Al enviar un producto nuevo sin fotos:
1. valida RHF/Zod;
2. usa infraestructura CSRF existente;
3. POST al BFF;
4. preserva 400/409;
5. en éxito usa el `id` del Product creado.

No expongas JWT ni llames backend directo.

## 9. Create Product con fotos — secuencia obligatoria

El endpoint de firma depende de `productId`.

Si el usuario seleccionó fotos antes de crear Product, mantenlas como archivos locales pendientes hasta que Product exista.

En submit:

### Fase A — Product
1. valida;
2. crea Product;
3. guarda `productId`.

### Fase B — fotos pendientes
Para cada foto:
1. solicita firma al BFF;
2. construye `FormData` en browser;
3. POST directo a `uploadUrl` de Cloudinary;
4. usa exactamente `file`, `api_key`, `timestamp`, `public_id`, `overwrite`, `signature`;
5. no modifica `public_id`;
6. no regenera timestamp;
7. conserva `overwrite="false"`;
8. recibe metadata Cloudinary;
9. registra metadata vía BFF;
10. muestra success/error por foto.

Puede hacerse secuencialmente.

## 10. Fallo parcial después de crear Product

Si Product se crea pero una o más fotos fallan:
- NO borrar Product automáticamente;
- NO recrear Product al reintentar;
- informa que Product quedó guardado y qué fotos fallaron;
- conserva `productId`;
- convierte el formulario lógicamente a estado de Product existente;
- permite reintentar solo fotos fallidas;
- posteriores guardados usan UPDATE.

Si Cloudinary upload tuvo éxito pero register backend falla:
- no Cloudinary Destroy;
- conserva metadata del upload;
- reintenta primero el **registro** con la misma metadata;
- no hagas un segundo upload ciego.

## 11. Validación local de archivo

Conserva:
- `image/jpeg`;
- `image/png`;
- `image/webp`;
- máximo 10 MiB;
- máximo 8 fotos activas/pending combinadas;
- toast/copy ya aprobado.

La validación cliente es UX; backend sigue validando.

## 12. Upload directo — regla crítica

Debe quedar así:

Browser → Next BFF: solicitar firma  
Browser → Cloudinary: archivo binario multipart  
Browser → Next BFF: registrar metadata

Nunca Browser → Next BFF → binario.  
Nunca Browser → .NET API → binario.

No modifiques Route Handlers para aceptar `File`, `Blob`, base64 ni multipart.

## 13. Contrato Cloudinary

Usa el response real del BFF.

No reconstruyas firma ni implementes criptografía.

Transmite exactamente:
- `apiKey`;
- `timestamp`;
- `publicId`;
- `overwrite`;
- `signature`;
- `uploadUrl`.

No usar API secret.

## 14. Registro ProductPhoto

Después de Cloudinary 200, mapea respuesta al contrato exacto de backend.

Incluye `PartLabel` y `SortOrder`.

Maneja:
- 201;
- 200 idempotente;
- 400;
- 404;
- 409;
- 503.

## 15. Edit Product real

Ruta:

`/admin/products/[productId]`

Debe:
1. cargar Product real;
2. cargar fotos reales;
3. cargar categorías/atributos necesarios;
4. hidratar RHF sin perder tipos;
5. renderizar tipos correctos;
6. actualizar Product vía BFF;
7. permitir agregar nuevas fotos;
8. permitir soft-delete de fotos existentes.

No navegar por slug.

## 16. ProductPhoto existente — capacidades reales

Inspecciona backend/BFF.

Si NO existe endpoint para editar `PartLabel` o `SortOrder` de foto persistida:
- NO inventar endpoint;
- NO simular persistencia;
- NO delete+reupload automático.

Para foto pendiente/local sí puede editar PartLabel, SortOrder y reorder local.

Para foto persistida, mostrar metadata real; si no es editable, dejar readonly/disabled y mantener delete.

## 17. Reordenamiento

Fotos pendientes: reorder local permitido y recalcula SortOrder antes de registrar.

Fotos persistidas: solo persistir si existe endpoint real.

No inventar persistencia.

## 18. Delete ProductPhoto real

Al confirmar:
- DELETE vía BFF;
- CSRF real;
- espera 204;
- remueve del estado activo;
- no Cloudinary Destroy.

## 19. ObjectURL lifecycle

Mantén:
- `URL.revokeObjectURL` al eliminar local;
- cleanup al desmontar;
- nunca revocar URL HTTPS remota.

## 20. Dirty state / cancelar

Conserva UX aprobada.

Dirty state debe considerar:
- cambios Product;
- Category;
- Attributes;
- fotos locales pending;
- metadata pending.

`Descartar cambios` revoca previews locales y no hace llamadas destructivas.

Si Product ya fue creado por un fallo parcial, no sugerir que desaparecerá.

## 21. Errores backend

Distingue:
- 400;
- 401;
- 403;
- 404;
- 409;
- 503.

No mostrar stack traces, JWT, cookies, signatures completas, secrets ni connection strings.

## 22. Auth / refresh

Usa exclusivamente infraestructura existente.

No duplicar refresh ni guardar JWT en Web Storage o React state.

## 23. CSRF

Reutiliza mecanismo existente para create/update/delete Product, upload-signature, register ProductPhoto y delete ProductPhoto.

No deshabilitar CSRF.

## 24. Loading y bloqueo de acciones

Evita dobles submits y doble upload.

Estado por foto:
- pending;
- uploading;
- registering;
- success;
- error.

No bloquees toda la página por fallo de una sola foto.

## 25. Persistencia tras reload

Tras éxito:
- reload listado muestra Product;
- reload edit hidrata Product;
- fotos registradas reaparecen;
- no depende de mocks.

## 26. Tests obligatorios

Mantén verdes los 110 existentes y añade cobertura sin producción real.

### Listado
- loading/error/empty/data;
- delete 204 actualiza UI.

### Create
- RHF/Zod;
- payload válido;
- Attributes conservan tipos;
- Number termina number;
- Boolean boolean;
- no coerción permisiva;
- 409 slug visible.

### Categories
- datos reales mockeados;
- AttributeDefinitions;
- cancel preserva;
- confirm conserva `key + dataType`;
- incompatibles solo tras confirmación.

### Upload
- MIME/tamaño/9.ª no pide firma;
- signature BFF;
- FormData directo Cloudinary;
- BFF nunca recibe binario;
- `overwrite="false"`;
- publicId/timestamp sin mutar;
- Cloudinary 200 → register;
- register 201/200;
- fallo upload → no register;
- upload ok + register fail → retry register sin reupload;
- una operación activa por foto.

### Edit
- hidrata por productId;
- hidrata fotos;
- PUT;
- delete photo 204;
- delete Product 204.

### Lifecycle
- ObjectURL cleanup;
- persisted HTTPS no se revoca;
- dirty-state dialogs.

No llamar Render/Neon/Cloudinary reales en Vitest.

## 27. Smoke local obligatorio

Con backend + frontend locales:

### Parte A — sin Cloudinary real
1. login;
2. listado Products;
3. categorías reales;
4. Product inválido → error;
5. crea Product E2E temporal válido sin fotos;
6. reload listado → persiste;
7. abre edit por productId;
8. actualiza;
9. reload → persiste.

### Parte B — Cloudinary real desde navegador
1. selecciona UNA imagen pequeña válida;
2. preview;
3. firma vía BFF;
4. browser→Cloudinary;
5. register vía BFF;
6. reload edit;
7. foto reaparece;
8. delete ProductPhoto;
9. reload y no aparece;
10. no Cloudinary Destroy.

### Cleanup
- soft-delete Product E2E;
- soft-delete Category E2E solo si creaste una dedicada;
- no hard delete;
- no SQL manual.

Ante fallo real, detente y no reintentes uploads a ciegas.

## 28. No tocar backend salvo bloqueo real

No modificar Domain, Application, Infrastructure, Api, migraciones, Neon, Render config ni Cloudinary config.

Si el contrato backend impide cumplir una capacidad comprometida, DETENTE y reporta.

## 29. PROGRESS.md

Actualiza mínimamente:
- 12E-B aprobado/fusionado;
- 12E-C integración real implementada;
- resultados de tests/smoke;
- US-10 sigue EN PROGRESO hasta E2E productivo frontend/cierre final;
- no marcar US-11.

## 30. AGENTS.md

Solo modificar si falta una guardrail durable; no duplicar reglas browser→Cloudinary existentes.

## 31. Git

Parte de `main` actualizado después de PR #21 y PR #20.

Confirma SHA real.

Rama sugerida:

`feat/us10-products-ui-integration`

Commit sugerido:

`feat(products): integrate admin product workflow`

Push y abre PR hacia `main`.

NO merge.

## 32. Calidad

Ejecuta:
- `pnpm lint`;
- `pnpm test`;
- `pnpm exec tsc --noEmit --incremental false`;
- `pnpm build`;
- `git diff --check`.

Preferencia: usa RHF/Zod ya instalados; no agregues dependencias.

## 33. Criterios de aceptación

Debe quedar demostrado:
1. listado Product usa BFF real;
2. create persiste;
3. edit por productId persiste;
4. delete Product es soft delete real;
5. Categories/AttributeDefinitions vienen del BFF real;
6. Attributes usan tipos JSON correctos;
7. RHF + Zod integrados;
8. category change conserva solo compatibles tras confirmación;
9. fotos validan MIME/tamaño/8;
10. firma viene por BFF;
11. binario va browser→Cloudinary;
12. Next no proxya archivo;
13. Cloudinary 200 registra metadata por BFF;
14. register 201/200 idempotente soportado;
15. fallos parciales no duplican Product ni assets por retry ciego;
16. edit recarga fotos persistidas;
17. delete foto es soft delete;
18. asset no se destruye;
19. ObjectURLs se limpian;
20. reload demuestra persistencia;
21. auth/refresh/CSRF existentes se reutilizan;
22. UX visual 12E-B se preserva;
23. responsive/accesibilidad no regresan;
24. tests/lint/typecheck/build pasan;
25. backend/schema/infra intactos;
26. PR abierto sin merge.

## 34. Salida final

Devuelve únicamente:
1. SHA base y rama.
2. Mocks runtime eliminados.
3. Integración Product list/create/edit/delete.
4. Integración Categories/AttributeDefinitions.
5. Esquema RHF/Zod y Attributes.
6. Comportamiento real de cambio Category.
7. Flujo browser→Cloudinary→registro.
8. Manejo de fallo parcial Product/fotos.
9. ProductPhotos persistidas vs pending.
10. Auth/refresh/CSRF.
11. Tests añadidos y total.
12. lint/typecheck/build/diff-check.
13. Smoke local Parte A.
14. Smoke real Cloudinary Parte B.
15. Estado final/cleanup fixtures.
16. Archivos modificados.
17. PROGRESS/AGENTS.
18. Commit y PR.
19. Confirmación de que backend, migraciones, Neon, Render y configuración Cloudinary no fueron modificados.
20. Bloqueos antes del E2E productivo final.

Nunca muestres passwords, JWT, cookies, API secret, connection strings ni signatures completas.
