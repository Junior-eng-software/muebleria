# Prompt Codex Sprint 1 — Paso 11E-C1 — Corrección del binding CSRF en rutas administrativas

**Herramienta:** Codex  
**Config:** modelo flagship recomendado · esfuerzo High · categoría seguridad/BFF/CSRF/regresión.

## Objetivo

Corregir el defecto detectado durante la validación E2E de US-09 en producción:

`POST /api/admin/categories` devuelve `403 CSRF_VALIDATION_FAILED` aun cuando:

- el usuario acaba de iniciar sesión correctamente;
- `/api/auth/me` responde 200 y devuelve rol `Admin`;
- `X-CSRF-Token` está presente;
- la cookie `muebleria_csrf` está presente;
- el valor del header coincide exactamente con la cookie CSRF.

La inspección real de cookies en producción confirmó:

- `muebleria_access` → `Path=/`
- `muebleria_csrf` → `Path=/`
- `muebleria_refresh` → `Path=/api/auth`
- existe una sola cookie `muebleria_refresh`.

TD-01 fue implementado con Signed Double-Submit HMAC ligado a la cookie HttpOnly de refresh. Ese binding es incompatible con la protección de `/api/admin/**`, porque una cookie con `Path=/api/auth` no debe formar parte de las requests a `/api/admin/**`.

La corrección debe preservar el alcance restringido de la cookie refresh. **NO amplíes `muebleria_refresh` a `Path=/` como solución.**

## 0. Precondiciones

Antes de modificar código:

1. Lee `AGENTS.md` y `PROGRESS.md`.
2. Verifica `main` contra `origin/main`.
3. Confirma que:
   - TD-01 está integrado;
   - PR #11 de integración funcional US-09 está integrado si ya forma parte de `main`;
   - el código actual reproduce conceptualmente el binding CSRF contra refresh;
   - `muebleria_refresh` sigue configurada con `Path=/api/auth`;
   - `muebleria_access` está disponible con `Path=/`.
4. Si el código actual no coincide con esos hechos, detente y reporta la discrepancia antes de cambiar la arquitectura.

Crea una rama, preferentemente:

`fix/us09-csrf-binding-admin`

No hagas merge.

No navegues ni modifiques Vercel, Render, Neon o GitHub UI.

## 1. Diagnóstico obligatorio

Inspecciona como mínimo:

- módulo server-side que genera/firma CSRF;
- middleware que verifica CSRF;
- constantes/nombres/path de cookies;
- login BFF;
- refresh BFF;
- `/api/auth/csrf`;
- logout BFF;
- helper cliente CSRF;
- pruebas de TD-01;
- middleware matcher de `/api/admin/**`;
- pruebas de US-09 BFF/UI.

Confirma:

1. qué cookie usa actualmente como binding HMAC;
2. qué cookies son realmente accesibles al middleware de `/api/admin/**`;
3. por qué una request válida de admin termina en `CSRF_VALIDATION_FAILED`.

No soluciones el problema ocultándolo con una excepción CSRF.

## 2. Decisión técnica requerida

Usa como binding del Signed Double-Submit una credencial HttpOnly que esté disponible en las rutas administrativas protegidas.

Para la arquitectura actual, la solución mínima preferida es:

`muebleria_access`

Razones:

- es HttpOnly;
- es Secure en producción;
- tiene `Path=/`;
- acompaña las requests autenticadas a `/api/admin/**`;
- cambia cuando se renueva la sesión/access token, permitiendo rotar también CSRF;
- evita ampliar la superficie de la refresh cookie.

Mantén `muebleria_refresh` restringida a:

`Path=/api/auth`

NO:

- cambies refresh a `Path=/`;
- vuelvas legible el access token desde JavaScript;
- copies el access token dentro de `muebleria_csrf`;
- incluyas JWT o claims sensibles en el token CSRF visible.

El valor de `muebleria_access` puede usarse únicamente server-side como material de binding, preferentemente mediante hash/HMAC interno según el diseño actual.

Conserva el secreto dedicado `CSRF_SECRET`.

## 3. Formato Signed Double-Submit

Preserva el formato de token existente si puede corregirse sin ruptura innecesaria.

El token debe continuar:

- firmado con HMAC-SHA-256;
- usando nonce criptográficamente seguro;
- ligado a la sesión actual;
- verificable stateless;
- sin revelar el access token;
- con cookie CSRF `HttpOnly=false`, `Secure` en producción, `SameSite=Strict`, `Path=/`, sin `Domain`.

La verificación debe seguir usando primitivas criptográficas seguras del runtime.

No rebajes a naive `cookie == header`.

## 4. Login

Tras login válido:

1. procesa las cookies de auth devueltas por backend según el BFF existente;
2. identifica la nueva `muebleria_access`;
3. genera CSRF firmado ligado a esa access cookie;
4. emite `muebleria_csrf`.

No cambies el contrato de login ni expongas tokens al cliente.

## 5. Refresh

El access token cambia durante refresh, por tanto el CSRF ligado al access anterior deja de ser válido deliberadamente.

Después de un refresh exitoso:

1. procesa la nueva `muebleria_access`;
2. genera un nuevo CSRF ligado al access nuevo;
3. reemplaza la cookie `muebleria_csrf`;
4. asegura que el cliente utilice el token nuevo en siguientes writes.

Añade una regresión que demuestre:

- token CSRF anterior + access nuevo → 403;
- token CSRF nuevo + access nuevo → válido.

No generes loops de refresh ante 403.

## 6. Middleware `/api/admin/**`

La validación deny-by-default debe continuar para POST/PUT/PATCH/DELETE.

El middleware debe validar:

1. existencia de cookie CSRF;
2. existencia del header `X-CSRF-Token`;
3. igualdad esperada header/cookie según el diseño;
4. firma HMAC;
5. binding contra la `muebleria_access` recibida en la request.

Una request administrativa válida NO debe depender de que `muebleria_refresh` sea enviada fuera de `/api/auth`.

Si falta access/session válida, conserva la semántica apropiada existente sin convertir fallos CSRF en refresh loops.

## 7. `/api/auth/csrf`

Revisa el endpoint de recuperación.

Debe:

- autenticar una sesión real;
- emitir/reemitir CSRF ligado a la `muebleria_access` actual;
- ser `no-store`;
- devolver 401 si no existe sesión válida;
- no ejecutar writes de negocio.

Si para recuperar una sesión con access expirado el flujo existente necesita refresh, reutiliza la infraestructura actual y asegúrate de que, tras renovar access, el CSRF quede ligado al access nuevo.

No introduzcas una segunda implementación de refresh.

## 8. Logout

Logout continúa protegido por CSRF.

Debe validar el token contra la `muebleria_access` actual.

Si CSRF es válido:

- logout conserva su comportamiento actual;
- se limpian cookies auth y CSRF.

Si CSRF falla:

- 403;
- no revocar sesión;
- no limpiar cookies auth.

No amplíes el path de refresh.

## 9. Pruebas de regresión obligatorias

Añade/ajusta pruebas para demostrar explícitamente:

### Caso que falló en producción

Una request equivalente a:

- ruta `/api/admin/categories`;
- access presente;
- csrf cookie presente;
- `X-CSRF-Token` presente e igual a cookie;
- refresh ausente por diseño porque su Path es `/api/auth`;
- token firmado correctamente contra access;

debe atravesar CSRF y llegar al handler/proxy.

Esta prueba es obligatoria y debe modelar la semántica real del navegador; no inyectes artificialmente refresh en `/api/admin`.

### Path de cookies

Confirma por pruebas/configuración:

- access → `/`;
- csrf → `/`;
- refresh → `/api/auth`.

Añade una regresión que evite que alguien “arregle” el defecto cambiando refresh a `/`.

### Casos adicionales

- token firmado contra access diferente → 403;
- firma manipulada → 403;
- header/cookie distintos → 403;
- access ausente → rechazo apropiado;
- GET admin sigue sin requerir CSRF;
- login emite CSRF válido para access actual;
- refresh rota access + CSRF;
- CSRF antiguo tras refresh → 403;
- CSRF nuevo tras refresh → válido;
- `/api/auth/csrf` reemite contra access actual;
- logout válido funciona;
- logout CSRF inválido → 403 sin limpiar sesión;
- `403 CSRF_VALIDATION_FAILED` → cero refresh y cero retry automático.

Mantén verdes las pruebas US-09 BFF/UI.

## 10. No ocultar la causa con UI

El mensaje visual “No tienes permiso para realizar esta operación” puede estar siendo usado para cualquier 403.

No conviertas este ticket en un rediseño de errores.

Si ya existe una señal `CSRF_VALIDATION_FAILED`, realiza únicamente el ajuste mínimo para que el frontend pueda distinguir CSRF de un 403 de autorización si esa distinción es necesaria y no está ya implementada.

El objetivo principal es corregir la validación, no maquillar el error.

## 11. Seguridad

Debe permanecer intacto:

- BFF same-origin;
- `SameSite=Strict`;
- cookies auth HttpOnly;
- CSRF cookie no-HttpOnly;
- `CSRF_SECRET` server-side;
- `BACKEND_API_URL` server-side;
- refresh restringida a `/api/auth`;
- no Web Storage para auth;
- no llamadas directas Browser → Render;
- deny-by-default en `/api/admin/**`;
- backend sin validación CSRF decorativa.

No modifiques CORS.

No modifiques backend.

No modifiques BD/migraciones.

## 12. Validaciones

Ejecuta:

- `pnpm lint`
- `pnpm test`
- `pnpm build`

Backend no debe modificarse.

Revisa:

- `git diff`;
- paths de cookies;
- ausencia de secretos;
- ausencia de URLs productivas hardcodeadas;
- ausencia de excepciones CSRF nuevas;
- ausencia de cambio de `muebleria_refresh` a `Path=/`.

## 13. Documentación

Actualiza `PROGRESS.md` de forma mínima:

- durante 11E-C producción se detectó `CSRF_VALIDATION_FAILED` en writes admin;
- causa raíz: binding CSRF a refresh incompatible con `Path=/api/auth` para `/api/admin/**`;
- corrección: binding a access HttpOnly disponible en `Path=/`;
- refresh conserva su path restringido;
- validaciones locales realizadas;
- E2E de US-09 debe reiniciarse/reanudarse después del merge/deploy;
- US-09 continúa iniciada, no completada.

No declares US-09 completada.

No cambies todavía la heurística Antigravity/Codex en `AGENTS.md`.

## 14. Git

Si todo pasa:

- commit sugerido:
  `fix(security): bind csrf to access session`
- crea PR hacia `main`;
- no hagas merge.

No despliegues manualmente producción.

## 15. Criterios de terminación

El fix solo termina si:

1. la causa raíz está confirmada en código;
2. CSRF deja de depender de refresh en `/api/admin/**`;
3. refresh permanece `Path=/api/auth`;
4. signed double-submit sigue ligado a una sesión HttpOnly;
5. binding usa access server-side sin exponerlo;
6. login emite CSRF ligado al access nuevo;
7. refresh rota access y CSRF coherentemente;
8. admin writes válidos pasan sin refresh cookie;
9. tokens antiguos tras refresh fallan;
10. 403 CSRF no causa refresh/retry;
11. tests incluyen reproducción exacta del defecto de producción;
12. lint/tests/build pasan;
13. backend/BD no cambian;
14. no hay secretos;
15. PR queda abierto sin merge;
16. US-09 sigue pendiente de revalidación E2E.

## Salida final de Codex

Devuelve únicamente:

1. Causa raíz confirmada.
2. Corrección técnica implementada.
3. Confirmación de paths finales de access/csrf/refresh.
4. Comportamiento de login, refresh, recuperación CSRF y logout después del fix.
5. Prueba específica que reproduce y evita el bug de `/api/admin/**`.
6. Archivos creados/modificados.
7. Resultado exacto de lint/tests/build.
8. Confirmación de que backend, BD, CORS y producción no se modificaron.
9. Rama, commit y PR creados.
10. Riesgos o pasos necesarios para reanudar 11E-C.

No pegues tokens, cookies, secretos, archivos completos ni diffs extensos.
