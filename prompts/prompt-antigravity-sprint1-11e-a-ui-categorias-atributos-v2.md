# Prompt Antigravity Sprint 1 — Paso 11E-A v2 — Prototipo presentacional US-09

## Herramienta y propósito

Este paso está diseñado específicamente para **Antigravity** como herramienta de prototipado e implementación frontend presentacional.

La separación Antigravity/Codex está en evaluación dentro del proyecto Mueblería:

- Antigravity: composición visual, layout, responsive, accesibilidad y componentes presentacionales.
- Codex: estado, lógica, integración BFF/API, seguridad, validaciones funcionales, pruebas de integración y correcciones técnicas.

Este ticket sirve también como segundo punto de datos para evaluar si el handoff entre ambas herramientas funciona sin retrabajo sustancial.

## Objetivo

Construir el prototipo presentacional de la interfaz administrativa de US-09 para gestionar categorías y sus atributos dinámicos.

La UI debe quedar suficientemente completa y estable para que Codex pueda conectarla en el paso 11E-B **sin rediseñarla**.

US-09:

> Como administrador, quiero crear/editar/eliminar lógicamente categorías y sus atributos filtrables.

Estado técnico previo:

- backend US-09 desplegado y validado;
- BFF same-origin de categorías y atributos implementado;
- cliente TypeScript reutilizable disponible;
- TD-01 CSRF protege los writes;
- este paso NO conecta ninguna de esas piezas.

---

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

No actualices `AGENTS.md` para convertir todavía la heurística Antigravity/Codex en regla permanente. Esa decisión se tomará después de evaluar el handoff 11E-A → 11E-B.

---

## 1. Contrato de handoff hacia Codex

La UI producida en este paso se considera **base visual a preservar**.

En 11E-B, Codex deberá:

- conectar esta UI con el cliente/BFF existente;
- conservar estructura, jerarquía visual y componentes;
- no rediseñar por preferencia propia;
- modificar presentación únicamente si existe un desajuste técnico comprobado con el contrato real;
- en ese caso, realizar el cambio mínimo y documentar la razón.

Por tanto, en este paso:

- usa componentes claros;
- evita hacks visuales;
- mantén responsabilidades presentacionales separadas;
- evita dependencias artificiales de datos mock;
- deja puntos de integración previsibles para props/estado reales.

No conviertas el prototipo en una implementación funcional falsa.

---

## 2. Inspección visual y técnica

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

---

## 3. Alcance visual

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

En este paso esos estados deben ser presentacionales/controlados mediante datos mock locales, sin llamadas reales.

### Crear categoría

Implementa presentación del formulario con:

- nombre;
- slug;
- acciones guardar/cancelar;
- textos de ayuda donde aporten claridad;
- espacio visual para errores.

IMPORTANTE:

- NO implementes reglas funcionales de validación;
- NO marques required por lógica de negocio salvo que sea estrictamente necesario para semántica/accesibilidad del HTML y no se use como sustituto de la validación real;
- NO implementes regex;
- NO implementes límites de longitud;
- NO implementes normalización real de slug;
- NO implementes validación Zod;
- NO implementes validación de dominio.

Solo diseña el lugar y estilo en el que 11E-B mostrará errores reales provenientes de validación cliente/servidor.

No inventes campos no existentes en el contrato.

### Editar categoría

Debe reutilizar la misma estructura visual del formulario de creación cuando sea razonable.

Debe quedar claro que se puede editar:

- nombre;
- slug.

No agregues `IsDeleted` ni `DeletedAt` al formulario.

No implementes reglas funcionales de validación.

### Confirmación de eliminación

Diseña un dialog de confirmación para soft delete.

Debe comunicar que:

- la categoría dejará de aparecer en el flujo normal;
- no se trata de una eliminación física;
- la acción requiere confirmación.

No implementes restauración/papelera.

### Gestión de atributos

Dentro de la categoría, diseña una sección o vista clara para administrar `AttributeDefinition`.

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
- `Name`, `DataType` e `IsFilterable` pueden editarse visualmente.

No implementes reglas funcionales de validación.

### Crear atributo

Formulario presentacional para:

- `Key`;
- `Name`;
- `DataType`;
- `IsFilterable`.

Debe existir affordance clara para seleccionar el tipo.

No agregues opciones, unidades, rangos, listas ni reglas no definidas por el backend.

No implementes validación real de `Key`, `Name` o `DataType`; solo el espacio visual para mensajes futuros.

### Retirar atributo

Diseña confirmación visual diferenciada de la eliminación de categoría.

Debe ser evidente que se está retirando un atributo de la definición de la categoría.

No simules todavía la futura restricción por productos que usan ese atributo; solo deja espacio visual para mostrar un error de conflicto en el futuro.

---

## 4. Navegación administrativa

Integra visualmente el acceso a “Categorías” en la navegación/admin existente si existe un patrón claro para hacerlo.

No rediseñes toda la navegación global.

No toques autenticación.

---

## 5. Diseño visual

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

---

## 6. Accesibilidad

Como mínimo:

- labels visibles;
- asociación label/input;
- navegación por teclado;
- focus visible;
- dialogs accesibles;
- botones con texto o aria-label adecuado;
- contraste suficiente;
- espacios de error identificables;
- acciones destructivas claramente identificadas.

No dependas solo del color para distinguir estados.

No confundas accesibilidad básica del markup con validación funcional del formulario.

---

## 7. Datos mock

Puedes usar datos mock locales exclusivamente para visualizar estados.

Requisitos:

- claramente aislados del código funcional;
- fáciles de retirar/reemplazar en 11E-B;
- no usar `fetch`;
- no llamar `/api/admin`;
- no importar `frontend/lib/admin/categories.ts` para ejecutar integración real;
- no persistir nada;
- no usar `localStorage`/`sessionStorage`;
- no simular refresh, auth o CSRF;
- no construir stores de negocio.

Incluye ejemplos mínimos, por ejemplo categorías con distintos números de atributos y al menos un estado vacío.

Los mocks deben alimentar únicamente la presentación. No construyas reglas de negocio sobre ellos.

---

## 8. Componentización

Extrae componentes únicamente donde haya reutilización visual clara.

Ejemplos razonables:

- `CategoryForm`
- `CategoryList` / `CategoryTable`
- `CategoryDeleteDialog`
- `AttributeList`
- `AttributeForm`
- `AttributeDeleteDialog`

Los nombres reales deben seguir las convenciones existentes.

Los componentes deberían aceptar props razonables que faciliten el handoff a 11E-B, pero:

- no diseñes una arquitectura de estado;
- no implementes stores;
- no implementes reducers de negocio;
- no implementes contextos de datos;
- no inventes callbacks complejos que simulen una API.

Mantén interfaces de props simples y presentacionales.

---

## 9. Límites estrictos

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
- formularios funcionalmente validados;
- Zod funcional para US-09;
- reglas required/longitud/formato del dominio;
- normalización real de slug/key;
- tests de integración API;
- cambios backend;
- cambios de BD;
- deploy.

Si encuentras que una decisión visual depende de un contrato técnico, inspecciona el contrato ya existente pero no lo modifiques.

---

## 10. Pruebas y validación

Como este paso es presentacional:

- `pnpm lint`
- `pnpm test`
- `pnpm build`

Añade o actualiza pruebas de componentes únicamente donde el repositorio ya tenga una convención razonable y aporten valor a:

- render;
- accesibilidad básica;
- estados visuales;
- dialogs;
- formularios como estructura visual.

No escribas:

- tests de API;
- mocks de red;
- tests de reglas de negocio;
- tests de Zod/FluentValidation;
- tests que hagan parecer funcional un flujo que todavía no está conectado.

---

## 11. Evaluación del handoff

Antes de finalizar, deja una nota breve en `PROGRESS.md` indicando que:

- 11E-A es un prototipo presentacional;
- 11E-B debe conectar la UI preservando su estructura;
- la heurística Antigravity → presentación / Codex → lógica sigue en evaluación dentro de Mueblería;
- el resultado del handoff 11E-B determinará si la regla se persiste después en `AGENTS.md`.

No conviertas todavía esa heurística en norma permanente del repositorio.

---

## 12. Documentación

Actualiza `PROGRESS.md` de forma mínima para registrar:

- Paso 11E-A: prototipo UI administrativo de US-09 completado;
- UI todavía no conectada al BFF;
- no existe validación funcional implementada en este paso;
- integración funcional pendiente en 11E-B;
- US-09 sigue iniciada, no completada.

No declares US-09 completada.

---

## 13. Git

Si todo pasa:

- commit sugerido:
  `feat(categories): prototype admin category ui`
- crea PR hacia `main`;
- no hagas merge.

No despliegues producción.

---

## 14. Criterios de terminación

El paso termina únicamente si:

1. `/admin/categories` tiene una UI presentacional completa.
2. Crear/editar categoría están representados visualmente.
3. Soft delete tiene confirmación.
4. Gestión de atributos está diseñada.
5. Crear/editar/retirar atributo está representado.
6. `Key` se muestra como estable/no editable al editar.
7. existen estados visuales de loading/empty/error/success donde corresponda.
8. responsive funciona.
9. accesibilidad básica está cuidada.
10. no existe integración real con BFF/API.
11. no existen reglas funcionales de validación de US-09.
12. mocks están aislados.
13. no se introdujo estado global innecesario.
14. la UI queda preparada para conexión sin rediseño en 11E-B.
15. lint/tests/build pasan.
16. US-09 sigue sin declararse completa.
17. PR queda abierto sin merge.

---

## Salida final de Antigravity

Devuelve únicamente:

1. Resumen visual de la solución.
2. Pantallas/estados implementados.
3. Componentes creados/modificados.
4. Decisiones responsive y accesibilidad.
5. Datos mock usados y dónde están aislados.
6. Confirmación de que no implementaste reglas funcionales de validación.
7. Resultado exacto de lint/tests/build.
8. Confirmación de que no implementaste BFF/API/auth/CSRF.
9. Confirmación de que la UI queda como base visual a preservar en 11E-B.
10. Rama, commit y PR creados.
11. Riesgos o decisiones que Codex debe considerar en 11E-B.

No pegues archivos completos ni diffs extensos.
