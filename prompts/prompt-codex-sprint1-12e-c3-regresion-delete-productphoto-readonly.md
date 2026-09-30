# Prompt Codex Sprint 1 — Paso 12E-C3 — Regresión DELETE + UX ProductPhoto persistida

**Herramienta:** Codex  
**Config:** esfuerzo Medium · parche frontend/BFF pequeño · sin navegador.

## Objetivo

Cerrar técnicamente los dos pendientes restantes de 12E-C sin ampliar alcance:

1. Convertir en prueba de regresión el bug real de `DELETE ProductPhoto` que devolvía `415 BODY_NOT_ALLOWED` aunque el navegador enviara un DELETE vacío.
2. Corregir la UX de `Parte (opcional)` y `Orden` en fotografías ya persistidas para que no parezcan campos editables cuando el backend no tiene endpoint de actualización de ProductPhoto.

## Estado manual ya validado

Smoke manual final:

- Foto ausente tras reload: sí.
- Create muestra `Crear producto`: sí.
- Create completo redirige a `/admin/products`: sí.
- Edit muestra `Guardar cambios`: sí.
- Update persiste tras reload: sí.
- Cleanup Product original: 204.
- Cleanup Product temporal: 204.
- Cleanup Category: 204.
- Errores de consola: no.

Importante: al guardar cambios en modo edición, permanecer en la página de edición es aceptado y NO debe cambiarse en este paso. No añadas redirección tras UPDATE. Conserva feedback de éxito existente si lo hay.

## Bug real ya diagnosticado y corregido manualmente

Archivo:

`frontend/app/api/admin/products/proxy.ts`

La condición defectuosa era:

```ts
if (request.method === "DELETE" && request.body !== null) {
  return noStoreError(415, "BODY_NOT_ALLOWED");
}
```

En Next/Fetch, `request.body` puede existir como `ReadableStream` aunque tenga 0 bytes, por lo que un DELETE vacío era rechazado.

La corrección manual aplicada y validada con DELETE real `204` fue:

```ts
if (request.method === "DELETE") {
  const body = await request.clone().arrayBuffer();

  if (body.byteLength > 0) {
    return noStoreError(415, "BODY_NOT_ALLOWED");
  }
}
```

No reviertas ni reemplaces esta solución por una comprobación de `request.body !== null`.

## 1. Test de regresión obligatorio

Añade una prueba que reproduzca exactamente el caso que escapó a los tests anteriores:

- Request DELETE con `ReadableStream`/body representado por Fetch pero con **0 bytes reales**.
- Debe atravesar el proxy y NO producir `BODY_NOT_ALLOWED`.
- Debe reenviarse al backend sin body.
- Debe conservar `204`.

Añade además una prueba complementaria:

- DELETE con bytes reales en el body.
- Debe devolver `415`.
- Código `BODY_NOT_ALLOWED`.
- No debe llamar al backend.

Si los helpers actuales permiten expresar el caso sin fabricar internals irreales, usa `new Request(...)` real de la plataforma de tests.

No cambies backend.

## 2. ProductPhoto persistida: solo lectura clara

Contexto:

- `ProductPhoto` persistida tiene `PartLabel` y `SortOrder`.
- El backend actual permite registrar/listar/eliminar, pero no actualizar esos metadatos.
- En 12E-B mock eran editables.
- En 12E-C una foto ya persistida quedó visualmente como input pero no acepta teclado, lo que confunde.

Corrige solamente la presentación:

### Foto pendiente/local antes de persistir
Mantén:
- `Parte (opcional)` editable.
- `Orden` editable/reordenable según la UX actual.

### Foto persistida
No mostrar controles que parezcan editables.

Presenta claramente como información de solo lectura:
- `Parte` + valor; si está vacío, `Sin especificar`.
- `Orden` + valor.

No agregues endpoint PUT/PATCH de ProductPhoto.
No agregues edición simulada.
No cambies el contrato backend.
No cambies Cloudinary.

Mantén disponible la acción real:
- `Eliminar fotografía`.

Preserva responsive, accesibilidad y baseline visual de PR #21.

## 3. Tests UI obligatorios

Añade/corrige pruebas para demostrar:

1. foto local pendiente mantiene input editable de `Parte (opcional)`;
2. foto persistida no expone ese valor como textbox editable;
3. foto persistida muestra `Parte`;
4. muestra valor o `Sin especificar`;
5. muestra `Orden`;
6. `Eliminar fotografía` sigue disponible;
7. estados uploading/error existentes no se rompen.

## 4. No tocar

NO navegador.
NO login.
NO upload real.
NO crear fixtures.
NO modificar backend.
NO modificar Neon/Render/Cloudinary.
NO cambiar navegación post-UPDATE.
NO rediseñar formulario.
NO tocar lógica create/edit que ya pasó smoke.
NO limpiar datos: fixtures ya fueron eliminados manualmente.

## 5. Calidad

Ejecuta:

- `pnpm lint`;
- `pnpm test`;
- `pnpm exec tsc --noEmit --incremental false`;
- `pnpm build`;
- `git diff --check`.

## 6. Git

NO commit.
NO push.
NO PR todavía.

Deja el árbol listo para revisión final.

No incluyas los archivos de prompts en el commit de código futuro salvo instrucción explícita; históricamente se rastrean aparte.

## Criterios de aceptación

1. El fix manual de `proxy.ts` permanece.
2. Existe test que habría fallado con `request.body !== null`.
3. DELETE vacío permite `204`.
4. DELETE con bytes reales sigue rechazado con `BODY_NOT_ALLOWED`.
5. Foto persistida no parece editable.
6. Foto pendiente sigue editable.
7. No existe nuevo endpoint ProductPhoto update.
8. Edit save sigue permaneciendo en la pantalla.
9. Todos los checks pasan.
10. No hubo navegador ni acciones externas.

## Salida final

Devuelve únicamente:

1. Test exacto añadido para el DELETE vacío.
2. Test exacto añadido para DELETE con body real.
3. Confirmación de que el fix manual de `proxy.ts` se conservó.
4. Cambio visual de ProductPhoto persistida.
5. Cómo queda ProductPhoto pendiente.
6. Tests UI añadidos/corregidos.
7. Total final de tests.
8. Resultado de lint.
9. Resultado de TypeScript.
10. Resultado de build.
11. Resultado de `git diff --check`.
12. Archivos modificados.
13. Confirmación de que no cambiaste navegación post-UPDATE.
14. Confirmación de que no tocaste backend/infra.
15. Confirmación de que no usaste navegador.
16. Confirmación de que no hiciste commit/push/PR.
17. Qué queda pendiente antes del commit final.
