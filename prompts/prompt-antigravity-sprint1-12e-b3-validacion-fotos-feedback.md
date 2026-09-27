# Prompt Antigravity Sprint 1 — Paso 12E-B3 — Validación visual de archivos y feedback de límites

**Herramienta:** Antigravity  
**Objetivo:** corregir el PR #21 para que la UI mock de ProductPhotos rechace tipos y tamaños no permitidos y proporcione feedback contextual al alcanzar el límite de 8 fotos, sin integrar todavía BFF ni Cloudinary.

## Estado actual

Continúa sobre:

- Rama: `feat/us10-products-ui`
- PR: `#21`

No crear otra rama.
No crear otro PR.
No hacer merge.

Resultados manuales de la Prueba 7:

- `.gif` fue aceptado incorrectamente;
- `.svg` fue aceptado incorrectamente;
- un archivo de aproximadamente 12.5 MiB fue aceptado incorrectamente;
- al llegar a `8/8`, la UI bloquea nuevas fotos pero no explica por qué;
- la novena foto no se agrega;
- las fotos válidas existentes se conservan;
- no hay errores de consola.

La UI ya comunica visualmente:

- JPG;
- PNG;
- WebP;
- máximo 10 MiB por imagen;
- máximo 8 fotos.

El comportamiento debe ser coherente con ese texto.

---

## 1. Validación visual/mock permitida

Este paso sigue siendo presentacional/mock, pero puede aplicar validaciones locales simples del objeto `File`.

Valida antes de crear ObjectURL:

### MIME permitidos

Aceptar solo:

- `image/jpeg`
- `image/png`
- `image/webp`

Rechazar:

- `image/gif`
- `image/svg+xml`
- cualquier otro MIME no listado.

No validar por extensión únicamente.

Si el navegador devuelve un MIME vacío, no inventes heurísticas complejas; rechaza de forma segura con mensaje contextual en este mock.

---

## 2. Tamaño máximo

Máximo:

`10 MiB = 10 * 1024 * 1024 bytes`

Usa `file.size`.

Regla:

- `<= 10 MiB` → permitido;
- `> 10 MiB` → rechazado.

No uses 10 MB decimales.

No crear ObjectURL para un archivo rechazado.

No añadirlo al estado de fotos.

---

## 3. Límite máximo de 8

Mantén máximo de 8 fotos mock.

Si ya existen 8 y el usuario intenta agregar otra:

- no añadirla;
- no borrar ninguna existente;
- mostrar feedback contextual.

Mensaje recomendado:

`Has alcanzado el máximo de 8 fotografías. Elimina una para poder agregar otra.`

No bloquear silenciosamente sin explicación.

---

## 4. Selección múltiple

Si el usuario selecciona varios archivos y solo algunos son válidos:

- aceptar únicamente los válidos mientras exista capacidad;
- rechazar los inválidos;
- conservar las fotos ya existentes;
- no resetear todo el formulario;
- mostrar feedback claro sobre los rechazados.

Ejemplo:

Estado actual: 6 fotos.

Selecciona:

1. JPG válido;
2. SVG;
3. PNG válido;
4. WebP válido.

Resultado esperado:

- se agregan JPG + PNG hasta completar 8;
- SVG se rechaza por formato;
- WebP restante no entra por límite;
- fotos previas se conservan;
- feedback explica formato inválido y límite.

No es necesario mostrar un modal por cada archivo.

---

## 5. Feedback contextual

Usa el Toast/sistema ya creado.

### Formato inválido

Mensaje sugerido:

`Formato no permitido. Usa imágenes JPG, PNG o WebP.`

### Archivo demasiado grande

Mensaje sugerido:

`La imagen supera el máximo de 10 MiB.`

Si es útil, incluir nombre del archivo:

`"foto.png" supera el máximo de 10 MiB.`

### Límite alcanzado

Mensaje:

`Has alcanzado el máximo de 8 fotografías. Elimina una para poder agregar otra.`

Evita mensajes genéricos como `Error`.

---

## 6. Input file

Configura el `<input type="file">` con `accept` coherente:

`image/jpeg,image/png,image/webp`

Esto mejora la selección del usuario pero NO sustituye la validación del `File`.

Si existe drag & drop, aplica exactamente la misma función de validación.

No dejes una ruta donde drag & drop acepte algo que el selector rechaza.

---

## 7. Función reutilizable

Preferencia:

extrae una función pura pequeña para validar el archivo, por ejemplo equivalente a:

`validateProductPhotoFile(file)`

Debe devolver una estructura clara, por ejemplo conceptual:

- válido;
- razón de rechazo:
  - unsupported-type;
  - too-large.

No agregar dependencias.

No mezclar validación de negocio remota.

---

## 8. ObjectURL

Mantén las correcciones ya implementadas:

- solo crear `URL.createObjectURL` para archivos aceptados;
- `URL.revokeObjectURL` al eliminar;
- cleanup al desmontar;
- archivos rechazados nunca deben generar ObjectURL.

Añade test para confirmar que un archivo inválido no llama `createObjectURL`.

---

## 9. Tests obligatorios

Añade/corrige tests para:

### MIME

- JPEG → aceptado;
- PNG → aceptado;
- WebP → aceptado;
- GIF → rechazado;
- SVG → rechazado;
- MIME desconocido → rechazado.

### Tamaño

- exactamente 10 MiB → aceptado;
- 10 MiB + 1 byte → rechazado.

### Límite

- con 7 fotos, una válida → llega a 8;
- con 8 fotos, otra válida → no se agrega;
- toast de límite visible.

### Preservación

- archivo inválido no elimina fotos existentes;
- archivo >10 MiB no elimina fotos existentes.

### ObjectURL

- archivo rechazado → no `createObjectURL`;
- archivo válido → sí;
- cleanup anterior sigue pasando.

### Selección múltiple

- combina válido + inválido + exceso de capacidad;
- solo se agregan los permitidos/capacidad disponible;
- feedback contextual visible.

---

## 10. Prueba manual esperada

Después del cambio:

### A. SVG/GIF

Seleccionar `.svg` o `.gif`.

Esperado:

- no aparece preview;
- contador no aumenta;
- toast:
  `Formato no permitido. Usa imágenes JPG, PNG o WebP.`

### B. >10 MiB

Seleccionar el archivo de prueba de aproximadamente 12.5 MiB.

Esperado:

- no aparece preview;
- contador no aumenta;
- toast:
  `La imagen supera el máximo de 10 MiB.`

### C. 8/8

Con 8 fotos, intentar agregar otra.

Esperado:

- permanece 8/8;
- no se borra nada;
- toast de máximo alcanzado.

---

## 11. No tocar

NO:

- integrar BFF;
- llamar Cloudinary;
- validar firma;
- implementar Zod/RHF real del formulario;
- cambiar backend;
- cambiar contratos API;
- tocar auth/CSRF;
- tocar Render/Neon/Vercel;
- implementar US-11.

Esto sigue siendo UX/mock local.

---

## 12. Calidad

Ejecuta y reporta:

- `pnpm lint`;
- `pnpm test`;
- `pnpm build`;
- `pnpm exec tsc --noEmit --incremental false`;
- `git diff --check`.

No romper pruebas existentes.

---

## 13. Git

Continúa en:

`feat/us10-products-ui`

Commit sugerido:

`fix(products): validate mock product photo files`

Push a la misma rama y PR #21.

No crear otro PR.
No hacer merge.

---

## 14. PROGRESS.md

Actualiza solo si el archivo ya registra pruebas manuales:

- Prueba 7 detectó aceptación incorrecta de formatos/tamaños;
- validación visual local corregida;
- feedback de límite añadido;
- validación real de backend/Cloudinary sigue reservada a 12E-C;
- US-10 sigue EN PROGRESO.

---

## 15. Criterios de aceptación

El fix está listo si:

1. GIF se rechaza;
2. SVG se rechaza;
3. JPG/PNG/WebP se aceptan;
4. >10 MiB se rechaza;
5. exactamente 10 MiB se acepta;
6. límite 8 se mantiene;
7. novena foto muestra feedback;
8. fotos existentes se conservan;
9. archivos inválidos no generan ObjectURL;
10. drag & drop y selector usan la misma validación;
11. mensajes son contextuales;
12. no existe networking;
13. lint pasa;
14. tests pasan;
15. build pasa;
16. tsc explícito pasa;
17. diff-check pasa;
18. PR #21 sigue abierto sin merge.

---

## Salida final

Devuelve únicamente:

1. MIME permitidos implementados.
2. Regla exacta de tamaño implementada.
3. Comportamiento al llegar a 8/8.
4. Feedback contextual añadido.
5. Manejo de selección múltiple.
6. Función/helper de validación.
7. Gestión de ObjectURL para rechazados.
8. Tests añadidos/corregidos.
9. Resultado exacto de lint/test/build/tsc/diff-check.
10. Archivos modificados.
11. Commit nuevo y estado PR #21.
12. Cambios mínimos en PROGRESS.
13. Confirmación de que no hubo networking ni cambios backend/BFF/infra.
14. Pendientes para 12E-C.

No pegues archivos completos.
