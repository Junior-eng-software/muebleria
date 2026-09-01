Continuamos con el Sprint 0 del proyecto Mueblería.

Los pasos anteriores ya están completados y validados:

- Backend ASP.NET Core 8 con Clean Architecture.
- Frontend Next.js 14 funcionando.
- pnpm como gestor oficial.
- `GET /health` operativo.
- Comunicación frontend ↔ backend validada.
- `AGENTS.md` y `PROGRESS.md` existentes.

Antes de hacer cambios, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

OBJETIVO

Configurar la infraestructura inicial de persistencia con:

- PostgreSQL
- Entity Framework Core
- proveedor Npgsql
- configuración segura mediante variables/configuración por entorno
- `DbContext` inicial

Este paso es únicamente de infraestructura.

No crear todavía entidades de negocio como `Product`, `Category`, `GalleryItem` ni `ChatbotNode`.

METODOLOGÍA OBLIGATORIA

Sigue este flujo:

Inspect → Understand → Plan → Implement → Validate → Update Technical Memory

1. INSPECT

Antes de modificar archivos:

- inspecciona la solución `.NET`;
- inspecciona las referencias actuales entre proyectos;
- revisa `Program.cs`;
- revisa archivos `appsettings*.json`;
- revisa `.gitignore`;
- verifica si PostgreSQL está instalado localmente y qué versión existe;
- verifica si existe una instancia PostgreSQL accesible;
- verifica si existe alguna configuración previa de Entity Framework Core.

No asumas que PostgreSQL está instalado o funcionando.

Reporta brevemente lo encontrado antes de implementar.

2. DEPENDENCIAS DE EF CORE

Configura únicamente las dependencias necesarias.

La implementación de persistencia debe vivir en:

`Muebleria.Infrastructure`

Utiliza:

- Entity Framework Core compatible con .NET 8
- `Npgsql.EntityFrameworkCore.PostgreSQL`

No agregues proveedores de SQL Server, SQLite ni MySQL.

No utilices Dapper.

No crees un Repository genérico.

No crees un Unit of Work adicional.

El `DbContext` de EF Core será la implementación natural de Unit of Work del proyecto.

3. DBCONTEXT

Crea un contexto de persistencia con un nombre coherente, por ejemplo:

`MuebleriaDbContext`

Debe vivir en Infrastructure, dentro de una estructura clara de persistencia.

Ejemplo conceptual:

`Persistence/`
- `MuebleriaDbContext.cs`

No agregues todavía `DbSet<Product>`, `DbSet<Category>` ni otras entidades de negocio porque aún no existen.

El contexto debe quedar preparado para recibir configuraciones posteriores mediante Fluent API.

4. CONFIGURACIÓN

Configura el registro del `DbContext` mediante Dependency Injection.

La API debe registrar Infrastructure sin romper las reglas de Clean Architecture.

Si se necesita un método de extensión como:

`AddInfrastructure(...)`

puede crearse en Infrastructure para evitar llenar `Program.cs` de detalles.

No expongas detalles de EF Core hacia Domain o Application.

5. CADENA DE CONEXIÓN

No hardcodees:

- contraseñas;
- usuarios;
- host;
- puertos;
- connection strings reales.

Para desarrollo utiliza el mecanismo estándar de configuración de ASP.NET Core.

Debe existir una clave conceptual:

`ConnectionStrings:MuebleriaDb`

Mantén cualquier credencial real fuera del repositorio.

Puedes usar, según corresponda:

- `appsettings.Development.json` ignorado, si ya existe una estrategia adecuada;
- variables de entorno;
- User Secrets de .NET.

Preferir User Secrets para credenciales locales si resulta apropiado.

Documenta en un archivo de ejemplo qué variable/configuración debe proporcionar un desarrollador nuevo, pero sin incluir contraseñas reales.

6. POSTGRESQL LOCAL

Comprueba primero si PostgreSQL ya está disponible en la máquina.

Si existe:

- identifica la versión;
- identifica el puerto;
- verifica que el servicio esté funcionando;
- no actualices ni reinstales PostgreSQL innecesariamente.

Si no existe:

- instala una versión estable y compatible;
- evita introducir servicios adicionales innecesarios.

No elimines ni modifiques bases de datos existentes.

7. BASE DE DATOS DEL PROYECTO

Crea una base de datos de desarrollo específica para este proyecto con un nombre coherente, por ejemplo:

`muebleria_dev`

No reutilices bases de datos pertenecientes a otros proyectos.

No elimines bases existentes.

Utiliza un usuario de desarrollo apropiado.

No registres su contraseña en Git.

8. EF CORE TOOLS

Verifica si `dotnet-ef` está disponible.

Si es necesario instalarlo, utiliza una versión compatible con el EF Core elegido.

Preferir herramienta local del repositorio mediante tool manifest si esto mejora reproducibilidad.

No dependas innecesariamente de una instalación global.

9. MIGRACIONES

IMPORTANTE:

Todavía no existen entidades de negocio.

No inventes modelos simplemente para generar una migración.

Si EF Core puede validarse correctamente sin una migración útil, no generes una migración vacía solo por cumplir un paso.

La primera migración real deberá generarse cuando exista un modelo que justifique cambios de esquema.

10. VALIDACIÓN DE CONECTIVIDAD

Verifica realmente que la aplicación pueda conectarse a PostgreSQL.

Puedes incorporar temporalmente o de manera técnica una comprobación de infraestructura, pero:

- no expongas información sensible;
- no conviertas `/health` en un endpoint de diagnóstico detallado;
- no devuelvas connection strings;
- no devuelvas credenciales.

Si amplías el health check para verificar PostgreSQL, debe seguir respondiendo de forma segura.

11. MANEJO DE FALLOS

La aplicación no debe:

- ejecutar migraciones automáticamente al arrancar;
- crear o eliminar bases de datos automáticamente;
- utilizar `EnsureCreated()` como sustituto de migraciones;
- utilizar `EnsureDeleted()`;
- ocultar excepciones de conexión;
- guardar secretos en código fuente.

Las migraciones de producción serán un paso explícito de despliegue en el futuro.

12. VALIDACIONES

Ejecuta como mínimo:

`dotnet restore`

`dotnet build`

y las pruebas existentes:

`dotnet test`

Verifica además:

- resolución correcta de dependencias;
- conexión real con PostgreSQL;
- que `/health` siga funcionando;
- que las referencias entre capas sigan respetando Clean Architecture.

No es necesario modificar el frontend en este paso.

13. RESTRICCIONES

No avances todavía a:

- ASP.NET Core Identity
- usuarios
- roles
- JWT
- refresh tokens
- autenticación
- `Product`
- `Category`
- `AttributeDefinition`
- `ProductPhoto`
- `GalleryItem`
- `ChatbotNode`
- CRUD
- repositories de negocio
- Specification
- Cloudinary
- Docker
- GitHub Actions
- Vercel
- Render

No modifiques frontend salvo que sea estrictamente necesario para corregir un problema provocado por este paso.

No agregues librerías no necesarias.

14. CRITERIO DE FINALIZACIÓN

El Paso 4 solo se considera completado si:

- PostgreSQL está disponible;
- existe una base de desarrollo aislada para Mueblería;
- EF Core + Npgsql están configurados correctamente;
- `MuebleriaDbContext` existe en Infrastructure;
- Api puede resolver el contexto mediante DI;
- la configuración sensible está fuera del repositorio;
- existe conectividad real con PostgreSQL;
- no existen migraciones artificiales o entidades inventadas;
- `dotnet build` pasa;
- `dotnet test` pasa;
- `/health` continúa funcionando.

15. ACTUALIZACIÓN DE MEMORIA TÉCNICA

Al terminar:

Actualiza `PROGRESS.md` con:

- estado del Paso 4;
- versión de PostgreSQL utilizada;
- puerto utilizado;
- nombre de la base de desarrollo;
- versión de EF Core;
- versión de Npgsql;
- ubicación de `MuebleriaDbContext`;
- mecanismo elegido para secretos/configuración;
- resultado de las validaciones;
- problemas o advertencias pendientes;
- próximo paso previsto.

Actualiza `AGENTS.md` únicamente si apareció una nueva regla persistente que futuros agentes deban respetar.

No conviertas `AGENTS.md` en un historial.

16. REPORTE FINAL

Informa:

1. Estado previo encontrado.
2. PostgreSQL detectado/instalado y versión.
3. Base de datos creada.
4. Paquetes EF Core/Npgsql instalados.
5. Ubicación del `DbContext`.
6. Estrategia de configuración y secretos.
7. Resultado de conectividad.
8. Resultado de `dotnet restore`.
9. Resultado de `dotnet build`.
10. Resultado de `dotnet test`.
11. Estado de `/health`.
12. Archivos creados o modificados.
13. Advertencias o problemas pendientes.
14. Actualización realizada en `PROGRESS.md`/`AGENTS.md`.

No continúes al siguiente paso del Sprint 0.