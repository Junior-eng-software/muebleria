Continuamos con el Sprint 0 del proyecto Mueblería.

CONFIGURACIÓN DE EJECUCIÓN

- Modelo: flagship recomendado disponible en Codex.
- Esfuerzo: High.
- Categoría: despliegue / infraestructura operativa.
- Paso actual: 10B — backend ASP.NET Core en Render.

Antes de modificar código, Git o infraestructura, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`
- `backend/Dockerfile`
- `backend/.env.docker.example`
- configuración real de CORS
- configuración JWT/Identity
- `Muebleria.Infrastructure/DependencyInjection.cs`
- configuración del health check
- migraciones existentes

No reconstruyas el historial de pasos anteriores si ya está documentado.

OBJETIVO

Provisionar y validar el primer backend remoto del proyecto en Render usando el contenedor Docker ya probado.

Debe quedar:

- servicio Web Service en Render;
- región alineada con Neon;
- backend ejecutándose desde Docker;
- conexión Render → Neon;
- secretos/configuración cargados exclusivamente mediante variables del proveedor;
- `/health` remoto respondiendo 200;
- autenticación básica operativa por HTTPS;
- cookies conservando configuración segura de producción;
- cero migraciones automáticas;
- logs accesibles sin filtrar secretos.

NO desplegar todavía el frontend en Vercel.

METODOLOGÍA

Inspect → Verify Git → Inspect Render State → Plan → Provision → Configure Secrets → Deploy → Validate → Update Technical Memory

1. VERIFICACIÓN GIT

Antes de tocar Render:

- ejecuta `git status`;
- confirma rama actual;
- `git fetch origin --prune`;
- comprueba que el PR #3 del Paso 10A haya sido fusionado;
- confirma `main == origin/main`;
- confirma CI verde sobre `main`.

Si PR #3 sigue abierto:

- NO lo fusiones automáticamente;
- detente y repórtalo.

No despliegues una revisión distinta de `main`.

2. INSPECT LOCAL

Confirma:

- Dockerfile existente y ubicación;
- contexto Docker correcto;
- usuario runtime no-root;
- soporte de `PORT`;
- fallback actual;
- endpoint `/health`;
- configuración de PostgreSQL;
- configuración JWT;
- `InitialAdmin`;
- configuración de cookies;
- CORS actual;
- logging stdout/stderr;
- ausencia de migraciones automáticas.

No modifiques nada salvo que descubras un problema real que impida Render.

3. INSPECT RENDER

Abre/accede a Render mediante el mecanismo disponible.

Si no existe sesión:

- utiliza autenticación oficial;
- preferir conexión con GitHub si corresponde;
- no solicites PAT por texto plano;
- no compartas credenciales.

Antes de crear recursos, comprueba si ya existe algún servicio relacionado con `muebleria`.

No dupliques recursos.

4. CUENTA / GITHUB

Si Render solicita acceso al repositorio GitHub:

autoriza únicamente lo necesario para:

`Junior-eng-software/muebleria`

si la interfaz permite limitar repositorios.

No otorgues permisos innecesarios a todos los repositorios si puede evitarse.

No cambies la visibilidad del repositorio.

5. TIPO DE SERVICIO

Crea un:

`Web Service`

para el backend.

Debe utilizar Docker y el Dockerfile existente.

No crear:

- Static Site;
- Background Worker;
- Cron Job;
- Private Service;
- PostgreSQL de Render;
- Redis;
- Key Value;
- otros recursos.

La base de datos seguirá siendo Neon.

6. NOMBRE

Utiliza un nombre coherente y estable, por ejemplo:

`muebleria-api`

Si ese nombre ya está ocupado dentro de la cuenta, usa una variante mínima y documenta el nombre real.

No inventes nombres comerciales.

7. REGIÓN

Neon está en:

`AWS US East 2 (Ohio)`

Selecciona en Render la región Ohio si está disponible para el tipo de servicio/plan elegido.

Objetivo:

Render backend y Neon PostgreSQL en la misma región geográfica.

Si Render ya no ofrece Ohio o existe una limitación real:

DETENTE y repórtala antes de seleccionar arbitrariamente otra región.

8. PLAN / COSTO

Preferir el nivel gratuito/económico compatible con el Sprint 0.

No selecciones:

- plan pago;
- instancia con cargo;
- add-on pago;
- método de pago;

sin autorización explícita del usuario.

Si Render no ofrece opción gratuita compatible:

DETENTE antes de confirmar cualquier costo.

9. REPOSITORIO Y BRANCH

Repositorio:

`Junior-eng-software/muebleria`

Branch:

`main`

No desplegar ramas técnicas.

10. ROOT DIRECTORY / DOCKER CONTEXT

Inspecciona cómo Render resuelve el contexto Docker para un monorepo.

El Dockerfile actual vive en:

`backend/Dockerfile`

Configura Root Directory / Dockerfile path / build context de manera coherente con su estructura real.

No muevas el Dockerfile solo para adaptarte a Render si la plataforma permite configurarlo correctamente.

Antes de guardar, verifica que las referencias entre los proyectos .NET continuarán resolviéndose.

11. BUILD COMMAND

El Dockerfile ya define el proceso de build.

No agregues comandos duplicados de:

- `dotnet restore`;
- `dotnet publish`;
- migraciones;

en Render si el Dockerfile ya los ejecuta donde corresponde.

No introduzcas scripts de shell innecesarios.

12. START COMMAND

Utiliza el ENTRYPOINT/CMD definido por la imagen Docker.

No sobrescribas el comando de inicio salvo que Render lo requiera realmente.

No agregues:

`dotnet ef database update`

al start command.

13. PORT

Render suministra `PORT`.

Verifica que el Dockerfile/aplicación:

- respete `PORT`;
- escuche en `0.0.0.0`;
- no dependa del puerto local 5223;
- no dependa del 8080 salvo como fallback.

No hardcodees el puerto asignado por Render.

14. CONNECTION STRING NEON

Configura en Render:

`ConnectionStrings__MuebleriaDb`

utilizando la conexión remota de Neon.

NO:

- escribirla en código;
- guardar `.env` en Git;
- pegarla en README;
- imprimirla en logs;
- documentar el valor completo.

Usa el panel seguro de variables de entorno de Render.

15. DIRECT VS POOLED

Neon dispone de conexión directa y pooled.

Para runtime de una API ASP.NET Core persistente y de tráfico inicial bajo:

- inspecciona la configuración real de Neon;
- evalúa compatibilidad con Npgsql/EF Core;
- preferir simplicidad y comportamiento predecible;
- utiliza conexión directa salvo que exista una razón técnica concreta para usar pooler.

Recuerda:

- migraciones ya fueron aplicadas mediante conexión directa;
- Render NO debe aplicar migraciones.

Si eliges pooled para runtime, documenta la razón.

No cambies el código del DbContext solo por el proveedor.

16. SSL

Mantén los requisitos de conexión segura definidos por Neon.

No debilites:

- SSL;
- certificate validation;
- channel binding;

para conseguir conectividad.

Si una opción concreta de la connection string resulta incompatible con Npgsql/Render:

investiga la causa real antes de eliminar seguridad.

17. JWT

Configura mediante variables seguras:

- `Jwt__Issuer`
- `Jwt__Audience`
- `Jwt__SigningKey`
- `Jwt__AccessTokenMinutes`
- `Jwt__RefreshTokenDays`

Mantén:

- access token: 15 minutos;
- refresh token: 7 días.

La signing key de producción/remoto debe ser fuerte y no debe quedar en Git.

Si necesitas generar una nueva signing key:

- utiliza un generador criptográficamente seguro;
- almacénala directamente en Render;
- no la imprimas ni la documentes.

18. INITIAL ADMIN

Configura:

- `InitialAdmin__Email`
- `InitialAdmin__Password`

mediante secretos/variables de Render.

Utiliza el administrador remoto ya previsto.

No cambies su contraseña automáticamente.

El seeder debe continuar siendo idempotente.

No reportes email/contraseña si se consideran sensibles.

19. ENTORNO ASP.NET CORE

Configura explícitamente:

`ASPNETCORE_ENVIRONMENT=Production`

si Render no lo establece de forma apropiada.

No ejecutes el servicio como Development en Internet.

20. CORS

Todavía NO existe frontend Vercel validado.

No agregues:

- `AllowAnyOrigin()`;
- dominios inventados;
- `*`.

Mantén el backend seguro.

Si la configuración actual solo habilita CORS en Development, puede permanecer así hasta el Paso 10C.

No necesitamos CORS para validar `/health` directamente.

La configuración de origen Vercel se hará cuando exista su URL real.

21. COOKIES

Confirma en Production:

- `HttpOnly = true`;
- `Secure = true`;
- `SameSite = Strict` según la estrategia arquitectónica actual.

No cambies a cookies inseguras para facilitar pruebas.

No almacenes tokens en body si actualmente se usan cookies.

22. HTTPS

Render proporciona terminación TLS.

No:

- cargar certificado manual;
- copiar certificado a Docker;
- configurar Kestrel con certificado local.

La URL pública debe ser HTTPS.

23. MIGRACIONES — REGLA CRÍTICA

NO ejecutar migraciones durante deploy/startup.

Confirma ausencia de:

- `Database.Migrate()`;
- `EnsureCreated()`;
- `EnsureDeleted()`;
- `dotnet ef database update` en Dockerfile;
- `dotnet ef database update` en Render build/start command.

La base Neon ya fue migrada en Paso 10A.

24. AUTO DEPLOY

Para este primer despliegue:

evalúa la configuración de auto-deploy ofrecida por Render.

La arquitectura final prevé CI/CD controlado desde GitHub Actions.

No construyas ahora un segundo sistema de CD que duplique responsabilidades.

Si Render habilita auto-deploy desde `main` por defecto y puede deshabilitarse:

preferir deshabilitarlo temporalmente hasta que definamos el mecanismo final de CD.

El objetivo de 10B es validar el servicio remoto, no cerrar todavía el pipeline final de despliegue.

Documenta el estado real.

25. HEALTH CHECK PATH

Configura en Render, si la plataforma lo permite:

`/health`

como Health Check Path.

No crees otro endpoint.

26. PRIMER DEPLOY

Ejecuta el primer deploy desde `main`.

Observa:

- build Docker;
- publish;
- startup;
- conexión Neon;
- logs.

No consideres exitoso el paso simplemente porque Render marque “Live”.

27. LOGS

Revisa logs del despliegue y runtime.

Confirma ausencia de:

- connection strings completas;
- JWT signing keys;
- passwords;
- refresh tokens;
- cookies;
- stack traces que filtren secretos.

Los logs deben ir a stdout/stderr.

No actives observabilidad de pago.

28. VALIDACIÓN `/health`

Una vez desplegado:

ejecuta una petición HTTPS real:

`GET https://<render-host>/health`

Debe devolver:

HTTP 200

y:

`{"status":"healthy"}`

Esto debe confirmar indirectamente conectividad Render → Neon.

No publiques aquí el connection string.

29. VALIDACIÓN AUTH BÁSICA

Prueba contra la URL HTTPS remota:

A. Login inválido:
- `POST /api/v1/auth/login`
- debe devolver 401.

B. `/api/v1/auth/me` sin sesión:
- debe devolver 401.

C. Login válido:
- utiliza credenciales remotas de manera segura;
- debe devolver éxito;
- cookies deben emitirse como HttpOnly + Secure.

D. `/me` autenticado:
- debe devolver 200.

E. Logout:
- debe revocar sesión/cookies.

No imprimas:

- password;
- JWT;
- refresh token;
- cookie completa.

Si el entorno/browser automatizado no puede utilizar credenciales sin exponerlas, detente únicamente en esa prueba y solicita autorización/validación manual, como hicimos anteriormente.

30. RATE LIMIT

Confirma que la política de rate limiting de login sigue activa en Production.

No hagas pruebas agresivas que puedan bloquear innecesariamente al administrador.

31. ADMIN/SEED

Revisa logs/DB de forma segura y confirma:

- rol Admin no duplicado;
- usuario no duplicado;
- no se modificó password por reinicio/deploy.

No expongas datos sensibles.

32. RESTART

Realiza únicamente si es seguro y útil una segunda inicialización/redeploy/restart para comprobar idempotencia.

No fuerces un deploy innecesario si Render ya reinició naturalmente durante configuración.

El objetivo es confirmar que startup repetido no altera esquema ni admin.

33. NEON

Después del deploy verifica:

- proyecto sigue activo;
- conexión desde Render;
- no aparecieron tablas inesperadas;
- `__EFMigrationsHistory` no cambió debido al startup.

No alteres el esquema.

34. CI

No modifiques `.github/workflows/ci.yml` en este paso salvo que un problema real del deployment demuestre que debe cambiar.

No agregues todavía CD a Render.

Eso se resolverá después de tener backend/frontend remoto validados.

35. GIT

Si NO fue necesario modificar código:

no crees commits ficticios.

Si fue necesario modificar configuración versionable:

- crea rama técnica;
- nunca push directo a `main`;
- ejecuta build/tests;
- crea PR;
- espera CI verde;
- no fusiones automáticamente.

No pongas secretos en Git.

36. DOCUMENTACIÓN

Actualiza `PROGRESS.md` con información NO sensible:

- Paso 10B;
- servicio Render;
- región;
- plan;
- URL pública si no se considera sensible;
- Docker deploy validado;
- estado Render → Neon;
- `/health`;
- auth básica;
- CORS pendiente de URL Vercel;
- auto-deploy habilitado/deshabilitado;
- migraciones automáticas ausentes;
- próximo paso 10C.

Actualiza `AGENTS.md` únicamente con reglas persistentes nuevas.

Ejemplos válidos:

- Render debe ejecutar backend en Production;
- secretos de Render nunca se versionan;
- Render no ejecuta migraciones al startup;
- health path del backend es `/health`.

37. README

Actualiza únicamente si aporta instrucciones reproducibles y no sensibles sobre:

- variables requeridas en Render;
- health endpoint;
- despliegue Docker.

No documentes valores reales.

38. CAMBIOS DOCUMENTALES

Si actualizas documentación:

utiliza GitHub Flow.

Crea rama técnica, commit Conventional Commit y PR.

No hagas push directo a `main`.

No fusiones automáticamente.

39. NO HACER TODAVÍA

No:

- desplegar Vercel;
- agregar dominio frontend a CORS;
- configurar custom domain;
- configurar DNS;
- configurar GA4;
- configurar Cloudinary;
- publicar Docker a registry;
- agregar CD definitivo;
- comenzar Sprint 1;
- implementar CRUD.

40. CRITERIO DE FINALIZACIÓN

Paso 10B queda validado si:

- Render Web Service existe;
- región está alineada con Neon;
- Docker build remoto pasa;
- servicio corre en Production;
- variables sensibles están fuera de Git;
- Render conecta con Neon;
- `/health` HTTPS devuelve 200;
- autenticación básica remota funciona o queda pendiente únicamente una validación manual explícita;
- cookies mantienen seguridad de Production;
- rate limiting sigue activo;
- seeding permanece idempotente;
- no hay migraciones automáticas;
- logs no filtran secretos;
- no se amplió CORS inseguramente;
- estado quedó documentado.

41. AL FINAL REPORTA ÚNICAMENTE

1. Estado Git previo.
2. Nombre real del servicio Render.
3. Tipo de servicio.
4. Región.
5. Plan.
6. Branch desplegada.
7. Root Directory / Docker context utilizado.
8. Resultado Docker build en Render.
9. Configuración de `PORT`.
10. Estrategia runtime Neon: direct o pooled y razón.
11. Estado SSL.
12. Variables configuradas por nombre, sin valores.
13. Estado ASP.NET Core Environment.
14. URL pública del backend.
15. Resultado `/health`.
16. Resultado Render → Neon.
17. Estado de login inválido y `/me` anónimo.
18. Estado de login válido, `/me` autenticado y logout.
19. Confirmación de cookies HttpOnly/Secure.
20. Estado rate limiting.
21. Confirmación de seeding idempotente.
22. Confirmación de cero migraciones automáticas.
23. Estado de logs/secretos.
24. Estado de auto-deploy.
25. Archivos versionables modificados.
26. PR creado, si corresponde.
27. Advertencias/pendientes.
28. Próximo paso: 10C — frontend en Vercel.

No avances a Vercel.
No continúes a Sprint 1.