# Integración US01 — 15C / 15D

`/catalogo` es un Server Component compatible con SSG/ISR: consulta Categories públicas,
elige la primera del orden backend y obtiene únicamente la primera página
(12 Products). Sin categorías no consulta Products. Los fallos iniciales son
recuperables desde el componente cliente y no se presentan como datos vacíos.

Las interacciones usan dos Route Handlers GET fijos `/api/catalog/categories`
y `/api/catalog/products`. Son necesarios porque `BACKEND_API_URL` es solo
server-side y CORS productivo no permite llamadas directas desde el navegador.
No se amplía CORS ni se reutiliza el proxy admin: `credentials: "omit"`, sin
Cookie/Authorization/CSRF, refresh ni propagación de Set-Cookie. El servidor
limita las peticiones backend a diez segundos y no devuelve diagnósticos.

Las dos lecturas iniciales directas al backend usan `next.revalidate = 300`
(cinco minutos), sin `no-store`. La ruta también declara `revalidate = 300`:
este fallback es necesario cuando falta configuración y el estado de error
se genera antes de realizar cualquier fetch, para no cachearlo indefinidamente.
Las interacciones cliente y el proxy conservan `no-store`, independientemente
del ISR inicial. La revalidación periódica no sustituye US16: el webhook de
invalidación on-demand sigue pendiente, sin endpoints ni secretos nuevos.

Text usa igualdad exacta sin opciones ni lowercase. Number usa un único input
de texto con `inputMode="decimal"` para conservar precisión y no convertir
comas; el backend valida el decimal invariante y un 400 conserva el estado de
error recuperable. Boolean mantiene Todos/Sí/No; omite/true/false respectivamente.
Text/Number esperan 350 ms; categoría, Boolean, quitar chip y limpiar son
inmediatos. AbortController + secuencia invalidan incluso respuestas que
ignoren abort, y se limpian timers/controladores al desmontar.

Se conservan layout, pills, grid, placeholders, cards, chips y estados 15B.
Cambios mínimos autorizados: nombres contractuales (`filters`, `name`), Text
sin select, aviso de punto decimal, pills y Boolean como botones con
`aria-pressed` (sin patrones tab/radio incompletos), CTA no navegable
“Detalle próximamente”, ausencia de categorías y Retry de Categories.

`Cargar más` solicita la página siguiente con el cursor opaco recibido,
misma categoría, filtros efectivos y `limit=12`, mediante URLSearchParams.
La primera página omite cursor; append y Retry no lo decodifican ni modifican.
El backend y sus DTOs permanecen intactos. No hay offset, páginas numéricas,
count, ordenamiento/deduplicación cliente, slicing ni prefetch automático.

El estado de append es independiente del loading base: los Products siguen
visibles y el botón muestra “Cargando…” deshabilitado. Una ref síncrona impide
doble clic/Retry simultáneos antes incluso del commit de React. Cada dataset
guarda slug, snapshot de filtros, generación y cursor actual. Append conserva
el orden backend; un error mantiene grid/cursor y muestra “No pudimos cargar
más productos.” con Retry localizado. Retry usa exactamente la misma consulta.

La invalidación existente (AbortController + secuencia) también cancela append
al cambiar categoría, escribir filtros, quitar chip, limpiar o reintentar la
consulta base. Se limpian loading/error/cursor de append y la primera página
reemplaza completamente el dataset. Respuestas/finally de generaciones antiguas
no pueden agregar items, cambiar cursor ni desbloquear otra solicitud vigente.
El setup del efecto adopta la generación vigente del dataset inicial durante
el replay de StrictMode; el cleanup sigue invalidando y abortando al desmontar.

El único ajuste visual 15D está en la zona de paginación: loading, error/Retry
y fin. Si la primera página ya acaba, conserva el texto final sin botón.
Después de un append final el botón queda deshabilitado junto a ese texto;
se conserva su nodo para no perder el foco. No se mueve foco al agregar cards.
URL sync, US02, US03 y el webhook US16 continúan fuera de alcance. El smoke
manual y el checkpoint Git corresponden a 15E, no a este paso sin navegador.
Fixtures existen exclusivamente en `tests/catalog-fixtures.ts`.

## Verificación 15C-Fix

La suite estándar reprodujo timeouts de 5 s en tres flujos de formularios:
CRUD de atributos de Category, hidratación/PUT de Product y primitives de
ProductForm. Los archivos pasaron aisladamente; no se demostró conflicto de
recursos globales entre workers. Estos tests combinaban búsquedas del DOM y
re-renders con un `setTimeout` real de userEvent por cada carácter, sensibles
a la carga paralela. Se conservaron los contratos y assertions usando inputs
completos (paste/change), búsquedas acotadas y espera del cierre visible de
cada diálogo. No se modificaron scripts, workers, timeouts ni tests del
debounce/anti-race. Dos ejecuciones finales consecutivas de `pnpm test`
pasaron 285/285, sin flags. No se declara éxito mediante maxWorkers=2.

## Verificación 15D

Se añadieron 42 casos (34 de paginación/concurrencia/foco/StrictMode,
5 del cliente y 3 del handler); se adaptó el antiguo botón pendiente y
se ampliaron los guardrails sin eliminar regresiones 15C/ISR.
`pnpm test` estándar pasó 327/327 en 29 archivos, sin alterar configuración.
Sin navegador, migraciones, backend, staging, commit, push ni PR.

## Integración de ficha US02 — 16C

`/catalogo/[slug]` es un Server Component que consulta únicamente
`GET /api/v1/catalog/products/{slug}` directamente mediante `BACKEND_API_URL`.
No pasa por el BFF admin ni consulta Categories para labels. El slug se codifica
como segmento, sin corregir mayúsculas o entradas inválidas. El transporte usa
GET, `credentials: "omit"`, timeout de diez segundos y `next.revalidate = 300`.
El contrato Zod es estricto y valida también las fotos, sin normalizar payloads.

La ruta declara `revalidate = 300`, `dynamicParams = true` y
`generateStaticParams()` devuelve `[]`: generación estática bajo demanda sin
enumerar productos ni consultar slugs al construir. No hay cookies/headers,
`no-store` inicial, metadata ni invalidación on-demand US16.

400/404 invocan `notFound()` y muestran la presentación aprobada mediante
`not-found.tsx`. Fallos upstream/red/payload lanzan un error genérico para la
error boundary, evitando cachear una página de fallback como éxito. El botón
Reintentar ejecuta `router.refresh()` y `reset()`; no invalida a la fuerza el
Data Cache de Next. Una respuesta HTTP 200 malformada que ya esté cacheada
puede seguir fallando hasta la revalidación periódica. No se añade un endpoint
de purga para resolverlo. `loading.tsx` usa el skeleton 16B sin delays ficticios.

Se preserva la galería nativa `<img>` de 16B, sin nuevo optimizador/configuración
Next. Zod acepta solamente URLs de entrega HTTPS de `res.cloudinary.com`, sin
credenciales o puertos alternativos; rechaza otros hosts, HTTP y datos inválidos.
Las fotos llegan en orden backend, sin sort/deduplicación ni transformaciones.
Se conservan aspect ratio, object-contain, miniaturas y alt derivado de nombre
y etiqueta. Una selección fuera de rango tras refresh vuelve a la primera foto.

`humanizeKey()` reside en el componente presentacional de atributos; muestra
todas las keys con sus valores primitivos y Boolean Sí/No, sin unidades nuevas.
Los labels completos siguen como deuda de presentación futura, no fallo de US02.
Categories solo expone atributos filtrables y no se usa para completar nombres.
Descripción multiline y CTA WhatsApp visible/deshabilitado permanecen intactos.

Las cards US01 ahora usan `next/link` a la ficha con el slug disponible y
“Ver producto”; conservan su placeholder y no consultan ni incluyen photos.
Fixtures residen solo en `tests/product-detail-fixtures.ts`; se retiraron el
lookup mock y los cinco SVG públicos exclusivos de 16B. Los guardrails vuelven
a cubrir todo el detalle real y sus archivos de ruta.

### Verificación 16C

`pnpm lint` y `pnpm exec tsc --noEmit --incremental false` pasaron.
La primera suite estándar tuvo 404/408 correctos: tres timeouts de 5 s en
flujos admin existentes y una aserción posterior que recibió 120.5 en vez de
120. Dos ejecuciones finales estándar pasaron 408/408 en 32 archivos
(20.49 s y 20.30 s), sin flags, workers/timeouts modificados ni skips.
Los archivos admin no se modificaron;
la variabilidad permanece como riesgo de tests, no se declara corregida.

`pnpm build` terminó con código 0: `/catalogo/[slug]` se clasificó `● (SSG)`;
el manifest registra esa ruta dinámica con `fallback: null` (generación bajo
demanda), mientras el módulo declara revalidación 300. No se generan slugs
durante el build. `/catalogo` sigue `○`, con `initialRevalidateSeconds: 300`.
Se registraron tres ECONNREFUSED del catálogo inicial porque el backend local
no estaba activo; su fallback existente permitió completar el build.

Los 100 archivos fuente backend se comprobaron mediante SHA-256 contra el
estado inicial 16C: ninguno cambió. Se mantiene la validación 16A de 207/207;
no se volvió a ejecutar backend ni se accedió a Neon. Sin navegador/E2E ni
staging/commit/push/PR. El smoke real de ficha/galería queda para el cierre US02.

## Cierre US02 — 16D

La auditoría final conserva el endpoint público read-only, los filtros de soft
delete de Product/ProductPhoto, la proyección sin PublicId y el orden backend.
No cambia el listado US01, auth, CORS, configuración, migraciones ni dependencias.

Validación nueva de 16D: backend Release 207/207 (19 Domain, 111 Application,
77 API), sin fallos ni skips, con PostgreSQL efímero aislado y sin Neon. Build
Release: 0 advertencias/errores; `dotnet format --verify-no-changes --no-restore`
correcto. Frontend: `pnpm test` estándar pasó a la primera, 408/408 en 32 archivos
(26.52 s), sin ajustes de workers/timeouts ni skips. Lint y TypeScript correctos.
Build terminó con código 0; registró tres ECONNREFUSED del catálogo inicial con
backend local apagado, recuperados por su fallback existente. Detalle `● (SSG)`,
generación bajo demanda e ISR 300 intactos; catálogo `○` con revalidación 300.
No se realizaron pruebas de navegador ni despliegues manuales en 16D.

### Smoke manual comunicado por el usuario

El usuario verificó categorías, filtros y cards en `/catalogo`, navegación desde
“Ver producto” al slug real, nombre/descripción/atributos reales, imagen y
`partLabel` reales en la ficha, breadcrumb funcional y CTA visual presente.
Observó el mismo comportamiento en más de una categoría y aceptó el diseño
visual simple como suficiente para esta etapa. Esta evidencia es proporcionada
por el usuario, no una nueva ejecución de navegador por Codex.

### Limitación esperada de las cards

Las cards mantienen placeholder porque el contrato de listado US01 no expone
photos; el detalle sí las expone. No es un bug de US02 y no se introduce un N+1
consultando detalle por card. Una futura mejora, fuera de este cierre, puede
añadir `coverPhotoUrl`/portada ligera al listado, derivada eficientemente de la
primera foto activa. WhatsApp real (US03), SEO/metadata/JSON-LD (US14), URL sync,
analytics, webhook de revalidación US16 y precio/stock permanecen fuera de alcance.
