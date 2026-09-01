Continuamos con el Sprint 0 del proyecto Mueblería.

Estado validado hasta ahora:

- Backend ASP.NET Core 8 con Clean Architecture.
- PostgreSQL + EF Core operativos.
- ASP.NET Core Identity configurado.
- Rol `Admin`.
- Administrador inicial seguro.
- Login backend operativo.
- JWT access token de 15 minutos.
- Refresh token opaco de 7 días.
- Refresh token persistido mediante hash.
- Rotación y revocación implementadas.
- Cookies HttpOnly + SameSite Strict.
- CORS con credentials restringido.
- Rate limiting en login.
- `/api/v1/auth/me` protegido por rol `Admin`.
- Logout operativo.
- `AGENTS.md`, `PROGRESS.md` y `README.md` actualizados.

Antes de modificar archivos, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

OBJETIVO

Integrar la autenticación administrativa en el frontend Next.js.

Al finalizar debe existir:

- página de login;
- manejo centralizado de requests autenticados;
- consumo de `/api/v1/auth/me`;
- protección de rutas administrativas;
- refresh de sesión;
- logout;
- tratamiento de sesión expirada;
- cookies manejadas exclusivamente por navegador/backend;
- ningún JWT en localStorage/sessionStorage.

METODOLOGÍA OBLIGATORIA

Inspect → Understand → Plan → Implement → Validate → Update Technical Memory

1. INSPECT

Antes de implementar:

- inspecciona `frontend/app`;
- inspecciona los grupos `(public)` y `(admin)`;
- inspecciona `lib/api.ts`;
- revisa `.env.local` y `.env.example`;
- revisa `package.json`;
- confirma si ya existen React Hook Form, Zod o librerías similares;
- revisa los endpoints reales del backend y sus contratos;
- revisa `AGENTS.md` y `PROGRESS.md`.

No asumas nombres de propiedades ni respuestas del backend.

Usa los contratos reales existentes.

2. PRINCIPIO DE SEGURIDAD

Los tokens NO deben ser accesibles desde JavaScript.

Está prohibido almacenar tokens en:

- `localStorage`;
- `sessionStorage`;
- estado global;
- Redux;
- Zustand;
- cookies creadas manualmente desde JavaScript.

Las cookies son administradas por el backend/navegador.

El frontend únicamente trabaja con el concepto de sesión autenticada.

3. CLIENTE HTTP

Revisa `lib/api.ts` y extiéndelo de manera mínima.

Todas las solicitudes autenticadas deben usar:

`credentials: "include"`

No agregues Axios mientras `fetch` nativo sea suficiente.

Centraliza:

- URL base;
- construcción de requests;
- manejo de códigos HTTP comunes.

No construyas un framework HTTP interno complejo.

4. LOGIN

Crea una página administrativa de login coherente con App Router.

Ruta recomendada:

`/admin/login`

Debe contener:

- email;
- password;
- botón de inicio de sesión;
- estado de carga;
- mensaje genérico para credenciales inválidas;
- manejo de errores de red.

Utiliza componentes simples.

No diseñes todavía la interfaz visual definitiva de la mueblería.

5. VALIDACIÓN FRONTEND

El stack definido utiliza:

- React Hook Form
- Zod

Si todavía no están instalados, agrégalos con pnpm en versiones compatibles con el frontend actual.

Usa Zod para validar al menos:

- email requerido y formato válido;
- password requerido.

No replique innecesariamente toda la validación del backend.

La validación del backend sigue siendo autoritativa.

6. LOGIN REQUEST

El formulario debe consumir el endpoint real:

`POST /api/v1/auth/login`

La solicitud debe incluir:

`credentials: "include"`

No esperes recibir el JWT en el body.

Comportamiento esperado:

- `200`: sesión iniciada;
- `400`: entrada inválida;
- `401`: credenciales incorrectas;
- `429`: demasiados intentos;
- otros errores: mensaje genérico controlado.

Después de login exitoso:

- verifica la sesión mediante `/api/v1/auth/me` si es necesario;
- navega a una ruta administrativa protegida.

7. SESIÓN ACTUAL

Implementa una forma centralizada y pequeña de consultar:

`GET /api/v1/auth/me`

Debe permitir al frontend conocer:

- si existe sesión válida;
- usuario autenticado;
- rol si el endpoint lo devuelve.

No decodifiques manualmente JWT en el navegador.

La fuente de verdad debe ser el backend.

8. PROTECCIÓN DE `(admin)`

Protege las rutas administrativas.

IMPORTANTE:

Las cookies HttpOnly fueron emitidas por el backend.

No diseñes una solución que dependa de leer el JWT desde JavaScript.

Evalúa cuidadosamente la estrategia apropiada para Next.js App Router.

El comportamiento requerido es:

- usuario no autenticado intentando acceder a una ruta admin → redirigir a `/admin/login`;
- usuario autenticado → permitir acceso;
- usuario sin rol requerido → bloquear acceso.

No protejas la propia página `/admin/login` de forma que genere un bucle de redirección.

9. MIDDLEWARE / BFF

La arquitectura del proyecto contempla que Next.js pueda actuar como intermediario para la sesión.

Antes de implementar middleware complejo, analiza la configuración real actual:

- dominio frontend;
- dominio backend;
- cookies emitidas;
- desarrollo local en puertos distintos.

No inventes acceso a una cookie HttpOnly que no esté disponible para Next.js server-side por diseño del dominio actual.

Si el middleware de Next.js no puede validar de forma fiable las cookies emitidas directamente por la API en el entorno actual, no simules protección.

En ese caso:

- documenta la limitación;
- implementa protección mediante verificación real contra `/auth/me`;
- mantén preparada una evolución posterior hacia route handlers/BFF si es necesaria para producción.

Prioriza corrección real sobre apariencia arquitectónica.

10. REFRESH AUTOMÁTICO

Implementa una estrategia controlada para sesión expirada.

Cuando una petición autenticada reciba `401`:

- intenta una única vez `POST /api/v1/auth/refresh`;
- si refresh responde correctamente, reintenta una única vez la petición original;
- si refresh falla, considera la sesión terminada;
- redirige a login cuando corresponda.

Evita:

- bucles infinitos;
- múltiples refresh concurrentes innecesarios;
- reintentos ilimitados.

No refresques en cada request si el access token sigue válido.

11. LOGOUT

Implementa una acción de logout que consuma:

`POST /api/v1/auth/logout`

con:

`credentials: "include"`

Después:

- limpia únicamente estado de sesión del frontend;
- no intentes borrar manualmente las cookies HttpOnly;
- redirige a `/admin/login`.

12. PÁGINA ADMIN TEMPORAL

Crea una pantalla mínima administrativa para validar el flujo.

Por ejemplo:

`/admin`

Debe mostrar únicamente información técnica temporal como:

- “Sesión administrativa activa”
- email del administrador, si `/me` lo proporciona
- botón cerrar sesión

No implementes dashboard real todavía.

No agregues CRUD.

13. ESTADO DE AUTENTICACIÓN

Mantén la solución simple.

Puedes crear:

- hook;
- provider;
- utilidades de sesión;

solo si aportan claridad real.

No agregues Redux, Zustand u otra librería global exclusivamente para autenticación.

Evita estados duplicados de sesión.

14. CSRF

La arquitectura exige protección anti-CSRF para operaciones de escritura.

Revisa qué dejó pendiente el Paso 6.

En este paso:

- analiza cómo se incorporará double-submit CSRF con el frontend;
- si backend ya expone infraestructura CSRF, intégrala;
- si todavía no existe, no inventes un mecanismo solo del lado cliente.

Como login/refresh/logout ya usan `SameSite=Strict`, asegúrate de no afirmar que eso reemplaza definitivamente la protección CSRF de los CRUD futuros.

Registra explícitamente el estado real en `PROGRESS.md`.

15. CORS

No amplíes CORS.

Mantén exclusivamente los orígenes ya autorizados en Development.

Todas las llamadas que requieran sesión deben usar credentials.

Verifica en navegador que no aparezcan errores CORS.

16. UX MÍNIMA

La pantalla de login debe manejar claramente:

- formulario incompleto;
- credenciales inválidas;
- error de red/API no disponible;
- demasiados intentos (`429`);
- estado cargando.

No expongas mensajes técnicos internos al usuario.

No implementes todavía diseño definitivo.

17. ACCESSIBILITY BÁSICA

Aunque sea interfaz temporal:

- labels asociados a inputs;
- navegación por teclado;
- botón submit real;
- mensajes de error comprensibles;
- foco razonable;
- tipos de input correctos.

18. PRUEBAS FRONTEND

Agrega pruebas útiles.

Como mínimo cubre:

- validación de formulario;
- login exitoso;
- login 401;
- login 429;
- sesión inexistente;
- sesión válida;
- refresh exitoso ante 401;
- refresh fallido;
- logout;
- protección/redirección administrativa según la estrategia real implementada.

Usa Vitest + Testing Library según el stack definido.

No escribas pruebas triviales solo para aumentar cobertura.

19. VALIDACIÓN MANUAL END-TO-END

Levanta backend y frontend.

Valida desde navegador:

A. `/admin` sin sesión
- no debe permitir acceso funcional.

B. `/admin/login`
- debe cargar correctamente.

C. credenciales incorrectas
- mensaje controlado.

D. credenciales correctas
- login exitoso;
- navegación a `/admin`.

E. recargar `/admin`
- la sesión debe seguir siendo válida mientras las cookies existan.

F. `/auth/me`
- debe funcionar indirectamente a través del frontend.

G. logout
- sesión cerrada;
- retorno a login.

H. volver manualmente a `/admin`
- debe volver a bloquear acceso.

I. verificar DevTools
- no existen JWT en localStorage;
- no existen JWT en sessionStorage;
- cookies son HttpOnly;
- no hay errores CORS;
- no hay tokens sensibles impresos en consola.

20. BUILD Y LINT

Ejecuta:

Backend:
- `dotnet build`
- `dotnet test`

Frontend:
- `pnpm install` solo si cambian dependencias
- `pnpm lint`
- `pnpm build`
- pruebas frontend configuradas

No ignores warnings nuevos.

21. RESTRICCIONES

No avances a:

- CRUD Category;
- CRUD Product;
- AttributeDefinition;
- ProductPhoto;
- GalleryItem;
- ChatbotNode;
- Cloudinary;
- Specification;
- catálogo público;
- diseño visual definitivo;
- Docker;
- GitHub Actions;
- Vercel;
- Render.

No modifiques contratos backend salvo que encuentres un error real que impida la integración.

Si necesitas cambiar el backend, justifica primero por qué.

22. CRITERIO DE FINALIZACIÓN

El Paso 7 solo se considera completo si:

- `/admin/login` funciona;
- login real backend/frontend funciona;
- cookies se envían correctamente;
- no hay tokens en almacenamiento JS;
- `/auth/me` determina la sesión;
- rutas admin quedan protegidas de forma real;
- refresh automático funciona sin bucles;
- logout funciona;
- recarga de página conserva sesión válida;
- sesión expirada termina correctamente en login;
- pruebas frontend relevantes pasan;
- backend sigue en verde;
- frontend build/lint/tests pasan;
- no hay errores CORS.

23. ACTUALIZACIÓN DE MEMORIA TÉCNICA

Actualiza `PROGRESS.md` con:

- estado del Paso 7;
- ruta de login;
- estrategia real de protección de rutas;
- estrategia de consulta `/me`;
- estrategia de refresh automático;
- comportamiento de logout;
- librerías frontend añadidas;
- pruebas implementadas;
- estado de CSRF;
- limitaciones detectadas entre cookies/API/Next.js;
- resultados de validación;
- siguiente paso previsto.

Actualiza `AGENTS.md` únicamente con reglas persistentes nuevas.

Registra, si aún no existe:

- nunca leer/decodificar JWT desde frontend para establecer autorización;
- toda request autenticada usa `credentials: "include"`;
- no almacenar tokens en estado ni Web Storage;
- ante `401`, refresh tiene como máximo un reintento controlado;
- el backend sigue siendo fuente de verdad de sesión y roles.

24. REPORTE FINAL

Informa:

1. Estado previo encontrado.
2. Dependencias frontend añadidas.
3. Archivos creados/modificados.
4. Ruta de login implementada.
5. Estrategia de sesión.
6. Estrategia de protección admin.
7. Estrategia de refresh.
8. Logout.
9. Estado de CSRF.
10. Resultados de pruebas frontend.
11. Resultado manual completo del flujo.
12. Confirmación de ausencia de tokens en localStorage/sessionStorage.
13. Resultado `pnpm lint`.
14. Resultado `pnpm build`.
15. Resultado de tests frontend.
16. Resultado `dotnet build`.
17. Resultado `dotnet test`.
18. Advertencias/limitaciones encontradas.
19. Cambios en `AGENTS.md` y `PROGRESS.md`.

No continúes al siguiente paso del Sprint 0.