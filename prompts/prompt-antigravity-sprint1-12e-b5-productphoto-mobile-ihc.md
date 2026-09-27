# Prompt Antigravity Sprint 1 — Paso 12E-B5 — Corrección IHC responsive de ProductPhoto

**Herramienta:** Antigravity  
**Objetivo:** corregir el PR #21 para que la eliminación de fotografías sea clara y accesible en mobile/desktop, preservando el check verde únicamente como indicador de éxito.

## Estado actual

Continúa sobre:

- Rama: `feat/us10-products-ui`
- PR: `#21`

No crear otra rama.
No crear otro PR.
No hacer merge.

Resultados manuales responsive:

### Listado móvil `/admin/products`
APROBADO:

- cards legibles;
- Nombre/Categoría/Slug/Estado visibles;
- `Editar` y `Eliminar` accesibles;
- `Nuevo producto` visible;
- sin overflow horizontal;
- sin superposición;
- sin errores de consola.

### Formulario móvil `/admin/products/new`
APROBADO estructuralmente:

- una columna;
- inputs legibles;
- zona de carga adaptada;
- grid de fotos 2 columnas;
- botones finales accesibles;
- sin overflow.

### Hallazgo IHC en ProductPhoto
FALLIDO:

- el check verde representa visualmente “foto cargada correctamente”;
- en mobile, pulsar ese check abre el diálogo de eliminación;
- en desktop, el botón eliminar aparece únicamente por hover;
- mobile no tiene hover;
- usuarios de teclado pueden no descubrir una acción dependiente solo de hover.

Esto mezcla dos significados distintos en un mismo control y debe corregirse.

---

## 1. Significado del check verde

El check verde debe ser EXCLUSIVAMENTE indicador de estado:

`Upload/preview completado correctamente`

Debe:

- ser no interactivo;
- no tener `onClick`;
- no abrir diálogos;
- no actuar como botón;
- usar semántica decorativa/status apropiada;
- conservar apariencia visual de éxito.

Si tiene tooltip, solo puede explicar el estado, por ejemplo:

`Imagen lista`

No usarlo como acción de eliminar.

---

## 2. Acción Eliminar fotografía

Cada `ProductPhotoCard` debe tener una acción explícita de eliminación independiente.

Preferencia visual:

- icono de papelera;
- tamaño táctil cómodo;
- `aria-label="Eliminar fotografía"`;
- tooltip/texto si el sistema actual lo soporta.

### Mobile

Debe estar SIEMPRE visible.

No depender de:

- hover;
- long press;
- click en check de éxito.

### Desktop

Puede ser visualmente discreto, pero:

- debe ser visible o aparecer también con `focus-within`;
- no depender exclusivamente de hover;
- navegación por teclado debe permitir alcanzarlo;
- `Tab` debe enfocar el botón.

Una opción válida:

- papelera visible en esquina superior derecha de la card;
- check de éxito en esquina superior izquierda/diferente posición.

No superponer ambos controles.

---

## 3. Confirmación de eliminación

Al pulsar el botón explícito de papelera:

- abrir el dialog ya existente;
- no eliminar inmediatamente;
- `Cancelar` conserva la foto;
- `Eliminar` elimina solo del mock local;
- mantener los demás datos del formulario.

El diálogo debe seguir usando lenguaje de pérdida visible y control del usuario.

No llamar backend/Cloudinary.

---

## 4. Estado Uploading

Mientras una foto esté `uploading`:

- botón eliminar puede estar deshabilitado si esa es la convención actual;
- botones de orden deshabilitados;
- check verde NO debe aparecer;
- mostrar spinner/progreso visual mock.

Cuando pase a success:

- aparece check verde;
- se habilitan acciones permitidas.

---

## 5. Estado Error

Para estado error:

- no mostrar check verde;
- mostrar indicador visual de error;
- acción mock “Reintentar” si ya existe;
- botón eliminar explícito sigue identificable.

No implementar retry real.

---

## 6. Controles de orden

Mantener separados:

- mover izquierda/derecha;
- eliminar;
- estado success.

No reutilizar un icono para dos acciones.

Asegura target táctil razonable en mobile.

---

## 7. PartLabel responsive

En mobile el placeholder/campo actual queda visualmente truncado.

Mejora sin cambiar contrato:

- mostrar label corto y claro, por ejemplo `Parte`;
- placeholder corto, por ejemplo:
  `Ej. Frontal`
- si quieres comunicar opcionalidad, usar helper/label:
  `Parte (opcional)`

No cambiar `PartLabel` a catálogo rígido.

No eliminar el campo.

---

## 8. Grid mobile

Mantén el grid de 2 columnas si a ~390 px sigue siendo legible.

Pero revisa:

- botones no queden demasiado pequeños;
- PartLabel sea usable;
- orden visible;
- papelera visible;
- ningún texto esencial quede truncado.

Si 2 columnas impide objetivos táctiles/legibilidad, es válido pasar a 1 columna en anchos muy estrechos.

No fuerces 2 columnas si degrada IHC.

---

## 9. Listado móvil

NO modificar el listado `/admin/products` salvo regresión.

La prueba manual lo aprobó.

Conservar:

- cards;
- Nuevo producto;
- Editar/Eliminar;
- estado;
- slug;
- sin overflow.

---

## 10. Accesibilidad

Verifica:

- papelera como `<button>`;
- `aria-label`;
- focus visible;
- check no enfocable si es decorativo/status;
- dialogs recuperan foco según componente base;
- botones no dependen de color solamente;
- targets táctiles razonables.

No crear ARIA compleja innecesaria.

---

## 11. Tests obligatorios

Añade/corrige tests:

### Check success

- card success muestra check;
- check no es botón;
- click sobre check no abre dialog.

### Delete mobile/desktop

- botón `Eliminar fotografía` existe siempre en DOM cuando la foto es editable;
- click abre dialog;
- Cancelar conserva;
- Confirmar elimina.

### Keyboard

- botón delete es enfocable;
- no depende de hover para existir.

### Uploading

- no muestra check success;
- acciones correspondientes disabled.

### Error

- no muestra check success;
- delete sigue identificable si aplica.

### PartLabel

- label/placeholder corto renderiza correctamente.

No probar networking.

---

## 12. Prueba manual esperada

### Mobile

En viewport ~390×844:

- foto success muestra check verde NO interactivo;
- papelera visible;
- tocar check no hace nada;
- tocar papelera abre dialog;
- Cancelar conserva;
- Confirmar elimina.

### Desktop

- papelera descubrible sin depender solo de hover;
- Tab permite enfocarla;
- check sigue siendo solo status.

### PartLabel

- campo es legible;
- placeholder no se corta de forma grave.

---

## 13. No tocar

NO:

- BFF;
- Cloudinary;
- backend;
- auth/CSRF;
- Zod/RHF real;
- persistencia;
- US-11;
- Render/Neon/Vercel;
- listado móvil aprobado salvo regresión.

---

## 14. Calidad

Ejecuta y reporta:

- `pnpm lint`;
- `pnpm test`;
- `pnpm build`;
- `pnpm exec tsc --noEmit --incremental false`;
- `git diff --check`.

---

## 15. Git

Continúa en:

`feat/us10-products-ui`

Commit sugerido:

`fix(products): clarify product photo actions on mobile`

Push a la misma rama y PR #21.

No crear otro PR.
No hacer merge.

---

## 16. PROGRESS.md

Actualiza mínimamente:

- responsive mobile del listado aprobado;
- formulario responsive aprobado estructuralmente;
- se corrigió ambigüedad IHC entre check de éxito y acción eliminar;
- integración real sigue pendiente de 12E-C;
- US-10 sigue EN PROGRESO.

---

## 17. Criterios de aceptación

El fix queda listo cuando:

1. check verde no es interactivo;
2. check solo representa éxito;
3. delete tiene botón independiente;
4. delete siempre visible en mobile;
5. desktop no depende solo de hover;
6. teclado puede enfocar delete;
7. dialog delete sigue funcionando;
8. Cancelar conserva foto;
9. Confirmar elimina mock;
10. PartLabel es legible en mobile;
11. no hay overflow;
12. listado móvil no regresa;
13. lint pasa;
14. tests pasan;
15. build pasa;
16. tsc explícito pasa;
17. diff-check pasa;
18. PR #21 sigue abierto.

---

## Salida final

Devuelve únicamente:

1. Cambio aplicado al check verde.
2. Nueva acción explícita de delete.
3. Comportamiento mobile.
4. Comportamiento desktop/keyboard.
5. Ajuste PartLabel responsive.
6. Confirmación de que listado móvil no cambió.
7. Tests añadidos/corregidos.
8. Resultado exacto de lint/test/build/tsc/diff-check.
9. Archivos modificados.
10. Commit nuevo y estado PR #21.
11. Cambios mínimos en PROGRESS.
12. Confirmación de que no hubo networking ni cambios backend/BFF/infra.
13. Pendientes para 12E-C.

No pegues archivos completos.
