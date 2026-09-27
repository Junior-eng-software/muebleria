# Reglas persistentes

- La solución se divide en `frontend` (Next.js) y `backend` (ASP.NET Core).
- El backend respeta Clean Architecture: Domain no depende de otros proyectos; Application depende de Domain; Infrastructure depende de Application; Api depende de Application e Infrastructure.
- El gestor oficial del frontend es pnpm. No usar npm ni Yarn para dependencias del proyecto.
- Mantener el alcance del sprint solicitado; no incorporar infraestructura, lógica de negocio o servicios no autorizados.
- Preferir capacidades nativas de la plataforma antes de añadir dependencias.
- La configuración depende del entorno: usar variables de entorno y mantener secretos fuera del repositorio.
- CORS debe restringirse por entorno a orígenes explícitos; no usar `AllowAnyOrigin()` como configuración permanente.
- Usar `fetch` nativo mientras sea suficiente; no añadir Axios sin una necesidad concreta.
- La persistencia usa EF Core y PostgreSQL mediante `MuebleriaDbContext` en Infrastructure; el contexto es la unidad de trabajo y no se deben añadir repositorios genéricos ni otra unidad de trabajo.
- La cadena `ConnectionStrings:MuebleriaDb` se mantiene en User Secrets para desarrollo y nunca en archivos versionados.
- No ejecutar migraciones, `EnsureCreated()` ni `EnsureDeleted()` automáticamente; las migraciones se crean y aplican explícitamente tras inspección.
- Neon se utiliza exclusivamente como PostgreSQL administrado; no habilitar Neon Auth, Data API, Storage, Functions ni SDKs específicos del proveedor mientras una conexión Npgsql estándar sea suficiente.
- Las migraciones administradas se aplican explícitamente mediante la conexión directa cifrada. El pooler puede reservarse para la API, pero nunca para asumir compatibilidad con DDL o migraciones.
- Secretos cloud solo mediante User Secrets para validación local o mecanismos seguros del proveedor de despliegue; nunca en Git, logs, imágenes o comandos documentados con valores reales.
- ASP.NET Core Identity permanece en Infrastructure; usar `ApplicationUser` y no crear una entidad `Administrator` separada.
- El rol `Admin` y, cuando estén configurados ambos secretos `InitialAdmin:Email` y `InitialAdmin:Password`, el administrador inicial se inicializan idempotentemente. No versionar ni imprimir credenciales.
- La autenticación usa JWT de 15 minutos y refresh tokens opacos de 7 días. Persistir únicamente hashes de refresh token, rotarlos al renovar y revocarlos al cerrar sesión.
- Los tokens solo viajan en cookies HttpOnly con `SameSite=Strict`; `Secure` es obligatorio fuera de Development. No exponerlos en respuestas JSON ni usar `localStorage`.
- Mantener CORS con orígenes explícitos y `AllowCredentials()` únicamente para los clientes autorizados. Toda ampliación de orígenes requiere revisión de CSRF.
- El frontend nunca lee ni decodifica JWT para autorizar; la API es la fuente de verdad para sesión y roles mediante `/api/v1/auth/me`.
- Todas las peticiones autenticadas del frontend usan `credentials: "include"`; no almacenar tokens en estado persistente ni en Web Storage.
- Ante un `401`, el cliente intenta una única renovación compartida y reintenta la petición una sola vez; nunca crear bucles de refresh.

## Docker

- Contenerizar únicamente el backend con un Dockerfile multi-stage basado en imágenes oficiales .NET 8 con versiones explícitas; no contenerizar el frontend ni añadir Docker Compose, Kubernetes o proxy inverso sin un paso que lo requiera.
- El runtime del backend debe ejecutarse como usuario no root, recibir secretos solo mediante variables de entorno y aceptar `PORT`; no incluir User Secrets, certificados ni archivos `.env` locales en el contexto o la imagen.
- No ejecutar migraciones, `Database.Migrate()`, `EnsureCreated()` ni `EnsureDeleted()` desde Dockerfile, ENTRYPOINT o startup. Las migraciones continúan siendo explícitas.

## UX del panel admin

- No descartar silenciosamente datos introducidos por el usuario; acciones con riesgo de pérdida requieren confirmación explícita.
- Los mensajes de feedback deben ser contextuales y recuperables; evitar mensajes genéricos cuando existe información suficiente para explicar la situación.

## Configuración de Codex

- Usar Low/Medium para scaffolding y configuración simple; Medium para CRUD, integraciones estándar y UI; High/Xhigh para seguridad, autenticación, migraciones, arquitectura o depuración compleja.
- Usar High por defecto para Docker, CI/CD, despliegue e infraestructura operativa; reservar Xhigh para complejidad o riesgo real que lo justifique.
- Usar el modelo flagship recomendado disponible en Codex para trabajo interactivo normal y un modelo ligero solo para tareas simples o paralelizables.
- No repetir contexto disponible en `AGENTS.md`, `PROGRESS.md` u otros archivos del repositorio; limitar cada prompt al criterio de finalización del paso actual.
- Activar confirmación previa únicamente ante riesgo alto, categoría nueva o ambigua, fallo previo o cambios potencialmente destructivos.

## Guía Antigravity/Codex

- Para pantallas relevantes o flujos visuales sustanciales, preferir Antigravity en prototipado presentacional, composición, layout, responsive, accesibilidad visual y componentes UI; preferir Codex en estado, lógica, integración API/BFF, auth, CSRF, validaciones, contratos, pruebas y arquitectura.
- Si se divide el trabajo, tratar la UI aprobada por Antigravity como base visual: Codex debe preservarla y limitar cualquier cambio estructural a un desajuste técnico o contractual comprobado, con el ajuste mínimo y su justificación documentada.
- Aplicar esta separación de forma selectiva cuando el prototipado visual aporte valor. Para ajustes pequeños, bugs, copy, correcciones directas o cambios funcionales simples, Codex puede trabajar directamente.

## Git

- Mantener `backend` y `frontend` en un único repositorio cuya rama principal sea `main`.
- Usar Conventional Commits y no realizar force-push sobre `main`.
- Nunca versionar secretos, credenciales ni archivos `.env` reales; solo se permiten ejemplos con valores ficticios seguros.
- Para trabajo futuro, integrar cambios mediante pull requests según la estrategia del proyecto.

## CI

- Exigir CI verde antes de fusionar cambios y mantener sus permisos con el mínimo privilegio necesario.
- El CI nunca depende de User Secrets ni de configuración local, y sus pruebas no usan recursos o credenciales productivas.
- El CI y las pruebas automatizadas nunca se conectan a la PostgreSQL administrada de Neon; usan una base efímera y aislada.
- Instalar dependencias frontend con pnpm y lockfile congelado en CI.
- Validar el Dockerfile construyendo la imagen sin publicarla en ningún registry.
- Cuando se implemente CD, suministrar secretos productivos exclusivamente mediante los mecanismos seguros de GitHub; nunca versionarlos en workflows o archivos del repositorio.

## Imágenes de producto

- Las imágenes se suben directamente del navegador a Cloudinary con firma temporal del backend; ni el BFF Next ni la API proxifican binarios; la API nunca expone Cloudinary API secret.
