# Prompt Codex Sprint 1 — Paso 11E-B — Integración funcional US-09 sobre UI aprobada

**Herramienta:** Codex  
**Config:** modelo flagship recomendado · esfuerzo High · categoría frontend funcional/estado/integración BFF/validación.

## Objetivo

Conectar funcionalmente la UI administrativa de categorías y atributos producida en 11E-A con el BFF same-origin y el cliente TypeScript ya existentes, preservando la estructura visual aprobada.

Este paso implementa estado, carga de datos, formularios reales, validación cliente coherente con backend, mutations, manejo de errores y pruebas funcionales.

No rediseñes la UI por preferencia propia.

US-09 continúa iniciada y solo podrá considerarse completada después de la validación E2E de producción del paso siguiente.

---

## 0. Precondiciones

Antes de modificar archivos:

1. Lee `AGENTS.md` y `PROGRESS.md`.
2. Verifica que `main` esté actualizado con `origin/main`.
3. Confirma que el PR #10 de 11E-A (`feat/us09-admin-ui-prototype`) ya esté fusionado.
4. Confirma que el PR #9 del BFF US-09 ya esté fusionado.
5. Confirma que TD-01 CSRF sigue integrado.
6. Confirma que el backend US-09 ya está desplegado y validado en Render y la migración está aplicada en Neon Production.

Si cualquiera de estas precondiciones falla, detente y reporta.

Crea una rama:

`feat/us09-admin-ui-integration`

No hagas merge a `main`.

No navegues ni modifiques Vercel, Render, Neon o GitHub UI.

---

## 1. Regla principal de handoff

La UI de 11E-A es una **base visual aprobada a preservar**.

Debes:

- reutilizar los componentes existentes;
- mantener jerarquía visual;
- mantener layout;
- mantener responsive;
- mantener dialogs;
- mantener textos salvo corrección funcional necesaria;
- mantener estilos salvo ajuste mínimo técnicamente necesario.

NO debes:

- rediseñar la pantalla;
- sustituir componentes por otros solo por preferencia;
- cambiar navegación por estética;
- rehacer Tailwind;
- introducir un nuevo sistema visual;
- reemplazar la estructura de formularios si puede conectarse limpiamente.

Si detectas un desajuste comprobado entre UI y contrato técnico:

1. identifica el desajuste;
2. aplica el cambio visual mínimo;
3. documenta exactamente qué cambió y por qué en la salida final.

Este paso sirve para evaluar si el patrón Antigravity → presentación / Codex → lógica funciona sin retrabajo sustancial.

---

## 2. Inspección obligatoria

Antes de implementar lógica, inspecciona:

### UI 11E-A

- `frontend/app/(admin)/admin/categories/**`
- `frontend/components/admin/categories/**`
- `frontend/components/ui/modal.tsx`
- enlace de navegación agregado en admin

### Integración existente

- `frontend/lib/admin/categories.ts`
- tipos `Category` y `AttributeDefinition`
- `frontend/lib/api.ts`
- helper CSRF
- manejo de refresh
- `ApiError`
- Route Handlers `/api/admin/categories/**`
- middleware de TD-01
- patrón de auth/login existente
- patrón React Hook Form + Zod ya usado en el proyecto
- pruebas existentes

### Backend

Inspecciona solo el contrato integrado necesario para confirmar:

- request/response Category;
- request/response AttributeDefinition;
- id real de Category;
- slug;
- Key;
- DataType serializado;
- status codes;
- formato real de errores de FluentValidation/conflictos.

No modifiques backend.

---

## 3. Resolver desajustes UI/contrato antes de conectar

Audita especialmente el routing creado por 11E-A:

`/admin/categories/[slug]`

El backend/BFF implementado previamente obtiene detalle por identificador si ese es el contrato real.

Confirma cuál es el contrato actual.

Si no existe endpoint de consulta por slug y la UI usa `[slug]` para cargar detalle:

- NO inventes un endpoint nuevo;
- NO hagas una segunda llamada para listar todo y buscar por slug;
- cambia únicamente el parámetro técnico de la ruta a `[id]` o a la variante mínima coherente con el contrato;
- conserva intacta la presentación interna de la página;
- conserva el slug como dato editable de negocio, no como identidad técnica si el backend no lo usa así.

Reporta este cambio como corrección de contrato, no como rediseño.

Haz la misma inspección para cualquier otro mismatch antes de escribir lógica.

---

## 4. Carga real de categorías

Reemplaza los mocks del listado por datos reales usando exclusivamente:

`frontend/lib/admin/categories.ts`

No hagas `fetch` directo desde componentes si el cliente existente ya encapsula el contrato.

Implementa estados reales:

- loading;
- success;
- empty;
- error.

Reutiliza la presentación de estados creada en 11E-A.

No inventes paginación, búsqueda, filtros ni ordenamiento si backend no los soporta.

---

## 5. Detalle real de categoría

La pantalla de edición debe cargar la categoría real mediante el cliente existente.

Debe:

- resolver correctamente el identificador de la ruta;
- mostrar loading;
- mostrar not-found para `404`;
- rellenar datos de categoría;
- rellenar atributos existentes;
- conservar `Key` como estable/no editable durante edición de atributo.

No uses datos mock como fallback silencioso.

Elimina o aísla completamente los mocks cuando ya no sean necesarios.

---

## 6. Formularios reales

Usa el patrón ya adoptado por el proyecto para formularios funcionales.

Preferencia:

- React Hook Form;
- Zod;
- `zodResolver`;

solo si esas dependencias/patrón ya existen en el repo, como en auth.

No agregues una librería alternativa.

### Category

Implementa formulario real para:

- Name;
- Slug.

Debe cubrir create y update reutilizando la UI de 11E-A.

### AttributeDefinition

Implementa formulario real para:

- Key;
- Name;
- DataType;
- IsFilterable.

En create:

- Key editable.

En update:

- Key readonly/inmutable;
- no envíes intentos de cambio de Key si el contrato no lo permite.

DataType debe usar exactamente:

- `Text`
- `Number`
- `Boolean`

o los valores reales ya tipados por el cliente.

---

## 7. Validación cliente

Ahora sí implementa validación funcional.

La validación Zod debe reflejar el contrato real de backend sin inventar reglas nuevas.

Como mínimo:

- campos obligatorios que backend exige;
- formato de slug si backend lo exige;
- formato de Key si backend lo exige;
- DataType permitido.

No inventes longitudes si backend/FluentValidation no las define.

No dupliques normalización de dominio innecesariamente.

El backend sigue siendo autoridad final.

Mapea errores de backend cuando sea posible a los espacios visuales ya creados en 11E-A.

No reemplaces errores de servidor por mensajes genéricos si contienen información segura y útil de validación.

---

## 8. Crear categoría

Conecta “Nueva categoría” al cliente real.

Flujo esperado:

1. usuario completa formulario;
2. validación cliente;
3. mutation mediante cliente existente;
4. helper CSRF se encarga del token;
5. backend responde;
6. UI muestra éxito;
7. navega al detalle/listado según patrón más coherente ya presente.

No implementes optimistic update si no existe patrón previo.

Evita doble submit.

Usa `isSubmitting` real para los estados visuales ya preparados.

---

## 9. Editar categoría

Conecta update de categoría.

Debe:

- preservar id;
- enviar solo contrato permitido;
- manejar `400`;
- manejar `404`;
- manejar `409` por slug duplicado;
- mostrar estado de envío;
- actualizar UI al éxito.

No fuerces refresh completo del navegador si la actualización local/navegación existente puede resolverse limpiamente.

---

## 10. Soft delete de categoría

Conecta el dialog de 11E-A.

Flujo:

- confirmación explícita;
- DELETE vía cliente;
- CSRF automático por helper existente;
- `204` correcto;
- después del éxito, regresar al listado;
- la categoría eliminada ya no debe aparecer.

No añadas papelera/restauración.

No hagas hard delete.

---

## 11. Atributos

Conecta:

- crear atributo;
- editar atributo;
- retirar atributo.

### Crear

- usa Category id real;
- envía Key/Name/DataType/IsFilterable;
- maneja `400`;
- maneja `404`;
- maneja `409` por Key duplicada.

### Editar

- usa la Key original en el path;
- conserva Key readonly;
- actualiza Name/DataType/IsFilterable según contrato;
- no simules cambio de Key.

### Retirar

- dialog de confirmación;
- DELETE real;
- `204`;
- actualiza lista de atributos después del éxito.

La futura regla “no retirar atributo usado por productos” aún no existe en producción porque Product no está implementado. Sin embargo, el cliente/UI debe poder mostrar limpiamente un `409` futuro sin rediseño.

---

## 12. Manejo de errores

Usa `ApiError.status` y `ApiError.body` ya implementados.

Distingue como mínimo:

- `400` validación;
- `401` sesión ausente/expirada;
- `403` autorización/CSRF según contrato existente;
- `404` no encontrado;
- `409` conflicto;
- `5xx` error inesperado.

No implementes refresh adicional: reutiliza el wrapper existente.

Un `403` CSRF no debe disparar refresh ni retry.

No muestres stack traces, URLs internas de Render ni secretos.

Mantén los mensajes visuales dentro de los espacios preparados por 11E-A siempre que sea posible.

---

## 13. Auth y seguridad

No modifiques el modelo de autenticación salvo defecto demostrado.

Debe conservarse:

- `/admin` protegido;
- JWT/refresh en cookies HttpOnly;
- CSRF signed double-submit;
- BFF same-origin;
- `BACKEND_API_URL` server-side;
- Browser sin acceso directo a Render;
- no tokens en localStorage/sessionStorage.

Los writes deben continuar pasando por `/api/admin/**` y quedar cubiertos por TD-01 deny-by-default.

No agregues excepciones CSRF.

---

## 14. Estado y arquitectura frontend

Usa estado local/component state o mecanismos ya presentes.

NO introduzcas por defecto:

- Redux;
- Zustand;
- React Query;
- SWR;
- contexto global de categorías;

salvo que el repositorio ya haya adoptado uno y sea claramente necesario.

US-09 no necesita una nueva capa global de estado.

Prefiere el mínimo estado necesario para:

- loading;
- forms;
- dialogs;
- submission;
- selected attribute;
- errores.

---

## 15. Accesibilidad

La integración funcional no debe degradar el trabajo de 11E-A.

Conserva:

- labels;
- `aria-describedby`;
- foco de dialogs;
- teclado;
- estados disabled;
- feedback de submitting;
- mensajes de error asociados.

Cuando un submit falle por validación, enfoca el primer campo inválido si React Hook Form ya lo soporta limpiamente.

No dependas exclusivamente del color para errores/éxito.

---

## 16. Pruebas obligatorias

Añade pruebas funcionales usando Vitest/Testing Library según convenciones actuales.

No llames Render/Neon/Vercel reales.

Mockea en el límite adecuado: preferentemente el cliente `frontend/lib/admin/categories.ts` para componentes/páginas y conserva las pruebas BFF separadas existentes.

### Listado

- loading;
- categorías cargadas;
- empty;
- error;
- navegación a create/detail.

### Crear categoría

- validación cliente;
- submit correcto;
- `400`;
- `409`;
- evita doble submit.

### Editar categoría

- carga detalle;
- muestra datos;
- submit update;
- `404`;
- `409`.

### Delete categoría

- dialog;
- cancelar no llama delete;
- confirmar llama delete;
- éxito actualiza/navega;
- error se muestra.

### Atributos

- create;
- update;
- Key readonly al editar;
- delete;
- `409` visible;
- DataType correcto.

### Seguridad/regresión

- las operaciones usan el cliente BFF existente;
- no hay llamadas directas a Render;
- no aparece Web Storage para auth;
- TD-01/BFF tests existentes siguen verdes.

### Handoff

Incluye una verificación/revisión final del diff que permita afirmar:

- qué componentes visuales de 11E-A se preservaron intactos;
- cuáles necesitaron cambio estructural;
- por qué.

No escribas un test artificial solo para “probar Antigravity”; esto es una revisión de diff/reporting.

---

## 17. Validaciones obligatorias

Ejecuta:

- `pnpm lint`
- `pnpm test`
- `pnpm build`

Backend no debe modificarse.

Si se modifica backend, detente y revisa alcance antes de continuar.

También revisa:

- `git diff`;
- mocks eliminados/aislados;
- ausencia de secretos;
- ausencia de URLs Render hardcodeadas;
- ausencia de nuevo proxy;
- ausencia de Web Storage;
- ausencia de nuevas excepciones CSRF.

---

## 18. Evaluación de la heurística Antigravity → Codex

Al finalizar, evalúa objetivamente el handoff.

Clasifica el resultado como uno de:

- `Limpio`: integración funcional sin cambios estructurales relevantes de UI.
- `Menor`: fueron necesarios cambios visuales/estructurales pequeños por contrato técnico.
- `Costoso`: Codex tuvo que rehacer partes sustanciales de la UI.

Justifica la clasificación con archivos/cambios concretos.

No modifiques todavía `AGENTS.md`.

La decisión de persistir esta heurística como regla del proyecto se tomará después de revisar tu resultado y completar la validación E2E.

---

## 19. Documentación

Actualiza `PROGRESS.md` de forma concisa:

- 11E-B integración funcional completada localmente;
- UI conectada al BFF;
- validaciones funcionales implementadas;
- TD-01 preservado;
- resultado del handoff Antigravity/Codex;
- US-09 continúa iniciada hasta E2E producción;
- siguiente paso: merge, deployment Vercel automático y validación E2E 11E-C.

No declares US-09 completada.

No actualices `AGENTS.md`.

---

## 20. Git

Si todo pasa:

- commit sugerido:
  `feat(categories): integrate admin category ui`
- crea PR hacia `main`;
- no hagas merge.

No despliegues manualmente producción.

---

## 21. Criterios de terminación

11E-B solo termina si:

1. mocks ya no gobiernan los flujos funcionales.
2. listado usa datos reales vía cliente BFF.
3. create/update/delete Category funcionan a nivel integración local/mockeada.
4. create/update/delete AttributeDefinition funcionan.
5. Zod refleja reglas reales y no inventadas.
6. errores 400/401/403/404/409 tienen tratamiento útil.
7. CSRF/refresh siguen centralizados en helpers existentes.
8. no hay llamadas Browser → Render.
9. UI de 11E-A fue preservada salvo mismatch contractual demostrado.
10. responsive/accesibilidad no retrocedieron.
11. pruebas funcionales pasan.
12. `pnpm lint`, `pnpm test`, `pnpm build` pasan.
13. backend/BD no se modifican.
14. no hay secretos.
15. handoff se clasifica y documenta.
16. US-09 sigue iniciada hasta E2E.
17. PR queda abierto sin merge.

---

## Salida final de Codex

Devuelve únicamente:

1. Resumen de la integración funcional.
2. Flujos conectados: listado, create/update/delete categoría y atributos.
3. Validaciones y manejo de errores implementados.
4. Cómo se preservaron BFF, auth y TD-01.
5. Archivos creados/modificados.
6. Resultado exacto de lint/tests/build.
7. Cambios realizados sobre la UI de 11E-A y justificación de cada cambio estructural, si existió.
8. Clasificación del handoff: Limpio / Menor / Costoso, con justificación concreta.
9. Confirmación de que backend, BD y producción no se modificaron.
10. Rama, commit y PR creados.
11. Riesgos o pendientes antes de 11E-C E2E.

No pegues archivos completos ni diffs extensos.
