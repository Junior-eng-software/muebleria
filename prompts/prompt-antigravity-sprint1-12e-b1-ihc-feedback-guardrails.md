# Prompt Antigravity Sprint 1 — Paso 12E-B1 — Corrección IHC, feedback y guardrails visuales

**Herramienta:** Antigravity  
**Objetivo:** corregir el PR #21 de la UI visual de Products/ProductPhotos incorporando criterios IHC/UX ya usados en el proyecto de punto de venta de Patrones de Software, sin conectar todavía BFF ni Cloudinary.

## Estado de trabajo

Continúa sobre la misma rama y PR:

- Rama: `feat/us10-products-ui`
- PR: `#21`
- Commit base visual actual: `137c043 feat(products): add admin product ui`

No crear otra rama ni otro PR.

El PR todavía NO debe fusionarse.

---

## 1. Problema confirmado en prueba manual

Durante la prueba visual:

1. Se seleccionó `Comedor`.
2. Se ingresaron valores en atributos dinámicos, por ejemplo:
   - Material: `Roble`
   - Ancho: `120`
3. Se cambió la categoría a `Sala`.
4. **No apareció ningún aviso ni confirmación**, aunque el reporte del paso 12E-B indicaba que existía un aviso visual.

Esto debe corregirse.

---

## 2. Criterios IHC/UX que deben quedar como línea base del panel

Reutiliza los criterios aplicados previamente en el proyecto de punto de venta de Patrones de Software:

- interfaz usable;
- control y prevención de errores;
- mensajes personalizados según la situación;
- deshabilitar/bloquear acciones cuando no corresponde ejecutarlas;
- conservar los datos introducidos cuando el usuario cancela o corrige una operación;
- feedback visible del estado del sistema;
- confirmaciones antes de acciones con riesgo de pérdida;
- mensajes de error claros y recuperables;
- navegación reversible;
- consistencia entre módulos;
- reducción de carga cognitiva;
- reconocimiento antes que memorización;
- affordances claras;
- accesibilidad y foco visible.

No conviertas estos criterios en texto académico dentro de la UI. Deben reflejarse en el comportamiento visual.

---

## 3. Regla visual — cambio de categoría con atributos ingresados

Implementa un `Dialog`/modal visual cuando se cumplan estas condiciones en el mock local:

- ya existe una categoría seleccionada;
- el usuario ha escrito o cambiado al menos un atributo dinámico;
- intenta seleccionar otra categoría.

El cambio NO debe ocurrir inmediatamente.

### Contenido esperado del dialog

Título sugerido:

`Cambiar categoría`

Mensaje claro y contextual:

`Al cambiar de categoría, los atributos actuales pueden dejar de ser compatibles. Revisa esta acción antes de continuar.`

Debe incluir una segunda línea que informe que los valores actuales pueden requerir ser reemplazados.

Botones:

- `Cancelar`
- `Cambiar categoría`

### Comportamiento local esperado

`Cancelar`:

- cierra el dialog;
- conserva categoría actual;
- conserva todos los atributos escritos;
- no pierde información.

`Cambiar categoría`:

- confirma visualmente el cambio;
- cambia a la categoría nueva;
- actualiza los campos mock de atributos;
- puede limpiar únicamente el estado mock de atributos incompatibles para representar la futura integración;
- no toca backend;
- no implementa validación real.

La limpieza debe estar claramente limitada al mock local. Codex definirá la lógica real en 12E-C.

---

## 4. Regla de preservación de datos

Aplicar el principio usado en el punto de venta: una corrección o cancelación no debe hacer perder el resto de la información del usuario.

Por tanto:

- cancelar cambio de categoría conserva todo;
- cancelar delete conserva todo;
- cancelar abandono del formulario conserva todo;
- un error mock de foto no debe borrar Nombre, Slug, Descripción, Categoría ni Attributes;
- cambiar una foto o reintentar visualmente no debe resetear el formulario.

No implementar persistencia real.

---

## 5. Confirmación al abandonar formulario con cambios

Añade un guardrail visual/local para `Cancelar` o volver desde create/edit cuando el formulario tenga cambios mock.

Dialog sugerido:

Título:

`Descartar cambios`

Mensaje:

`Tienes cambios sin guardar. Si sales ahora, se perderán los cambios realizados en este formulario.`

Botones:

- `Seguir editando`
- `Descartar cambios`

Requisitos:

- `Seguir editando` mantiene absolutamente todos los datos locales;
- `Descartar cambios` permite salir;
- no implementar interceptación compleja del navegador si eso obliga a introducir hacks;
- basta cubrir navegación controlada por botones/enlaces propios de esta UI.

No bloquear recarga/cierre de pestaña en este paso.

---

## 6. Feedback útil mediante mensajes contextuales

Implementa feedback visual mock coherente.

### Éxito

Ejemplos:

- `Producto guardado correctamente.`
- `Fotografía eliminada de la vista.`
- `Categoría actualizada. Revisa los atributos del producto.`

### Error

Ejemplos:

- `No se pudo guardar el producto. Revisa los campos marcados.`
- `No se pudo procesar la fotografía. Intenta nuevamente.`

### Información

Ejemplos:

- `Puedes subir hasta 8 fotografías.`
- `Formatos permitidos: JPG, PNG y WebP. Máximo 10 MiB por imagen.`

No usar mensajes genéricos como:

- `Error`
- `Algo salió mal`

si existe contexto suficiente para dar una explicación útil.

Estos mensajes son visuales/mock; Codex conectará posteriormente los mensajes reales del BFF/backend.

---

## 7. Modal vs toast

Mantén una regla consistente:

### Dialog/modal

Usar cuando la acción necesita decisión explícita del usuario:

- cambiar categoría con atributos existentes;
- eliminar producto;
- eliminar foto si implica pérdida visible;
- descartar cambios sin guardar.

### Toast/alert inline

Usar para:

- éxito;
- error recuperable;
- información no bloqueante;
- estado completado.

No usar un modal para cada acción trivial.

---

## 8. Estados disabled / prevención de acciones

Visualmente:

- `Guardar producto` debe mostrar estado disabled cuando exista una operación mock de guardado en curso;
- controles de una foto deben quedar disabled mientras esa foto esté en estado `uploading`;
- botón de confirmación de eliminación queda disabled mientras el mock indique `processing`;
- no permitir doble click visual que simule operaciones duplicadas.

No crear reglas nuevas de negocio.

---

## 9. ProductPhoto — ObjectURL

El código actual crea previews con `URL.createObjectURL`.

Corrige la gestión de memoria:

- ejecutar `URL.revokeObjectURL` al eliminar una foto local;
- ejecutar cleanup al desmontar el componente para ObjectURLs aún activos;
- no revocar URLs externas/mock que no fueron creadas con `createObjectURL`;
- evitar revocar dos veces de manera problemática.

Añade test si es razonable.

---

## 10. Ruta de edición admin

El BFF real y el backend identifican Product por Id para detalle/update/fotos.

La ruta visual actual:

`/admin/products/[slug]`

debe cambiar a una ruta basada en Id:

`/admin/products/[productId]`

Requisitos:

- actualizar enlaces `Editar`;
- actualizar `params`;
- mantener el mock visual;
- no usar el slug como identificador técnico del admin;
- no tocar rutas públicas futuras del catálogo, donde el slug sí tendrá sentido.

No modificar BFF.

---

## 11. Atributos Number

No añadir `min=0` globalmente.

La prueba manual confirmó que el mock `Ancho (cm)` acepta negativos, pero el modelo actual solo define tipo `Number`; todavía no existe metadata `min/max`.

Por tanto:

- mantener `type="number"`;
- no inventar validación “solo positivos”;
- no bloquear negativos globalmente.

Codex/backend serán autoridad cuando exista una regla explícita.

---

## 12. Mensajes de error de campo

Mejora visualmente los placeholders actuales para que la UI esté lista para 12E-C:

- cada campo puede recibir mensaje contextual;
- mensaje próximo al campo;
- `aria-describedby` correcto;
- borde/estado visual de error consistente;
- no mostrar errores si no existen;
- no hardcodear errores backend ficticios como regla real.

Ejemplos mock:

- `El nombre es obligatorio.`
- `Revisa este valor.`

No implementar Zod real en este paso.

---

## 13. Navegación reversible

Asegura que:

- desde create/edit exista una acción clara para volver;
- `Cancelar` no sea una acción destructiva silenciosa si hay cambios;
- cerrar dialogs con `Esc` debe cancelar la acción si el componente base ya lo soporta;
- foco regresa al control que abrió el dialog cuando la librería lo maneje.

No crear navegación compleja.

---

## 14. Consistencia con Categories

Inspecciona la UI actual de Categories y evita que Products introduzca convenciones contradictorias.

Alinear:

- botones primarios/secundarios;
- colores de error;
- diálogos;
- espaciado;
- headers;
- empty states;
- feedback;
- foco.

No rediseñar Categories en este paso salvo ajuste mínimo compartido estrictamente necesario.

---

## 15. Tests obligatorios

Añade o corrige tests para cubrir al menos:

### Cambio de categoría

1. seleccionar categoría;
2. escribir atributo;
3. intentar cambiar categoría;
4. dialog aparece;
5. `Cancelar` conserva categoría y valor;
6. volver a intentar;
7. `Cambiar categoría` cambia la categoría y actualiza atributos mock.

### Cambios sin guardar

1. modificar campo;
2. pulsar `Cancelar`;
3. dialog aparece;
4. `Seguir editando` conserva datos;
5. `Descartar cambios` permite salir.

### ProductPhoto

- estado uploading deshabilita controles;
- eliminación pide confirmación si el diseño la usa;
- ObjectURL se revoca al eliminar;
- cleanup revoca ObjectURLs locales pendientes.

### Ruta

- enlaces `Editar` usan `productId`, no slug.

### Feedback

- al menos un estado success y uno error se muestran con mensaje contextual.

No probar networking.

---

## 16. Verificación manual requerida

Después de los tests, reproduce manualmente:

### Caso A — cambio cancelado

- Comedor;
- Material `Roble`;
- Ancho `120`;
- intentar Sala;
- debe aparecer dialog;
- Cancelar;
- debe seguir Comedor + Roble + 120.

### Caso B — cambio confirmado

- volver a intentar Sala;
- confirmar;
- debe mostrar Sala;
- Attributes visibles deben ser Material + Es tapizado;
- mostrar feedback informativo de que deben revisarse los atributos.

### Caso C — abandonar con cambios

- modificar Nombre;
- pulsar Cancelar/Volver;
- debe pedir confirmación;
- seguir editando conserva Nombre.

No probar backend ni Cloudinary.

---

## 17. Calidad

Ejecuta y reporta explícitamente:

- `pnpm lint`;
- `pnpm test`;
- `pnpm typecheck`;
- `pnpm build`;
- `git diff --check`.

El reporte anterior omitió el resultado explícito de `typecheck` y `git diff --check`; esta vez deben aparecer ambos.

No romper los 83+ tests BFF/frontend existentes.

---

## 18. Git

Continúa en:

`feat/us10-products-ui`

Haz un nuevo commit sobre la rama existente.

Commit sugerido:

`fix(products): improve admin product ux feedback`

Push a la misma rama para actualizar PR #21.

No crear otro PR.

No hacer merge.

---

## 19. PROGRESS.md

Actualiza mínimamente 12E-B para indicar:

- prueba manual detectó ausencia del warning de cambio de categoría;
- se corrigieron guardrails IHC visuales;
- dialogs/feedback/prevención se incorporaron;
- ruta admin de edición usa ProductId;
- integración real sigue pendiente de 12E-C;
- US-10 sigue EN PROGRESO.

No marcar US-10 completado.

---

## 20. AGENTS.md

Añade únicamente si no existe una regla equivalente una guardrail durable de UX para el panel admin, concisa:

- no descartar silenciosamente datos introducidos por el usuario;
- acciones con riesgo de pérdida requieren confirmación;
- mensajes deben ser contextuales y recuperables.

No convertir `AGENTS.md` en documentación extensa de IHC.

---

## 21. Fuera de alcance

NO:

- integrar BFF;
- llamar APIs;
- implementar Zod/RHF real;
- implementar reglas reales de Attributes;
- subir a Cloudinary;
- cambiar backend;
- cambiar CSRF;
- cambiar auth;
- tocar Render/Neon/Vercel;
- implementar US-11;
- agregar `min=0` global;
- implementar catálogo público.

---

## 22. Criterios de aceptación

El PR #21 puede considerarse listo para nueva revisión cuando:

1. cambio de categoría con datos muestra dialog;
2. Cancelar preserva valores;
3. Confirmar cambia mock de categoría;
4. feedback contextual aparece;
5. cancelar formulario sucio pide confirmación;
6. datos no se pierden al cancelar;
7. disabled states previenen doble acción visual;
8. ObjectURLs se liberan;
9. edit route usa `[productId]`;
10. Number sigue sin regla positiva inventada;
11. accesibilidad de dialogs/campos se mantiene;
12. lint pasa;
13. tests pasan;
14. typecheck pasa;
15. build pasa;
16. `git diff --check` pasa;
17. BFF/backend/infra permanecen intactos;
18. PR #21 sigue abierto, actualizado y sin merge.

---

## Salida final

Devuelve únicamente:

1. Corrección aplicada al cambio de categoría.
2. Comportamiento Cancelar/Confirmar.
3. Guardrails IHC incorporados.
4. Feedback/modal/toast añadidos.
5. Preservación de datos.
6. Disabled states.
7. Gestión de ObjectURLs.
8. Cambio `[slug]` → `[productId]`.
9. Confirmación de que Number no recibió `min=0`.
10. Tests añadidos/corregidos.
11. Resultado exacto de lint/test/typecheck/build/diff-check.
12. Archivos modificados.
13. Commit nuevo y estado del PR #21.
14. Cambios PROGRESS/AGENTS.
15. Confirmación de que no hubo networking real ni cambios de backend/BFF/infra.
16. Puntos que todavía quedan para 12E-C.

No pegues archivos completos.
