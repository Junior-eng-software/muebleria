# Prompt Codex Sprint 1 — Paso 12B.2 — E2E Product Core en producción

**Herramienta:** Codex  
**Config:** esfuerzo High · verificación E2E productiva controlada · sin cambios de código.

## Objetivo

Validar de punta a punta en producción el Product Core ya desplegado y la migración `20260926175237_AddProductCore` ya aplicada en Neon.

Este paso debe probar exclusivamente el backend productivo real mediante HTTP contra:

`https://muebleria-api-7gde.onrender.com`

Debe cubrir:

- autenticación Admin;
- CRUD de Product;
- JSONB dinámico por Category;
- slug global;
- cambio de CategoryId con revalidación completa;
- bloqueo de AttributeDefinition en uso;
- bloqueo de soft delete de Category con Products activos;
- comportamiento después de soft-delete de Product.

No modificar código, migraciones, frontend, BFF, Cloudinary, Render, Vercel ni Neon schema.

---

## 0. Estado confirmado

Antes de este paso ya se verificó:

- PR #14 Product Core fusionado;
- PR #15 integridad Category/Product fusionado;
- CI verde;
- `20260926175237_AddProductCore` aplicada exactamente una vez en Neon Production;
- `Products.Attributes` es `jsonb`;
- existe índice GIN;
- existe índice por `CategoryId`;
- `Slug` tiene índice único global;
- FK Product → Category usa `ON DELETE RESTRICT`;
- tablas/datos previos permanecieron intactos;
- `/health` respondió `200 healthy`;
- `Products` tenía 0 filas inmediatamente después de la migración.

US-10 sigue EN PROGRESO.

---

## 1. Precondiciones

Antes de crear datos:

1. Comprueba `GET /health` → `200`.
2. Verifica que los endpoints `/api/v1/admin/products` están disponibles en el backend desplegado.
3. Usa la autenticación Admin productiva ya existente de forma segura.
4. No muestres ni persistas password, JWT, cookies o connection strings.
5. Si las credenciales Admin no están disponibles de forma segura en el entorno, DETENTE y pide al usuario configurar las variables locales necesarias; nunca pidas que pegue secretos en el chat.
6. Usa un cookie jar/almacenamiento temporal si el contrato de auth lo requiere y destrúyelo al finalizar.
7. No automatices dashboards de Render/Neon/Vercel.

Si los endpoints Product no están disponibles o parecen corresponder a una versión anterior del backend, DETENTE. No hagas deploy manual.

---

## 2. Datos E2E dedicados

No uses ni modifiques Categories reales existentes.

Crea datos dedicados, con slugs claramente identificables y únicos.

Usa como base:

### Category A

- Name: `E2E US10 Core A`
- Slug: `e2e-us10-core-a-20260926`

AttributeDefinitions:

- `material` — Name `Material` — Text — IsFilterable true
- `disponible` — Name `Disponible` — Boolean — IsFilterable true
- `precio-base` — Name `Precio base` — Number — IsFilterable false

### Category B

- Name: `E2E US10 Core B`
- Slug: `e2e-us10-core-b-20260926`

AttributeDefinitions:

- `ancho` — Name `Ancho` — Number — IsFilterable true
- `tapizado` — Name `Tapizado` — Boolean — IsFilterable true

### Product principal

- Name: `Producto E2E US10`
- Slug: `producto-e2e-us10-20260926`
- Description: texto plano corto, sin HTML
- CategoryId: Category A
- Attributes:
  - `material`: `"Nogal"`
  - `disponible`: `true`
  - `precio-base`: `850.5`

Registra los UUID devueltos.

No reutilices estos slugs si ya existen. Si cualquiera ya existe por una ejecución previa, añade un sufijo corto determinista y reporta el slug final usado.

---

## 3. Autenticación

Valida:

1. login Admin exitoso;
2. acceso autenticado a GET de Products;
3. una petición anónima a un endpoint admin Product devuelve `401`.

No cierres sesión hasta terminar todas las pruebas.

No pruebes BFF/CSRF en este paso: se está verificando el backend directo.

---

## 4. Crear Categories y atributos E2E

Crea Category A y Category B mediante los endpoints administrativos reales de Category.

Crea sus AttributeDefinitions según el bloque 2.

Verifica status y respuesta después de cada operación.

Si falla la creación de alguno de estos datos:

- no continúes a Product;
- reporta el error;
- no intentes modificar schema ni código.

---

## 5. Crear Product válido

Crea el Product principal bajo Category A.

Esperado:

- `201 Created`;
- UUID válido;
- CategoryId correcto;
- Attributes conserva tipos JSON:
  - material string;
  - disponible boolean;
  - precio-base number.

Después:

- GET detalle por UUID → `200`;
- confirma Name, Slug, Description, CategoryId y Attributes;
- GET colección administrativa → `200` y el producto aparece.

---

## 6. Validación semántica negativa de Attributes

Sin alterar el Product principal, ejecuta requests separados de creación con slugs de prueba distintos.

### 6.1 Key desconocida

Category A + Attributes con:

- `material`: `"Nogal"`
- `desconocida`: `"x"`

Esperado:

`400`

No debe persistirse Product.

### 6.2 Number enviado como string

`precio-base`: `"850.5"`

Esperado:

`400`

### 6.3 Boolean enviado como string

`disponible`: `"true"`

Esperado:

`400`

### 6.4 null

Cualquier key definida con `null`.

Esperado:

`400`

### 6.5 array

Cualquier key definida con array.

Esperado:

`400`

### 6.6 object

Cualquier key definida con objeto anidado.

Esperado:

`400`

### 6.7 Key definida omitida

Crea un Product temporal con solo:

- `material`: `"Roble"`

y sin `disponible` ni `precio-base`.

Esperado:

`201`

Después soft-delete únicamente este Product temporal y confirma `204`.

No necesitas reutilizar su slug.

---

## 7. Slug global reservado

Intenta crear otro Product activo con:

`Slug = producto-e2e-us10-20260926`

Esperado:

`409 Conflict`

No debe crearse.

La verificación de reserva después de soft-delete del Product principal se realizará al final.

---

## 8. AttributeDefinition usado por Product activo

Con el Product principal todavía activo en Category A:

### 8.1 Retirar `material`

Intenta DELETE del AttributeDefinition `material`.

Esperado:

`409 Conflict`

Verifica que:

- Product permanece activo;
- `material` sigue existiendo en Category A.

### 8.2 Cambiar DataType de `material`

Intenta cambiar Text → Number.

Esperado:

`409 Conflict`

Después GET de Category A:

- `material` sigue siendo Text.

### 8.3 Cambiar Name

Actualiza:

`Material` → `Material principal`

sin cambiar Key ni DataType.

Esperado:

`200`

### 8.4 Cambiar IsFilterable

Cambia IsFilterable de `material`.

Esperado:

`200`

Verifica tras GET que ambos cambios inocuos persistieron.

---

## 9. Bloqueo de soft delete de Category con Product activo

Con el Product principal todavía asociado a Category A:

DELETE Category A.

Esperado:

`409 Conflict`

Verifica:

- Category A continúa activa;
- Product continúa activo;
- no hubo cascade.

---

## 10. Cambio de CategoryId y revalidación total

### 10.1 Cambio inválido conservando atributos de A

Actualiza Product principal para usar Category B, pero envía todavía:

- `material`
- `disponible`
- `precio-base`

Esperado:

`400`

Verifica que el Product continúa asociado a Category A y sus datos previos permanecen intactos.

### 10.2 Cambio válido

Actualiza Product principal a Category B con Attributes:

- `ancho`: `180`
- `tapizado`: `false`

y conserva Name/Slug/Description válidos.

Esperado:

`200`

GET detalle:

- CategoryId = Category B;
- Attributes contiene `ancho` number;
- Attributes contiene `tapizado` boolean;
- no quedan `material`, `disponible` ni `precio-base`.

No debe existir limpieza silenciosa: el éxito se obtiene porque el request envía explícitamente el conjunto válido nuevo.

---

## 11. Category A después de reasignar Product

Ahora Category A ya no tiene Products activos asociados.

DELETE Category A.

Esperado:

`204 No Content`

Confirma que deja de aparecer en consultas normales de Categories.

No hagas hard delete.

---

## 12. Editar Product principal

Antes de eliminarlo, realiza una actualización normal conservando Category B:

- Name: `Producto E2E US10 Editado`
- misma Slug;
- Description: `Descripción E2E editada`
- Attributes:
  - `ancho`: `200`
  - `tapizado`: `true`

Esperado:

`200`

GET detalle confirma persistencia.

---

## 13. Soft delete de Product principal

DELETE Product principal.

Esperado:

`204 No Content`

Después:

- GET detalle normal → `404` o comportamiento equivalente de recurso no disponible;
- GET colección normal no debe mostrarlo.

No hagas hard delete.

---

## 14. Slug reservado después del soft delete

Después de soft-delete del Product principal, intenta crear un nuevo Product bajo Category B con:

`Slug = producto-e2e-us10-20260926`

y Attributes válidos de Category B.

Esperado:

`409 Conflict`

Esto confirma que el índice global sigue reservando el slug aunque la fila esté soft-deleted.

---

## 15. Product soft-deleted no bloquea Category

Con el Product principal ya soft-deleted y todavía referenciando Category B:

DELETE Category B.

Esperado:

`204 No Content`

Esto debe confirmar la regla implementada en PR #15:

- Products activos bloquean;
- Products soft-deleted no bloquean.

No debe existir cascade físico.

---

## 16. Estado final esperado

Al terminar:

- Category A soft-deleted;
- Category B soft-deleted;
- Product principal soft-deleted;
- Product temporal de key omitida soft-deleted;
- Products inválidos nunca persistidos;
- no quedan Products activos E2E;
- no quedan Categories E2E activas;
- no se hicieron hard deletes;
- slugs E2E quedan reservados por diseño.

No elimines físicamente estos datos desde SQL.

No manipules `IsDeleted` directamente en Neon.

---

## 17. Logout

Haz logout Admin al finalizar.

Valida:

- logout exitoso;
- posterior acceso autenticado usando la sesión/cookie anterior falla con `401` según el contrato directo del backend.

Destruye cualquier cookie jar/archivo temporal de credenciales.

---

## 18. Verificación en Neon — solo lectura y sin secretos

Si la conexión segura de Neon utilizada en 12B.1 sigue disponible, realiza una comprobación read-only final.

Sin alterar datos, confirma:

- no hay Products E2E activos;
- las filas E2E soft-deleted existen;
- `Attributes` de las filas persistidas siguen siendo JSONB;
- no hubo hard deletes inesperados.

No es obligatorio imprimir JSON completo si contiene información innecesaria.

No muestres connection string.

---

## 19. Incidencias

Ante cualquier status inesperado:

1. detente en esa subprueba;
2. registra método, endpoint, status y cuerpo sanitizado;
3. verifica el estado actual mediante GET;
4. no intentes "arreglar" producción;
5. no edites código;
6. no cambies datos directamente por SQL para forzar el resultado.

Si el fallo deja un dato E2E activo, reporta exactamente cuál queda pendiente de limpieza lógica.

---

## 20. No modificar repositorio

Este paso es E2E operacional.

NO:

- editar `PROGRESS.md`;
- modificar código;
- crear commits;
- crear ramas;
- crear PR;
- generar migraciones;
- hacer deploy.

La documentación se hará después de validar el resultado completo.

---

## 21. Fuera de alcance

NO probar ni implementar:

- BFF Next.js;
- CSRF del frontend;
- UI Product;
- Antigravity;
- ProductPhoto;
- Cloudinary;
- uploads;
- límites de imágenes;
- US-11;
- catálogo público;
- filtros públicos;
- WhatsApp;
- SEO;
- ISR.

---

## 22. Criterios de terminación

12B.2 termina solo si se verifica:

1. Admin puede operar Product.
2. anónimo recibe 401.
3. Product válido crea 201.
4. GET detalle/colección funciona.
5. JSON string/number/boolean se conserva correctamente.
6. unknown key → 400.
7. Number como string → 400.
8. Boolean como string → 400.
9. null → 400.
10. array → 400.
11. object → 400.
12. keys definidas omitidas son válidas.
13. duplicate slug activo → 409.
14. retirar AttributeDefinition usado → 409.
15. cambiar DataType usado → 409.
16. Name/IsFilterable sí se pueden editar.
17. delete Category con Product activo → 409.
18. cambio CategoryId incompatible → 400 y no muta Product.
19. cambio CategoryId válido → 200 y persiste el nuevo conjunto completo.
20. Category sin Products activos puede soft-delete → 204.
21. edición Product persiste.
22. Product soft-delete → 204.
23. Product soft-deleted desaparece de queries normales.
24. slug de Product soft-deleted sigue reservado → 409.
25. Product soft-deleted no bloquea delete de Category → 204.
26. no quedan datos E2E activos.
27. logout invalida la sesión.
28. no hubo cambios de código/schema/deploy.

---

## Salida final de Codex

Devuelve únicamente:

1. Estado inicial de health y disponibilidad de endpoints Product.
2. Resultado de autenticación Admin/anónimo.
3. UUID/slugs E2E usados, sin secretos.
4. Tabla compacta textual de cada prueba: operación → status esperado → status obtenido → PASS/FAIL.
5. Confirmación de tipos JSONB válidos.
6. Resultado de validaciones negativas.
7. Resultado de slug duplicado y slug reservado tras soft delete.
8. Resultado de las restricciones AttributeDefinition/Product.
9. Resultado de delete Category con Product activo.
10. Resultado del cambio de CategoryId inválido y válido.
11. Resultado de soft deletes y estado final E2E.
12. Resultado del logout.
13. Confirmación de que no se modificó código, schema, Render, Vercel ni migraciones.
14. Cualquier incidencia que bloquee avanzar a ProductPhoto/Cloudinary.

No muestres passwords, tokens, cookies, connection strings ni secretos.
