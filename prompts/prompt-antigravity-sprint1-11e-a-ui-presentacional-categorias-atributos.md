# Prompt Antigravity Sprint 1 — Paso 11E-A — Prototipo presentacional US-09

## Rol de esta herramienta

Usa Antigravity principalmente como herramienta de prototipado e implementación frontend presentacional. Este paso se limita a estructura visual, composición, componentes, responsive y estados de interfaz. No implementes lógica de negocio, integración API/BFF, gestión de sesión, CSRF ni comportamiento funcional complejo.

La integración funcional será realizada después por Codex en el paso 11E-B.

## Objetivo

Construir el prototipo presentacional de la interfaz administrativa de US-09 para gestionar categorías y sus atributos dinámicos.

La UI debe quedar suficientemente completa para que, en el siguiente paso, Codex pueda conectar el estado y el cliente ya existente sin rehacer la estructura visual.

US-09:

> Como administrador, quiero crear/editar/eliminar lógicamente categorías y sus atributos filtrables.

Estado técnico previo:

- backend US-09 ya existe;
- BFF same-origin ya existe;
- cliente TypeScript reutilizable ya existe;
- TD-01 CSRF ya protege los writes;
- este paso NO debe conectar nada de eso.

## 0. Precondiciones

Antes de modificar archivos:

1. Lee `AGENTS.md`.
2. Lee `PROGRESS.md`.
3. Verifica que `main` esté actualizado.
4. Verifica que el PR #9 del BFF US-09 ya esté fusionado.
5. Inspecciona el frontend actual y sus convenciones visuales.

Si PR #9 no está integrado o `main` no está actualizado, detente y reporta.

Crea una rama de trabajo, preferentemente:

`feat/us09-admin-ui-prototype`

No hagas merge.

## 1. Inspección visual y técnica

Antes de diseñar, revisa:

- `frontend/app/admin/**`
- layout actual de administración
- página actual `/admin`
- componentes shadcn/ui ya instalados
- Tailwind config
- tipografía
- spacing
- botones
- inputs
- tablas/listados
- dialogs/modals existentes
- componentes reutilizables ya presentes
- convenciones de formularios
- responsive actual
- estados de loading/empty/error ya usados visualmente
- accesibilidad base del proyecto

No cambies el sistema visual global si no es necesario.

No agregues una nueva librería UI salvo que sea imprescindible y esté autorizada por `AGENTS.md`.

## 2. Alcance visual

Diseña e implementa la interfaz presentacional para:

### Página principal

Ruta prevista:

`/admin/categories`

Debe mostrar:

- título claro;
- descripción breve;
- acción principal “Nueva categoría”;
- listado o tabla de categorías;
- nombre;
- slug;
- cantidad de atributos;
- acciones de editar;
- gestionar atributos;
- eliminar lógicamente.

Debe contemplar visualmente:

- estado con categorías;
- estado vacío;
- estado de carga;
- estado de error.

En este paso esos estados pueden ser presentacionales/controlados mediante datos mock locales, sin llamadas reales.

### Crear categoría

Implementa presentación del formulario con:

- nombre;
- slug;
- acciones guardar/cancelar;
- textos de ayuda donde aporten claridad;
- espacio visual para errores de validación.

No inventes campos no existentes en el contrato.

### Editar categoría

Debe reutilizar la misma estructura visual del formulario de creación cuando sea razonable.

Debe quedar claro que se puede editar:

- nombre;
- slug.

No agregues `IsDeleted` ni `DeletedAt` al formulario.

### Confirmación de eliminación

Diseña un dialog de confirmación para soft delete.

Debe comunicar que:

- la categoría dejará de aparecer en el flujo normal;
- no se trata de una eliminación física;
- la acción requiere confirmación.

No implementes restauración/papelera.

### Gestión de atributos

Dentro de la categoría, diseña una sección o vista clara para administrar AttributeDefinition.

Cada atributo debe presentar:

- `Key`;
- `Name`;
- `DataType`;
- `IsFilterable`;
- editar;
- retirar.

Los tipos visibles permitidos son:

- Text
- Number
- Boolean

La `Key` debe presentarse como identificador estable.

En edición:

- la `Key` debe aparecer visualmente bloqueada/no editable;
- `Name`, `DataType` e `IsFilterable` pueden editarse.

### Crear atributo

Formulario presentacional para:

- `Key`;
- `Name`;
- `DataType`;
- `IsFilterable`.

Debe existir affordance clara para seleccionar el tipo.

No agregues opciones, unidades, rangos, listas ni reglas no definidas por el backend.

### Retirar atributo

Diseña confirmación visual diferenciada de la eliminación de categoría.

Debe ser evidente que se está retirando un atributo de la definición de la categoría.

No simules todavía la futura restricción por productos que usan ese atributo; solo deja espacio visual para mostrar un error de conflicto en el futuro.

## 3. Navegación administrativa

Integra visualmente el acceso a “Categorías” en la navegación/admin existente si existe un patrón claro para hacerlo.

No rediseñes toda la navegación global.

No toques autenticación.

## 4. Diseño visual

Mantén el estilo actual del proyecto.

Prioridades:

- claridad;
- densidad moderada;
- jerarquía visual;
- formularios legibles;
- acciones destructivas diferenciadas;
- responsive;
- accesibilidad;
- consistencia con shadcn/ui + Tailwind.

Evita:

- dashboard recargado;
- gradientes decorativos innecesarios;
- cards para cada dato sin justificación;
- iconografía excesiva;
- tablas inutilizables en móvil;
- inventar métricas o estadísticas.

Si una tabla no funciona bien en móvil, adapta a cards/lista responsiva en breakpoints pequeños.

## 5. Accesibilidad

Como mínimo:

- labels visibles;
- asociación label/input;
- navegación por teclado;
- focus visible;
- dialogs accesibles;
- botones con texto o aria-label adecuado;
- contraste suficiente;
- mensajes de error con espacio reservado;
- acciones destructivas claramente identificadas.

No dependas solo del color para distinguir estados.

## 6. Datos mock

Puedes usar datos mock locales exclusivamente para visualizar estados.

Requisitos:

- claramente aislados del código funcional;
- fáciles de retirar/reemplazar en 11E-B;
- no usar `fetch`;
- no llamar `/api/admin`;
- no importar `frontend/lib/admin/categories.ts` si eso implica integración real;
- no persistir nada;
- no usar localStorage/sessionStorage.

Incluye ejemplos mínimos, por ejemplo categorías con distintos números de atributos y al menos un estado vacío.

No conviertas el prototipo en una miniaplicación funcional falsa.

## 7. Componentización

Extrae componentes únicamente donde haya reutilización visual clara.

Ejemplos razonables:

- CategoryForm
- CategoryList/Table
- CategoryDeleteDialog
- AttributeList
- AttributeForm
- AttributeDeleteDialog

Los nombres reales deben seguir convenciones existentes.

No crees capas de estado global, stores, reducers o contextos de negocio.

## 8. Límites estrictos

NO implementar:

- llamadas al BFF;
- cliente API;
- mutations;
- refresh;
- CSRF;
- auth;
- route guards;
- lógica de errores HTTP;
- persistencia;
- optimistic updates;
- cache;
- React Query/SWR;
- Redux/Zustand;
- formularios conectados a backend;
- tests de integración API;
- cambios backend;
- cambios de BD;
- deploy.

Si encuentras que una decisión visual depende de un contrato técnico, inspecciona el contrato ya existente pero no lo modifiques.

## 9. Pruebas y validación

Como este paso es presentacional:

- `pnpm lint`
- `pnpm test`
- `pnpm build`

Añade o actualiza pruebas de componentes únicamente donde el repositorio ya tenga una convención razonable y aporten valor a:

- render;
- accesibilidad básica;
- estados visuales;
- dialogs;
- formularios.

No escribas tests de API ni mocks de red.

## 10. Documentación

Actualiza `PROGRESS.md` de forma mínima para registrar:

- Paso 11E-A: prototipo UI administrativo de US-09 completado;
- UI todavía no conectada al BFF;
- integración funcional pendiente en 11E-B;
- US-09 sigue iniciada, no completada.

No declares US-09 completada.

## 11. Git

Si todo pasa:

- commit sugerido:
  `feat(categories): prototype admin category ui`
- crea PR hacia `main`;
- no hagas merge.

No despliegues producción.

## 12. Criterios de terminación

El paso termina únicamente si:

1. `/admin/categories` tiene una UI presentacional completa.
2. Crear/editar categoría están representados visualmente.
3. Soft delete tiene confirmación.
4. Gestión de atributos está diseñada.
5. Crear/editar/retirar atributo está representado.
6. `Key` se muestra como estable/no editable al editar.
7. existen estados visuales de loading/empty/error/success cuando corresponda.
8. responsive funciona.
9. accesibilidad básica está cuidada.
10. no existe integración real con BFF/API.
11. no se introdujo estado global innecesario.
12. lint/tests/build pasan.
13. US-09 sigue sin declararse completa.
14. PR queda abierto sin merge.

## Salida final de Antigravity

Devuelve únicamente:

1. Resumen visual de la solución.
2. Pantallas/estados implementados.
3. Componentes creados/modificados.
4. Decisiones responsive y accesibilidad.
5. Datos mock usados y dónde están aislados.
6. Resultado exacto de lint/tests/build.
7. Confirmación de que no se implementó lógica BFF/API/auth/CSRF.
8. Rama, commit y PR creados.
9. Riesgos o decisiones que Codex debe considerar en 11E-B.

No pegues archivos completos ni diffs extensos.
