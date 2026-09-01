Continuamos con el Sprint 0 del proyecto Mueblería.

CONFIGURACIÓN DE EJECUCIÓN

- Modelo: flagship recomendado disponible en Codex.
- Esfuerzo: High.
- Categoría: CI/CD e infraestructura operativa.

Repositorio remoto ya existente:

`Junior-eng-software/muebleria`

Visibilidad actual: privada.

Antes de modificar cualquier archivo, lee obligatoriamente:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

Además inspecciona los archivos reales de configuración/build del repositorio antes de diseñar el workflow.

No reconstruyas contexto que ya esté documentado.

OBJETIVO

Implementar el CI inicial del proyecto mediante GitHub Actions.

El pipeline debe verificar automáticamente, como mínimo:

Backend:
- restore;
- build;
- tests.

Frontend:
- instalación reproducible con pnpm;
- lint;
- tests;
- build.

Docker:
- construcción de la imagen del backend como validación.

El objetivo de este paso es únicamente CI.

NO realizar despliegues.

METODOLOGÍA

Inspect → Understand → Plan → Implement → Validate Locally → Push Branch → Validate GitHub Actions → Update Technical Memory

1. INSPECT

Antes de modificar:

- ejecuta `git status`;
- confirma rama actual;
- confirma que `origin` corresponde al repositorio esperado;
- inspecciona workflows existentes;
- inspecciona `backend/Muebleria.sln`;
- inspecciona proyectos de tests;
- inspecciona `.config/dotnet-tools.json`;
- inspecciona `frontend/package.json`;
- inspecciona `pnpm-lock.yaml`;
- confirma la versión declarada en `packageManager`;
- inspecciona scripts reales de lint/build/test;
- inspecciona `backend/Dockerfile`;
- identifica si las pruebas backend requieren PostgreSQL real;
- identifica variables de configuración requeridas durante tests;
- identifica si el frontend necesita variables durante build/tests.

No asumas comandos ni contratos.

Reporta brevemente lo encontrado antes de implementar.

2. NO TRABAJAR DIRECTAMENTE EN MAIN

Este proyecto utiliza GitHub Flow y PR obligatorios.

No implementes el workflow directamente sobre `main`.

Desde `main` actualizado y limpio crea una rama técnica apropiada, por ejemplo:

`chore/sprint0-ci`

No uses `feature/US-*` porque este paso técnico no corresponde a una historia de usuario.

No reescribas historial.

3. WORKFLOW

Crea un workflow único y claro, preferentemente:

`.github/workflows/ci.yml`

No dividas prematuramente el pipeline en múltiples workflows si un único archivo sigue siendo mantenible.

Debe ejecutarse al menos en:

- `pull_request` hacia `main`;
- `push` a `main`;
- `workflow_dispatch`.

No configures cron.

4. PERMISOS

Aplica principio de mínimo privilegio.

Si el workflow solo necesita leer código, establece:

`permissions:
  contents: read`

No concedas permisos de escritura que el CI no necesita.

No utilices tokens personalizados.

`GITHUB_TOKEN` solo debe utilizar sus capacidades nativas cuando realmente corresponda.

5. VERSIONES DE ACTIONS

Utiliza actions mantenidas y conocidas.

Ejemplos de categorías permitidas:

- checkout;
- setup de .NET;
- setup de Node.

No incorpores actions desconocidas innecesariamente.

Si utilizas una action adicional para pnpm, justifica por qué es preferible a Corepack, dado que el proyecto ya utiliza Corepack localmente.

No cambies el gestor de paquetes.

6. BACKEND JOB

Crea un job independiente y claramente nombrado para backend.

Runner:

GitHub-hosted Linux apropiado.

Configura .NET 8 de manera compatible con el proyecto real.

Ejecuta en orden equivalente a:

- restore;
- build Release sin restauración redundante;
- tests.

Utiliza las rutas reales del repositorio.

No cambies TargetFramework.

No actualices paquetes NuGet.

No ejecutes migraciones contra bases de producción.

7. POSTGRESQL PARA TESTS

Inspecciona primero las pruebas existentes.

Si las pruebas de integración requieren PostgreSQL real:

utiliza un PostgreSQL efímero dentro del job de GitHub Actions, preferentemente mediante service container.

Debe:

- existir solo durante el job;
- utilizar base de datos de prueba aislada;
- utilizar credenciales CI ficticias;
- no depender de PostgreSQL externo;
- no depender de User Secrets locales;
- disponer de health check antes de ejecutar pruebas.

No uses:

- `muebleria_dev` remota;
- base de producción;
- Supabase/Neon;
- credenciales locales.

Las credenciales utilizadas exclusivamente para el contenedor efímero de CI pueden ser valores ficticios claramente identificados como no productivos.

No las presentes como secretos reales.

Si las pruebas NO necesitan PostgreSQL, no añadas un servicio solo porque parezca conveniente.

8. CONFIGURACIÓN BACKEND EN CI

Las pruebas no pueden depender de:

- User Secrets;
- configuración del equipo local;
- contraseña PostgreSQL local;
- signing key real;
- credenciales reales de administrador.

Si las pruebas requieren configuración JWT/Identity:

utiliza valores deterministas exclusivamente de testing y seguros para CI.

No agregues secretos productivos al YAML.

No modifiques el código para aceptar configuración insegura en producción.

9. EF CORE

Inspecciona la configuración actual de migraciones.

Si puede añadirse de forma estable y sin requerir infraestructura innecesaria, evalúa validar que modelo y migraciones estén sincronizados.

Por ejemplo, mediante tooling de EF Core compatible con la versión actual.

Solo incorpóralo si:

- la herramienta existente lo soporta;
- la validación es determinista;
- no obliga a conectarse a una BD productiva;
- no vuelve frágil el CI.

No agregues una comprobación simplemente por cumplir formalmente.

No ejecutes migraciones productivas.

10. FRONTEND JOB

Crea un job independiente para frontend.

Utiliza:

- Node compatible con el proyecto real;
- pnpm;
- lockfile existente.

No utilizar:

- npm install;
- yarn;
- bun.

La instalación debe ser reproducible.

Utiliza:

`pnpm install --frozen-lockfile`

o equivalente apropiado para la versión configurada.

No actualices dependencias.

11. PNPM

Respeta el `packageManager` existente en `package.json`.

Preferir Corepack si permite reproducir exactamente la versión declarada.

Si GitHub Actions requiere una alternativa para configurar pnpm correctamente, utiliza una solución mantenida y justifica la decisión.

No cambies arbitrariamente la versión de pnpm.

12. FRONTEND VALIDATION

Ejecuta los scripts reales disponibles.

Debe validarse:

- lint;
- tests en modo no interactivo;
- build de producción.

IMPORTANTE:

No asumas que:

`pnpm test`

termina automáticamente.

Inspecciona `package.json` y utiliza el modo CI real de Vitest si corresponde.

No permitas watch mode.

13. VARIABLES FRONTEND

Inspecciona si build/tests necesitan:

`NEXT_PUBLIC_API_URL`

u otras variables.

Si se necesita una URL únicamente para compilación:

utiliza un valor de CI seguro y no sensible.

No añadas secretos frontend.

No conectes el build a la API productiva.

14. DOCKER JOB

Añade un job de validación Docker para el backend.

Objetivo:

confirmar que el Dockerfile continúa siendo construible en un runner Linux limpio.

Ejecuta un build equivalente a:

`docker build`

sobre el contexto real de `backend`.

No publiques la imagen.

No hagas:

- push a Docker Hub;
- push a GHCR;
- login a registry;
- despliegue a Render.

No necesita secretos de runtime porque solo se valida la construcción.

15. DEPENDENCIAS ENTRE JOBS

Backend y frontend pueden ejecutarse en paralelo si son independientes.

Docker puede:

- ejecutarse en paralelo;
- o depender de backend si existe una razón clara.

No serialices todo innecesariamente.

Mantén el pipeline sencillo.

16. CACHE

Evalúa caché únicamente si mejora el CI sin volverlo frágil.

Puedes considerar:

- NuGet;
- pnpm store.

Pero NO conviertas este paso en optimización de rendimiento.

Prioridad:

correctitud > reproducibilidad > velocidad.

Si la configuración de caché añade complejidad desproporcionada, omítela en esta primera versión.

Documenta la decisión.

17. CONCURRENCY

Puedes configurar cancelación de ejecuciones anteriores de la misma rama/PR si la implementación es sencilla.

Objetivo:

evitar gastar recursos en builds obsoletos.

No es requisito obligatorio si complica innecesariamente el workflow.

18. NO USAR DOCKER DESKTOP

GitHub Actions debe ejecutar el build Docker utilizando las capacidades del runner Linux.

No debe depender de:

- Docker Desktop local;
- WSL local;
- `host.docker.internal`;
- configuración específica de Windows.

El incidente local de Docker Desktop no debe contaminar el diseño del CI.

19. SEGURIDAD DEL WORKFLOW

Verifica:

- ningún secreto real en YAML;
- ningún PAT;
- ningún password real;
- ninguna signing key real;
- ningún `.env.local`;
- ningún User Secret;
- permisos mínimos;
- ningún `curl | bash`;
- ninguna descarga de binarios no verificados innecesaria.

No imprimas variables sensibles.

20. VALIDACIÓN LOCAL

Antes de push:

ejecuta nuevamente las validaciones relevantes localmente si no fueron ejecutadas durante esta tarea:

Backend:
- `dotnet build`
- `dotnet test`

Frontend:
- lint;
- tests;
- build.

No necesitas repetir el Docker runtime completo del Paso 8.

21. COMMIT

Una vez implementado y validado:

revisa:

`git diff`

y:

`git status`

Realiza un commit Conventional Commit apropiado, por ejemplo:

`ci: add initial GitHub Actions pipeline`

No mezcles cambios no relacionados.

22. PUSH DE RAMA

Publica la rama técnica.

No hagas push directo a `main`.

No uses force-push.

23. PULL REQUEST

Crea un PR hacia:

`main`

Utiliza GitHub CLI si continúa autenticada.

Título sugerido:

`ci: add initial GitHub Actions pipeline`

La descripción debe resumir:

- backend checks;
- frontend checks;
- Docker build;
- ausencia de despliegue;
- cualquier decisión relevante de CI.

No introduzcas texto excesivo.

24. VALIDACIÓN REAL EN GITHUB

Espera y revisa las ejecuciones reales de GitHub Actions.

No consideres el workflow válido solo porque el YAML sea sintácticamente correcto.

Comprueba todos los jobs.

Si un job falla:

- inspecciona logs;
- identifica causa;
- corrige en la misma rama;
- vuelve a ejecutar mediante nuevo commit cuando corresponda;
- no deshabilites tests para conseguir verde.

Continúa hasta obtener pipeline verde o hasta identificar un bloqueo externo real.

25. NO MERGE AUTOMÁTICO

Cuando el PR esté:

- creado;
- pipeline completamente verde;

NO lo fusiones todavía.

Detente y reporta el resultado.

El usuario revisará el PR antes del merge.

No habilites auto-merge.

26. NO CONFIGURAR TODAVÍA

No implementar todavía:

- Render deploy;
- Vercel deploy;
- GitHub Environments;
- secrets de producción;
- GHCR;
- Docker Hub;
- releases;
- tags;
- Dependabot;
- CodeQL;
- branch protection;
- required checks;
- deployment approvals.

Estos puntos quedan fuera del Paso 9 inicial.

27. CRITERIO DE FINALIZACIÓN

El Paso 9, fase previa al merge, se considera correctamente implementado si:

- existe `.github/workflows/ci.yml`;
- backend CI funciona;
- frontend CI funciona;
- Docker build CI funciona;
- no depende de configuración local;
- no existen secretos reales;
- workflow usa permisos mínimos;
- PR hacia `main` existe;
- todos los checks del PR quedan verdes;
- PR permanece sin fusionar esperando revisión.

28. UPDATE TECHNICAL MEMORY

Actualiza `PROGRESS.md` con:

- rama creada;
- workflow creado;
- triggers;
- jobs existentes;
- versiones de runtime utilizadas;
- estrategia de PostgreSQL de testing, si aplica;
- estrategia pnpm;
- Docker validation;
- resultado real de GitHub Actions;
- PR creado;
- estado del PR;
- pendientes: revisión/merge y posterior despliegue.

Actualiza `AGENTS.md` únicamente si surgen reglas CI persistentes que aún no estén documentadas.

Reglas apropiadas, si faltan:

- CI debe pasar antes de merge;
- CI nunca depende de User Secrets locales;
- CI no usa recursos productivos para tests;
- pnpm siempre usa lockfile congelado en CI;
- Docker build se valida sin publicar imagen;
- secretos productivos solo mediante mecanismos seguros de GitHub cuando llegue CD.

29. README

Actualiza `README.md` únicamente si resulta útil documentar:

- qué valida CI;
- cómo reproducir localmente los checks.

No añadas documentación extensa del YAML.

No agregues secretos.

30. AL FINAL REPORTA

Informa únicamente:

1. Estado previo de CI.
2. Rama creada.
3. Workflow y ubicación.
4. Triggers configurados.
5. Job backend y resultado.
6. PostgreSQL CI, si aplica.
7. Job frontend y resultado.
8. Estrategia Node/pnpm.
9. Job Docker y resultado.
10. Caches utilizadas o decisión de omitirlas.
11. Permisos del workflow.
12. Validación de ausencia de secretos.
13. Resultado local previo al push.
14. Commit realizado.
15. PR creado.
16. Resultado real de todos los checks en GitHub.
17. Fallos encontrados y correcciones, si hubo.
18. Estado final del PR.
19. Cambios en `AGENTS.md`, `PROGRESS.md` y `README.md`.
20. Pendientes.

NO fusiones el PR.
NO avances al despliegue.
NO continúes al siguiente paso del Sprint 0.