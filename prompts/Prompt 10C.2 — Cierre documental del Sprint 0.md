Revisa el estado real actual del repositorio y realiza únicamente el cierre documental del Sprint 0 del proyecto Mueblería.

FUENTES DE VERDAD

- AGENTS.md
- PROGRESS.md
- estado actual del repositorio
- historial/PRs ya integrados

ESTADO YA VALIDADO MANUALMENTE EN PRODUCCIÓN

Backend Render:

- Servicio: muebleria-api
- URL: https://muebleria-api-7gde.onrender.com
- GET /health → 200 healthy
- PostgreSQL administrado en Neon
- migraciones aplicadas explícitamente
- login administrador → 200
- /me anónimo → 401
- /me autenticado → 200
- logout → 204
- /me posterior al logout → 401
- cookies HttpOnly=True y Secure=True

Frontend Vercel:

- desplegado correctamente
- producción: https://muebleria-nu.vercel.app
- Next.js usa BFF same-origin para autenticación
- /api/health → healthy
- /admin sin sesión → bloqueado
- login → correcto
- /admin autenticado → correcto
- F5 mantiene sesión
- logout → correcto
- /admin después de logout → bloqueado

CI/CD:

- GitHub Actions operativo
- backend build/tests/migrations CI correctos
- frontend lint/tests/build correctos
- Docker backend build correcto
- PR #4 BFF auth ya integrado en main

OBJETIVO

Actualiza PROGRESS.md para dejar formalmente registrado que Sprint 0 está completado.

Debe quedar claramente documentado:

1. Infraestructura final:
   GitHub → Vercel Next.js/BFF → Render ASP.NET Core 8 → Neon PostgreSQL.

2. Estado de:
   - repositorio y CI
   - frontend
   - backend
   - Docker
   - PostgreSQL/Neon
   - migraciones
   - Identity/JWT
   - administrador inicial
   - BFF de autenticación
   - health checks
   - despliegue Vercel
   - despliegue Render
   - validación E2E de producción

3. Marcar Sprint 0 como COMPLETADO.

4. Mantener explícitamente como pendiente:
   - implementación de protección CSRF double-submit antes de habilitar operaciones administrativas autenticadas de escritura (POST/PUT/PATCH/DELETE).
   - dominio personalizado, analítica y demás elementos posteriores si ya están registrados como pendientes.

5. Registrar que el siguiente trabajo funcional es:
   Sprint 1 — US-09: Categorías y atributos.

RESTRICCIONES

- No modificar código fuente.
- No cambiar configuración de Vercel, Render, Neon o GitHub.
- No usar navegador ni automatización sobre plataformas externas.
- No modificar migraciones.
- No introducir secretos.
- No declarar CSRF como resuelto.
- No reescribir innecesariamente PROGRESS.md: conserva su estructura y estilo actuales.
- No modificar AGENTS.md salvo que exista una razón documental estrictamente necesaria; en principio debe permanecer intacto.

GIT

Si main está actualizado y el working tree permite hacerlo con seguridad:

- crear rama: docs/close-sprint0
- realizar únicamente el cambio documental necesario
- commit sugerido:
  docs: close sprint 0
- crear PR hacia main
- no hacer merge.

VALIDACIÓN

Antes de finalizar:

- revisar git diff
- confirmar que solo existan cambios documentales esperados
- confirmar que no haya secretos
- no ejecutar suites completas de tests si no hubo cambios de código.

SALIDA FINAL

Devuelve únicamente:

1. Resumen de lo documentado.
2. Archivo(s) modificados.
3. Estado final registrado para Sprint 0.
4. Pendientes conservados.
5. Próximo paso registrado.
6. Rama, commit y PR creados, si corresponde.

No pegues el contenido completo de PROGRESS.md.
