# Prompt Codex Sprint 1 — Paso 12E-D — Registrar prompts 12E-C

**Herramienta:** Codex  
**Config:** esfuerzo Low · documentación/Git únicamente · sin navegador.

## Objetivo

Registrar en Git los cinco prompts de 12E-C que actualmente están untracked, usando una rama documental separada desde `main`, y abrir un PR hacia `main`.

No modificar código de aplicación.

## Estado confirmado

Checkout principal:

- rama `main`;
- sincronizada con `origin/main`;
- PR #22 ya fusionado;
- único contenido pendiente: cinco prompts untracked.

Archivos exactos:

1. `prompts/prompt-codex-sprint1-12e-c-integracion-ui-products-cloudinary.md`
2. `prompts/prompt-codex-sprint1-12e-c1-cerrar-checkpoint-sin-navegador.md`
3. `prompts/prompt-codex-sprint1-12e-c2-fix-delete-photo-post-create-ux.md`
4. `prompts/prompt-codex-sprint1-12e-c3-regresion-delete-productphoto-readonly.md`
5. `prompts/prompt-codex-sprint1-12e-c4-revision-commit-push-pr.md`

No deben existir otros cambios.

## 1. Verificación inicial

Ejecuta:

- `git status --short`
- `git branch --show-current`
- `git log -1 --oneline`

Confirma que:

- estás en `main`;
- `main` está actualizado;
- solo existen esos cinco archivos untracked.

Si aparece cualquier otro archivo modificado/untracked, detente y repórtalo.

## 2. Rama documental

Crea una rama nueva desde `main`:

`docs/sprint1-12e-prompts`

No reutilices ramas anteriores.

## 3. Revisión de archivos

Revisa únicamente que:

- los cinco `.md` existen;
- no contienen secretos, cookies, tokens, API keys, API secrets, connection strings ni credenciales;
- son archivos de prompts/documentación;
- no contienen binarios.

No edites su contenido salvo que detectes accidentalmente un secreto. Si detectas uno, detente y repórtalo sin mostrar el valor.

## 4. Commit

Stagea exclusivamente esos cinco archivos.

Usa Conventional Commit:

`docs(prompts): track sprint1 12e integration prompts`

No incluyas ningún archivo de código.

## 5. Push

Haz push de:

`docs/sprint1-12e-prompts`

a `origin`.

No force-push.

## 6. Pull Request

Abre un PR hacia `main`.

Título:

`docs(prompts): track sprint1 12e integration prompts`

Descripción breve:

- registra los prompts usados para 12E-C;
- incluye integración UI/Product/Cloudinary, checkpoint sin navegador, fix DELETE/UX, regresión ProductPhoto y cierre con PR;
- no modifica código ni comportamiento;
- PR #22 ya contiene la implementación funcional.

No hacer merge.

## 7. Verificación final

Ejecuta:

- `git status`
- `git show --stat --oneline HEAD`

Confirma que:

- el commit contiene exactamente cinco archivos;
- la rama está publicada;
- no hay cambios de código;
- no hay secretos;
- el PR está abierto.

No es necesario ejecutar lint/test/build porque es un PR exclusivamente documental y no modifica código.

## Salida final

Devuelve únicamente:

1. Rama creada.
2. Commit hash y mensaje.
3. Archivos incluidos.
4. Confirmación de que fueron exactamente cinco.
5. Confirmación de ausencia de secretos.
6. Confirmación de ausencia de cambios de código.
7. Estado final de `git status`.
8. Rama pusheada.
9. Número/URL del PR.
10. Confirmación de que no se hizo merge.
