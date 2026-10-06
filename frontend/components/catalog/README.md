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
