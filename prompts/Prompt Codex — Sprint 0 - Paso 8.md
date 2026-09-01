Continuamos con el Sprint 0 del proyecto Mueblería.

CONFIGURACIÓN DE EJECUCIÓN

- Modelo: flagship recomendado disponible en Codex.
- Esfuerzo: High.
- Categoría: infraestructura operativa — Docker/preparación para Render.

Antes de modificar cualquier archivo, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

No reconstruyas contexto ya documentado si esos archivos lo contienen.

OBJETIVO

Preparar exclusivamente el backend ASP.NET Core para ejecución reproducible mediante Docker y dejarlo preparado para un futuro despliegue en Render.

Este paso incluye:

- Dockerfile del backend;
- `.dockerignore`;
- configuración de escucha/puerto;
- variables de entorno;
- ejecución local del contenedor;
- conexión real a PostgreSQL;
- health check;
- documentación asociada.

NO desplegar todavía en Render.

METODOLOGÍA

Inspect → Understand → Plan → Implement → Validate → Update Technical Memory

1. INSPECT

Inspecciona antes de modificar:

- estructura real de `backend`;
- solución y proyectos `.NET`;
- configuración actual de `Muebleria.Api`;
- puertos actuales;
- configuración de PostgreSQL;
- User Secrets;
- variables JWT/Identity;
- health check;
- logs;
- archivos Docker existentes, si los hubiera.

Reporta brevemente lo encontrado antes de implementar.

2. REGLAS ARQUITECTÓNICAS

Respeta las reglas persistentes ya definidas en `AGENTS.md`.

Para este paso además:

- Docker se utiliza únicamente para backend.
- No contenerizar frontend.
- No crear Docker Compose para toda la aplicación.
- No introducir Kubernetes.
- No introducir reverse proxy innecesario.
- No modificar arquitectura de autenticación.
- No implementar lógica de negocio.

3. DOCKERFILE

Crea un Dockerfile de producción para `Muebleria.Api`.

Requisitos:

- multi-stage build;
- .NET 8;
- imágenes oficiales Microsoft;
- versiones explícitas, no `latest`;
- SDK únicamente en etapa de build;
- runtime ASP.NET en imagen final;
- restauración eficiente;
- publicación de `Muebleria.Api`;
- ejecutar solo artefactos publicados.

Estructura esperada conceptualmente:

1. copiar solución/proyectos necesarios;
2. restore;
3. copiar código;
4. publish;
5. copiar publicación a runtime.

No copies indiscriminadamente todo antes del restore si puede evitarse.

4. CONTEXTO DE BUILD

El Dockerfile debe resolver correctamente las dependencias reales entre:

- Domain
- Application
- Infrastructure
- Api

No rompas Clean Architecture.

No cambies referencias entre proyectos salvo que exista un error real previo.

5. `.dockerignore`

Crea un `.dockerignore` apropiado.

Debe excluir cuando corresponda:

- `bin`
- `obj`
- `.git`
- `.vs`
- logs
- archivos temporales
- secretos
- archivos `.env` locales
- artefactos innecesarios

No excluyas archivos requeridos para compilar.

6. EJECUCIÓN NO ROOT

Utiliza usuario no privilegiado en runtime si las imágenes oficiales .NET 8 lo permiten de manera directa y mantenible.

No añadas una gestión compleja de usuarios/permisos solo por cumplir esta regla.

Documenta la decisión real adoptada.

7. PUERTO

No hardcodees el puerto local actual como única opción.

El backend debe:

- seguir funcionando localmente fuera de Docker;
- escuchar en `0.0.0.0` dentro del contenedor;
- poder recibir el puerto desde el entorno de despliegue.

Render suministra `PORT`.

Configura la solución mediante mecanismos estándar de ASP.NET Core, como:

- `ASPNETCORE_URLS`;
- `HTTP_PORTS`;
- configuración equivalente apropiada para .NET 8.

No introduzcas lógica de negocio dependiente de Render.

8. HTTPS

No configures certificados HTTPS dentro del contenedor de producción.

El proveedor de hosting realizará terminación TLS externamente.

No copies certificados de desarrollo.

No versionar certificados.

9. VARIABLES DE ENTORNO

El contenedor debe recibir configuración mediante variables de entorno.

Debe soportar, según la configuración real existente:

- `ConnectionStrings__MuebleriaDb`
- `Jwt__Issuer`
- `Jwt__Audience`
- `Jwt__SigningKey`
- `Jwt__AccessTokenMinutes`
- `Jwt__RefreshTokenDays`
- `InitialAdmin__Email`
- `InitialAdmin__Password`

No hardcodees valores sensibles.

No copies User Secrets a la imagen.

No registres secretos en documentación o reportes.

10. POSTGRESQL DESDE DOCKER LOCAL

La base PostgreSQL actualmente corre en Windows host.

Recuerda que:

`localhost`

dentro del contenedor apunta al propio contenedor.

Para Docker Desktop en Windows, evalúa la opción apropiada como:

`host.docker.internal`

si funciona realmente en este entorno.

No cambies permanentemente la configuración normal de desarrollo por una necesidad exclusiva del contenedor.

11. CONFIGURACIÓN LOCAL DE DOCKER

Si necesitas un archivo local de variables como:

`.env.docker.local`

debe:

- permanecer ignorado por Git;
- no entrar al build context;
- no incluirse en la imagen;
- no mostrarse en reportes.

Puedes crear:

`.env.docker.example`

si mejora reproducibilidad.

Este archivo de ejemplo debe contener solo nombres/valores ficticios seguros.

12. MIGRACIONES

REGLA CRÍTICA:

No ejecutar migraciones automáticamente al arrancar.

No agregar:

`Database.Migrate()`

No ejecutar `dotnet ef database update` desde:

- Dockerfile;
- ENTRYPOINT;
- startup de aplicación.

Las migraciones seguirán siendo explícitas.

No usar:

- `EnsureCreated()`
- `EnsureDeleted()`

13. ADMIN INICIAL

No modifiques el mecanismo actual salvo que Docker descubra un problema real.

Debe mantenerse:

- configuración externa;
- creación idempotente;
- sin contraseña hardcodeada;
- sin reset automático de contraseña.

14. HEALTH CHECK

`GET /health` debe funcionar dentro del contenedor.

Debe:

- devolver HTTP 200 cuando PostgreSQL esté disponible;
- fallar de forma controlada si no lo está;
- no revelar información sensible.

Puedes usar `HEALTHCHECK` de Docker solo si puede implementarse sin dependencias adicionales innecesarias.

No instales herramientas solo para cumplir formalmente esta opción si no aportan valor.

15. LOGGING

Confirma que los logs relevantes se emitan a:

stdout/stderr

para que Render pueda capturarlos posteriormente.

No dependas solo de archivos dentro del contenedor.

No añadas observabilidad externa.

16. BUILD REAL

Construye realmente la imagen.

Tag sugerido:

`muebleria-api:dev`

La build debe completarse correctamente.

No des el paso por válido únicamente porque el Dockerfile sea sintácticamente correcto.

17. EJECUCIÓN REAL

Ejecuta el contenedor localmente con la configuración necesaria.

Protege los secretos.

No imprimas:

- contraseña PostgreSQL;
- JWT signing key;
- contraseña del administrador;
- tokens/cookies.

18. VALIDACIÓN

Verifica realmente:

A. El contenedor inicia.

B. No existen errores graves de startup.

C. El contenedor se conecta a PostgreSQL del host.

D. `GET /health` responde HTTP 200.

E. Las tablas/migraciones existentes se utilizan sin ejecutar nuevas migraciones automáticamente.

F. El rol/admin no se duplica incorrectamente.

G. Los endpoints de autenticación siguen disponibles.

H. La estrategia de cookies/JWT no fue debilitada.

19. AUTH

No modifiques las reglas de seguridad solo para facilitar Docker.

Mantén lo definido actualmente.

En producción:

- cookies Secure;
- HttpOnly;
- SameSite según la estrategia existente.

TLS se resolverá externamente.

20. CORS

No amplíes CORS en este paso.

No agregues dominios de Vercel todavía.

La configuración de producción se realizará cuando exista el dominio real.

21. PRUEBAS

Ejecuta como mínimo:

`dotnet restore`

`dotnet build`

`dotnet test`

Además:

- `docker build`
- ejecución real del contenedor
- prueba HTTP real de `/health`

No deshabilites pruebas silenciosamente.

22. SEGURIDAD DE LA IMAGEN

Verifica:

- secretos no incluidos en capas;
- User Secrets no incluidos;
- archivos `.env.local` no incluidos;
- runtime sin SDK;
- usuario no root si resulta viable;
- únicamente archivos necesarios;
- configuración sensible suministrada externamente.

No instalar scanners adicionales en este paso.

23. POLÍTICA DE CONFIGURACIÓN CODEX

Este es el primer paso donde se aplica formalmente la política persistente de configuración de Codex.

Actualiza `AGENTS.md` con una sección breve y permanente que establezca:

- tareas de scaffolding/config simple → Low/Medium;
- CRUD/integraciones estándar/UI → Medium;
- seguridad/auth/migraciones/arquitectura/debug complejo → High/Xhigh;
- Docker/CI/CD/despliegue/infraestructura operativa → High por defecto;
- Xhigh solo cuando exista complejidad o riesgo real que lo justifique;
- usar el modelo flagship recomendado disponible en Codex para trabajo interactivo normal;
- usar modelo ligero solo para tareas simples/paralelizables;
- no repetir contexto ya disponible en `AGENTS.md`, `PROGRESS.md` o archivos del repo;
- limitar cada prompt al criterio de finalización del paso actual;
- activar protocolo de confirmación previa únicamente para riesgo alto, categoría nueva/ambigua, fallo previo o cambios potencialmente destructivos.

No conviertas esta sección en historial.

24. RESTRICCIONES

No avances a:

- Render;
- Vercel;
- GitHub Actions;
- CI/CD;
- Docker frontend;
- Docker Compose de producción;
- Product;
- Category;
- AttributeDefinition;
- CRUD;
- Cloudinary;
- catálogo público;
- diseño visual.

No introduzcas trabajo del Paso 9.

25. CRITERIO DE FINALIZACIÓN

Este Paso 8 solo se considera completado si:

- Dockerfile de producción existe;
- usa multi-stage build;
- utiliza .NET 8;
- `.dockerignore` existe;
- no hay secretos en la imagen;
- backend escucha correctamente;
- contenedor conecta con PostgreSQL;
- `/health` responde 200;
- autenticación no quedó rota;
- migraciones no se ejecutan automáticamente;
- `docker build` pasa;
- `dotnet build` pasa;
- `dotnet test` pasa;
- configuración queda preparada para variables de Render;
- política de configuración Codex quedó persistida en `AGENTS.md`.

26. UPDATE TECHNICAL MEMORY

Actualiza `PROGRESS.md` únicamente con el estado verificable de este paso:

- Dockerfile;
- imágenes utilizadas;
- estrategia multi-stage;
- usuario runtime;
- puerto;
- conexión PostgreSQL desde Docker;
- variables requeridas;
- resultado Docker build;
- resultado de `/health`;
- estado auth;
- confirmación de no migraciones automáticas;
- advertencias;
- próximo paso.

Actualiza `AGENTS.md` únicamente con:

- reglas Docker permanentes;
- política de configuración Codex indicada anteriormente.

27. README

Actualiza `README.md` solo con instrucciones reproducibles para:

- construir imagen;
- ejecutar backend en Docker;
- variables requeridas;
- conectar con PostgreSQL del host en Windows;
- verificar `/health`.

No incluyas secretos.

28. AL FINAL REPORTA

Informa únicamente:

1. Estado previo encontrado.
2. Dockerfile creado.
3. Imágenes base.
4. Estrategia multi-stage.
5. Usuario de runtime.
6. Puerto/escucha.
7. `.dockerignore`.
8. Variables requeridas.
9. Estrategia PostgreSQL desde Docker.
10. Resultado `docker build`.
11. Resultado ejecución contenedor.
12. Resultado `/health`.
13. Estado básico de autenticación.
14. Confirmación de no migraciones automáticas.
15. Resultado `dotnet restore`.
16. Resultado `dotnet build`.
17. Resultado `dotnet test`.
18. Archivos modificados.
19. Advertencias/pendientes.
20. Actualización de `AGENTS.md`, `PROGRESS.md` y `README.md`.

No continúes al Paso 9.