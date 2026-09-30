# Prompt Codex Sprint 1 — Paso 12E-C2 — Fix DELETE ProductPhoto 415 + UX post-creación

**Herramienta:** Codex  
**Config:** esfuerzo High · parche frontend/BFF mínimo · sin navegador.

## Objetivo

Corregir exactamente dos defectos detectados manualmente en 12E-C:

1. `DELETE ProductPhoto` devuelve `415 Unsupported Media Type`.
2. Después de crear correctamente un Product, la pantalla permanece con botones genéricos `Cancelar` y `Guardar producto`, generando ambigüedad sobre si el Product ya existe.

No amplíes alcance.

## 0. Estado confirmado

Rama actual de 12E-C:

`codex/feat/us10-products-ui-integration`

Base reportada:

`c0facd2`

Checks actuales:

- 112/112 tests;
- lint verde;
- TypeScript verde;
- build verde;
- `git diff --check` correcto.

Smoke A ya aprobado:

- login;
- validación real;
- Category/AttributeDefinitions reales;
- create Product;
- persistencia tras reload;
- edit por `productId`;
- update persistente.

Smoke B parcial:

- upload real browser→Cloudinary funcionó;
- ProductPhoto real quedó registrada;
- foto real:
  `31c57c03-d6a4-4ba7-a1ca-66983e0fdea1`
- Product:
  `42fac818-2fbc-48e8-89ce-284e55fdae78`
- DELETE actual:
  `/api/admin/products/42fac818-2fbc-48e8-89ce-284e55fdae78/photos/31c57c03-d6a4-4ba7-a1ca-66983e0fdea1`
  devuelve `415 Unsupported Media Type`.

No limpies estos fixtures.

## 1. Regla de trabajo

NO usar navegador.
NO solicitar login.
NO hacer uploads reales.
NO tocar backend.
NO tocar Neon/Render/Cloudinary config.
NO hacer commit/push/PR todavía.

Trabaja solo en código/tests frontend/BFF y terminal.

## 2. Diagnóstico obligatorio del 415

Inspecciona:

- función cliente que ejecuta delete ProductPhoto;
- Route Handler BFF de `[photoId]`;
- helper genérico de fetch/API;
- tests existentes del DELETE;
- contrato backend real.

Determina exactamente dónde se introduce:

- `Content-Type`;
- body vacío;
- JSON innecesario;
- serialización indebida;
- cualquier header incompatible.

El DELETE correcto debe llegar al backend:

- sin archivo;
- sin multipart;
- sin JSON body;
- sin body vacío serializado;
- sin `Content-Type: application/json` si no hay body.

No cambies backend para aceptar una request incorrecta.

## 3. Fix DELETE

Haz el cambio mínimo para que:

`DELETE /api/admin/products/{productId}/photos/{photoId}`

se proxyee correctamente.

Debe preservar:

- auth;
- cookies;
- CSRF;
- refresh actual;
- `204`;
- `404`;
- `409` si aplica.

No enviar body.
No llamar Cloudinary Destroy.
No alterar el soft delete backend.

## 4. Tests DELETE obligatorios

Añade/corrige tests que demuestren:

1. cliente ProductPhoto DELETE no envía body;
2. no añade `Content-Type` de JSON innecesario;
3. BFF DELETE no fabrica body;
4. backend `204` se conserva;
5. `404` se conserva;
6. CSRF sigue siendo obligatorio;
7. no existe llamada a Cloudinary.

La prueba debe fallar con la implementación que produjo 415 y pasar con el fix.

## 5. UX de create vs edit

Corrige el formulario para diferenciar claramente modos.

### Create mode

Botón principal:

`Crear producto`

No `Guardar producto`.

### Edit mode

Botón principal:

`Guardar cambios`

### Create completamente exitoso

Si:

- Product se crea correctamente;
- todas las fotos pendientes terminan correctamente;

entonces:

1. no permanecer en el formulario;
2. navegar a `/admin/products`;
3. mostrar feedback de éxito:
   `Producto creado correctamente`
   o copy equivalente coherente con la UI actual.

No volver a crear Product.

### Create con fallo parcial de fotos

Si Product ya fue creado pero una o más fotos fallan:

- permanecer en la pantalla;
- cambiar internamente a modo edit;
- conservar `productId`;
- URL debe representar el Product existente si la arquitectura actual lo permite de forma segura, preferentemente:
  `/admin/products/{productId}`;
- botón principal pasa a `Guardar cambios`;
- mensaje debe dejar claro:
  `Producto guardado. X fotografía(s) no se completaron. Reintenta solo esas fotografías; el producto no se creará de nuevo.`

Al reintentar:

- no POST Product;
- no duplicar Product;
- solo reintentar operación pendiente de foto;
- si el upload ya ocurrió y falló register, reintentar register antes de otro upload.

## 6. Cancelar

Preserva la UX aprobada.

### Create sin persistir

`Cancelar`:
- respeta dirty-state dialog;
- vuelve al listado al descartar.

### Product ya persistido / edit

`Cancelar`:
- no debe sugerir que elimina Product;
- descarta únicamente cambios locales no persistidos;
- vuelve al listado.

No ejecutar deletes automáticos.

## 7. Navegación

Mantén `productId`, nunca slug.

No cambies rutas a slug.

Si tras create parcial debes actualizar la URL, usa navegación Next normal sin reload completo cuando sea razonable.

No introduzcas una ruta nueva si ya existe `/admin/products/[productId]`.

## 8. No rediseñar

Preserva baseline visual de PR #21.

No cambies:

- layout;
- estilos;
- dialogs;
- cards;
- responsive;
- accesibilidad;
- ProductPhotos UI;
- Category UX;

salvo textos/botones/estado estrictamente necesarios para corregir estos dos defectos.

## 9. Tests UX obligatorios

Añade/corrige pruebas para:

1. create mode muestra `Crear producto`;
2. edit mode muestra `Guardar cambios`;
3. create exitoso sin fotos → redirige al listado;
4. create exitoso con todas las fotos OK → redirige al listado;
5. create con Product OK + foto fallida → no redirige;
6. ese fallo parcial cambia a modo edit;
7. después de fallo parcial, siguiente submit usa UPDATE y no POST create;
8. mensaje parcial se conserva;
9. edit mode nunca muestra `Crear producto`;
10. navegación sigue usando `productId`.

No uses navegador.

Mockea router/BFF/Cloudinary.

## 10. Calidad

Ejecuta únicamente:

- `pnpm lint`;
- `pnpm test`;
- `pnpm exec tsc --noEmit --incremental false`;
- `pnpm build`;
- `git diff --check`.

No repitas smoke de navegador.

## 11. PROGRESS.md

Actualiza solo si ya estaba siendo actualizado en la rama 12E-C.

Añade de forma mínima:

- defecto `415` encontrado en smoke manual;
- corregido en frontend/BFF;
- UX create/edit diferenciada;
- Smoke B manual sigue pendiente de revalidar delete/cleanup.

No marques 12E-C terminado todavía.

## 12. Git

NO commit.
NO push.
NO PR.

Deja cambios listos para revisión manual.

## 13. Criterios de aceptación

Debe quedar demostrado:

1. DELETE ProductPhoto no envía body.
2. DELETE no fuerza `Content-Type` incorrecto.
3. 415 queda corregido por construcción del request.
4. Soft delete sigue vía BFF/backend.
5. Create muestra `Crear producto`.
6. Edit muestra `Guardar cambios`.
7. Create completo redirige a listado.
8. Fallo parcial no duplica Product.
9. Fallo parcial cambia a modo edit.
10. Reintento posterior no hace POST Product.
11. `productId` permanece como identificador de edición.
12. baseline visual no se rediseña.
13. tests/lint/typecheck/build/diff-check pasan.
14. no hubo navegador, upload real ni cambios backend/infra.

## Salida final

Devuelve únicamente:

1. Causa exacta del `415`.
2. Archivo/línea corregida.
3. Cómo queda construido ahora DELETE.
4. Tests del DELETE.
5. Cambio exacto de UX create/edit.
6. Comportamiento tras create completo.
7. Comportamiento tras fallo parcial.
8. Cómo se evita duplicar Product.
9. Tests UX añadidos.
10. Total final de tests.
11. Resultados lint/typecheck/build/diff-check.
12. Archivos modificados.
13. Estado de fixtures existentes.
14. Confirmación de que no usaste navegador.
15. Confirmación de que no hiciste upload real.
16. Confirmación de que no hiciste commit/push/PR.
17. Qué debe validar manualmente el usuario después.

No muestres secretos.
