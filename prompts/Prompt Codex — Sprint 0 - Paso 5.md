Continuamos con el Sprint 0 del proyecto Mueblería.

Los pasos anteriores ya están completados y validados:

- Clean Architecture en .NET 8.
- Frontend Next.js 14.
- Comunicación frontend ↔ backend.
- PostgreSQL 18.3 operativo.
- Base `muebleria_dev`.
- EF Core + Npgsql configurados.
- `MuebleriaDbContext` existente.
- `/health` validando conectividad.
- `AGENTS.md` y `PROGRESS.md` existentes.

Antes de modificar cualquier archivo, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

OBJETIVO

Implementar únicamente la base persistente de autenticación correspondiente a US-08 mediante:

- ASP.NET Core Identity
- usuario de aplicación
- rol `Admin`
- persistencia de Identity en PostgreSQL
- primera migración real del proyecto

Este paso NO incluye todavía JWT, refresh tokens, cookies, login, logout ni integración con el frontend.

METODOLOGÍA OBLIGATORIA

Sigue este flujo:

Inspect → Understand → Plan → Implement → Validate → Update Technical Memory

1. INSPECT

Antes de implementar:

- inspecciona `MuebleriaDbContext`;
- revisa las referencias actuales entre proyectos;
- revisa los paquetes instalados;
- revisa la configuración de DI;
- revisa `Program.cs`;
- verifica el estado actual de `muebleria_dev`;
- verifica si existe alguna migración;
- confirma que no existe ya una implementación parcial de Identity.

No asumas nada.

Reporta brevemente lo encontrado antes de modificar.

2. UBICACIÓN ARQUITECTÓNICA

ASP.NET Core Identity es una preocupación de infraestructura.

Respeta estas reglas:

- `Domain` no debe depender de Identity.
- `Application` no debe depender de clases concretas de ASP.NET Core Identity.
- las clases concretas de Identity deben permanecer en Infrastructure.
- Api solo debe consumir la configuración expuesta por Infrastructure.

No introduzcas tipos de Identity dentro de entidades de negocio.

3. USUARIO DE APLICACIÓN

Crea un usuario de aplicación mínimo para Identity.

Puede utilizar un nombre como:

`ApplicationUser`

Debe extender la clase estándar apropiada de ASP.NET Core Identity.

No agregues campos innecesarios todavía.

En este paso no necesitamos:

- nombre completo;
- avatar;
- preferencias;
- información de cliente;
- datos de negocio.

Mantén el modelo mínimo.

IMPORTANTE:

El documento arquitectónico indica que los administradores son gestionados mediante ASP.NET Core Identity y que el sistema debe estar preparado para roles adicionales en el futuro.

No modeles una entidad `Administrator` separada.

4. ROLES

Configura Identity con soporte de roles.

Debe existir como mínimo el rol:

`Admin`

No hardcodees verificaciones dispersas como:

`if (role == "Admin")`

si pueden centralizarse posteriormente mediante políticas o constantes.

Puedes crear una constante central apropiada si mejora mantenibilidad, pero no sobrearquitectes.

No agregues roles futuros inventados.

5. DBCONTEXT

Adapta `MuebleriaDbContext` correctamente para soportar ASP.NET Core Identity.

No crees un segundo `DbContext` salvo que exista una razón técnica excepcional y claramente justificada.

La preferencia para este proyecto es mantener una única base de datos transaccional y un contexto coherente.

Preserva la capacidad futura de agregar entidades de negocio.

6. PAQUETES

Agrega únicamente los paquetes necesarios y compatibles con .NET 8 / EF Core 8 para ASP.NET Core Identity + EF Core.

No actualices de forma arbitraria paquetes ya funcionando.

No introduzcas:

- Auth0
- Clerk
- Duende
- IdentityServer
- Firebase Auth
- proveedores OAuth externos

El stack definido es ASP.NET Core Identity.

7. CONFIGURACIÓN DE IDENTITY

Configura Identity mediante DI.

Aplica una configuración razonable de seguridad para contraseñas, utilizando preferentemente defaults seguros del framework salvo que exista un requisito explícito para cambiarlos.

No debilites los requisitos de contraseña solo para facilitar pruebas.

Configura los componentes necesarios para:

- usuarios;
- roles;
- almacenamiento EF Core;
- generación de tokens internos de Identity cuando sea necesario posteriormente.

Todavía no implementes JWT.

8. SEED DEL ROL ADMIN

El sistema debe poder garantizar que el rol `Admin` exista.

Implementa un mecanismo controlado e idempotente de inicialización del rol.

Debe:

- crear `Admin` si no existe;
- no duplicarlo si ya existe;
- fallar de forma visible si ocurre un error real.

No utilices `EnsureCreated()`.

No utilices SQL manual.

No siembres contraseñas en código.

9. USUARIO ADMINISTRADOR INICIAL

El negocio operará inicialmente con un único administrador, pero la arquitectura debe soportar más usuarios en el futuro.

En este paso, NO hardcodees un correo ni una contraseña real.

Si implementas el mecanismo para crear un administrador inicial, sus datos deben provenir exclusivamente de configuración segura, por ejemplo:

- User Secrets;
- variables de entorno.

Si todavía no es necesario crear físicamente el usuario para validar Identity, puedes limitar este paso al rol `Admin`.

No inventes credenciales.

No registres contraseñas en:

- código;
- `appsettings.json`;
- `appsettings.Development.json` versionado;
- `README`;
- `PROGRESS.md`;
- logs.

10. PRIMERA MIGRACIÓN REAL

Ahora sí existe un cambio real de esquema.

Genera la primera migración de EF Core para Identity.

Utiliza un nombre descriptivo, por ejemplo:

`InitialIdentity`

o equivalente coherente.

Antes de aplicarla, inspecciona lo que EF Core generó.

Confirma que:

- contiene tablas de Identity;
- no contiene entidades de negocio inventadas;
- no contiene datos sensibles;
- no existen operaciones destructivas inesperadas.

11. APLICACIÓN DE MIGRACIÓN

Aplica explícitamente la migración sobre:

`muebleria_dev`

No configures migraciones automáticas al arrancar la aplicación.

La aplicación NO debe llamar automáticamente a:

`Database.Migrate()`

durante el startup.

Las migraciones deben continuar siendo un paso explícito.

12. VALIDACIÓN DE BASE DE DATOS

Verifica en PostgreSQL que se hayan creado correctamente las tablas esperadas de Identity.

No basta con que `dotnet ef database update` termine sin error.

Confirma al menos la existencia de las tablas equivalentes a:

- usuarios;
- roles;
- relación usuario-rol;
- claims;
- logins;
- tokens;
- historial de migraciones.

Respeta los nombres reales generados/configurados por la implementación.

13. VALIDACIÓN DEL ROL

Ejecuta la aplicación o el mecanismo de inicialización correspondiente y confirma que:

- `Admin` existe;
- ejecutarlo nuevamente no crea duplicados.

No muestres información sensible.

14. HEALTH CHECK

Asegúrate de que:

`GET /health`

continúe respondiendo correctamente después de aplicar la migración.

No conviertas `/health` en un endpoint de información sobre usuarios o tablas.

15. TESTING

Agrega pruebas solo donde aporten valor en este paso.

Como mínimo, considera una prueba de integración o una prueba aislada para garantizar la idempotencia de la inicialización del rol si la arquitectura actual lo permite sin introducir infraestructura excesiva.

No escribas pruebas ficticias solo para aumentar el conteo.

Ejecuta:

`dotnet restore`

`dotnet build`

`dotnet test`

y las operaciones EF necesarias.

16. SEGURIDAD

No implementes aún:

- JWT access token;
- refresh token;
- cookies;
- login;
- logout;
- recuperación de contraseña;
- confirmación de correo;
- MFA;
- OAuth;
- endpoints públicos de administración.

No expongas secretos.

No reduzcas seguridad para simplificar desarrollo.

17. RESTRICCIONES DE ALCANCE

No avances a:

- frontend de login;
- JWT;
- refresh tokens;
- cookies `httpOnly`;
- CSRF;
- autorización por endpoint;
- `Product`;
- `Category`;
- `AttributeDefinition`;
- `ProductPhoto`;
- `GalleryItem`;
- `ChatbotNode`;
- CRUD;
- repositories de negocio;
- Specification;
- Cloudinary;
- Docker;
- GitHub Actions;
- Vercel;
- Render.

No modifiques el frontend en este paso.

18. CRITERIO DE FINALIZACIÓN

El Paso 5 solo se considera completado si:

- ASP.NET Core Identity está configurado;
- existe `ApplicationUser` o equivalente mínimo;
- Identity utiliza PostgreSQL mediante `MuebleriaDbContext`;
- existe soporte de roles;
- el rol `Admin` puede inicializarse de forma idempotente;
- existe una migración real de Identity;
- la migración fue aplicada a `muebleria_dev`;
- las tablas de Identity existen realmente;
- no hay secretos en Git;
- no existen migraciones automáticas en startup;
- `/health` continúa funcionando;
- `dotnet build` pasa;
- `dotnet test` pasa.

19. ACTUALIZACIÓN DE MEMORIA TÉCNICA

Actualiza `PROGRESS.md` con:

- estado del Paso 5;
- paquetes nuevos;
- clase de usuario creada;
- estrategia de roles;
- nombre de la migración;
- estado de aplicación de la migración;
- tablas verificadas;
- mecanismo de inicialización de `Admin`;
- resultado de build/tests;
- advertencias pendientes;
- siguiente paso previsto.

Actualiza `AGENTS.md` únicamente si apareció una nueva regla persistente que futuros agentes deben respetar.

Ejemplos de reglas válidas para `AGENTS.md`:

- Identity permanece en Infrastructure;
- no crear entidad `Administrator`;
- migraciones siempre explícitas;
- credenciales administrativas nunca se versionan.

No conviertas `AGENTS.md` en historial.

20. REPORTE FINAL

Informa:

1. Estado previo encontrado.
2. Paquetes añadidos.
3. Clase de usuario creada y ubicación.
4. Cambios realizados al `DbContext`.
5. Configuración de Identity.
6. Implementación del rol `Admin`.
7. Nombre y ubicación de la migración.
8. Resultado de `database update`.
9. Tablas verificadas en PostgreSQL.
10. Confirmación de idempotencia del rol.
11. Resultado de `/health`.
12. Resultado de `dotnet restore`.
13. Resultado de `dotnet build`.
14. Resultado de `dotnet test`.
15. Archivos creados/modificados.
16. Advertencias o problemas pendientes.
17. Cambios en `AGENTS.md` y `PROGRESS.md`.

No continúes al siguiente paso del Sprint 0.