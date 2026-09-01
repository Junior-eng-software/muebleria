Continuamos con el Sprint 0 del proyecto Mueblería.

Estado validado hasta ahora:

- Clean Architecture en .NET 8.
- Frontend Next.js 14 operativo.
- Comunicación frontend ↔ backend validada.
- PostgreSQL 18.3 operativo.
- Base `muebleria_dev`.
- EF Core + Npgsql configurados.
- `MuebleriaDbContext` existente.
- ASP.NET Core Identity integrado en Infrastructure.
- `ApplicationUser` mínimo creado.
- Rol `Admin` inicializado de forma idempotente.
- Migración `InitialIdentity` aplicada.
- `/health` operativo.
- `AGENTS.md` y `PROGRESS.md` existentes.

Antes de modificar cualquier archivo, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

OBJETIVO

Implementar la autenticación funcional base de US-08 mediante:

- administrador inicial configurable de forma segura;
- login;
- JWT access token;
- refresh token;
- cookies seguras;
- renovación de sesión;
- logout;
- autorización base por rol `Admin`.

Este paso se limita al backend.

No implementar todavía la interfaz de login en Next.js.

METODOLOGÍA OBLIGATORIA

Sigue este flujo:

Inspect → Understand → Plan → Implement → Validate → Update Technical Memory

1. INSPECT

Antes de implementar:

- inspecciona `ApplicationUser`;
- inspecciona `IdentitySeeder`;
- inspecciona `MuebleriaDbContext`;
- inspecciona la configuración actual de Identity;
- inspecciona `Program.cs`;
- revisa CORS;
- revisa la configuración disponible en `appsettings*`;
- revisa User Secrets;
- revisa `AGENTS.md` y `PROGRESS.md`;
- confirma que no exista una implementación parcial de JWT, refresh token, login o cookies.

No asumas nada.

Reporta brevemente el estado encontrado antes de modificar.

2. ARQUITECTURA

Mantén la separación por capas.

Reglas:

- Domain no depende de Identity ni JWT.
- Application no debe depender directamente de clases concretas de EF Core o ASP.NET Core Identity.
- Infrastructure contiene implementaciones concretas de Identity, persistencia y generación/gestión de tokens.
- Api expone endpoints delgados y se encarga de HTTP/cookies.
- No introduzcas MediatR.
- No implementes CQRS completo.
- No crees servicios "god class".

Si Application necesita abstraer autenticación, utiliza interfaces pequeñas y específicas.

3. ADMINISTRADOR INICIAL

Implementa la creación controlada del administrador inicial.

Los datos deben venir exclusivamente de configuración segura.

Utiliza claves coherentes, por ejemplo:

`InitialAdmin:Email`

`InitialAdmin:Password`

En desarrollo, deben proporcionarse mediante User Secrets.

No hardcodees:

- correo;
- contraseña;
- hashes;
- credenciales de prueba.

El seeding debe ser idempotente.

Comportamiento esperado:

- si el rol `Admin` no existe, garantizar que exista;
- si las credenciales iniciales están configuradas y el usuario no existe, crearlo;
- asignarle `Admin`;
- si ya existe, no duplicarlo;
- no cambiar automáticamente su contraseña en cada arranque;
- si faltan credenciales iniciales, no inventarlas.

No registres la contraseña en logs.

4. CONFIGURACIÓN JWT

Configura JWT mediante Options pattern.

Utiliza claves configurables, por ejemplo:

`Jwt:Issuer`

`Jwt:Audience`

`Jwt:SigningKey`

`Jwt:AccessTokenMinutes`

`Jwt:RefreshTokenDays`

Valores objetivo arquitectónico:

- access token: 15 minutos;
- refresh token: 7 días.

La `SigningKey` debe mantenerse fuera de Git mediante User Secrets / variables de entorno.

No hardcodees secretos.

Valida la configuración al arrancar y falla claramente si falta configuración esencial en un entorno que requiere autenticación.

5. ACCESS TOKEN

Implementa generación de access token JWT.

Debe incluir solo claims necesarios.

Como mínimo:

- identificador del usuario;
- email, si es necesario;
- rol o roles requeridos para autorización.

No incluyas:

- contraseña;
- hashes;
- refresh token;
- información innecesaria.

Utiliza algoritmos criptográficos seguros soportados por .NET.

No implementes criptografía propia.

6. REFRESH TOKEN

Implementa refresh token criptográficamente aleatorio.

No utilices otro JWT como refresh token salvo justificación fuerte.

Preferir token opaco aleatorio generado mediante APIs criptográficas seguras.

Persistencia:

- almacena en base de datos únicamente una representación segura si es razonable, preferiblemente hash del refresh token;
- vincúlalo con el usuario;
- registra fecha de expiración;
- permite revocación;
- permite identificar si ya fue utilizado/revocado según la estrategia implementada.

No almacenes el refresh token en texto plano en logs o tablas si puedes evitarlo.

Si es necesario ampliar `ApplicationUser` o crear una entidad de Infrastructure para refresh sessions, hazlo de forma mínima y justificada.

No modeles esto como entidad del dominio de la mueblería.

7. ROTACIÓN DE REFRESH TOKEN

Implementa una estrategia segura de renovación.

Al usar correctamente un refresh token:

- valida existencia;
- valida expiración;
- valida revocación;
- emite un nuevo access token;
- rota el refresh token;
- invalida el refresh token anterior.

No permitas reutilización indefinida del mismo refresh token.

Mantén la implementación proporcional al alcance del proyecto.

8. COOKIES

El diseño arquitectónico obliga a no usar `localStorage`.

Los tokens deben enviarse mediante cookies.

Configura:

Access token cookie:
- `HttpOnly = true`
- `Secure = true` en producción
- `SameSite = Strict`
- expiración coherente con el access token

Refresh token cookie:
- `HttpOnly = true`
- `Secure = true` en producción
- `SameSite = Strict`
- expiración coherente con los 7 días

Para desarrollo HTTP local, configura `Secure` de manera dependiente del entorno si es necesario para poder probar localmente.

No debilites la configuración de producción para hacer funcionar desarrollo.

Usa nombres de cookie centralizados.

No expongas tokens en el body de la respuesta salvo que exista una necesidad justificada. La preferencia del proyecto es cookies `httpOnly`.

9. ENDPOINT LOGIN

Implementa un endpoint versionado coherente con la arquitectura futura de la API.

Preferir una ruta como:

`POST /api/v1/auth/login`

Entrada mínima:

- email
- password

Valida:

- campos requeridos;
- formato razonable;
- credenciales correctas.

Comportamiento:

- éxito: establecer cookies y devolver una respuesta mínima de sesión/usuario;
- credenciales incorrectas: `401 Unauthorized`;
- entrada inválida: `400 Bad Request`.

No reveles si el correo existe mediante mensajes demasiado específicos.

No devuelvas contraseña, hash ni tokens sensibles.

10. ENDPOINT REFRESH

Implementa:

`POST /api/v1/auth/refresh`

Debe leer el refresh token desde la cookie.

Comportamiento:

- token válido: rotar y establecer nuevas cookies;
- ausente, expirado, revocado o inválido: `401 Unauthorized`;
- no filtrar detalles internos.

11. ENDPOINT LOGOUT

Implementa:

`POST /api/v1/auth/logout`

Debe:

- revocar la sesión/refresh token correspondiente cuando sea posible;
- eliminar las cookies;
- ser seguro aunque la cookie ya no exista.

No depende de cerrar sesiones en memoria del servidor.

12. ENDPOINT DE VERIFICACIÓN AUTENTICADA

Agrega únicamente un endpoint técnico mínimo para validar autenticación/autorización.

Por ejemplo:

`GET /api/v1/auth/me`

Debe:

- requerir autenticación;
- devolver información mínima del usuario actual;
- no exponer datos sensibles.

Además, valida autorización por rol `Admin`.

Puedes proteger `/me` directamente con `Admin` si el sistema actualmente solo posee administradores, o crear otro endpoint técnico mínimo si resulta arquitectónicamente más limpio.

No implementes todavía endpoints CRUD.

13. AUTORIZACIÓN

Configura autenticación JWT y autorización de ASP.NET Core.

Utiliza roles/policies de forma centralizada.

Evita strings `"Admin"` dispersos.

Mantén una constante o política central apropiada.

No inventes nuevos roles.

14. CORS + CREDENTIALS

La aplicación frontend consumirá autenticación mediante cookies.

Revisa la política CORS de Development existente.

Ajusta lo necesario para permitir credenciales solo desde los orígenes ya autorizados:

- `http://localhost:3000`
- `http://127.0.0.1:3000`

No utilices:

`AllowAnyOrigin()` + credentials.

La combinación debe permanecer restringida.

15. CSRF

La arquitectura exige protección anti-CSRF de doble envío para operaciones de escritura del panel.

En este paso:

- no implementes todavía todo el flujo del panel;
- sí deja documentada la necesidad de CSRF;
- si implementarlo ahora es pequeño, coherente y no sobrecomplica login/refresh/logout, puedes preparar la infraestructura;
- si introducirlo ahora aumenta demasiado el alcance, déjalo explícitamente pendiente para el paso de integración con frontend.

No afirmes que `SameSite=Strict` sustituye por completo a una estrategia CSRF futura.

16. RATE LIMITING

Configura rate limiting para login utilizando middleware nativo de .NET 8.

Debe ser más estricto que el tráfico normal.

No implementes servicios externos.

No bloquees permanentemente usuarios legítimos.

Documenta la política elegida.

17. VALIDACIÓN

Utiliza FluentValidation si ya está incorporado o si corresponde al stack definido.

Si todavía no está instalado y agregarlo únicamente para un DTO pequeño supone ampliar innecesariamente el paso, evalúa cuidadosamente.

No dupliques validaciones sin beneficio.

No agregues Data Annotations si la arquitectura ya decidió utilizar FluentValidation como estrategia futura de validación.

18. MIGRACIÓN

Si la persistencia del refresh token exige cambios de esquema:

- genera una nueva migración descriptiva;
- inspecciónala antes de aplicarla;
- aplica explícitamente a `muebleria_dev`.

No modifiques la migración inicial ya aplicada.

No ejecutes migraciones automáticamente durante startup.

No uses `EnsureCreated()` ni `EnsureDeleted()`.

19. PRUEBAS AUTOMATIZADAS

Este paso contiene lógica de seguridad real, por lo que ahora sí deben existir pruebas útiles.

Agrega pruebas apropiadas para cubrir, como mínimo:

- login válido;
- login inválido;
- endpoint protegido sin autenticación → 401;
- administrador autenticado → acceso correcto;
- refresh válido;
- refresh inválido/expirado/revocado;
- rotación: refresh anterior no puede reutilizarse;
- logout revoca/elimina sesión;
- seed de administrador sigue siendo idempotente si se modifica.

No escribas pruebas triviales sin valor.

Prioriza Application/Infrastructure/API según corresponda.

20. PRUEBAS MANUALES

Realiza pruebas HTTP reales.

Como mínimo:

A. Login correcto
- `POST /api/v1/auth/login`
- respuesta esperada 200
- cookies emitidas

B. Login incorrecto
- respuesta 401

C. `/me` sin cookies
- respuesta 401

D. `/me` autenticado
- respuesta 200

E. Refresh válido
- respuesta 200
- nuevas cookies

F. Intentar reutilizar refresh anterior
- debe fallar

G. Logout
- respuesta satisfactoria
- cookies eliminadas/revocadas

H. `/me` después de logout
- debe fallar

No muestres passwords ni valores completos de tokens en el reporte.

21. HEALTH CHECK

`GET /health` debe continuar respondiendo HTTP 200.

No requieras autenticación para `/health`.

No incluyas datos de auth en la respuesta.

22. VALIDACIONES DE COMPILACIÓN

Ejecuta:

`dotnet restore`

`dotnet build`

`dotnet test`

y cualquier comando EF requerido.

El resultado final debe quedar sin errores.

No ignores warnings nuevos relacionados con seguridad.

23. RESTRICCIONES

No avances todavía a:

- página de login Next.js;
- middleware de rutas admin de Next.js;
- React Hook Form;
- Zod frontend;
- Product;
- Category;
- AttributeDefinition;
- ProductPhoto;
- GalleryItem;
- ChatbotNode;
- CRUD;
- repositories de Product/Category;
- Specification;
- Cloudinary;
- Docker;
- GitHub Actions;
- Vercel;
- Render.

No implementes OAuth, MFA ni recuperación de contraseña en este paso.

No almacenes JWT en `localStorage` o `sessionStorage`.

24. CRITERIO DE FINALIZACIÓN

El Paso 6 solo se considera completado si:

- existe administrador inicial creado mediante configuración segura;
- login funciona;
- access JWT funciona;
- refresh token funciona;
- refresh token rota;
- logout funciona;
- cookies `httpOnly` están configuradas;
- autorización por `Admin` funciona;
- CORS acepta credentials únicamente desde orígenes permitidos;
- login tiene rate limiting;
- secretos permanecen fuera del repositorio;
- migraciones necesarias fueron explícitas;
- pruebas automatizadas de autenticación pasan;
- pruebas HTTP reales pasan;
- `/health` continúa operativo;
- `dotnet build` pasa;
- `dotnet test` pasa.

25. ACTUALIZACIÓN DE MEMORIA TÉCNICA

Actualiza `PROGRESS.md` con:

- estado del Paso 6;
- endpoints de auth existentes;
- estrategia de JWT;
- duración de access token;
- estrategia y duración de refresh token;
- estrategia de rotación/revocación;
- cookies utilizadas y atributos importantes;
- política de autorización `Admin`;
- configuración CORS credentials;
- rate limiting aplicado;
- migraciones creadas;
- pruebas añadidas;
- resultados verificados;
- pendientes explícitos, incluyendo CSRF si aún no se implementó;
- siguiente paso previsto.

Actualiza `AGENTS.md` únicamente con reglas persistentes.

Reglas que deben quedar registradas si aún no existen:

- tokens nunca en `localStorage`;
- credenciales y signing keys nunca se versionan;
- refresh tokens deben ser rotables/revocables;
- rutas administrativas requieren autorización;
- CORS con credentials nunca usa `AllowAnyOrigin`;
- migraciones siguen siendo explícitas.

No conviertas `AGENTS.md` en historial.

26. REPORTE FINAL

Informa:

1. Estado previo encontrado.
2. Archivos/clases añadidos para autenticación.
3. Configuración segura utilizada para administrador inicial.
4. Configuración JWT.
5. Estrategia de refresh token.
6. Estrategia de almacenamiento/hash del refresh token.
7. Estrategia de rotación/revocación.
8. Cookies creadas y configuración relevante.
9. Endpoints implementados.
10. Política de autorización.
11. Configuración de rate limiting.
12. CORS con credentials.
13. Migración creada, si aplica.
14. Pruebas automatizadas añadidas y resultados.
15. Resultados de pruebas HTTP reales.
16. Resultado de `/health`.
17. Resultado de `dotnet restore`.
18. Resultado de `dotnet build`.
19. Resultado de `dotnet test`.
20. Advertencias o pendientes.
21. Cambios realizados en `AGENTS.md` y `PROGRESS.md`.

No continúes al siguiente paso del Sprint 0.