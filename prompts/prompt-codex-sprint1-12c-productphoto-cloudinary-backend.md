# Prompt Codex Sprint 1 — Paso 12C — ProductPhoto + Cloudinary backend

**Herramienta:** Codex  
**Config:** esfuerzo High · backend/dominio/infraestructura/seguridad externa/migración.

## Objetivo

Continuar US-10 implementando el backend de fotos de producto mediante `ProductPhoto` + Cloudinary, manteniendo el flujo definido por la arquitectura:

**browser → Cloudinary directamente mediante firma temporal generada por backend → backend registra únicamente metadatos de la foto.**

Este paso NO implementa todavía BFF ni UI.

Debe dejar listo:

- entidad hija `ProductPhoto`;
- persistencia y soft delete;
- orden de fotos;
- etiqueta opcional de parte;
- máximo 8 fotos activas por Product;
- validación de formatos/tamaño;
- endpoint backend para generar parámetros/firma de upload;
- endpoint para registrar metadatos del upload completado;
- idempotencia por `PublicId`;
- lectura/listado y soft delete de fotos;
- integración Cloudinary encapsulada en Infrastructure;
- migración EF Core;
- pruebas;
- documentación de Product Core ya validado en producción.

---

## 0. Estado previo confirmado

Antes de este ticket:

- Product Core está fusionado en `main`.
- PR #15 de integridad Category/Product está fusionado.
- `20260926175237_AddProductCore` está aplicada en Neon Production.
- E2E Product Core productivo completado con todos los casos PASS.
- `Products.Attributes` es `jsonb`.
- slug global, GIN, cambio de CategoryId, restricciones AttributeDefinition/Product y Category/Product fueron verificados en producción.
- US-10 continúa EN PROGRESO.
- ProductPhoto/Cloudinary todavía no existen funcionalmente.

No vuelvas a implementar ni alterar Product Core salvo integración mínima necesaria con ProductPhoto.

---

## 1. Precondiciones

Antes de modificar:

1. Cambia a `main`.
2. `git fetch origin`.
3. `git pull --ff-only origin main`.
4. Confirma working tree limpio.
5. Lee `AGENTS.md`.
6. Lee `PROGRESS.md`.
7. Inspecciona:
   - `Product`;
   - `IProductRepository`;
   - configuración EF de Product;
   - patrones de endpoints Admin;
   - excepciones/mapeo HTTP;
   - Options/configuración externa existentes;
   - tests Domain/Application/API/Infrastructure.
8. Confirma que la migración Product Core está presente y no la modifiques.

Crea rama:

`feat/us10-product-photos-cloudinary`

No hagas merge.

---

## 2. Fuente de verdad arquitectónica

Respeta:

- `Product` es aggregate root.
- `ProductPhoto` es **entidad hija**, no owned value object.
- relación `Product (1) → (N) ProductPhoto`.
- `ProductPhoto` usa soft delete `IsDeleted` + `DeletedAt`.
- Application define puertos/casos de uso.
- Infrastructure implementa Cloudinary.
- API permanece delgada.
- backend NO recibe ni proxifica binarios de imagen.
- navegador sube directamente a Cloudinary con autorización temporal firmada por backend.
- backend persiste URL/`public_id` y metadatos propios, no el archivo.
- `DbContext` sigue siendo Unit of Work.
- no CQRS/MediatR.
- no GenericRepository.

No conviertas ProductPhoto en agregado independiente.

---

## 3. Contrato de ProductPhoto

Modela `ProductPhoto` al menos con:

- `Id` UUID/Guid;
- `ProductId` UUID/Guid;
- `SecureUrl`;
- `PublicId`;
- `PartLabel` opcional;
- `SortOrder`;
- `IsDeleted`;
- `DeletedAt`.

### Reglas

- `PublicId` requerido.
- `SecureUrl` requerido y HTTPS.
- `PartLabel` opcional.
- `SortOrder` entero no negativo.
- máximo **8 ProductPhoto activas por Product**.
- Product soft-deleted/no disponible no acepta nuevas fotos.
- ProductPhoto eliminada lógicamente no cuenta para el límite de 8.

No agregues:

- caption complejo;
- alt SEO definitivo;
- width/height persistentes salvo que resulten estrictamente necesarios para seguridad/verificación;
- transformación permanente;
- portada especial;
- variantes;
- tags Cloudinary;
- carpetas editables por usuario.

Si el código actual necesita una navegación interna `Product.Photos`, impleméntala respetando el agregado.

---

## 4. Formatos y tamaño MVP

Formatos permitidos:

- JPEG/JPG;
- PNG;
- WebP.

Tamaño máximo:

- **10 MB por archivo**.

El backend debe rechazar la solicitud de firma si los metadatos declarados indican:

- MIME no permitido;
- extensión/formato no permitido cuando aplique;
- tamaño <= 0;
- tamaño > 10 MB.

No aceptar SVG, GIF, AVIF, PDF ni archivos genéricos en este ticket.

### Importante

No confundas validar metadatos declarados antes de firmar con verificar el archivo real.

Después del upload, el registro de la foto no debe confiar ciegamente en metadatos arbitrarios enviados por cliente.

Usa capacidades oficiales de Cloudinary para verificar de manera razonable que el resultado registrado corresponde a un upload válido/firma válida o a un asset real de la cuenta, sin descargar/proxificar el binario.

Inspecciona la versión real del SDK/documentación disponible antes de elegir el mecanismo. No inventes métodos del SDK.

---

## 5. Configuración y secretos

Cloudinary pertenece al backend ASP.NET/Render.

Usa Options fuertemente tipadas o la convención ya existente.

Configuración equivalente requerida:

- Cloud name;
- API key;
- API secret.

En .NET local:

- preferir User Secrets o variables de entorno.

En producción:

- serán secretos de Render.

Nunca:

- incluir API secret en respuesta HTTP;
- incluir API secret en frontend;
- incluir API secret en logs;
- commitear credenciales;
- reutilizar `CSRF_SECRET`;
- guardar secretos en `PROGRESS.md`.

La API key pública puede formar parte de los parámetros de upload si Cloudinary la necesita; la API secret nunca sale del backend.

---

## 6. Puerto de Application para Cloudinary

La arquitectura contempla un puerto como `IImageStorage`.

Inspecciona si ya existe.

- Si existe, extiéndelo mínimamente.
- Si no existe, créalo en Application.

Debe expresar capacidades del caso de uso, no detalles accidentales del SDK.

Como mínimo debe permitir obtener una autorización/firma temporal de upload y verificar el resultado registrado de manera segura.

La implementación Cloudinary vive en Infrastructure.

No referencies tipos `CloudinaryDotNet` desde Domain/Application.

---

## 7. Flujo de upload firmado

Implementa un endpoint Admin para solicitar autorización temporal de upload.

Ruta exacta: sigue las convenciones existentes. Una opción coherente es:

`POST /api/v1/admin/products/{productId}/photos/upload-signature`

No fuerces esta ruta si el proyecto ya tiene una convención mejor; documenta la elegida.

### Request mínimo

Debe permitir al servidor validar antes de firmar:

- `contentType`;
- `sizeBytes`;
- opcionalmente nombre/extensión original si es útil para validación.

No se recibe archivo.

### Validaciones

Antes de generar firma:

- Product existe y está activo;
- Product tiene menos de 8 fotos activas;
- `contentType` permitido;
- `sizeBytes` válido;
- configuración Cloudinary completa.

### Respuesta

Devuelve solamente lo necesario para que el navegador haga el upload directo, por ejemplo según el contrato real de Cloudinary:

- cloud name;
- API key si corresponde;
- timestamp;
- signature;
- parámetros firmados;
- endpoint/upload URL derivable o segura;
- folder/prefix fijo si se decide usarlo.

No expongas secret.

### Carpeta

Usa una carpeta/prefix controlado por servidor y estable, por ejemplo derivado de entorno/ProductId.

El cliente NO debe poder elegir libremente una carpeta arbitraria.

No uses el nombre del usuario como path.

---

## 8. Restricción temporal de la firma

La autorización debe ser temporal.

Usa el timestamp/semántica estándar de Cloudinary y no inventes un token paralelo.

No construyas criptografía casera.

No almacenes firmas en base de datos.

No permitas que el cliente firme parámetros arbitrarios no previstos.

---

## 9. Upload directo

El backend NO implementa endpoint multipart para recibir la imagen.

NO usar:

- `IFormFile`;
- buffering del archivo;
- streaming browser → API → Cloudinary;
- base64 de imágenes;
- almacenamiento temporal en API.

El flujo será implementado en BFF/UI más adelante.

En este paso basta con producir un contrato backend testeable y documentado.

---

## 10. Registro de foto después del upload

Implementa endpoint Admin para registrar la foto ya subida.

Ruta conceptual:

`POST /api/v1/admin/products/{productId}/photos`

Request mínimo:

- `publicId`;
- `secureUrl`;
- datos/firmas verificables del resultado Cloudinary que el mecanismo oficial necesite;
- `partLabel` opcional;
- `sortOrder`.

No aceptes que el cliente registre cualquier URL externa.

El backend debe verificar razonablemente el resultado/asset contra Cloudinary antes de persistir.

### Reglas

- Product activo requerido.
- Asset debe corresponder a la cuenta/configuración esperada.
- URL debe ser HTTPS.
- formato real/verificado permitido.
- tamaño real/verificado <= 10 MB cuando Cloudinary exponga ese dato de forma confiable.
- no superar 8 fotos activas.
- `SortOrder >= 0`.

Si la verificación oficial disponible no expone alguno de estos datos sin una llamada extra, elige la alternativa mínima segura y explica exactamente qué se valida.

No descargues el binario.

---

## 11. Idempotencia por PublicId

El registro debe ser idempotente respecto de `PublicId`.

Problema que debe resolver:

1. Cloudinary recibe el archivo.
2. backend registra ProductPhoto.
3. la respuesta HTTP se pierde.
4. cliente reintenta el mismo POST.

El retry NO debe crear una segunda ProductPhoto.

### Comportamiento

Para el mismo Product + mismo `PublicId` ya activo:

- devolver el recurso existente o una respuesta idempotente coherente;
- no insertar duplicado;
- no consumir un segundo cupo del límite de 8.

Añade una restricción de base de datos adecuada para impedir duplicación por carrera.

Decide si la unicidad correcta es global por `PublicId` o compuesta por Product/PublicId según las garantías reales de Cloudinary. Justifica la opción.

No dependas únicamente de `AnyAsync` sin constraint de DB.

Si existe una fila soft-deleted con ese `PublicId`, NO la restaures silenciosamente. Define comportamiento determinista y documentado; preferencia MVP: mantenerlo reservado y devolver conflicto/estado coherente, salvo que la semántica real de Cloudinary exija otra cosa.

---

## 12. Listado/detalle de fotos

Expón lectura Admin mínima para soportar la futura UI.

Debe permitir obtener las fotos activas de Product:

- ordenadas por `SortOrder`;
- con desempate determinista;
- excluyendo soft-deleted.

Puede integrarse al DTO detalle de Product o existir endpoint dedicado según el diseño actual.

Evita duplicar contratos innecesariamente.

US-11 no se implementa aquí.

---

## 13. Soft delete de ProductPhoto

Implementa operación Admin para eliminar lógicamente una foto.

Ruta conceptual:

`DELETE /api/v1/admin/products/{productId}/photos/{photoId}`

Esperado:

- `204`;
- `IsDeleted = true`;
- `DeletedAt = UTC`.

### Cloudinary lifecycle

**NO destruyas el asset remoto de Cloudinary al hacer soft delete.**

Motivo: el proyecto usa soft delete y la fila debe conservar capacidad futura de recuperación/auditoría.

No implementes restore todavía.

No implementes job de purga.

No implementes garbage collector de Cloudinary.

Documenta como deuda operativa futura que los assets eliminados lógicamente pueden requerir limpieza/purga posterior.

---

## 14. Orphan uploads

Caso:

- upload a Cloudinary termina bien;
- registro ProductPhoto falla permanentemente.

Para este MVP:

- NO construir job de reconciliación;
- NO crear cola/background worker;
- NO crear tabla de uploads pendientes.

La estrategia aceptada es:

- registro idempotente;
- futura UI podrá reintentar el POST de registro;
- un huérfano excepcional puede limpiarse manualmente;
- documentarlo como riesgo/deuda operativa.

No intentes resolverlo fuera de alcance.

---

## 15. Soft delete de Product con fotos activas

Define comportamiento consistente con el agregado.

Al soft-delete de Product:

- NO hard-delete ProductPhoto;
- NO destruir assets Cloudinary.

Inspecciona el diseño actual y elige la opción mínima coherente:

- preferencia: las fotos pueden permanecer físicamente como filas, pero al consultar mediante Product normal no deben quedar accesibles como recurso activo independiente.

Si decides cascada de soft delete explícita en Application para las fotos, justifica por qué es necesaria.

NO uses cascade físico de DB.

No introduzcas comportamiento que imposibilite una futura papelera/restauración.

---

## 16. Persistencia EF Core

Añade tabla/entidad `ProductPhoto` según naming real.

Debe incluir:

- PK UUID;
- FK `ProductId`;
- `SecureUrl`;
- `PublicId`;
- `PartLabel`;
- `SortOrder`;
- `IsDeleted`;
- `DeletedAt`.

Añade:

- índice `ProductId`;
- índice útil para orden si corresponde;
- constraint/índice único para idempotencia `PublicId`;
- query filter global para soft delete.

FK hacia Product:

- sin cascade físico destructivo;
- behavior restrictivo/no-action coherente con el modelo.

No modifiques la migración `AddProductCore`.

---

## 17. Migración

Genera una nueva migración descriptiva, por ejemplo equivalente a:

`AddProductPhotos`

Inspecciona el SQL.

Debe:

- crear ProductPhotos;
- FK no destructiva;
- índices;
- unique de idempotencia;
- sin tocar datos Product existentes;
- sin tocar Categories/AttributeDefinitions/Auth.

No aplicar a Neon Production en este paso.

Valida localmente:

- instalación desde cero;
- upgrade desde Product Core;
- PostgreSQL real.

---

## 18. Repository

`ProductPhoto` es hija del agregado Product.

No crees un GenericRepository.

Evita crear un repositorio independiente si `IProductRepository` puede manejar la colección/consultas sin degradar el diseño.

Si por persistencia/consultas necesitas un puerto específico para fotos, justifica por qué no rompe el aggregate boundary.

El caso de uso no debe depender de EF directamente.

---

## 19. Endpoints Admin esperados

Ajusta paths al estilo real del proyecto.

Capacidades mínimas:

- solicitar firma/autorización de upload;
- registrar ProductPhoto;
- listar/leer fotos activas del Product;
- soft-delete foto.

Todos requieren Admin.

Status orientativos:

- firma válida → `200`;
- registro nuevo → `201`;
- retry idempotente → `200` o `201` coherente/documentado;
- delete → `204`;
- Product/Photo inexistente → `404`;
- validación MIME/tamaño/orden → `400`;
- límite 8 → `409`;
- PublicId reservado/colisión incompatible → `409`;
- Cloudinary no configurado/indisponible → error controlado sin filtrar secretos.

No introduzcas semánticas HTTP arbitrarias si el proyecto ya estandariza otra respuesta.

---

## 20. Pruebas Domain

Añade pruebas para reglas puras relevantes de ProductPhoto:

- creación válida;
- PartLabel opcional;
- SortOrder no negativo según dónde viva la invariante;
- soft delete;
- relación con Product según estilo actual.

No pruebes Cloudinary en Domain.

---

## 21. Pruebas Application

Cubre al menos:

### Firma

- Product inexistente → error;
- Product soft-deleted → error;
- JPEG permitido;
- PNG permitido;
- WebP permitido;
- SVG rechazado;
- tamaño 0 rechazado;
- >10 MB rechazado;
- Product con 8 fotos activas → conflicto;
- fotos soft-deleted no cuentan para límite.

### Registro

- asset válido → ProductPhoto creada;
- Product inexistente → error;
- URL no HTTPS → error;
- resultado Cloudinary inválido/no verificable → rechazo;
- formato real no permitido → rechazo;
- tamaño real excedido cuando sea verificable → rechazo;
- SortOrder negativo → rechazo;
- novena foto → conflicto.

### Idempotencia

- mismo PublicId retry → no duplica;
- contador de fotos no aumenta;
- carrera/constraint se traduce a resultado coherente;
- PublicId incompatible/reservado produce conflicto según decisión.

### Soft delete

- foto existente → soft delete;
- desaparece de listado activo;
- no se invoca destrucción remota de Cloudinary.

---

## 22. Pruebas Infrastructure

No dependas del servicio Cloudinary real para la suite normal.

Usa mocks/fakes para Application y pruebas unitarias del adapter cuando sea posible.

Para Infrastructure:

- Options inválidas detectadas;
- firma se construye con parámetros esperados;
- API secret nunca forma parte de DTO/respuesta/log;
- verificación de resultado usa mecanismo oficial;
- manejo de error del SDK no filtra secret.

Si agregas una prueba de integración opcional con Cloudinary real, debe estar explícitamente separada y no ser requisito de CI sin secretos.

---

## 23. Pruebas API

Cubre:

- anónimo → `401`;
- firma válida → `200`;
- MIME/tamaño inválido → `400`;
- límite → `409`;
- registro válido → `201`;
- retry idempotente → respuesta definida;
- listado → `200`;
- delete → `204`;
- foto inexistente → `404`;
- no exposición de secret.

No pruebes BFF.

---

## 24. Configuración local y de producción

Añade placeholders/configuración sin secretos donde corresponda.

Documenta en `.env.example`, README operativo o mecanismo ya usado SOLO nombres de variables requeridas.

No pongas valores reales.

Si el naming sigue Options de ASP.NET, usa algo coherente como variables jerárquicas, pero inspecciona primero las convenciones del repo.

En salida final indica exactamente qué secretos deberá configurar el usuario manualmente en Render más adelante.

No automatices Render.

---

## 25. `PROGRESS.md`

Actualiza factual y mínimamente:

### Cierre Product Core

Registra que:

- migración Product Core fue aplicada y verificada en Neon Production;
- backend Render fue actualizado al commit que expone Products;
- E2E Product Core productivo pasó;
- no quedan datos E2E activos;
- Product Core queda validado en producción.

### 12C

Si todo local pasa:

- ProductPhoto backend implementado;
- Cloudinary signed direct-upload backend preparado;
- migración nueva creada pero NO aplicada a producción;
- BFF/UI/upload E2E real siguen pendientes;
- US-10 continúa EN PROGRESO.

Documenta además:

- soft delete de ProductPhoto no destruye asset Cloudinary;
- orphan excepcional se acepta temporalmente y se mitiga con registro idempotente/retry;
- purga/reconciliación automática queda fuera del MVP.

No reescribas Capacity Planning.

---

## 26. `AGENTS.md`

No añadas detalles circunstanciales.

Solo si no existe ya una regla equivalente, agrega una guardrail durable y breve:

- uploads de imágenes son directos browser→Cloudinary con firma backend;
- API nunca proxifica binarios ni expone Cloudinary API secret.

No dupliques reglas existentes.

---

## 27. Validaciones finales

Ejecuta:

- `dotnet restore`;
- `dotnet build --configuration Release`;
- suite backend completa;
- pruebas PostgreSQL pertinentes;
- migración desde cero;
- upgrade desde `AddProductCore`;
- formato;
- `git diff --check`.

Confirma:

- no frontend modificado;
- no BFF;
- no US-11;
- no migración aplicada a Neon;
- no deploy;
- no secretos;
- no API multipart;
- no destrucción remota en soft delete.

---

## 28. Git

Si todo pasa:

- commit sugerido:
  `feat(products): add cloudinary product photos`
- push;
- abre PR hacia `main`;
- no hagas merge.

No despliegues.

No apliques la migración productiva.

---

## 29. Criterios de terminación

12C termina localmente si:

1. ProductPhoto es entidad hija.
2. persiste SecureUrl/PublicId/PartLabel/SortOrder.
3. soft delete funciona.
4. límite 8 activo funciona.
5. JPEG/PNG/WebP y 10 MB están validados.
6. backend genera autorización temporal firmada.
7. API secret nunca sale del backend.
8. backend no recibe binarios.
9. registro verifica razonablemente el resultado Cloudinary.
10. registro es idempotente por PublicId con protección DB.
11. listado excluye soft-deleted y ordena.
12. soft delete no destruye Cloudinary.
13. orphan strategy queda documentada sin job extra.
14. migración nueva pasa desde cero y upgrade.
15. tests pasan.
16. Product Core queda documentado como validado en producción.
17. US-10 continúa EN PROGRESO.
18. no se aplicó migración a Neon.
19. no se implementó frontend/BFF/US-11.
20. PR queda abierto sin merge.

---

## Salida final de Codex

Devuelve únicamente:

1. Modelo final de ProductPhoto.
2. Flujo exacto de firma y registro.
3. Mecanismo usado para verificar el resultado/asset Cloudinary.
4. Regla de formatos/tamaño/límite.
5. Decisión de unicidad/idempotencia de PublicId.
6. Endpoints y status codes.
7. Comportamiento de soft delete local/remoto.
8. Migración generada e índices/constraints.
9. Configuración/variables que el usuario deberá definir manualmente más adelante en Render, sin valores.
10. Pruebas añadidas y resultados exactos.
11. Archivos principales modificados.
12. Estado de PROGRESS/AGENTS.
13. Rama, commit y PR.
14. Confirmación de que no hubo frontend, BFF, US-11, migración Neon ni deploy.
15. Riesgos pendientes antes de BFF/UI/E2E Cloudinary real.

No pegues archivos completos, secretos ni diffs extensos.
