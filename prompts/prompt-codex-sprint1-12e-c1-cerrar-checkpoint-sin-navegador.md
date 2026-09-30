# Prompt Codex Sprint 1 — Paso 12E-C1 — Cerrar checkpoint sin navegador

Detén inmediatamente toda automatización de navegador para este ticket.

## Estado aceptado

- El Smoke A ya quedó aprobado:
  - login local;
  - validación inválida visible;
  - categorías/atributos reales;
  - creación real de Product;
  - persistencia tras recarga;
  - edición real;
  - persistencia tras recarga.
- El Smoke B de Cloudinary NO debe continuar en Codex.
- No hubo upload real con la imagen equivocada.
- La selección incorrecta fue descartada.
- El usuario realizará manualmente todas las pruebas de navegador restantes.
- La suite reportada está en 112/112 y lint, TypeScript y build están verdes.

## Instrucciones

1. No vuelvas a usar el navegador.
2. No solicites login, contraseña, selección de archivos ni interacción manual del usuario.
3. No hagas upload real a Cloudinary.
4. No vuelvas a crear fixtures E2E.
5. No cambies backend, migraciones, Neon, Render ni configuración Cloudinary.
6. Conserva todos los cambios de código actuales.
7. Ejecuta únicamente, si falta alguno, los checks terminales finales:
   - `pnpm lint`
   - `pnpm test`
   - `pnpm exec tsc --noEmit --incremental false`
   - `pnpm build`
   - `git diff --check`
8. No repitas checks que ya estén claramente completados salvo que sea necesario por cambios posteriores a esos checks.
9. Inspecciona `git status` y resume los archivos modificados.
10. Reporta los IDs/nombres de los fixtures locales creados durante Smoke A y si siguen activos, sin intentar limpiarlos mediante navegador.
11. No hagas commit, push ni PR todavía.
12. No edites más código salvo que uno de los checks terminales detecte un fallo directamente causado por los cambios actuales; si ocurre, detente y reporta antes de corregir.

## Salida final

Devuelve únicamente:

1. Estado actual de implementación 12E-C.
2. Checks finales y resultados.
3. Total final de pruebas.
4. Archivos modificados.
5. Estado de `git status`.
6. Fixtures locales creados y si siguen activos.
7. Qué parte del Smoke A quedó aprobada.
8. Qué parte del Smoke B queda pendiente para prueba manual del usuario.
9. Confirmación de que no hubo upload real con la imagen incorrecta.
10. Confirmación de que no se usó navegador nuevamente.
11. Confirmación de que no se hizo commit/push/PR.
12. Bloqueos técnicos reales, si existe alguno.

No muestres secretos.
