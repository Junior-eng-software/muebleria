# App Web Mueblería — Arquitectura, Patrones, Backlog y Roadmap (v3)

> Este documento es la fuente de verdad del proyecto. Extiende a `v2` (contexto y requisitos, secciones 1-6, incluidas aquí sin cambios de fondo) con la definición arquitectónica completa (secciones 7+). No contiene código, endpoints, SQL ni clases — solo especificación para que un agente de implementación (OpenCode + Gemini) desarrolle el sistema sin tener que replantear decisiones.

---

## 0. Inconsistencias y vacíos detectados antes de definir arquitectura

Antes de diseñar, se revisó el documento v2 completo en busca de contradicciones entre objetivos de negocio, requisitos y las nuevas exigencias de escalabilidad. Se encontraron tres tensiones — ninguna es un error, pero las tres exigen una decisión explícita de diseño:

1. **"Un único administrador" vs. "agregar nuevos administradores" a futuro.** El alcance v2 fija un solo admin (el desarrollador); la escalabilidad pedida ahora exige poder sumar más. Resolución: el sistema de autenticación se construye con roles desde el día uno (costo casi nulo hoy), aunque el negocio siga operando con un único admin en el MVP.
2. **"Chatbot sin LLM" vs. "agregar IA en el futuro".** Resolución: el chatbot se diseña detrás de una interfaz (`IChatbotStrategy`), de modo que la implementación de reglas actual se pueda reemplazar por una basada en IA sin tocar el resto del sistema.
3. **"No es e-commerce, sin pagos" vs. "agregar pagos sin rehacer el sistema".** Resolución: no se modela ninguna entidad de pago ahora. La separación de capas (Clean Architecture) garantiza que un futuro caso de uso de pago del anticipo se agregue como un nuevo módulo de Aplicación + Infraestructura, sin tocar Dominio ni el catálogo.

Vacíos que v2 no cubría y que se completan en este documento: **riesgos** del proyecto y **rutas de ampliación futura** (secciones 12 y 13).

---

## 1-6. Contexto, objetivo, alcance y requisitos (heredado de v2)

*(Sin cambios de fondo respecto a v2 — se referencia aquí de forma resumida; el detalle completo vive en `app-web-mueblería-contexto-requisitos-v2.md`.)*

- **Negocio:** taller familiar de fabricación artesanal de muebles a medida, bajo pedido, con comunicación cliente–maestro carpintero como eje del proceso de venta.
- **Objetivo:** sitio de exhibición/promoción que apoye —no reemplace— esa comunicación, priorizando SEO local sobre automatización conversacional.
- **Dentro de alcance:** catálogo con filtros dinámicos, galería, información del taller, proceso de personalización, mapa, generación de mensaje de WhatsApp, chatbot de reglas, panel admin (CRUD, un solo administrador hoy).
- **Fuera de alcance:** carrito, pagos, checkout, WhatsApp Business API de pago, chatbot con LLM.
- **No funcionales:** responsive mobile-first, SEO local, hosting/dominio a cargo del cliente, mantenimiento a cargo del desarrollador.
- **Métricas:** clic en WhatsApp como conversión north-star (GA4), visibilidad vía Google Search Console y Perfil de Negocio de Google.

---

## 7. Stack tecnológico

Para no repetir "impacto en mantenibilidad/escalabilidad/productividad" en cada fila de forma idéntica, esa discusión se hace una sola vez por capa (frontend, backend, datos) después de la tabla — es más útil que 24 párrafos casi iguales.

| Categoría | Elegida | Alternativas evaluadas | Por qué |
|---|---|---|---|
| Frontend | Next.js 14+ (App Router, TypeScript) | Vite + React SPA, Astro | SEO es la prioridad #1 declarada. Una SPA pura (CSR) indexa peor y más lento en Google. Next.js da SSG/ISR para el catálogo público y renderizado cliente para el panel admin, en un solo proyecto — menos piezas que mantener para un desarrollador solo. Astro se descartó por tener menor ecosistema para paneles de administración complejos. |
| Backend | ASP.NET Core 8 Web API | NestJS | Ya es tu stack principal (SIGMT, U-Ride): reduce la curva de aprendizaje y te permite revisar con criterio lo que el agente implemente. NestJS se descartó para no duplicar la decisión ya usada en MarketPlace y mantener consistencia con tu formación académica. |
| Base de datos | PostgreSQL | SQL Server, MySQL/MariaDB | JSONB nativo resuelve el requisito de atributos de filtro dinámicos por categoría sin necesitar un modelo EAV completo. Gratuito en cualquier proveedor administrado; SQL Server implica mayor costo de hosting para un cliente real de presupuesto ajustado. |
| ORM | Entity Framework Core (proveedor Npgsql) | Dapper | EF Core da migraciones versionadas y mapeo de JSONB maduro. Dapper se descartó por requerir SQL manual en cada consulta — más lento de mantener en solitario. |
| Framework UI | Tailwind CSS + shadcn/ui | Bootstrap, MUI | Componentes accesibles y personalizables sin imponer una identidad visual genérica — importante para un sitio de marca artesanal. |
| CSS | Tailwind CSS | CSS Modules | Integración nativa con Next.js, mayor velocidad de desarrollo en solitario. |
| Autenticación | ASP.NET Core Identity + JWT (access + refresh) | Auth0 / Clerk (SaaS) | Un admin único hoy no justifica pagar un SaaS de auth. Identity con roles deja lista la extensión a "más administradores" a costo cero. |
| Validación | FluentValidation (backend) + Zod (frontend) | Data Annotations | Separa reglas de negocio de las entidades; Zod reutiliza el mismo esquema en los formularios del panel admin. |
| Documentación API | OpenAPI nativo de .NET 8 + Swagger UI | Documentación manual | Se genera desde el código, no requiere mantenimiento aparte. |
| Testing | xUnit + Moq (backend) · Vitest + Testing Library (frontend) | NUnit, Jest | Estándar de facto en cada plataforma. |
| Logs | Serilog (consola + archivo estructurado JSON) | ELK, Datadog | Observabilidad de pago no se justifica para el tráfico esperado; Serilog exporta a JSON si luego se necesita escalar el sink. |
| Configuración | Options pattern (.NET) + variables de entorno / `.env` (Next.js) | Config hardcodeada | Estándar de ambas plataformas, sin dependencias externas. |
| Subida de imágenes | Cloudinary (plan gratuito) | AWS S3 + pipeline propio | Optimiza formato/tamaño automáticamente (WebP/AVIF) y ofrece recorte/remoción de fondo — resuelve directamente el requisito de "fotos tipo exhibición sin fondo" sin que tengas que construir ese pipeline. |
| SEO | Metadata API de Next.js + JSON-LD (`schema.org` LocalBusiness/Product) + sitemap automático | Meta tags manuales | JSON-LD habilita resultados enriquecidos en Google y complementa el Perfil de Negocio de Google (sección 6.3 de v2). |
| Analytics | GA4 + Google Tag Manager | Plausible, Matomo | Gratuito, y es lo ya definido en las métricas de v2 — no se justifica pagar por una alternativa para este tamaño de negocio. |
| CI/CD | GitHub Actions | GitLab CI | Gratuito para el repositorio y se integra nativamente con Vercel/Render. |
| Hosting frontend | Vercel (plan gratuito) | Netlify | Es el hosting de referencia de Next.js, con ISR soportado sin configuración adicional. |
| Hosting backend | Render (contenedor Docker) | Azure App Service, Railway | Plan gratuito/económico con soporte Docker nativo, sin atarte a la curva de aprendizaje de Azure solo para este proyecto. |
| Dominio | A cargo del cliente (registrador externo) | — | Ya definido en v2. |
| Contenedores | Docker solo para el backend | Docker para todo | El frontend en Vercel no lo necesita; contenerizar todo sería complejidad sin beneficio. |
| Variables de entorno | `.env` local + secretos del panel del proveedor en producción | — | Estándar, sin costo. |
| Control de versiones | Git + GitHub | GitLab | Ya es tu herramienta habitual. |
| Calidad de código | EditorConfig + analizadores de .NET + TypeScript strict mode | — | Detecta errores antes de que el agente de implementación introduzca inconsistencias. |
| Linting | ESLint (frontend) + analizadores Roslyn (backend) | — | — |
| Formatting | Prettier (frontend) + `dotnet format` (backend) | — | — |
| Git Hooks | Husky + lint-staged (frontend) · hook `dotnet format` pre-commit (backend) | — | Barrera de seguridad automática, relevante porque buena parte del código lo escribirá un agente automatizado. |

**Impacto por capa:**
- **Frontend (Next.js/TS):** mantenibilidad alta por tipado estático y convenciones de Next.js; escalabilidad de tráfico resuelta por CDN/edge cache de Vercel sin trabajo adicional; productividad alta por hot reload y componentes reutilizables — el costo es una curva de aprendizaje mayor que una SPA simple, aceptable dado el peso que tiene el SEO en este proyecto.
- **Backend (.NET 8 Clean Architecture):** mantenibilidad alta porque ya es tu stack de dominio; escalabilidad horizontal viable al ser stateless (JWT, sin sesión en memoria); productividad alta por tu familiaridad previa, aunque el setup inicial de capas es más lento que un backend monolítico simple.
- **Datos (PostgreSQL + JSONB):** mantenibilidad media-alta — el esquema híbrido (relacional + JSONB) exige disciplina de validación en la capa de Aplicación, ya que Postgres no valida la forma del JSON por sí solo; escalabilidad buena con índices GIN; productividad alta porque evita el sobre-diseño de un EAV puro.

---

## 8. Arquitectura

**8.1 Arquitectura general.** Cliente-servidor desacoplado: Next.js como capa de presentación (SSG/ISR para páginas públicas, CSR para el panel admin) que consume una API REST versionada expuesta por ASP.NET Core. Postgres como única base de datos transaccional. Cloudinary como almacenamiento de medios. GA4/GTM y el Perfil de Negocio de Google como sistemas externos de medición, sin integración de código (ver sección 6 de v2).

**8.2 Frontend.** Next.js App Router con dos grupos de rutas: `(public)` — home, catálogo, ficha de producto, galería, sobre el taller, contacto — generadas estáticamente con revalidación incremental (ISR) disparada por webhook cuando el admin guarda un cambio, para que el catálogo se actualice sin esperar el intervalo de revalidación por defecto; y `(admin)` — protegida por middleware que verifica la cookie de sesión, renderizada del lado del cliente porque no necesita indexarse.

**8.3 Backend.** Clean Architecture en cuatro capas: `Domain` (entidades, value objects, reglas de negocio puras, sin dependencias externas), `Application` (casos de uso organizados como Comandos/Consultas por convención de nombre, interfaces de los puertos que necesita — repositorios, storage, etc.), `Infrastructure` (implementación de EF Core, Cloudinary, envío de eventos si aplica), `Api` (controladores delgados, mapeo DTO, autenticación).

**8.4 Base de datos.** Modelo relacional con un campo `Attributes` (JSONB) en `Product`, validado en la capa de Aplicación contra el esquema de `AttributeDefinition` de su categoría — así se resuelve "coherencia lógica de filtros" sin explotar en decenas de tablas EAV. Índice GIN sobre `Attributes` para que el filtrado dinámico sea eficiente.

**8.5 Dominio (DDD-lite).** Agregados: `Product` (raíz, con `ProductPhoto` como entidad hija), `Category` (raíz, con `AttributeDefinition` como value object), `GalleryItem` (raíz independiente, puede referenciar opcionalmente un `Product`), `ChatbotNode` (raíz, árbol auto-referenciado). No se modela ningún agregado de "pedido" o "pago" — están fuera de alcance y no se inventan entidades que v2 no pidió.

**8.6 Infraestructura.** Vercel (frontend) + Render con contenedor Docker (backend) + Postgres administrado (Supabase o Neon, dado que ya tienes experiencia con Supabase por CotizadorTaller, aunque aquí se usa solo como Postgres plano, sin su Auth/Storage) + Cloudinary (imágenes).

**8.7 Despliegue.** GitHub Actions: en cada push a `main` corre lint + tests; si pasan, Vercel despliega el frontend automáticamente vía su integración nativa con GitHub, y un job separado construye la imagen Docker del backend, la publica y dispara el deploy en Render, seguido de la aplicación de migraciones de EF Core como paso explícito (nunca automático en el arranque de la app, para evitar migraciones accidentales en producción).

**8.8 Autenticación.** JWT de acceso (15 min) + refresh token (7 días), emitidos por el backend y almacenados en cookies `httpOnly`, `Secure`, `SameSite=Strict` que gestiona un route handler de Next.js actuando como intermediario — el token nunca toca `localStorage` ni JavaScript del cliente, mitigando robo por XSS.

**8.9 Almacenamiento de imágenes.** El panel admin sube directamente a Cloudinary (subida firmada desde el backend, que genera una firma temporal); el backend solo persiste la URL/`public_id` resultante — mantiene la API sin manejar archivos binarios.

**8.10 Logs.** Serilog con salida estructurada a consola, capturada por el log stream nativo de Render; sin herramienta de pago mientras el tráfico no lo justifique.

**8.11 Chatbot de reglas.** Árbol de decisión persistido en `ChatbotNode` (pregunta, opciones, nodo siguiente), editable desde el panel admin, servido como JSON al frontend y renderizado como un widget tipo acordeón/chat sin llamadas a un LLM. Implementado detrás de `IChatbotStrategy` para permitir sustituirlo en el futuro (ver sección 0, punto 2).

**8.12 Filtros dinámicos.** Cada `Category` define su propio conjunto de `AttributeDefinition` (nombre, tipo de dato, si es filtrable). El frontend pide el esquema de la categoría activa y renderiza solo esos filtros — nunca un formulario fijo. El backend valida cualquier búsqueda contra ese esquema antes de ejecutar la consulta JSONB.

**8.13 SEO.** SSG/ISR + metadatos por página + JSON-LD `LocalBusiness` (en home) y `Product` (en cada ficha) + `sitemap.xml`/`robots.txt` generados automáticamente por Next.js a partir del catálogo activo.

**8.14 Analytics.** GA4 vía Google Tag Manager; evento personalizado `whatsapp_click` marcado como conversión (ver v2, sección 6.1); eventos adicionales de vista de producto/categoría para alimentar la sección 6.4 de v2.

**8.15 Panel administrativo.** Rutas `(admin)` de Next.js, formularios con React Hook Form + Zod espejando las reglas de FluentValidation del backend, listados con filtro previo antes de cargar el total de registros (requisito explícito de v2, sección 4.4).

**8.16 Integración WhatsApp.** Enteramente en el frontend: una función utilitaria construye la URL `wa.me/<numero>?text=<mensaje>` a partir de los datos del producto ya cargados en la página — sin llamada al backend, tal como se acotó en v2.

---

## 9. Patrones de diseño

| Patrón | Uso | Por qué |
|---|---|---|
| Clean Architecture | Organización general del backend | Aísla reglas de negocio de frameworks/infraestructura — necesario porque un agente automatizado generará gran parte del código y los límites entre capas evitan que "se filtre" EF Core o Cloudinary hacia el Dominio. |
| Repository | Solo sobre `Product` y `Category` (los agregados con lógica de consulta compleja: JSONB, filtros dinámicos) | Encapsula la consulta JSONB fuera de los casos de uso. No se aplica genéricamente a todo (sería una abstracción redundante sobre `DbContext`, que ya actúa como Unit of Work). |
| Service Layer / Casos de uso | Un caso de uso por operación de negocio (`CrearProducto`, `FiltrarProductos`, etc.) | Reemplaza un enfoque CQRS completo con bus de mensajes: da la misma claridad de intención sin la infraestructura adicional (MediatR, eventos) que este proyecto no necesita. |
| Dependency Injection | Nativo de ASP.NET Core | Estándar, sin justificarlo caso por caso. |
| Factory | Construcción del validador de atributos correcto según el tipo de dato de cada `AttributeDefinition` (texto, número, enumerado) | Evita un `switch` repetido en cada punto donde se valida un atributo. |
| Strategy | `IChatbotStrategy` (reglas hoy, IA a futuro) | Resuelve directamente la tensión de la sección 0, punto 2. |
| Specification | Construcción de las consultas de filtrado combinable de `Product` | Los filtros dinámicos por categoría se combinan (varios atributos a la vez); Specification permite componerlos de forma testable sin condicionales anidados. |
| Builder | Solo dentro del Specification de filtros, para ensamblar la consulta JSONB paso a paso | No se usa para nada más — no hay otro objeto lo bastante complejo de construir en este proyecto para justificarlo. |
| DTO + Mapper | DTOs por caso de uso, mapeo con Mapster (no AutoMapper) | Mapster es explícito y más rápido; AutoMapper se descartó porque su "magia" por convención dificulta rastrear bugs de mapeo cuando el código lo revisa alguien más (tú, revisando lo que generó el agente). |
| Unit of Work | El propio `DbContext` de EF Core | No se construye un wrapper adicional: sería una abstracción sobre otra abstracción sin beneficio real. |
| CQRS | **No se aplica** | El tráfico y la complejidad de este proyecto no justifican modelos de lectura/escritura separados; el Service Layer ya da suficiente claridad. Documentado explícitamente para no dejarlo como una omisión silenciosa. |

---

## 10. Estructura del repositorio

```
/apps
  /web                      # Next.js (público + admin)
    /app/(public)           # SSG/ISR — catálogo, galería, home, contacto
    /app/(admin)            # CSR protegido — panel CRUD
    /components
    /lib                    # cliente HTTP, utilidades (ej. generador de enlace WhatsApp)

/src
  /Muebleria.Domain          # Entidades, value objects, reglas puras, sin dependencias
  /Muebleria.Application     # Casos de uso, DTOs, interfaces de puertos (IProductRepository, IImageStorage, IChatbotStrategy)
  /Muebleria.Infrastructure  # EF Core, Cloudinary, Serilog, implementaciones concretas
  /Muebleria.Api             # Controladores, autenticación, configuración, composición de DI

/tests
  /Muebleria.Domain.Tests
  /Muebleria.Application.Tests
  /Muebleria.Api.Tests

/.github/workflows           # CI/CD
```

Regla de dependencia: `Domain` no depende de nada; `Application` depende solo de `Domain`; `Infrastructure` y `Api` dependen de `Application` (nunca al revés). Esto es lo que hace posible cambiar Postgres, Cloudinary o el chatbot sin tocar la lógica de negocio.

---

## 11. Modelo de datos (sin SQL)

**Entidades y relaciones**

- `Category` (1) → (N) `AttributeDefinition`: cada categoría define qué atributos son filtrables y de qué tipo.
- `Category` (1) → (N) `Product`.
- `Product` (1) → (N) `ProductPhoto`, cada foto con una etiqueta opcional de "parte" (ej. "espaldar", "piecero").
- `Product` (0..1) → (N) `GalleryItem`: un ítem de galería puede o no estar vinculado a un producto del catálogo.
- `ChatbotNode` → auto-referenciado (`ParentNodeId`), formando el árbol de decisión.
- Usuarios administradores gestionados por las tablas propias de ASP.NET Core Identity, extendidas con un campo de rol.

**Convenciones:** entidades y propiedades en PascalCase en el código; columnas en `snake_case` en Postgres (convención estándar de EF Core + Npgsql); slugs en kebab-case para URLs amigables (`/catalogo/cama-modular-nogal`).

**Borrado lógico:** `IsDeleted` + `DeletedAt` en `Category`, `Product`, `ProductPhoto`, `GalleryItem`, `ChatbotNode`, aplicado mediante un filtro global de consulta de EF Core que excluye automáticamente los registros eliminados, con una forma explícita de ignorarlo solo en una futura vista de "papelera" del panel admin.

**Índices:** GIN sobre `Product.Attributes` (JSONB) para filtrado; índice único sobre `Product.Slug` y `Category.Slug`; índice sobre `Product.CategoryId` (clave foránea, consulta frecuente).

**Restricciones:** un `AttributeDefinition` no puede eliminarse físicamente si existen productos activos que lo usan (regla de negocio en la capa de Aplicación, no en la base de datos, para mantener la lógica de dominio fuera de triggers de SQL).

---

## 12. Seguridad

- **Autenticación:** JWT de acceso + refresh, emitidos por ASP.NET Core Identity.
- **Autorización:** basada en roles (`Admin` desde el día uno, preparado para roles adicionales futuros); endpoints públicos son de solo lectura y anónimos.
- **Hashing:** algoritmo por defecto de ASP.NET Core Identity (PBKDF2), sin implementación propia.
- **Cookies/CSRF:** JWT en cookies `httpOnly` + `SameSite=Strict`; token anti-CSRF de doble envío en las operaciones de escritura del panel admin.
- **CORS:** restringido únicamente al dominio del frontend en producción.
- **Rate limiting:** middleware nativo de .NET 8, más estricto sobre el endpoint de login para mitigar fuerza bruta.
- **Validación y sanitización:** FluentValidation en el backend, Zod en el frontend; sin campos de texto enriquecido (HTML) en el MVP, por lo que no se requiere sanitizador tipo DOMPurify por ahora.
- **XSS:** mitigado por el escapado automático de React/Next.js.
- **Inyección SQL:** mitigada por el uso exclusivo de consultas parametrizadas de EF Core — sin SQL concatenado en ningún punto.
- **Subida de archivos:** validación de tipo MIME y tamaño antes de solicitar la URL firmada de Cloudinary, tanto en cliente como en servidor.

---

## 13. Rendimiento

- **Caching:** ISR de Next.js para páginas públicas + cache en memoria de corta duración en el backend para el esquema de categorías/atributos (cambia con poca frecuencia).
- **Lazy loading / code splitting:** automático en Next.js; componentes pesados del panel admin cargados solo bajo demanda.
- **Compresión:** gzip/brotli gestionado por la plataforma de hosting.
- **Optimización de imágenes:** `next/image` + transformaciones automáticas de Cloudinary (WebP/AVIF, tamaños responsivos).
- **Consultas e índices:** ver sección 11.
- **Paginación:** paginación por cursor en el listado público de productos, con tamaño de página máximo fijo.
- **Core Web Vitals:** favorecidos por SSG/ISR (poco JavaScript en páginas públicas) e imágenes optimizadas — relevante porque impacta directamente el SEO, la prioridad declarada del proyecto.

---

## 14. Escalabilidad

- **Nuevos módulos:** cada caso de uso vive en su propia carpeta dentro de `Application`; agregar un módulo no obliga a tocar Dominio ni Infraestructura existentes.
- **Nuevos administradores:** ya soportado por Identity + roles desde el MVP.
- **Nuevos clientes/negocios (multi-tenant):** no se implementa ahora, pero el esquema no lo bloquea — se podría introducir un `TenantId` en `Category`/`Product` más adelante sin romper las consultas actuales de un solo tenant.
- **Nuevas APIs:** rutas versionadas (`/api/v1/...`) desde el inicio, dejando espacio para `v2` sin romper clientes existentes.
- **IA futura:** vía `IChatbotStrategy` (sección 0 y 9).
- **Pagos futuros:** vía un nuevo caso de uso de Aplicación + un adaptador de Infraestructura (ej. Stripe/PayPal), sin tocar el Dominio del catálogo.

---

## 15. Calidad

- **Naming:** identificadores de código en inglés; copy de interfaz y contenido de negocio en español.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `chore:`, `docs:`).
- **Branches:** GitHub Flow — `main` + ramas `feature/US-XX-descripcion` por historia de usuario.
- **Versionado:** SemVer informal hasta la primera versión productiva (`v0.x`), luego `v1.0.0` en el lanzamiento.
- **Pull Requests:** obligatorios incluso en solitario — es el punto donde revisas lo que el agente de implementación generó contra este documento antes de fusionar a `main`.
- **Definition of Done:** código fusionado a `main`, pruebas escritas y en verde, lint/formato limpios, desplegado en entorno de pruebas, criterios de aceptación de la historia cumplidos.
- **Testing/cobertura:** objetivo de referencia, no una regla rígida — cobertura alta en `Domain` y `Application` (lógica de negocio), sin exigencia estricta sobre la capa de presentación.

---

## 16. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Un solo administrador (tú) gestiona todo el contenido; si no hay disponibilidad, el catálogo queda desactualizado | Medio | Auth con roles ya lista para sumar un segundo admin sin cambios de arquitectura si el negocio lo necesita |
| Límites de los planes gratuitos de hosting (cold starts en Render, límites de Vercel) bajo picos de tráfico | Bajo-Medio | Monitorear uso; el paso a un plan pago es solo un cambio de configuración, no de arquitectura |
| El posicionamiento SEO local toma meses en madurar — no es instantáneo aunque la arquitectura esté optimizada para ello | Medio | Establecer expectativas con el cliente desde el inicio; complementar con el Perfil de Negocio de Google, que da visibilidad más rápida (v2, sección 6.3) |
| El árbol de decisión del chatbot puede volverse difícil de mantener si crece sin una vista clara en el panel admin | Bajo | Priorizar en el backlog una vista de árbol (no solo lista plana) para editar `ChatbotNode` |
| El esquema híbrido JSONB exige disciplina de validación en la capa de Aplicación; un bug ahí puede permitir datos de producto inconsistentes | Medio | Cobertura de pruebas alta específicamente sobre el validador de atributos por categoría |

---

## 17. Rutas de ampliación futura

Ya cubiertas como parte del diseño (no requieren rediseño cuando se activen): más administradores, soporte multi-negocio, chatbot con IA, pagos en línea. Adicionalmente, quedan abiertas sin comprometer nada hoy: internacionalización (si el negocio decide vender fuera de la zona local), y una futura app admin nativa (la separación de capas hace que el backend ya esté listo para un cliente distinto al panel web).

---

## 18. Product Backlog (MoSCoW)

| ID | Historia | Prioridad | Criterios de aceptación (resumen) | Dependencias | Estimación |
|---|---|---|---|---|---|
| US-01 | Como visitante, quiero ver el catálogo de productos filtrado por categoría | Must | Lista pagina productos activos por categoría; filtros disponibles cambian según la categoría seleccionada | Modelo de `Category`/`Product` | 5 |
| US-02 | Como visitante, quiero ver la ficha de un producto con sus fotos por partes | Must | Ficha muestra galería de fotos etiquetadas, descripción, botón de WhatsApp | US-01 | 3 |
| US-03 | Como visitante, quiero generar un mensaje de WhatsApp prellenado desde una ficha de producto | Must | Clic abre WhatsApp con mensaje que incluye nombre/atributos del producto | US-02 | 2 |
| US-04 | Como visitante, quiero ver la galería de trabajos realizados | Must | Lista de ítems de galería con foto real y descripción breve | — | 3 |
| US-05 | Como visitante, quiero ver información del taller, el maestro carpintero y el proceso de personalización | Must | Página estática con contenido editable desde el panel admin | — | 2 |
| US-06 | Como visitante, quiero ver la ubicación del taller en un mapa | Should | Mapa embebido con la dirección | — | 1 |
| US-07 | Como visitante, quiero resolver preguntas frecuentes con el chatbot de reglas | Should | Widget de árbol de decisión funcional en el sitio público | `ChatbotNode` definido | 5 |
| US-08 | Como administrador, quiero iniciar sesión de forma segura | Must | Login con JWT, roles, cookies httpOnly | Identity configurado | 3 |
| US-09 | Como administrador, quiero crear/editar/eliminar (lógicamente) categorías y sus atributos filtrables | Must | CRUD completo con soft delete | US-08 | 5 |
| US-10 | Como administrador, quiero crear/editar/eliminar (lógicamente) productos con fotos por partes | Must | CRUD completo, validación de atributos según categoría, subida a Cloudinary | US-09 | 8 |
| US-11 | Como administrador, quiero un listado con filtro previo antes de ver todos los registros | Must | Listado no carga todo por defecto; requiere aplicar un filtro inicial | US-10 | 3 |
| US-12 | Como administrador, quiero gestionar la galería de trabajos realizados | Should | CRUD de `GalleryItem`, opcionalmente vinculado a un producto | US-10 | 3 |
| US-13 | Como administrador, quiero editar el árbol de preguntas del chatbot | Should | CRUD de `ChatbotNode` con vista jerárquica | US-08 | 5 |
| US-14 | Como negocio, quiero que el sitio aparezca bien posicionado en búsquedas locales | Must | Sitemap, JSON-LD, metadatos por página, Core Web Vitals en verde | US-01, US-02 | 5 |
| US-15 | Como negocio, quiero medir cuántas visitas terminan en un contacto por WhatsApp | Must | Evento `whatsapp_click` configurado como conversión en GA4 | US-03 | 2 |
| US-16 | Como negocio, quiero que el catálogo se actualice en el sitio público apenas se guarda un cambio en el admin | Should | Webhook de revalidación ISR disparado al guardar | US-10 | 3 |

## 19. Sprint Backlog inicial (Sprint 0 + Sprint 1)

**Sprint 0 — Fundación (sin historias de negocio, es habilitante):** repositorio y estructura de carpetas (sección 10), CI/CD básico, proyecto Next.js y proyecto .NET conectados, base de datos provisionada, autenticación básica (US-08), despliegue "hola mundo" en Vercel + Render funcionando de punta a punta.

**Sprint 1:** US-09 (categorías y atributos), inicio de US-10 (productos, sin fotos aún).

---

## 20. Roadmap

Manteniendo tu cadencia habitual de sprints de dos semanas (la misma que usaste en CotizadorTaller):

| Sprint | Enfoque |
|---|---|
| Sprint 0 | Fundación técnica: repos, CI/CD, auth, despliegue esqueleto |
| Sprint 1 | Categorías, atributos dinámicos, inicio de productos (US-09, US-10) |
| Sprint 2 | Productos completo con fotos/Cloudinary, listado admin con filtro previo (US-10, US-11) |
| Sprint 3 | Catálogo público con filtros dinámicos, ficha de producto, botón WhatsApp (US-01, US-02, US-03) |
| Sprint 4 | Galería, información del taller, mapa, proceso de personalización (US-04, US-05, US-06) |
| Sprint 5 | Chatbot de reglas completo (público + editor admin) (US-07, US-13) |
| Sprint 6 | SEO técnico, analytics, revalidación ISR por webhook, pulido de rendimiento, lanzamiento MVP (US-14, US-15, US-16) |

Al cierre del Sprint 6 el sistema queda en condición de primera versión productiva, con el chatbot y la galería como los módulos con más margen de iteración post-lanzamiento según el uso real.
