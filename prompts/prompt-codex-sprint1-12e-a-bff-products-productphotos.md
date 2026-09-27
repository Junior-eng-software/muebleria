# Prompt Codex Sprint 1 — Paso 12E-A — BFF de Products y ProductPhotos

**Herramienta:** Codex  
**Config:** esfuerzo High · Next.js App Router/BFF · autenticación/cookies/CSRF · integración Cloudinary sin binarios por BFF.

## Fuente de verdad

Usa como fuente arquitectónica principal:

`App Web Mueblería — Arquitectura, Patrones, Backlog y Roadmap (v3)`

Decisiones relevantes ya fijadas:

- Next.js 14+ App Router + TypeScript.
- Panel admin bajo `(admin)`.
- Backend ASP.NET Core 8 REST versionado.
- JWT access/refresh en cookies HttpOnly.
- Next.js Route Handlers actúan como BFF.
- CSRF double-submit para escrituras.
- Product es aggregate root.
- ProductPhoto es entidad hija.
- `Product.Attributes` es JSONB.
- Los atributos se validan según los `AttributeDefinition` de la categoría.
- ProductPhoto usa Cloudinary.
- El navegador/cliente sube **directamente a Cloudinary** con firma temporal generada por backend.
- El backend persiste/valida metadata; no maneja binarios.
- El BFF tampoco debe proxyear binarios de imagen.
- US-10 incluye CRUD Product + fotos por partes.
- US-11 queda fuera de alcance: no implementar todavía el “filtro previo obligatorio” del listado admin.

Antes de implementar, inspecciona el repositorio actual y trata el código ya fusionado como fuente de verdad para nombres de rutas/DTO/contratos.

---

## 0. Estado confirmado del proyecto

Backend Product Core y ProductPhoto ya están implementados, migrados y validados en producción.

Backend real ya probado:

### Products
CRUD admin de Product con:

- CategoryId;
- Name;
- Slug;
- Description;
- Attributes;
- soft delete;
- validación semántica contra Category/AttributeDefinition.

Reglas relevantes:

- Attributes es objeto plano JSON;
- Text → JSON string;
- Number → JSON number;
- Boolean → JSON boolean;
- claves desconocidas rechazadas;
- ausencia de claves definidas permitida;
- cambio de categoría exige revalidación completa;
- slug globalmente único y reservado tras soft delete.

### ProductPhotos
Flujo real validado:

- endpoint para obtener firma temporal;
- upload directo a Cloudinary;
- registro metadata en backend;
- listado de fotos;
- soft delete;
- retry de registro idempotente;
- PublicId reservado tras soft delete.

Límites actuales:

- máximo 8 fotos activas;
- JPEG/PNG/WebP;
- máximo 10 MiB/foto;
- PartLabel opcional;
- SortOrder >= 0;
- PublicId único global.

Producción Cloudinary E2E ya pasó.

No debes cambiar backend en este paso salvo que encuentres una incompatibilidad real que haga imposible implementar el BFF. Si ocurre, detente y reporta antes de tocar backend.

---

## 1. Objetivo exacto de 12E-A

Implementar la capa BFF de Next.js necesaria para que la futura UI admin pueda consumir Product y ProductPhoto **sin hablar directamente con Render** y sin acceder a cookies HttpOnly.

El resultado de este ticket debe dejar preparados Route Handlers para:

### Products

- listar Products según el contrato backend existente;
- crear Product;
- obtener Product por Id;
- actualizar Product;
- eliminar lógicamente Product.

### ProductPhotos

- obtener firma temporal de upload;
- registrar metadata de un upload ya completado en Cloudinary;
- listar fotos activas de Product;
- eliminar lógicamente una ProductPhoto.

El BFF debe reutilizar las políticas ya existentes de:

- autenticación;
- cookies;
- refresh/retry;
- CSRF;
- manejo de errores;
- URL/config de API;
- tests.

No implementar UI en este paso.

---

## 2. Inspección obligatoria antes de escribir código

Primero inspecciona:

- `apps/web/app/api/**`;
- Route Handlers existentes de:
  - auth;
  - csrf;
  - categories;
  - attribute definitions;
- `apps/web/lib/**`;
- helpers de fetch/backend;
- middleware;
- tests frontend;
- configuración de Vitest;
- `.env.example`;
- `AGENTS.md`;
- `PROGRESS.md`.

Determina y reporta internamente:

1. cómo se reenvían cookies al backend;
2. cómo se recibe/rota access token;
3. cómo se hace refresh;
4. cómo se implementó el retry único ante 401;
5. cómo se maneja CSRF en escrituras admin;
6. qué header/cookie exige el BFF actual;
7. cómo se normalizan errores backend;
8. cómo están nombradas las rutas BFF de US-09.

**No inventes un segundo patrón.**
Extiende exactamente el patrón que ya existe.

---

## 3. Arquitectura de rutas esperada

Usa la estructura existente del repositorio como autoridad final.

Si es compatible con las convenciones actuales, una forma esperada es:

```text
apps/web/app/api/admin/products/route.ts
apps/web/app/api/admin/products/[productId]/route.ts
apps/web/app/api/admin/products/[productId]/photos/route.ts
apps/web/app/api/admin/products/[productId]/photos/upload-signature/route.ts
apps/web/app/api/admin/products/[productId]/photos/[photoId]/route.ts
```

Pero NO fuerces estos paths si US-09 ya estableció otra convención coherente.

El objetivo es preservar consistencia con el BFF existente.

---

## 4. Regla crítica — ningún binario atraviesa Next.js

El endpoint BFF de firma:

- recibe solo metadata necesaria del archivo;
- llama al backend;
- devuelve al navegador los parámetros firmados.

Después:

**Browser → Cloudinary directamente.**

El BFF NO debe aceptar:

- `File`;
- `Blob`;
- `FormData` con imagen;
- base64 de imagen;
- multipart del archivo.

El BFF tampoco debe descargar/re-subir imágenes.

El flujo futuro debe quedar posible así:

1. UI valida MIME/tamaño local;
2. UI pide firma al BFF;
3. BFF pide firma al backend;
4. BFF responde params;
5. browser hace multipart directo a Cloudinary;
6. browser recibe metadata Cloudinary;
7. UI manda metadata al BFF;
8. BFF manda metadata al backend;
9. backend valida y persiste.

Agrega una guardrail/test si es razonable para impedir que alguien introduzca un proxy binario accidental después.

---

## 5. Contratos — no adivinar

Antes de escribir DTO/types:

inspecciona OpenAPI/controladores/records del backend actual.

Obtén nombres exactos de:

- Product request create;
- Product request update;
- Product response;
- Product list response;
- ProductPhoto response;
- upload-signature request;
- upload-signature response;
- register-photo request;
- errores/problem details.

No inventes propiedades.

Mantén tipos frontend alineados al JSON real.

Si el backend usa PascalCase internamente pero serializa camelCase, tipa el JSON camelCase real.

---

## 6. Products — Route Handlers

Implementa proxy BFF para las operaciones Product ya existentes.

### GET collection

Proxy al endpoint backend real.

No implementes comportamiento propio de US-11.

Si el backend actual lista todos los activos porque así quedó Product Core, simplemente proxéalo.

No introduzcas filtro obligatorio todavía.

### POST create

Requisitos:

- autenticación BFF existente;
- CSRF según patrón ya implementado;
- JSON only;
- Content-Type correcto;
- forwarding al backend;
- preserve status útil:
  - 201;
  - 400;
  - 401/403;
  - 404 si aplica;
  - 409;
  - 429 si aplica;
  - 5xx controlado.

No reinterpretar reglas de negocio.

### GET by Id

Proxy transparente con auth.

### PUT/update

Usa método exacto del backend actual.

Requisitos:

- auth;
- CSRF;
- JSON;
- no transformar Attributes;
- preservar tipos JSON de string/number/boolean;
- statuses backend.

### DELETE

Soft delete únicamente porque el backend ya lo implementa.

- auth;
- CSRF;
- no hard delete;
- preservar 204/404/409.

---

## 7. ProductPhoto — upload-signature

Implementa Route Handler BFF para firma.

Debe:

- exigir auth;
- exigir CSRF si el patrón actual considera la solicitud de firma una escritura protegida;
- aceptar solo JSON metadata;
- validar superficialmente shape/tipos en frontera si el proyecto ya usa Zod para BFF input;
- no duplicar reglas de negocio profundas del backend;
- reenviar al endpoint backend;
- devolver response sin alterar semántica.

La respuesta debe conservar exactamente los campos backend actuales:

- cloudName;
- apiKey;
- timestamp;
- publicId;
- overwrite;
- signature;
- uploadUrl;

o el contrato exacto si difiere tras inspección.

**Nunca** exponer API secret.

No guardar firma en cookie/local storage/server cache.

No cachear este endpoint.

Usa `Cache-Control: no-store` o el mecanismo Next equivalente si las rutas existentes ya lo hacen.

---

## 8. ProductPhoto — registro metadata

Implementa Route Handler BFF que reciba metadata de Cloudinary **después de upload exitoso** y la envíe al backend.

No alteres:

- publicId;
- secureUrl;
- version;
- signature/metadata verificable;
- bytes;
- format;
- PartLabel;
- SortOrder;

salvo que el contrato real tenga nombres diferentes.

No “confíes” en el BFF como verificador final.

El backend sigue siendo autoridad y debe verificar Cloudinary.

Preserva:

- `201` primer registro;
- `200` retry idempotente;
- `400`;
- `404`;
- `409`;
- `503` si Cloudinary/backend no disponible.

---

## 9. ProductPhoto — listado

GET BFF:

- auth;
- proxy al backend;
- 200;
- no cachear datos admin si el patrón existente usa no-store;
- no mostrar soft-deleted.

No inventar reorder endpoint.

---

## 10. ProductPhoto — delete

DELETE BFF:

- auth;
- CSRF;
- soft delete backend;
- preserve `204`, `404`, `409` si aplica.

No llamar Cloudinary Destroy.

No borrar asset remoto.

---

## 11. Auth + refresh

Reutiliza exactamente la infraestructura existente del BFF.

Objetivo:

- navegador solo habla same-origin con Next;
- cookies HttpOnly siguen siendo gestionadas servidor-side;
- un `401` backend puede activar como máximo el retry/refresh ya definido;
- no crear loops;
- no exponer JWT a Client Components;
- no introducir tokens en localStorage/sessionStorage.

Si los Route Handlers US-09 duplican lógica, es válido hacer una pequeña extracción reutilizable solo si reduce duplicación sin alterar comportamiento.

Evita refactors amplios.

---

## 12. CSRF

TD-01 ya está corregido en producción.

Binding actual:

- CSRF firmado con cookie de access;
- login/refresh rota CSRF;
- `/api/auth/csrf` puede reemitir;
- invalid CSRF → 403;
- no retry automático del write con token inválido.

Los nuevos Route Handlers de escritura deben usar la misma función/política de US-09.

NO crear una segunda implementación CSRF.

NO desactivar CSRF para Products/Photos.

Determina según el patrón actual qué requests requieren:

- header CSRF;
- cookie CSRF;
- ambos.

Tests deben demostrar rechazo de write sin/incorrecto token.

---

## 13. Validación frontend/BFF

Este ticket NO implementa el formulario Product.

Por tanto:

- no crear todavía schema Zod completo del formulario visual;
- sí puedes crear schemas mínimos de boundary/DTO si el patrón BFF existente los usa;
- no dupliques FluentValidation completo.

Especialmente no conviertas:

- `"123"` → `123`;
- `"true"` → `true`.

`Attributes` debe preservar exactamente JSON primitives.

---

## 14. Errores

Usa el patrón actual de US-09 para devolver errores.

Objetivos:

- mantener status code backend;
- devolver body JSON útil;
- no filtrar secretos;
- manejar backend unreachable con un status coherente ya usado;
- distinguir 401/403/404/409/503.

No conviertas todos los errores a 500.

No generes mensajes de negocio distintos a los del backend sin necesidad.

---

## 15. Cache

Todas las rutas admin/BFF de Products/ProductPhotos deben evitar respuestas stale.

Usa el mecanismo ya adoptado en el repo, por ejemplo:

- `dynamic = "force-dynamic"`;
- `cache: "no-store"`;
- headers;

según aplique.

La firma Cloudinary nunca debe cachearse.

---

## 16. Types reutilizables

Crea tipos TypeScript claros para:

- Product;
- Product create/update;
- ProductPhoto;
- UploadSignatureRequest/Response;
- RegisterProductPhotoRequest;

solo si no existen.

Colócalos según organización actual del repo.

No mezcles tipos UI puramente visuales con contratos API.

---

## 17. Tests obligatorios

Añade Vitest/Testing Library o tests de Route Handlers según patrón existente.

Debe cubrir como mínimo:

### Product

- GET autenticado proxya backend;
- POST válido preserva 201;
- PUT preserva Attributes con tipos correctos;
- DELETE preserva 204;
- 400 backend se conserva;
- 409 backend se conserva;
- write sin CSRF → 403;
- sesión inválida/401 se maneja según infraestructura existente.

### ProductPhoto signature

- endpoint anónimo/invalid session rechazado;
- write sin CSRF rechazado si aplica;
- request válido llama backend;
- response conserva `overwrite="false"`;
- no expone secret;
- no cache;
- no existe path que acepte archivo binario.

### ProductPhoto register

- 201 inicial;
- 200 idempotente;
- 400;
- 409;
- 503;
- metadata se reenvía sin mutaciones indebidas.

### ProductPhoto list/delete

- list 200;
- delete 204;
- write delete exige CSRF;
- no se llama ningún endpoint Cloudinary desde Next.

### Refresh

Si el helper existente permite test determinista:

- 401 backend → refresh único → retry único;
- segundo 401 no entra en loop.

No hagas llamadas reales a Render o Cloudinary en tests de frontend.

Mockea boundaries.

---

## 18. Verificación manual/local

Después de tests automatizados:

1. ejecuta backend local solo si hace falta para smoke;
2. ejecuta frontend local;
3. autentica admin;
4. prueba BFF Product GET;
5. prueba Product detail;
6. prueba firma BFF con metadata válida SIN subir archivo;
7. confirma que la respuesta llega correctamente;
8. NO ejecutes upload Cloudinary real desde este ticket;
9. prueba que un write sin CSRF recibe 403;
10. prueba que endpoints no autenticados reciben 401/redirect según convención.

No crear fixtures permanentes.

---

## 19. Documentación

Actualiza `PROGRESS.md` mínimamente:

- 12D.2 producción Cloudinary E2E completado;
- fix PR #18 desplegado y validado;
- 12E-A BFF Product/ProductPhoto implementado;
- UI todavía pendiente;
- upload real de browser todavía pendiente hasta integración UI;
- US-10 sigue EN PROGRESO.

No marques US-10 completado.

`AGENTS.md`:

solo cambia si detectas una guardrail durable ausente.

Una guardrail válida, si todavía no existe, sería:

> uploads de imágenes del admin son browser→Cloudinary; Next BFF y .NET API nunca proxyan el binario.

Si ya existe una regla equivalente, no duplicarla.

---

## 20. Git

Trabaja en una rama nueva desde `main` actualizado.

Nombre sugerido:

`feat/us10-products-photos-bff`

Al finalizar:

- Conventional Commit;
- push;
- abre PR hacia `main`;
- no hagas merge.

Commit sugerido:

`feat(products): add admin product photo bff`

Si el alcance real incluye también Product Core BFF y el mensaje anterior queda corto, usa uno equivalente y claro.

---

## 21. No tocar

NO modificar:

- Domain;
- Application;
- Infrastructure;
- migraciones EF;
- Neon;
- Cloudinary config;
- Render secrets;
- Vercel secrets;
- backend endpoints;
- ProductPhoto reglas;
- Product attribute validation;
- US-11;
- catálogo público.

Si encuentras una incompatibilidad backend que impida el BFF, detente y reporta en lugar de introducir cambios cruzados silenciosos.

---

## 22. Fuera de alcance

No implementar:

- UI Product;
- formulario Product;
- React Hook Form completo;
- Zod de formulario completo;
- selector visual Category;
- campos dinámicos;
- drag & drop;
- preview de imágenes;
- upload real de navegador;
- reorder visual;
- Antigravity;
- US-11;
- catálogo público;
- SEO;
- WhatsApp;
- purge Cloudinary;
- restore ProductPhoto.

---

## 23. Criterios de aceptación 12E-A

Debe quedar demostrado que:

1. existe BFF Products completo para CRUD soportado por backend;
2. existe BFF ProductPhoto para firma, registro, listado y delete;
3. frontend/browser no habla directamente con Render para esos casos;
4. BFF no maneja binarios;
5. futura UI puede subir browser→Cloudinary directamente;
6. auth/refresh reutiliza patrón existente;
7. CSRF protege escrituras;
8. JWT nunca toca JS/Web Storage;
9. firma no se cachea;
10. API secret nunca se expone;
11. Attributes conserva tipos JSON;
12. statuses 200/201/204/400/401/403/404/409/503 se preservan cuando corresponden;
13. retry idempotente de ProductPhoto puede pasar como 200;
14. tests frontend pasan;
15. lint pasa;
16. TypeScript pasa;
17. build Next pasa;
18. backend queda intacto;
19. producción queda intacta;
20. PR queda abierto sin merge.

---

## 24. Comandos de calidad

Ejecuta según scripts reales del repo, al menos equivalentes a:

- `pnpm install --frozen-lockfile` si corresponde;
- `pnpm lint`;
- `pnpm test` o comando Vitest real;
- `pnpm build`;
- `pnpm exec tsc --noEmit` si no está incluido en build;
- `git diff --check`.

No cambies lockfile salvo que realmente agregues una dependencia imprescindible.

Preferencia: no agregar nuevas dependencias.

---

## 25. Salida final de Codex

Devuelve únicamente:

1. Convenciones BFF existentes que reutilizaste.
2. Rutas Route Handler creadas/modificadas.
3. Contratos TypeScript añadidos.
4. Cómo Products se proxyean.
5. Cómo upload-signature se proxyea.
6. Confirmación explícita de que ningún binario atraviesa Next.
7. Cómo se registra ProductPhoto tras Cloudinary.
8. Cómo se reutilizaron auth/refresh/CSRF.
9. Status/error mapping preservado.
10. Tests añadidos y qué cubren.
11. Resultado exacto de lint/tests/typecheck/build/diff-check.
12. Archivos modificados.
13. Cambios en PROGRESS/AGENTS.
14. Rama, commit y PR.
15. Confirmación de que backend/migraciones/Neon/Render/Cloudinary/Vercel no fueron modificados.
16. Riesgos o bloqueos pendientes antes de 12E-B Antigravity.

No pegues archivos completos ni secretos.
