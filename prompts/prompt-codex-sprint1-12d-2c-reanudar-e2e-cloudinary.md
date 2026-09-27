# Prompt Codex Sprint 1 — Paso 12D.2C — Reanudar E2E Cloudinary tras fix de firma

**Herramienta:** Codex  
**Config:** esfuerzo High · reanudación E2E productiva controlada · un solo retry de upload.

## Objetivo

Reanudar el Paso 12D.2 exactamente desde el punto donde falló el primer upload real, ahora que el fix de canonicalización de firma fue fusionado y desplegado.

No repetir las pruebas ya aprobadas salvo las precondiciones mínimas necesarias.

El flujo pendiente es:

**nueva firma → un upload directo → registro ProductPhoto → retry idempotente → listado → rechazo de metadata inválida → soft delete → comprobar asset remoto → PublicId reservado → cleanup lógico de Product/Category → logout.**

---

## 0. Estado confirmado

- PR #18 fue fusionado.
- Rama del fix eliminada.
- Render está Live en commit:

`4612da81d1264e96ae867672963fbb0c22941a24`

- Ese deploy debe contener el fix del PR #18:
  - canonicalización alfabética ordinal;
  - `overwrite`, `public_id`, `timestamp`;
  - sigue usando `CloudinaryDotNet.SignParameters`;
  - contrato HTTP sin cambios.
- `20260926201822_AddProductPhotos` ya está aplicada en Neon Production.
- Cloudinary ya está configurado en Render.
- No existe ProductPhoto registrada para los fixtures E2E actuales.

Fixtures que DEBEN reutilizarse:

### Category
- Id: `27b22d46-3301-4ae2-a272-342ad37ca26a`
- Slug: `e2e-cloudinary-us10-20260926-235237`

### Product
- Id: `a2173e68-22d7-4706-a742-13a6e18adbfb`
- Slug: `producto-e2e-cloudinary-20260926-235237`

Ambos siguen activos.

---

## 1. Precondiciones mínimas

Antes del retry:

1. Comprueba `/health` → `200 healthy`.
2. Verifica que `4612da8` contiene el fix del PR #18.
3. Comprueba que el endpoint de firma existe y anónimo devuelve `401`, no `404`.
4. Haz login Admin de forma segura → `200`.
5. Verifica por GET que:
   - Category E2E sigue activa;
   - Product E2E sigue activo;
   - Product tiene 0 fotos activas.
6. Si cualquiera de esos estados cambió inesperadamente, DETENTE.

No recrees Category/Product.

No vuelvas a ejecutar migraciones.

---

## 2. Fixture PNG

Genera nuevamente una imagen PNG válida, pequeña y temporal si ya no existe.

Requisitos:

- `image/png`;
- tamaño muy inferior a 10 MiB;
- fuera del repo o temporal;
- no usar datos personales;
- eliminar al final.

Puede ser el mismo fixture conceptual de 128 bytes u otro PNG mínimo válido.

Calcula el tamaño real.

---

## 3. Solicitar NUEVA firma válida

Solicita una nueva firma para el Product E2E:

- MIME `image/png`;
- tamaño real;
- nombre/extensión si el endpoint lo requiere.

Esperado:

`200`

Comprueba:

- `overwrite == "false"`;
- `timestamp` en segundos Unix;
- `publicId` emitido por servidor;
- `signature` presente;
- API secret ausente;
- `uploadUrl` presente;
- parámetros consistentes.

No reutilices la firma del intento fallido.

No muestres signature completa ni API key completa en el reporte.

---

## 4. Un solo retry de upload directo

Este paso está autorizado para **UN solo upload**.

Construye `multipart/form-data` exactamente con los valores devueltos por el backend.

Envía directamente a Cloudinary:

- `file`;
- `api_key`;
- `timestamp`;
- `public_id`;
- `overwrite`;
- `signature`.

Reglas:

- `overwrite` debe enviarse exactamente como `false` en minúsculas;
- no regeneres timestamp;
- no alteres public_id;
- no agregues extensión al public_id;
- no agregues parámetros opcionales no firmados;
- no envíes Cloudinary API secret.

Esperado:

`200`

Si vuelve a fallar:

- DETENTE;
- no hagas un segundo upload;
- conserva error sanitizado;
- no cambies código/configuración;
- reporta.

---

## 5. Validar respuesta Cloudinary

Si el upload devuelve `200`, verifica:

- `public_id`;
- `secure_url` HTTPS;
- `format = png`;
- `bytes` coherente;
- `version`;
- `signature`/metadata de respuesta si aplica.

No imprimas firma completa.

No registres la foto si la respuesta no es consistente.

---

## 6. Registrar ProductPhoto

Usa el endpoint real de registro:

- `publicId`/metadata derivada del upload;
- `secureUrl`;
- campos requeridos de verificación de respuesta;
- `PartLabel = "vista-frontal"`;
- `SortOrder = 0`.

Esperado:

`201 Created`

El backend debe verificar:

- firma/resultado;
- asset real mediante Cloudinary;
- cuenta/ruta;
- HTTPS;
- PNG;
- bytes <= 10 MiB.

Registra `photoId`.

Verifica por GET y, si es necesario, Neon read-only:

- existe exactamente una ProductPhoto activa;
- PublicId correcto;
- no hay duplicados.

---

## 7. Retry idempotente del registro

Repite exactamente el mismo POST de registro.

Esperado:

- respuesta idempotente definida por implementación, normalmente `200`;
- mismo recurso lógico;
- misma `photoId` o equivalencia demostrable;
- exactamente una fila ProductPhoto;
- no aumenta el conteo.

Si crea duplicado, FAIL y DETENTE.

---

## 8. Listado

GET fotos activas del Product.

Esperado:

`200`

Confirma:

- exactamente 1;
- `SecureUrl` coincide;
- `PublicId` coincide;
- `PartLabel = vista-frontal`;
- `SortOrder = 0`.

---

## 9. Rechazar metadata/URL arbitraria

Sin subir otra imagen:

intenta registrar una foto con:

- `publicId` ficticio;
- `secureUrl` externa como `https://example.com/fake.png`;
- datos de firma/metadata inválidos o inconsistentes.

Esperado:

- error controlado (`400`, `404` o equivalente según implementación);
- nunca `201`;
- ninguna fila adicional.

No uses una URL dañina.

---

## 10. Soft delete ProductPhoto

DELETE de la ProductPhoto real.

Esperado:

`204`

Después:

- listado → `200` con 0 fotos activas;
- Neon read-only confirma:
  - `IsDeleted = true`;
  - `DeletedAt` no nulo.

No hard delete.

---

## 11. Confirmar que el asset remoto sigue accesible

Después del soft delete local:

haz `HEAD` o `GET` sobre el `secure_url`.

Esperado:

- asset remoto sigue accesible (`200` o equivalente de delivery exitoso).

Esto confirma que el soft delete no destruye Cloudinary.

No purgues el asset.

---

## 12. PublicId reservado tras soft delete

Repite el POST de registro para el mismo `PublicId` ya soft-deleted.

Esperado:

- conflicto/resultado determinista según implementación;
- NO nueva fila activa;
- NO duplicado;
- NO restauración silenciosa.

Confirma que el PublicId permanece reservado globalmente.

---

## 13. Cleanup lógico de fixtures E2E

Ahora sí limpia los fixtures existentes mediante API.

### Product

DELETE Product E2E:

`a2173e68-22d7-4706-a742-13a6e18adbfb`

Esperado:

`204`

### Category

DELETE Category E2E:

`27b22d46-3301-4ae2-a272-342ad37ca26a`

Esperado:

`204`

porque ya no existe Product activo.

No hard delete.

No tocar SQL directamente.

---

## 14. Estado final

Confirma:

- Category E2E soft-deleted;
- Product E2E soft-deleted;
- ProductPhoto E2E soft-deleted;
- 0 Category E2E activa;
- 0 Product E2E activo;
- 0 ProductPhoto E2E activa;
- 1 asset Cloudinary E2E permanece remoto por diseño;
- no hay filas duplicadas por retry.

No destruyas ese asset en este paso.

---

## 15. Logout

Haz logout.

Esperado:

- `204`;
- reutilizar sesión anterior → `401`.

Elimina:

- cookie jar;
- fixture PNG;
- archivos temporales;
- respuestas temporales con tokens.

---

## 16. No modificar repositorio

Este paso es operacional.

NO:

- editar código;
- editar `PROGRESS.md`;
- editar `AGENTS.md`;
- crear branch;
- commit;
- PR;
- migración;
- deploy;
- cambiar Render;
- cambiar Cloudinary;
- cambiar Neon.

El repo debe quedar sin cambios nuevos.

---

## 17. Incidencias

Ante cualquier status inesperado:

1. detente;
2. registra método/destino/status/body sanitizado;
3. verifica el estado por GET/read-only;
4. no reintentes upload más de una vez;
5. no repares producción;
6. no limpies datos si la incidencia exige análisis;
7. reporta exactamente qué fixture queda activo.

---

## 18. Criterios de terminación

12D.2C termina si:

1. health → 200;
2. endpoints ProductPhoto disponibles;
3. nueva firma → 200;
4. un único retry de upload → 200;
5. Cloudinary devuelve metadata válida;
6. registro backend → 201;
7. retry de registro no duplica;
8. listado muestra 1 foto;
9. metadata/URL arbitraria se rechaza;
10. soft delete foto → 204;
11. listado queda en 0 activas;
12. asset remoto sigue accesible;
13. PublicId soft-deleted sigue reservado;
14. Product soft-delete → 204;
15. Category soft-delete → 204;
16. no quedan fixtures E2E activos;
17. logout invalida sesión;
18. no hubo cambios de código/schema/config/deploy.

---

## Salida final de Codex

Devuelve únicamente:

1. Health y commit validado.
2. Estado inicial de fixtures.
3. Resultado de nueva firma.
4. Resultado del único retry de upload Cloudinary.
5. Metadata del upload: status, formato, bytes y PublicId sanitizado.
6. Resultado del registro ProductPhoto.
7. Resultado del retry idempotente y conteo final.
8. Resultado del listado.
9. Resultado del intento de metadata/URL arbitraria.
10. Resultado del soft delete ProductPhoto.
11. Confirmación de que el asset remoto siguió accesible.
12. Resultado de PublicId reservado tras soft delete.
13. Resultado del cleanup Product/Category.
14. Estado final de los tres fixtures.
15. Resultado de logout.
16. Confirmación de que no modificaste código, schema, Render, Vercel, Neon ni Cloudinary config.
17. Cualquier incidencia que bloquee pasar a BFF/UI.

Nunca muestres password, JWT, cookies, API secret, connection strings ni firmas completas.
