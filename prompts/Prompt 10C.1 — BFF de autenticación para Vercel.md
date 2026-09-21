PROMPT 10C.1 — BFF DE AUTENTICACIÓN PARA PRODUCCIÓN VERCEL → RENDER

Config: modelo flagship recomendado · esfuerzo High · categoría seguridad/autenticación + integración de despliegue.

CONTEXTO Y FUENTE DE VERDAD

Trabaja únicamente sobre el repositorio actual de Mueblería y respeta AGENTS.md como política operativa del proyecto. Antes de modificar código, inspecciona como mínimo:

- AGENTS.md
- PROGRESS.md
- frontend/package.json
- frontend/lib/api.ts y módulos relacionados con acceso HTTP
- frontend/middleware.\*
- frontend/app/**/admin/login/**
- frontend/app/**/admin/**
- cualquier Route Handler existente bajo frontend/app/api/\*\*
- configuración/env del frontend relevante
- endpoints de autenticación del backend ASP.NET Core
- configuración real de cookies/JWT del backend
- pruebas existentes de autenticación frontend y backend

No supongas nombres de cookies, rutas, payloads, respuestas ni comportamiento: obtén el contrato real del código existente.

SITUACIÓN ACTUAL VALIDADA

El backend ASP.NET Core está desplegado y operativo en Render:
https://muebleria-api-7gde.onrender.com

Se validó manualmente en producción:

- GET /health → 200 healthy
- /api/v1/auth/me anónimo → 401
- login válido → 200
- cookies → HttpOnly=True y Secure=True
- /me autenticado → 200
- logout → 204
- /me tras logout → 401

La base PostgreSQL administrada está en Neon y funciona correctamente.

Localmente el frontend y backend funcionaron bajo localhost. En producción, Vercel y Render son sitios distintos. Las cookies de autenticación están diseñadas con HttpOnly + Secure + SameSite=Strict. No queremos degradarlas a SameSite=None solamente para hacer funcionar una llamada cross-site desde el navegador.

La arquitectura objetivo del proyecto contempla Next.js como intermediario/BFF para mantener los tokens fuera de JavaScript del navegador.

OBJETIVO

Implementar el cambio mínimo y correcto para que la autenticación del panel administrativo funcione en producción usando Next.js 14 App Router como BFF/proxy de autenticación.

Flujo deseado:

Browser
→ mismo origen Vercel /api/auth/_
→ Next.js Route Handlers server-side
→ backend Render /api/v1/auth/_
→ Neon

El navegador NO debe comunicarse directamente con Render para operaciones de autenticación.

REQUISITOS OBLIGATORIOS

1. Crear o adaptar Route Handlers server-side para el contrato real de autenticación existente. Como mínimo deben cubrir el equivalente funcional de:
   - login
   - me
   - refresh
   - logout

   Usa los nombres/rutas definitivos que correspondan al código real.

2. Introducir una variable exclusivamente server-side:

   BACKEND_API_URL

   Para producción su valor será configurado manualmente en Vercel como:

   https://muebleria-api-7gde.onrender.com

   Para desarrollo local debe poder apuntar al backend local actual.

   NO conviertas esta variable en NEXT*PUBLIC*\* y NO expongas secretos ni tokens al bundle del navegador.

3. Las llamadas de autenticación del cliente deben pasar a rutas relativas same-origin del BFF, por ejemplo /api/auth/\*, en vez de llamar directamente al dominio de Render.

4. Preservar el modelo de seguridad existente:
   - HttpOnly
   - Secure en producción
   - SameSite=Strict
   - tokens fuera de localStorage
   - tokens fuera de sessionStorage
   - tokens inaccesibles para JavaScript del cliente

   NO cambiar a SameSite=None como atajo.
   NO introducir almacenamiento Web Storage.
   NO devolver access/refresh tokens al código cliente si actualmente están encapsulados en cookies.

5. Reenvío de cookies BFF → backend:

   Para me, refresh y logout, el servidor Next.js debe reenviar correctamente al backend las cookies recibidas desde el navegador que el backend necesita para autenticar la petición.

6. Reenvío de Set-Cookie backend → navegador:

   Login, refresh y logout pueden devolver uno o varios encabezados Set-Cookie. Debes inspeccionar el contrato real y reenviarlos correctamente desde los Route Handlers para que las cookies queden asociadas al origen del frontend Vercel, no al dominio onrender.com.

   Presta especial atención a:
   - múltiples Set-Cookie
   - expiración/eliminación en logout
   - Path
   - HttpOnly
   - Secure
   - SameSite

   No combines incorrectamente varios encabezados Set-Cookie en una sola cookie.

   Si el Path emitido por el backend es incompatible con las rutas /api/auth/\* del frontend, resuélvelo de la manera mínima y segura. Documenta exactamente qué normalización realizaste y por qué. No inventes cambios si el Path actual ya funciona.

7. Preservar status codes y contratos útiles del backend. Ejemplos esperados según el comportamiento ya validado:
   - credenciales inválidas → 401
   - me anónimo → 401
   - login válido → 200
   - logout válido → 204

   No conviertas artificialmente todos los errores en 200.

8. Evitar caching en rutas de autenticación y respuestas sensibles. Usa la configuración apropiada para Next.js 14/App Router según el código actual.

9. Protección de /admin:

   Revisa el middleware/guard existente. Debe seguir existiendo una verificación real de sesión y no degradarse a “si existe una cookie, permitir acceso”.

   Puedes adaptar middleware, server component/layout o el mecanismo actual si es necesario, pero el resultado debe validar la sesión real con el backend de forma server-side.

   Selecciona la solución mínima compatible con Next.js 14 y explica brevemente la decisión en el reporte final.

10. CORS:

No abras CORS a \* y no relajes la política del backend para compensar este cambio. Las llamadas BFF → Render son server-to-server y no dependen de CORS del navegador.

No modifiques CORS salvo que el código real demuestre una necesidad concreta distinta; si ocurre, detente y repórtalo antes de hacer un cambio de seguridad de alcance mayor.

11. CSRF:

No amplíes este ticket a implementar todo el mecanismo double-submit CSRF pendiente para los futuros CRUD administrativos de Sprint 1. Mantén registrada esa deuda técnica si ya figura en PROGRESS.md. No la elimines ni declares resuelta.

12. Secretos:

No solicites, muestres, imprimas, copies ni hardcodees:

- credenciales del administrador
- JWT SigningKey
- connection string de Neon
- valores de cookies
- tokens

Usa valores ficticios solamente en archivos .example cuando corresponda.

13. Plataformas externas:

NO uses navegador ni automatización para:

- Vercel
- Render
- Neon
- GitHub UI

No crees proyectos ni cambies variables desde dashboards. El usuario realizará manualmente esos pasos después.

14. Mantén el alcance. No refactorices componentes ajenos a autenticación/BFF y no cambies backend, esquema de BD o migraciones salvo que sea estrictamente necesario para corregir un defecto descubierto. Si detectas que sería necesario un cambio de backend con impacto de seguridad, detente, explica el motivo y espera autorización.

VARIABLES Y ARCHIVOS DE ENTORNO

Actualiza únicamente la documentación/ejemplos necesarios para dejar claro:

BACKEND_API_URL=http://localhost:5223

como ejemplo local, sin comprometer valores reales.

No commitees .env.local ni secretos.

Si NEXT_PUBLIC_API_URL todavía es necesaria para otras funcionalidades públicas, no la elimines sin demostrar que ya no tiene consumidores. Para autenticación, el navegador debe dejar de depender de ella.

PRUEBAS MÍNIMAS

Añade o actualiza pruebas suficientes para demostrar al menos:

A. login BFF

- reenvía método/body correcto al backend
- devuelve el status correcto
- propaga correctamente Set-Cookie

B. me BFF

- reenvía las cookies entrantes al backend
- preserva 200 autenticado y 401 no autenticado

C. refresh BFF

- reenvía cookies
- procesa correctamente cookies rotadas/nuevos Set-Cookie

D. logout BFF

- reenvía la sesión
- preserva 204
- propaga las cookies de expiración/revocación

E. cliente frontend

- usa rutas same-origin para auth
- no almacena JWT/tokens en localStorage/sessionStorage

F. guard /admin

- una sesión inválida/no autenticada no obtiene acceso
- no se limita a comprobar la mera presencia de una cookie

No introduzcas pruebas que requieran secretos reales de Render/Neon.

VALIDACIONES OBLIGATORIAS ANTES DE FINALIZAR

Desde el repositorio ejecuta y deja resultado explícito de:

Frontend:

- pnpm lint
- pnpm test
- pnpm build

Backend:

- dotnet test

Si algún comando ya existente difiere por el package.json/solution real, usa el equivalente correcto y explícitalo.

También revisa que no aparezcan secretos en git diff ni archivos nuevos rastreados.

GIT Y DOCUMENTACIÓN

Sigue GitHub Flow y la política de AGENTS.md.

Si el working tree está limpio y la rama actual es main, crea una rama descriptiva, preferentemente:

feat/sprint0-bff-auth

No hagas merge a main.

Actualiza PROGRESS.md con:

- implementación 10C.1
- arquitectura BFF elegida
- BACKEND_API_URL como variable requerida para Vercel
- pruebas ejecutadas
- que la configuración manual de Vercel queda pendiente para el usuario
- que CSRF para futuros writes administrativos continúa pendiente si ya estaba registrado

No pegues secretos ni URLs con credenciales.

CRITERIOS DE TERMINACIÓN

El ticket puede considerarse terminado solo si:

1. El navegador ya no necesita llamar directamente a Render para login/me/refresh/logout.
2. Las cookies de autenticación pueden pertenecer al mismo origen del frontend en Vercel.
3. Se mantienen HttpOnly + Secure + SameSite=Strict.
4. No existen tokens en Web Storage ni accesibles al cliente.
5. El guard de /admin continúa haciendo validación real de sesión.
6. login/me/refresh/logout tienen pruebas del proxy/BFF.
7. pnpm lint pasa.
8. pnpm test pasa.
9. pnpm build pasa.
10. dotnet test pasa.
11. No se han añadido secretos al repositorio.
12. PROGRESS.md queda actualizado.

SALIDA FINAL DE CODEX

No devuelvas diffs completos ni pegues archivos enteros. Responde únicamente con:

1. Resumen técnico breve de la solución implementada.
2. Lista de archivos creados/modificados.
3. Explicación breve de cómo se gestionan ahora cookies y Set-Cookie.
4. Resultado exacto de lint/tests/build.
5. Variables que el usuario deberá configurar manualmente en Vercel, SOLO los nombres y valores no sensibles conocidos públicamente.
6. Pasos manuales mínimos que quedan para el usuario.
7. Rama y commit creados, si corresponde.
8. Riesgos o pendientes reales detectados.

No navegues Vercel ni Render. No despliegues. No hagas merge. Detente al terminar la implementación y validación local.
