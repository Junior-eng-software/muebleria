# Prompt 11A v2 — TD-01: CSRF signed double-submit en el BFF

**Config:** modelo flagship recomendado · esfuerzo High · categoría seguridad/autenticación/BFF.

## Objetivo

Implementa `TD-01`, deuda técnica heredada de US-08, como prerrequisito de seguridad antes de habilitar operaciones administrativas autenticadas de escritura en Sprint 1.

La arquitectura real es:

`Browser → Next.js BFF (Vercel) → ASP.NET Core API (Render) → PostgreSQL (Neon)`

La protección CSRF debe aplicarse en el salto **Browser → BFF**, porque ahí coexisten:

- la cookie que el navegador envía automáticamente;
- el token que JavaScript same-origin lee de una cookie CSRF no-HttpOnly y replica explícitamente en un header.

No implementes una validación CSRF decorativa en el backend que simplemente compare valores que el propio BFF acaba de copiar.

La solución objetivo es **Signed Double-Submit Cookie**, no naive double-submit.

---

## 0. Precondición de Git y planificación

Antes de modificar archivos:

1. Lee `AGENTS.md` y `PROGRESS.md`.
2. Verifica que `main` esté actualizado con `origin/main`.
3. Verifica que el cierre documental de Sprint 0 (PR #5) ya esté integrado.
4. Si PR #5 no está integrado o `main` está desactualizado, no implementes sobre una base obsoleta: reporta y detente.

Si todo está correcto:

- crea una rama descriptiva, preferentemente `feat/td01-csrf`;
- no hagas merge a `main`.

Registra en `PROGRESS.md`:

- `TD-01 — Protección CSRF para writes administrativos`;
- origen: deuda técnica heredada de US-08;
- estimación de referencia: `3 PH`, solo si esa unidad es coherente con la planificación existente; si el repositorio usa otra unidad, conserva la unidad existente y no conviertas arbitrariamente;
- bloquea los writes administrativos de US-09;
- consume capacidad del Sprint 1;
- no descomprometas automáticamente US-10 completo: conserva el alcance real del roadmap, que indica US-09 e inicio de US-10, y registra el impacto de capacidad sin inventar un compromiso que no exista.

No marques US-09 como completada ni implementes funcionalidades de negocio en este ticket.

---

## 1. Inspección obligatoria antes de codificar

Inspecciona el contrato real y no supongas nombres de cookies, rutas, payloads o status codes.

Como mínimo revisa:

- `AGENTS.md`
- `PROGRESS.md`
- `frontend/package.json`
- `frontend/lib/api.ts`
- `frontend/lib/auth-cookies.ts`
- `frontend/app/api/**`
- `frontend/middleware.ts`
- login/logout/refresh/me reales
- configuración de cookies del backend ASP.NET Core
- autenticación real utilizada por Render
- `next.config.*`
- `vercel.json` si existe
- rewrites, proxies o redirects existentes
- cualquier mecanismo que pueda permitir que `/api/*` salte los Route Handlers del BFF
- pruebas frontend/backend de autenticación y BFF

Confirma explícitamente:

1. cómo llegan hoy las credenciales desde el BFF a Render: cookies reenviadas, `Authorization: Bearer` u otro mecanismo;
2. que el navegador de producción no dispone de una ruta/rewrite que permita saltarse el BFF para writes administrativos;
3. si el backend expuesto directamente en Render tiene alguna superficie CSRF real en navegador.

No cambies el backend por especulación. Si detectas un bypass real que requiera una modificación arquitectónica significativa, detente y repórtalo antes de implementarla.

---

## 2. Diseño CSRF obligatorio

### Punto de validación

El **BFF es el punto primario y obligatorio de validación CSRF**.

No reenvíes cookie+header al backend para que el backend “valide” el double-submit si esa validación no aporta protección real.

El backend puede seguir autenticando las solicitudes server-to-server como lo hace actualmente, pero CSRF se decide antes de que el BFF reenvíe un write.

### Patrón

Implementa **Signed Double-Submit Cookie** con HMAC y binding a la sesión autenticada.

No uses la variante ingenua de:

`cookie == header`

como única garantía.

El token CSRF debe:

- incluir entropía criptográficamente segura;
- estar firmado con HMAC;
- estar ligado a una credencial/identificador de sesión HttpOnly real de la sesión actual;
- ser verificable de forma stateless;
- no requerir cambios de base de datos.

Inspecciona las cookies reales de autenticación y selecciona como binding una cookie de sesión adecuada. Preferentemente usa la sesión/refresh opaca estable si el contrato actual lo permite. No expongas su valor al navegador ni lo copies a la cookie CSRF.

### Secreto dedicado

Introduce un secreto server-side dedicado:

`CSRF_SECRET`

Requisitos:

- solo servidor Next.js/Vercel;
- nunca `NEXT_PUBLIC_*`;
- no reutilizar `Jwt__SigningKey`;
- no hardcodearlo;
- no commitear su valor;
- documentarlo en `.env.example` únicamente con placeholder;
- el usuario configurará el valor real manualmente en Vercel después del merge.

Usa una clave con entropía suficiente para HMAC; no generes ni imprimas el secreto real en la salida.

### Cookie CSRF

Si no existe una convención previa adecuada, usa un nombre estable y explícito.

Propiedades:

- `HttpOnly=false`, porque el cliente necesita leerla para construir el header;
- `Secure=true` en producción;
- `SameSite=Strict`;
- `Path=/`;
- sin `Domain`;
- vida útil alineada con la sesión refresh actual, no con un número mágico duplicado. Si el refresh actual dura 7 días, conserva esa semántica derivándola de la configuración/metadata existente cuando sea razonable.

La cookie CSRF no debe contener JWT, refresh token, email, roles, connection strings ni otros datos sensibles.

### Header

Usa:

`X-CSRF-Token`

El valor enviado en el header debe corresponder exactamente al token CSRF legible por el cliente.

### Comparación/verificación

Usa primitivas criptográficas apropiadas al runtime.

- En Middleware/Edge, prefiere Web Crypto (`crypto.subtle.verify`) para verificación HMAC.
- Si la lógica termina en runtime Node, usa primitivas equivalentes y comparación temporalmente segura (`crypto.timingSafeEqual`) donde corresponda.

No implementes comparaciones criptográficas sensibles con igualdad de strings ingenua si la plataforma ofrece primitivas adecuadas.

---

## 3. Cobertura deny-by-default

El objetivo es que un desarrollador no pueda crear accidentalmente una nueva ruta administrativa mutante y olvidar CSRF.

Implementa una protección **centralizada y deny-by-default** para los métodos mutantes protegidos:

- POST
- PUT
- PATCH
- DELETE

sobre el espacio de rutas administrativas/BFF que corresponda al código real.

Preferencia: `middleware.ts` o mecanismo central equivalente compatible con Next.js 14 que intercepte automáticamente los writes protegidos antes del Route Handler.

No implementes únicamente llamadas manuales a `validateCsrf()` dentro de cada handler si eso permite olvidar la validación en una ruta nueva.

Deben quedar fuera de esta protección únicamente excepciones deliberadas y documentadas, por ejemplo:

- login inicial;
- endpoint seguro de recuperación/emisión de CSRF;
- cualquier otra excepción que esté técnicamente justificada por el flujo real.

GET/HEAD/OPTIONS no deben exigir CSRF.

Incluye un test que pruebe explícitamente el objetivo real:

> una ruta administrativa mutante nueva/no enumerada explícitamente, sin CSRF, es rechazada por la protección central.

Ese test debe demostrar que la cobertura es deny-by-default y no una lista frágil de endpoints conocidos.

---

## 4. Ciclo de vida del token

### Login

Tras un login exitoso:

- preserva las cookies HttpOnly de autenticación existentes;
- emite un nuevo token CSRF firmado y ligado a la sesión recién autenticada;
- devuelve la cookie CSRF con las propiedades definidas arriba.

No expongas JWT/refresh token al cliente.

### Refresh

Cuando el refresh/rotación de sesión cambie la credencial a la que está ligado el CSRF:

- rota/reemite el token CSRF;
- conserva consistencia entre la sesión nueva y el binding criptográfico.

No mantengas un token firmado contra una sesión anterior si deja de ser válido.

### Recuperación segura cuando falta CSRF

Una sesión válida no debe quedar permanentemente inutilizable si la cookie CSRF desaparece.

Implementa un flujo seguro same-origin, por ejemplo:

`GET /api/auth/csrf`

o la ruta equivalente que encaje con el código real.

Ese endpoint:

- debe ser `no-store`;
- debe validar que existe una sesión realmente autenticada;
- si la sesión es válida, reemitir un token CSRF ligado a esa sesión;
- si no existe sesión válida, devolver 401;
- no ejecutar ningún write de negocio.

Nunca hagas:

`write sin CSRF → generar CSRF → ejecutar el mismo write`

La recuperación debe ser separada.

El helper cliente puede asegurarse de que exista token **antes** de enviar el write. Si falta:

1. llama una vez al endpoint seguro de CSRF;
2. obtiene la nueva cookie;
3. realiza el write con cookie + `X-CSRF-Token`.

### Logout

Logout **sí requiere CSRF válido** porque un logout forzado también es una acción CSRF.

Flujo:

- el helper debe asegurarse primero de tener token CSRF;
- envía logout con cookie + `X-CSRF-Token`;
- si CSRF es válido y logout tiene éxito, limpia tanto las cookies de autenticación como la cookie CSRF.

Si CSRF falla:

- devuelve 403;
- NO revoca la sesión;
- NO limpia las cookies de autenticación;
- NO conviertas el fallo en un logout exitoso.

La recuperación del token debe hacerse por el flujo seguro anterior y luego el usuario/cliente puede volver a intentar logout.

---

## 5. Semántica de errores

Un fallo CSRF debe devolver:

`403 Forbidden`

No uses 401 para CSRF.

La razón es mantener separadas:

- autenticación ausente/expirada → 401;
- solicitud autenticada pero inválida por CSRF → 403.

El cliente existente tiene lógica de refresh ante 401. Por tanto:

- un 403 CSRF NO debe iniciar refresh;
- un 403 CSRF NO debe provocar reintentos automáticos infinitos;
- no debe existir el ciclo `403/401 → refresh → mismo fallo → refresh...`.

Añade un test explícito:

> `403` por CSRF produce cero llamadas de refresh y cero reintentos automáticos del write.

Si necesitas distinguir un 403 CSRF de otros 403 legítimos, usa una señal estable y no sensible, por ejemplo un código de error de aplicación, sin filtrar secretos.

---

## 6. Helper frontend reutilizable

Deja una abstracción reutilizable para los futuros writes administrativos de Sprint 1.

Debe:

- leer únicamente la cookie CSRF no-HttpOnly;
- nunca leer cookies HttpOnly de auth;
- adjuntar `X-CSRF-Token` solo a métodos mutantes protegidos;
- asegurar/reemitir CSRF mediante el endpoint seguro cuando la cookie falta;
- no almacenar CSRF ni JWT en `localStorage` o `sessionStorage`;
- no activar refresh por un fallo CSRF 403;
- no entrar en loops de retry.

No implementes todavía:

- `Category`
- `AttributeDefinition`
- productos
- fotos
- CRUD de US-09
- CRUD de US-10

---

## 7. Rewrites/proxy y bypass del BFF

Audita explícitamente:

- `next.config.*`
- `vercel.json`
- Route Handlers
- rewrites
- proxies
- cualquier `/api/*` genérico

La implementación solo es aceptable si los writes administrativos del navegador atraviesan el punto de validación CSRF del BFF.

No debe existir un rewrite de Vercel que permita:

`Browser → /api/... → Render`

saltándose la validación.

Si existe uno:

- corrígelo si la solución es local, mínima y obviamente segura;
- si eliminarlo cambia una decisión arquitectónica relevante o rompe funcionalidad existente, detente y reporta antes de continuar.

---

## 8. Backend Render: inspección, no validación decorativa

Inspecciona cómo autentica el backend las solicitudes provenientes del BFF.

Si el backend recibe credenciales únicamente de forma server-to-server y el navegador no puede enviar las cookies de Vercel directamente a Render, documenta esa conclusión y no dupliques CSRF allí.

Si descubres que el backend acepta autenticación ambiental del navegador de una forma que sí crea superficie CSRF directa:

- identifica exactamente el mecanismo;
- revisa `Origin`/CORS/cookies relevantes;
- no introduzcas una solución improvisada;
- si requiere cambiar el contrato de seguridad, detente y solicita autorización.

No abras CORS a `*`.

---

## 9. Pruebas mínimas obligatorias

Añade/actualiza pruebas que demuestren, como mínimo:

1. login exitoso emite CSRF firmado;
2. el token está ligado a la sesión real;
3. token manipulado o firma inválida → 403;
4. cookie + header válidos → el write atraviesa la capa CSRF;
5. falta header → 403;
6. falta cookie → 403 en un write directo;
7. cookie/header distintos → 403;
8. token válido de otra sesión → 403;
9. GET autenticado no exige CSRF;
10. login continúa funcionando;
11. refresh rota/reemite CSRF cuando corresponde;
12. endpoint de recuperación CSRF:
    - sesión válida → emite token;
    - sin sesión → 401;
13. logout con CSRF válido conserva su contrato exitoso;
14. logout sin CSRF → 403 y NO limpia/revoca sesión;
15. helper cliente obtiene CSRF antes de un write si la cookie falta;
16. helper añade `X-CSRF-Token` únicamente donde corresponde;
17. 403-CSRF → cero refresh y cero retry automático;
18. JWT/refresh siguen fuera de Web Storage y de JavaScript cliente;
19. una ruta mutante protegida nueva/no enumerada explícitamente queda bloqueada sin CSRF;
20. no existe bypass mediante rewrites/proxy conocido.

No uses Render, Neon o Vercel reales en tests automatizados.

---

## 10. Validaciones obligatorias

Ejecuta los comandos reales del repositorio y reporta resultados exactos.

Frontend:

- `pnpm lint`
- `pnpm test`
- `pnpm build`

Backend:

- `dotnet test`

Si los comandos reales difieren, usa los equivalentes definidos por el repositorio y explícalo.

Revisa también:

- `git diff`
- archivos nuevos
- `.env*`
- logs/tests

y confirma que no exista ningún secreto real rastreado.

No necesitas ejecutar migraciones porque este ticket no modifica BD.

---

## 11. Documentación

Actualiza `PROGRESS.md` para registrar:

- inicio de Sprint 1;
- `TD-01` como deuda heredada de US-08;
- estimación/capacidad según la convención real del proyecto;
- CSRF signed double-submit implementado en el BFF;
- validación deny-by-default;
- `CSRF_SECRET` como variable server-side pendiente de configuración manual en Vercel;
- ciclo de login/refresh/recuperación/logout;
- resultado de pruebas;
- auditoría de rewrites/proxy;
- US-09 como siguiente ticket funcional;
- impacto de TD-01 sobre la capacidad restante del Sprint 1.

No declares US-09 iniciada/completada si este ticket no la implementa.

Si existe un documento de backlog/roadmap editable dentro del repositorio que ya registra deuda técnica con IDs, actualízalo de forma mínima. Si no existe, no inventes un archivo nuevo solo para ello.

---

## 12. Variables de entorno

Actualiza `.env.example` o el archivo equivalente sin secretos reales.

Debe documentar:

`CSRF_SECRET=<server-side-random-secret>`

No uses `NEXT_PUBLIC_CSRF_SECRET`.

No cambies manualmente Vercel, Render o Neon.

La configuración real de `CSRF_SECRET` en Vercel queda pendiente para el usuario después del merge.

---

## 13. Restricciones

- No cambiar `SameSite=Strict` por `None`.
- No mover JWT/refresh a Web Storage.
- No volver legibles por JavaScript las cookies de autenticación.
- No reutilizar `Jwt__SigningKey` como secreto CSRF.
- No modificar esquema de BD.
- No crear migraciones.
- No implementar US-09 ni US-10.
- No abrir CORS.
- No automatizar Vercel, Render, Neon o GitHub UI.
- No desplegar.
- No hacer merge.
- No imprimir tokens, cookies de auth, contraseñas o secretos.
- No crear una validación backend que solo compare valores copiados por el BFF y llamarla “protección CSRF”.

---

## 14. Git

Si las validaciones pasan:

- commit sugerido: `feat(security): add signed csrf protection`
- crea PR hacia `main`;
- no hagas merge.

---

## 15. Criterios de terminación

`TD-01` solo puede considerarse terminado si:

1. CSRF se valida en Browser → BFF.
2. El patrón es signed double-submit con HMAC.
3. El token está ligado a una sesión autenticada real.
4. Existe `CSRF_SECRET` dedicado server-side.
5. Los writes protegidos son deny-by-default.
6. Los fallos CSRF devuelven 403.
7. 403-CSRF nunca dispara refresh.
8. Existe recuperación segura del token perdido.
9. Logout requiere CSRF válido y no destruye la sesión ante fallo.
10. Login/refresh/me/health continúan funcionando.
11. No existe un rewrite/proxy conocido que permita saltarse la protección.
12. Las pruebas incluyen una ruta mutante nueva/no enumerada.
13. `pnpm lint`, `pnpm test`, `pnpm build` y `dotnet test` pasan.
14. No hay cambios de BD/migraciones.
15. No hay secretos en Git.
16. `PROGRESS.md` registra TD-01 y su impacto de capacidad.

---

## Salida final de Codex

Devuelve únicamente:

1. Resumen técnico del diseño implementado.
2. Punto exacto de validación y mecanismo deny-by-default.
3. Cómo se genera, firma, liga a sesión, rota y recupera el token.
4. Semántica de login, refresh, 403-CSRF y logout.
5. Resultado de la auditoría de rewrites/proxy y exposición directa de Render.
6. Archivos creados/modificados.
7. Resultado exacto de lint/tests/build.
8. Confirmación de que no hubo cambios de BD/migraciones ni secretos.
9. Variable que el usuario debe configurar manualmente en Vercel, solo su nombre.
10. Rama, commit y PR creados.
11. Riesgos o pendientes reales antes de US-09.

No pegues diffs completos ni archivos enteros.
