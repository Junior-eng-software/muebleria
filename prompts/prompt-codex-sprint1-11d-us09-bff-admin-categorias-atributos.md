# Prompt Codex Sprint 1 — Paso 11D — US-09 BFF administrativo para categorías y atributos

**Config:** modelo flagship recomendado · esfuerzo High · categoría Next.js BFF/seguridad/integración API.

## Objetivo

Implementa la capa BFF same-origin del frontend para US-09, conectando Next.js con los endpoints administrativos de categorías y atributos ya desplegados en ASP.NET Core.

Este paso NO implementa todavía la interfaz visual de administración. Debe dejar listo y probado el contrato Browser → Next.js BFF → Render para que el paso siguiente construya la UI sobre una integración segura y estable.

Estado previo ya validado en producción:

- backend US-09 desplegado en Render;
- `GET /api/v1/admin/categories` autenticado → `200 []`;
- el mismo GET anónimo → `401`;
- Neon Production contiene la migración `20260919051032_AddCategoriesAndAttributeDefinitions`;
- TD-01 Signed Double-Submit CSRF está integrado y validado en producción;
- `/api/admin/**` debe quedar cubierto deny-by-default por TD-01 para métodos mutantes.

## 0. Precondiciones

Antes de modificar código:

1. Lee `AGENTS.md` y `PROGRESS.md`.
2. Verifica que `main` esté sincronizada con `origin/main`.
3. Confirma que:
   - PR #7 backend US-09 está integrado;
   - PR #8 documental/migración está integrado si corresponde al estado real de `main`;
   - TD-01 está cerrado;
   - US-09 está iniciada, no completada;
   - `PROGRESS.md` registra la migración de Neon Production y el backend Render desplegado/validado o, si todavía no lo refleja, registra únicamente los hechos ya confirmados por el usuario.
4. Si `main` no contiene el backend US-09 o TD-01: detente y reporta.

Si todo está correcto:

- crea rama `feat/us09-bff-categories-attributes`;
- no hagas merge a `main`.

No navegues ni modifiques Vercel, Render, Neon o GitHub UI.

## 1. Inspección obligatoria

Antes de diseñar rutas nuevas inspecciona:

- `frontend/app/api/**`;
- BFF auth existente;
- helper de proxy existente;
- `frontend/lib/api.ts`;
- helper CSRF cliente/servidor;
- constantes/nombres reales de cookies;
- `frontend/middleware.ts`;
- pruebas de TD-01;
- `.env.example`;
- contrato backend real de US-09;
- DTOs/request/response del backend;
- status codes reales;
- manejo actual de 401/refresh y 403-CSRF.

No inventes payloads ni campos. Obtén del código backend integrado los contratos reales de:

- Category;
- AttributeDefinition;
- create/update requests;
- responses;
- identificadores;
- `DataType`;
- slug/key.

## 2. Rutas BFF same-origin

Expón en Next.js rutas same-origin equivalentes bajo:

`/api/admin/categories`

Debe existir cobertura funcional para:

- `GET /api/admin/categories`
- `GET /api/admin/categories/{id}`
- `POST /api/admin/categories`
- `PUT /api/admin/categories/{id}`
- `DELETE /api/admin/categories/{id}`
- `POST /api/admin/categories/{id}/attributes`
- `PUT /api/admin/categories/{id}/attributes/{key}`
- `DELETE /api/admin/categories/{id}/attributes/{key}`

Cada Route Handler debe delegar al endpoint backend correspondiente bajo `/api/v1/admin/categories`.

No expongas la URL de Render al navegador.

Usa `BACKEND_API_URL` server-side ya existente.

## 3. Proxy seguro

Reutiliza el helper/proxy BFF actual si es compatible.

Requisitos:

- reenviar únicamente las cookies de autenticación necesarias al backend;
- no reenviar indiscriminadamente todas las cookies del navegador;
- no reenviar la cookie CSRF al backend salvo que exista una razón real demostrada; CSRF se valida en Browser → BFF;
- preservar método;
- preservar JSON body;
- preservar status code útil del backend;
- preservar body JSON de éxito/error cuando corresponda;
- no transformar `400`, `401`, `403`, `404`, `409` en `200`;
- no filtrar headers sensibles;
- `Cache-Control: no-store` o configuración equivalente para rutas administrativas;
- no crear un proxy genérico abierto que permita alcanzar endpoints backend arbitrarios.

Si implementas un helper común para estas rutas, debe aceptar destinos internos controlados, no URLs suministradas por el cliente.

## 4. Integración con TD-01 CSRF

No implementes un segundo mecanismo CSRF.

Las rutas mutantes nuevas bajo `/api/admin/**` deben quedar automáticamente protegidas por el middleware deny-by-default de TD-01:

- POST
- PUT
- PATCH
- DELETE

Confirma mediante pruebas que:

- GET no necesita CSRF;
- POST/PUT/DELETE sin CSRF válido se rechazan con `403` antes de llegar al proxy;
- con CSRF válido el request alcanza el Route Handler/proxy;
- `403` CSRF no dispara refresh ni retry;
- 401 del backend conserva el comportamiento de refresh existente cuando corresponda.

No añadas excepciones CSRF para estas rutas.

Si descubres que el matcher actual de TD-01 no cubre realmente `/api/admin/**`, corrige únicamente el defecto mínimo y añade regresión; reporta claramente el cambio porque afecta seguridad.

## 5. Cliente frontend reutilizable para US-09

Implementa una capa cliente tipada/reutilizable para que la futura UI no construya fetches manuales.

Ubícala según las convenciones reales del repo, por ejemplo dentro de `frontend/lib/admin/` si encaja.

Debe ofrecer operaciones equivalentes a:

- listar categorías;
- obtener detalle;
- crear;
- actualizar;
- soft-delete;
- agregar atributo;
- actualizar atributo por `Key`;
- retirar atributo por `Key`.

Requisitos:

- llamar únicamente rutas same-origin `/api/admin/...`;
- reutilizar el wrapper HTTP actual;
- usar el helper CSRF existente para writes;
- no duplicar la lógica de refresh;
- no leer JWT/refresh;
- no almacenar tokens en Web Storage;
- tipado basado en contratos reales;
- no acoplar componentes visuales todavía.

No inventes paginación, búsqueda, ordenamiento o filtros que el backend no tenga.

## 6. Tipos compartidos

Define tipos TypeScript necesarios para Category y AttributeDefinition basados exactamente en los DTOs del backend.

No copies entidades EF ni clases de dominio completas.

Incluye únicamente lo que el contrato API expone.

Para `DataType`, refleja exactamente los valores serializados por ASP.NET Core. No asumas si viaja como string o entero: inspecciónalo en configuración/código y tipa en consecuencia.

## 7. Manejo de errores

La capa BFF/cliente debe preservar semántica:

- `400`: validación;
- `401`: sesión ausente/expirada;
- `403`: autorización o CSRF según señal real;
- `404`: categoría/atributo inexistente;
- `409`: conflicto de slug/key;
- `5xx`: error backend.

No conviertas errores en strings genéricos que impidan a la futura UI distinguir validación/conflicto/not-found.

Reutiliza el formato de error existente si el frontend ya tiene una abstracción.

No muestres internals, stack traces o secretos.

## 8. Pruebas obligatorias

Añade/ajusta pruebas que cubran como mínimo:

### BFF GET

- lista: proxy correcto y `200`;
- detalle: id correctamente encaminado;
- anónimo/backend 401 se preserva;
- 404 se preserva;
- no cache.

### BFF writes

- POST categoría reenvía body correcto;
- PUT categoría reenvía body correcto;
- DELETE categoría usa método correcto;
- POST atributo incluye id y body;
- PUT atributo conserva `Key` en path;
- DELETE atributo conserva `Key` en path;
- `409` backend se preserva;
- `400` backend se preserva.

### CSRF

- GET `/api/admin/categories` funciona sin token CSRF cuando hay sesión;
- POST/PUT/DELETE bajo `/api/admin/**` sin token válido → `403`;
- write con CSRF válido atraviesa middleware;
- `403` CSRF → cero refresh y cero retry;
- no se agregó ninguna excepción que debilite TD-01.

### Seguridad del proxy

- solo se reenvían cookies auth permitidas;
- cookie CSRF no se reenvía al backend si no es necesaria;
- no existe parámetro cliente capaz de convertir el BFF en open proxy;
- `BACKEND_API_URL` no aparece en bundle/contrato público.

### Cliente

- usa rutas `/api/admin/...`;
- usa helper CSRF para writes;
- preserva categorías de error relevantes;
- no usa localStorage/sessionStorage para tokens.

No uses Render/Neon/Vercel reales en tests.

## 9. Validaciones

Ejecuta:

- `pnpm lint`
- `pnpm test`
- `pnpm build`

Backend:

Este paso no debe modificar backend. Si lo modifica, revisa el alcance. Solo ejecuta `dotnet test` si hubo un cambio backend estrictamente justificado; en principio no debe existir.

Revisa:

- `git diff`;
- archivos nuevos;
- que no aparezcan secretos;
- que `BACKEND_API_URL` siga siendo server-side;
- que no existan URLs productivas hardcodeadas fuera del ejemplo/configuración prevista;
- que no se haya creado un rewrite genérico.

## 10. Documentación

Actualiza `PROGRESS.md` de forma concisa:

- backend US-09 ya desplegado y validado en Render;
- BFF administrativo de categorías/atributos implementado;
- integración protegida por TD-01 CSRF;
- UI administrativa todavía pendiente;
- US-09 continúa iniciada, no completada;
- siguiente paso: UI admin de categorías y atributos + E2E.

No declares US-09 completada.

## 11. Git

Si todo pasa:

- commit sugerido: `feat(categories): add admin category bff`
- crea PR hacia `main`;
- no hagas merge.

No despliegues producción.

## 12. Criterios de terminación

El paso 11D termina solo si:

1. existen Route Handlers BFF para todo el contrato admin de US-09;
2. Browser no llama Render directamente;
3. `BACKEND_API_URL` permanece server-side;
4. writes quedan cubiertos por TD-01 deny-by-default;
5. GET no requiere CSRF;
6. status codes backend se preservan;
7. no existe open proxy;
8. cliente TypeScript reusable está listo para la UI;
9. pruebas de BFF, CSRF, cookies y errores pasan;
10. `pnpm lint`, `pnpm test` y `pnpm build` pasan;
11. backend y BD no se modifican;
12. no hay secretos;
13. `PROGRESS.md` mantiene US-09 iniciada;
14. PR queda abierto sin merge.

## Salida final de Codex

Devuelve únicamente:

1. Resumen técnico del BFF implementado.
2. Rutas same-origin creadas y su mapping al backend.
3. Cómo se preserva TD-01 CSRF y qué cookies se reenvían.
4. Cliente/tipos reutilizables creados.
5. Status codes/errores preservados.
6. Archivos creados/modificados.
7. Resultado exacto de lint/tests/build.
8. Confirmación de que backend, BD y producción no se modificaron.
9. Rama, commit y PR creados.
10. Riesgos o decisiones que deban revisarse antes de la UI de US-09.

No pegues diffs completos ni archivos enteros.
