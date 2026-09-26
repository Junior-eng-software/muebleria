# Prompt Codex Sprint 1 — Paso 11F — Cierre documental US-09 y política Antigravity/Codex

**Herramienta:** Codex  
**Config:** esfuerzo Low/Medium · tarea documental y de política interna del repositorio.

## Objetivo

Cerrar documentalmente US-09 después de la validación E2E exitosa en producción y persistir en `AGENTS.md` una regla prudente sobre el uso complementario de Antigravity y Codex, basada en la experiencia real del proyecto.

No realizar cambios funcionales de aplicación.

## 0. Precondiciones

Antes de modificar archivos:

1. Lee `AGENTS.md`.
2. Lee `PROGRESS.md`.
3. Verifica que `main` esté actualizado con `origin/main`.
4. Confirma que el fix CSRF del PR #12 ya esté integrado en `main`.
5. Confirma que no existen cambios locales no relacionados.

Si alguna precondición falla, detente y reporta.

Crea una rama:

`docs/close-us09-antigravity-codex-policy`

No hagas merge.

## 1. Fuente de verdad del cierre E2E

Registra en `PROGRESS.md` que US-09 fue validada manualmente en producción con estos resultados:

- creación de categoría → `201 Created`;
- edición de categoría → `200 OK`;
- persistencia después de F5 → correcta;
- creación de atributos `Text`, `Number`, `Boolean` → `200 OK`;
- `Key` inmutable durante edición → correcto;
- edición de atributo → `200 OK`;
- slug duplicado → `409 Conflict` con feedback visual;
- Key duplicada → `409 Conflict` con feedback visual;
- retirar atributo → `204 No Content`;
- soft delete de categoría → `204 No Content`;
- categoría eliminada no reaparece después de F5;
- logout → `204 No Content`;
- `/admin/categories` después de logout → bloqueado/redirigido;
- `/api/auth/me` después de logout → `401`;
- writes administrativos confirmados vía `/api/admin/**`, no directamente a Render.

También registra que durante 11E-C se detectó y corrigió el defecto CSRF de TD-01:

- causa: binding CSRF a `muebleria_refresh` incompatible con `Path=/api/auth` para `/api/admin/**`;
- fix: binding server-side a `muebleria_access`;
- paths finales:
  - access `/`;
  - csrf `/`;
  - refresh `/api/auth`;
- el fix fue revalidado en producción mediante creación exitosa de categoría después del redeploy.

## 2. Estado de US-09

Actualiza el estado de US-09 a:

`COMPLETADA`

o a la nomenclatura equivalente que ya utilice `PROGRESS.md`.

No inventes nuevos estados si el documento usa una convención existente.

Deja claro que el cierre incluye:

- backend;
- migración;
- deploy;
- BFF;
- CSRF;
- UI administrativa;
- validaciones;
- CRUD de categorías;
- CRUD de atributos;
- soft delete;
- manejo de conflictos;
- E2E producción.

No cierres US-10.

## 3. Persistir política Antigravity/Codex en `AGENTS.md`

Añade una regla interna breve y no absoluta.

La política debe expresar:

### Antigravity

Úsalo preferentemente para:

- prototipado presentacional;
- composición visual;
- layout;
- responsive;
- accesibilidad visual;
- componentes UI de superficies significativas.

### Codex

Úsalo preferentemente para:

- estado;
- lógica;
- integración API/BFF;
- auth;
- CSRF;
- validaciones funcionales;
- contratos;
- pruebas funcionales;
- correcciones técnicas;
- arquitectura.

### Regla de handoff

Cuando se divida un trabajo visual/funcional entre ambas herramientas:

- la UI aprobada por Antigravity se considera baseline visual;
- Codex debe preservarla;
- Codex solo debe modificar estructura visual por mismatch contractual o técnico comprobado;
- cualquier cambio visual estructural debe ser mínimo y documentado.

### Límite de uso

No aplicar esta separación automáticamente a todo cambio frontend.

Reservarla para:

- pantallas relevantes;
- flujos visuales sustanciales;
- superficies nuevas donde el valor del prototipado visual sea real.

Para:

- ajustes pequeños;
- bugs menores;
- cambios de copy;
- correcciones directas;
- cambios funcionales simples;

puede usarse Codex directamente.

La política debe quedar formulada como guía operativa, no como regla rígida.

## 4. Evidencia de la decisión

En `PROGRESS.md`, registra brevemente el resultado del experimento 11E-A → 11E-B:

- clasificación: `Menor`;
- Antigravity implementó la base visual;
- Codex conectó estado/lógica;
- se preservaron layout, responsive y dialogs;
- único cambio estructural relevante: `[slug]` → `[id]`;
- razón: backend/BFF consulta Category por UUID;
- no hubo rediseño sustancial.

La conclusión debe ser que el patrón funcionó con retrabajo bajo y por eso se incorpora como guía selectiva en `AGENTS.md`.

## 5. No modificar

NO cambiar:

- frontend funcional;
- backend;
- tests funcionales;
- migraciones;
- CI;
- Vercel;
- Render;
- Neon;
- variables de entorno;
- rutas;
- contratos;
- auth;
- CSRF;
- paquetes;
- lockfiles.

Este paso es documental.

## 6. Revisión documental

Antes de finalizar:

1. revisa el diff completo;
2. confirma que solo cambian archivos documentales;
3. evita duplicar entradas históricas ya existentes;
4. mantén el estilo y formato actual de `AGENTS.md` y `PROGRESS.md`;
5. no elimines información histórica útil;
6. no alteres fechas/estados previos sin motivo.

No hace falta ejecutar suites completas si no hay cambios de código.

Como mínimo ejecuta:

- `git diff --check`

Si existe un chequeo documental rápido ya definido en el repo, puedes ejecutarlo.

## 7. Git

Si todo está correcto:

- commit sugerido:
  `docs(project): close us09 and document tool handoff policy`
- crea PR hacia `main`;
- no hagas merge.

No despliegues producción.

## 8. Criterios de terminación

El paso termina únicamente si:

1. US-09 figura completada.
2. E2E producción queda registrada con resultados reales.
3. el incidente/fix CSRF queda documentado.
4. el resultado del handoff Antigravity/Codex queda registrado como `Menor`.
5. `AGENTS.md` incorpora la guía selectiva Antigravity/Codex.
6. la guía no obliga a dividir todo cambio frontend entre dos herramientas.
7. no se modificó código funcional.
8. `git diff --check` pasa.
9. PR queda abierto sin merge.
10. US-10 sigue pendiente.

## Salida final de Codex

Devuelve únicamente:

1. Resumen del cierre documental.
2. Estado final de US-09.
3. Evidencias E2E registradas.
4. Resumen de la política añadida a `AGENTS.md`.
5. Resultado documentado del handoff Antigravity/Codex.
6. Archivos modificados.
7. Resultado de `git diff --check`.
8. Confirmación de que no se modificó código funcional.
9. Rama, commit y PR creados.
10. Siguiente paso recomendado según `PROGRESS.md`.

No pegues archivos completos ni diffs extensos.
