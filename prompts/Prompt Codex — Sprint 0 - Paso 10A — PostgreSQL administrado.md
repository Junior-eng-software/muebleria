Continuamos con el Sprint 0 del proyecto Mueblería.

CONFIGURACIÓN DE EJECUCIÓN

- Modelo: flagship recomendado disponible en Codex.
- Esfuerzo: High.
- Categoría: despliegue / infraestructura operativa.
- Paso actual: 10A — PostgreSQL administrado.

Antes de modificar archivos o infraestructura, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`
- configuración EF Core/Npgsql real del backend
- migraciones existentes
- `.env.docker.example`
- configuración de User Secrets documentada

No reconstruyas el historial del proyecto si ya está documentado.

OBJETIVO

Provisionar y validar una instancia PostgreSQL administrada para el entorno remoto inicial del proyecto.

Este paso debe dejar:

- PostgreSQL administrado disponible;
- base remota aislada para Mueblería;
- conexión segura desde herramientas locales;
- migraciones EF Core aplicadas explícitamente;
- esquema Identity/refresh tokens verificado;
- ningún secreto versionado;
- documentación técnica actualizada.

NO desplegar todavía backend a Render.
NO desplegar frontend a Vercel.

METODOLOGÍA

Inspect → Verify State → Plan → Provision → Configure Securely → Apply Migrations Explicitly → Validate → Update Technical Memory

1. VERIFICACIÓN GIT PREVIA

Antes de tocar infraestructura:

- ejecuta `git status`;
- confirma que estás en `main`;
- ejecuta `git fetch origin --prune`;
- confirma si el PR documental #2 ya fue fusionado;
- confirma `main == origin/main`.

Si el PR #2 todavía está abierto:

- no lo fusiones automáticamente;
- reporta que está pendiente;
- puedes continuar este paso únicamente si no existe divergencia de código relevante y `main` permanece limpio.

No hagas push directo a `main`.

2. INSPECT

Inspecciona:

- `MuebleriaDbContext`;
- configuración Npgsql;
- versiones actuales EF Core/Npgsql;
- migraciones existentes;
- mecanismo de connection string;
- `IdentitySeeder`;
- refresh token persistence;
- health check;
- configuración actual de secretos;
- estado de `muebleria_dev`.

Confirma las migraciones reales disponibles y su orden.

No inventes nuevas migraciones.

3. PROVEEDOR

La arquitectura permite PostgreSQL administrado mediante:

- Supabase;
- Neon.

Debe utilizarse únicamente como PostgreSQL.

Está prohibido introducir:

- Supabase Auth;
- Supabase Storage;
- Neon Auth;
- lógica específica del proveedor dentro de Domain/Application.

Antes de provisionar:

- revisa `AGENTS.md`, `PROGRESS.md` y README por si ya existe una elección persistida;
- revisa si el equipo ya tiene una sesión/configuración segura disponible para alguno de los proveedores.

Si NO existe proveedor previamente decidido ni acceso configurado:

DETENTE antes de crear infraestructura y solicita únicamente la elección entre `Supabase` y `Neon`.

No inventes la decisión.

Si existe una decisión persistida, respétala.

4. CREACIÓN DEL PROYECTO/BASE REMOTA

Una vez resuelto el proveedor:

crea un recurso exclusivo para este proyecto.

Utiliza nombres coherentes con Mueblería.

No reutilices:

- `muebleria_dev`;
- bases de otros proyectos;
- recursos académicos;
- producción de terceros.

Este entorno será la base administrada inicial del proyecto.

No cargues datos de negocio ficticios.

5. REGIÓN

Si el proveedor exige región:

- inspecciona opciones disponibles;
- selecciona una región razonablemente cercana al despliegue objetivo de Render y al negocio;
- evita una región arbitraria si puede aumentar latencia innecesariamente.

Si la selección tiene implicaciones de costo o no puede cambiarse después:

DETENTE y solicita confirmación antes de crear el recurso.

6. PLAN/COSTO

No actives un plan pago automáticamente.

Preferir el nivel gratuito adecuado para Sprint 0 si está disponible y cumple las necesidades técnicas.

Si el proveedor exige introducir método de pago, aceptar cargo o seleccionar plan pago:

DETENTE.

No realices compromisos económicos sin autorización explícita.

7. CREDENCIALES

Nunca publiques ni imprimas en el reporte:

- password de PostgreSQL;
- connection string completa;
- tokens;
- claves API;
- certificados privados.

Utiliza mecanismos seguros disponibles en el equipo/proveedor.

Para pruebas locales, almacena la cadena remota mediante User Secrets o variable temporal segura.

No reemplaces la cadena local de `muebleria_dev`.

Debemos conservar claramente:

LOCAL:
`muebleria_dev`

REMOTO:
PostgreSQL administrado independiente.

8. CONNECTION STRING

Verifica el formato Npgsql requerido por el proveedor.

Debe incluir correctamente los parámetros necesarios, que pueden incluir según proveedor:

- Host;
- Port;
- Database;
- Username;
- Password;
- SSL Mode;
- otros parámetros estrictamente requeridos.

No copies parámetros específicos sin comprobar la documentación/configuración real proporcionada por el servicio.

Debe utilizar conexión cifrada cuando el proveedor lo requiera.

No desactives validaciones TLS de forma insegura únicamente para conseguir conectividad.

9. POOLER VS DIRECT CONNECTION

Si el proveedor ofrece:

- conexión directa;
- connection pooler;

distingue ambas correctamente.

Para aplicar migraciones EF Core:

preferir una conexión compatible con operaciones de migración y DDL.

No asumas que un pooler transaccional es adecuado para `dotnet ef database update`.

Para futura ejecución de la API, documenta cuál endpoint/conexión será apropiado si el proveedor distingue ambos.

No introduzcas PgBouncer u otro componente propio.

10. VALIDACIÓN PREVIA DE MIGRACIONES

Ejecuta:

`dotnet tool restore`

y lista las migraciones existentes.

Confirma que solamente existan las migraciones legítimas ya creadas por el proyecto, incluyendo las relacionadas con:

- Identity;
- refresh tokens.

No crees una nueva migración si el modelo no cambió.

Antes de tocar la DB remota confirma que el working tree sigue limpio.

11. APLICACIÓN EXPLÍCITA DE MIGRACIONES

Aplica las migraciones EF Core a la base administrada mediante un comando explícito.

NO modificar startup.

NO añadir:

`Database.Migrate()`

NO utilizar:

- `EnsureCreated()`
- `EnsureDeleted()`

NO ejecutar migraciones desde Docker ENTRYPOINT.

No uses SQL manual para reproducir las tablas que EF Core ya administra.

Si una migración falla:

- detente;
- identifica la causa;
- no borres la base;
- no modifiques migraciones ya aplicadas localmente;
- no fuerces cambios destructivos sin autorización.

12. VERIFICACIÓN DEL ESQUEMA

Después de aplicar migraciones, verifica realmente en PostgreSQL remoto:

- `__EFMigrationsHistory`;
- tablas Identity;
- tabla/estructura de refresh tokens correspondiente;
- relaciones/índices generados por las migraciones existentes.

No basta con confiar en la salida de `dotnet ef`.

No muestres datos sensibles.

13. SEED DE ROLE/ADMIN

Distingue:

A. Migraciones de esquema.
B. Inicialización lógica de Identity.

No conviertas el seeding en una migración si actualmente no lo es.

Si para validar la base remota es necesario ejecutar la aplicación temporalmente con configuración segura:

- garantiza creación idempotente del rol `Admin`;
- evita duplicados;
- no cambies contraseñas existentes;
- no registres credenciales.

Si no es necesario crear todavía el usuario administrador remoto hasta Render, documenta claramente que queda pendiente del Paso 10B.

No inventes datos.

14. HEALTH CHECK REMOTO

Si es viable sin desplegar Render, valida conectividad del backend local contra PostgreSQL administrado utilizando configuración temporal segura.

El objetivo es comprobar:

backend local
→ Npgsql
→ PostgreSQL administrado

`GET /health` debe responder HTTP 200.

Después restaura el entorno local normal para que continúe usando `muebleria_dev`.

No dejes accidentalmente el desarrollo local apuntando a cloud.

15. SEGURIDAD DE RED

No abras PostgreSQL públicamente más de lo necesario.

Si el proveedor ofrece restricciones de red/IP de forma compatible con la futura infraestructura Render:

documenta las opciones reales.

No implementes una allowlist que bloquee posteriormente Render sin analizarlo.

No desactives SSL.

16. DATOS

Este paso es infraestructura, no seed de negocio.

NO crear:

- Products;
- Categories;
- GalleryItems;
- ChatbotNodes;
- datos ficticios del catálogo.

Únicamente los datos técnicos estrictamente necesarios para Identity, si corresponde.

17. NO MODIFICAR ARQUITECTURA

No cambies:

- EF Core por otro ORM;
- Npgsql;
- PostgreSQL;
- Identity;
- Clean Architecture;
- refresh-token strategy;
- estructura del dominio.

No agregues SDK del proveedor si una conexión PostgreSQL estándar es suficiente.

18. VALIDACIÓN LOCAL POSTERIOR

Después de trabajar con la BD administrada:

- confirma que `muebleria_dev` sigue accesible;
- confirma que el backend local puede volver a utilizar su configuración normal;
- ejecuta `dotnet build`;
- ejecuta `dotnet test`.

No rompas desarrollo local para habilitar cloud.

19. GIT

Los secretos/provisionamiento del proveedor no deben aparecer en `git diff`.

Ejecuta:

`git status`

e inspecciona cualquier modificación.

Si solo cambian documentación o ejemplos seguros:

crea una rama técnica, por ejemplo:

`chore/sprint0-managed-postgres`

No hagas push directo a `main`.

No crees commit si no existe ningún cambio versionable legítimo.

20. DOCUMENTACIÓN

Actualiza `PROGRESS.md` con información NO sensible:

- Paso 10A;
- proveedor elegido;
- región, si aplica;
- versión PostgreSQL reportada;
- estado de migraciones;
- conectividad;
- uso de SSL;
- diferencia entre conexión local/remota;
- si se utilizó direct connection/pooler;
- estado del admin remoto;
- siguiente paso: Render.

No documentes:

- host completo si se considera sensible;
- usuario;
- password;
- connection string;
- tokens.

Actualiza `AGENTS.md` solo si aparece una regla persistente nueva.

Ejemplos:

- nunca utilizar DB productiva/administrada para tests CI;
- migraciones cloud siempre explícitas;
- proveedor se utiliza como PostgreSQL plano;
- secretos cloud solo mediante mecanismos externos seguros.

21. README

Actualiza README únicamente si se necesita documentar cómo configurar una connection string remota mediante variables de entorno/User Secrets.

No pongas valores reales.

22. PR DOCUMENTAL/TÉCNICO

Si realizaste modificaciones versionables:

- commit Conventional Commit;
- push de la rama;
- crea PR hacia `main`;
- deja CI ejecutar.

No fusiones automáticamente.

Si el cambio es solo documentación, indícalo claramente.

No introduzcas código innecesario para justificar un PR.

23. NO HACER TODAVÍA

No:

- crear servicio Render;
- configurar Vercel;
- modificar CORS para dominios inexistentes;
- crear secrets en GitHub para deploy;
- modificar workflow CI para CD;
- publicar imagen;
- configurar DNS;
- configurar dominio final;
- implementar CRUD.

24. CRITERIO DE FINALIZACIÓN

Paso 10A queda completado solo si:

- proveedor PostgreSQL está resuelto;
- recurso remoto existe;
- no hubo compromiso económico no autorizado;
- conexión segura funciona;
- migraciones existentes fueron aplicadas explícitamente;
- esquema fue verificado;
- backend local pudo conectarse a la DB remota;
- `/health` respondió correctamente contra la DB remota cuando la validación sea viable;
- desarrollo local volvió a `muebleria_dev`;
- build/tests permanecen verdes;
- ningún secreto entró al repositorio;
- estado quedó documentado.

25. AL FINAL REPORTA ÚNICAMENTE

1. Estado Git inicial.
2. Proveedor utilizado.
3. Plan utilizado, sin datos financieros sensibles.
4. Región seleccionada, si aplica.
5. Versión PostgreSQL.
6. Tipo de conexión utilizado para migraciones.
7. Estado SSL.
8. Migraciones detectadas.
9. Resultado de aplicación de migraciones.
10. Tablas/esquema verificados.
11. Estado del rol/admin remoto.
12. Resultado de conexión backend local → DB remota.
13. Resultado `/health` contra DB remota.
14. Confirmación de restauración a `muebleria_dev`.
15. Resultado `dotnet build`.
16. Resultado `dotnet test`.
17. Confirmación de ausencia de secretos en Git.
18. Archivos versionables modificados.
19. PR creado, si corresponde.
20. Advertencias/pendientes.
21. Próximo paso: 10B Render.

No continúes a Render.
No continúes a Vercel.