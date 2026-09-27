# Prompt Antigravity Sprint 1 — Paso 12E-B4 — Hacer visible el feedback contextual de ProductPhotos

**Herramienta:** Antigravity  
**Objetivo:** corregir el PR #21 porque las validaciones de archivos funcionan, pero los mensajes Toast no aparecen visualmente en la prueba manual.

## Estado actual

Continúa sobre:

- Rama: `feat/us10-products-ui`
- PR: `#21`

No crear otra rama.
No crear otro PR.
No hacer merge.

Resultados manuales de la Prueba 7 después de 12E-B3:

- GIF/SVG: correctamente rechazados;
- >10 MiB: correctamente rechazado;
- novena foto: correctamente rechazada;
- fotos válidas existentes: se conservan durante la sesión;
- al recargar la página, las fotos desaparecen;
- no hay errores de consola;
- **ningún feedback contextual aparece visualmente** para formato, tamaño o límite.

La desaparición de fotos al recargar es ESPERADA en 12E-B porque todo sigue siendo mock/local state. No implementar persistencia.

El único defecto de este paso es que los mensajes no son visibles en UI real.

---

## 1. Diagnóstico obligatorio antes de editar

Inspecciona:

- `toast.tsx`;
- `useToast`;
- dónde se monta el contenedor/host del toast;
- `ProductPhotosSection`;
- `ProductForm`;
- layout/admin wrappers;
- tests actuales que mockean `useToast`.

Determina por qué:

- los tests detectan llamadas a `useToast`;
- pero el navegador no muestra ningún Toast.

No asumas la causa.

Posibles causas a comprobar:

- hook devuelve callbacks pero no hay Toast host montado;
- Toast component existe pero nunca se renderiza;
- Provider/context no envuelve la página;
- estado de Toast vive en instancia distinta;
- CSS/z-index/position oculta el mensaje;
- auto-dismiss ocurre demasiado rápido;
- tests mockean el hook y por eso no verifican render real.

Identifica la causa real.

---

## 2. Resultado visual requerido

Cuando ocurra una validación rechazada, debe aparecer un mensaje visible en pantalla.

### Formato no permitido

`Formato no permitido. Usa imágenes JPG, PNG o WebP.`

### Tamaño excedido

`La imagen supera el máximo de 10 MiB.`

### Límite de 8

`Has alcanzado el máximo de 8 fotografías. Elimina una para poder agregar otra.`

El mensaje debe:

- aparecer en la UI real;
- ser legible;
- no bloquear la interacción;
- estar por encima de cards/modals;
- tener duración suficiente para ser leído;
- ser accesible;
- no resetear formulario;
- no crear modal adicional.

---

## 3. Implementación

Usa el sistema de feedback ya introducido si es correcto.

No añadas otra librería de Toast.

Corrige únicamente lo necesario para que exista un único flujo coherente.

Preferencia arquitectónica:

- un host/container de Toast montado en un nivel apropiado del admin o del formulario;
- hook/state que controle mensajes reales;
- `ProductPhotosSection` llama al callback/hook correcto;
- no duplicar hosts por cada foto.

Si el sistema actual está innecesariamente fragmentado, simplifícalo mínimamente sin rediseñar toda la app.

---

## 4. Accesibilidad

El Toast debe usar semántica apropiada:

- `role="status"` / `aria-live="polite"` para info/success;
- `role="alert"` o equivalente razonable para error;

sin producir anuncios repetidos innecesarios.

No usar focus stealing para mensajes no bloqueantes.

---

## 5. Posicionamiento visual

Debe ser visible en desktop y mobile.

Preferencia:

- esquina superior derecha en desktop;
- margen seguro y ancho adaptable en mobile;
- z-index suficiente para estar sobre cards;
- sin tapar controles críticos permanentemente.

Mantén estética sobria del panel.

---

## 6. Duración

El feedback debe permanecer visible el tiempo suficiente para una prueba manual.

Usa un timeout razonable, por ejemplo 4–6 segundos.

No uses 1 segundo o menos.

Si el usuario dispara un segundo mensaje:

- mostrar el más reciente de forma clara;
- evitar acumulación caótica.

No hace falta implementar cola avanzada.

---

## 7. Tests — no mockear únicamente el hook

La brecha actual está en que los tests verifican que se llamó el hook, pero no que el usuario vea el mensaje.

Añade al menos un test de integración/render real que:

1. renderice la UI con el sistema Toast real;
2. seleccione un SVG;
3. compruebe que el texto `Formato no permitido...` aparece en el DOM visible.

Añade equivalentes para:

- >10 MiB;
- límite 8.

Evita mockear `useToast` en esos tests concretos.

Puedes mantener tests unitarios existentes de llamadas.

---

## 8. Test de desaparición

Si existe auto-dismiss:

- usa fake timers;
- confirma que el Toast está visible antes del timeout;
- avanza timer;
- confirma que desaparece después.

No dependas de `setTimeout` real lento en tests.

---

## 9. Mock state y recarga

No implementar persistencia de fotos al recargar.

Documenta claramente:

- 12E-B usa estado local/mock;
- recargar la página reinicia previews y datos mock;
- persistencia real llegará en 12E-C vía BFF/backend.

No usar localStorage/sessionStorage para “arreglar” la recarga.

No guardar ObjectURLs en storage.

---

## 10. Preservación de datos

Al mostrar Toast:

- no borrar fotos válidas existentes;
- no resetear campos Product;
- no resetear Category/Attributes;
- no cambiar contador salvo que realmente se agregue una foto válida.

---

## 11. No tocar

NO:

- conectar BFF;
- llamar Cloudinary;
- implementar persistencia;
- usar localStorage;
- cambiar backend;
- cambiar auth/CSRF;
- tocar Render/Neon/Vercel;
- implementar US-11.

---

## 12. Calidad

Ejecuta y reporta:

- `pnpm lint`;
- `pnpm test`;
- `pnpm build`;
- `pnpm exec tsc --noEmit --incremental false`;
- `git diff --check`.

No romper los tests existentes.

---

## 13. Git

Continúa en:

`feat/us10-products-ui`

Commit sugerido:

`fix(products): show product photo validation feedback`

Push a la misma rama y PR #21.

No crear otro PR.
No hacer merge.

---

## 14. PROGRESS.md

Actualiza mínimamente:

- Prueba manual confirmó que las validaciones funcionaban pero Toast no era visible;
- feedback visual quedó corregido;
- la pérdida de mocks tras reload es comportamiento esperado de 12E-B;
- persistencia real sigue pendiente de 12E-C;
- US-10 sigue EN PROGRESO.

---

## 15. Criterios de aceptación

El fix está listo si:

1. GIF/SVG siguen rechazados;
2. >10 MiB sigue rechazado;
3. novena foto sigue rechazada;
4. mensaje de formato aparece visualmente;
5. mensaje de tamaño aparece visualmente;
6. mensaje de límite aparece visualmente;
7. Toast dura tiempo suficiente;
8. funciona en mobile/desktop;
9. es accesible;
10. no borra datos;
11. fotos mock desaparecen al reload y eso se mantiene intencionalmente;
12. no existe networking/persistencia;
13. lint pasa;
14. tests pasan;
15. build pasa;
16. tsc explícito pasa;
17. diff-check pasa;
18. PR #21 sigue abierto.

---

## Salida final

Devuelve únicamente:

1. Causa real por la que el Toast no era visible.
2. Corrección aplicada.
3. Dónde se monta ahora el host/container.
4. Duración y comportamiento visual.
5. Accesibilidad aplicada.
6. Confirmación de que no hay persistencia tras reload.
7. Tests de integración añadidos sin mockear únicamente el hook.
8. Resultado exacto de lint/test/build/tsc/diff-check.
9. Archivos modificados.
10. Commit nuevo y estado PR #21.
11. Cambios mínimos en PROGRESS.
12. Confirmación de que no hubo networking ni cambios backend/BFF/infra.
13. Pendientes para 12E-C.

No pegues archivos completos.
