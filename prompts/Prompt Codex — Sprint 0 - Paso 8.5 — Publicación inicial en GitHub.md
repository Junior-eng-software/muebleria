Continuamos con el Sprint 0 del proyecto Mueblería.

CONFIGURACIÓN DE EJECUCIÓN

- Modelo: flagship recomendado disponible en Codex.
- Esfuerzo: High.
- Categoría: infraestructura / Git / publicación inicial en GitHub.

Este proyecto todavía NO ha sido configurado ni publicado en GitHub.

Antes de modificar o ejecutar operaciones Git, lee:

- `AGENTS.md`
- `PROGRESS.md`
- `README.md`

OBJETIVO

Crear de manera segura el repositorio Git del proyecto completo y publicarlo por primera vez en GitHub como checkpoint estable antes de actualizar herramientas de infraestructura.

La raíz del repositorio debe ser:

`C:\Users\User OGX\Documents\05_Proyectos\muebleria`

Debe contener en un único repositorio:

- `backend/`
- `frontend/`
- `AGENTS.md`
- `PROGRESS.md`
- `README.md`
- demás archivos raíz legítimos del proyecto.

NO crear repositorios Git separados para frontend y backend.

METODOLOGÍA

Inspect → Understand → Protect Secrets → Initialize → Validate → Commit → Publish → Verify → Update Technical Memory

1. INSPECT

Antes de ejecutar cambios:

- confirma la ruta raíz real;
- ejecuta `git --version`;
- verifica si `.git/` ya existe;
- ejecuta `git status` si corresponde;
- verifica si existe algún remote;
- revisa `.gitignore` raíz y los `.gitignore` de frontend/backend;
- inspecciona qué archivos quedarían trackeados;
- verifica si GitHub CLI (`gh`) está instalado;
- ejecuta `gh --version` si existe;
- comprueba de forma segura si `gh` ya está autenticado.

No asumas que existe repositorio local ni remoto.

Reporta brevemente el estado encontrado antes de continuar.

2. CONTROL DE SECRETOS — BLOQUEANTE

ANTES del primer commit realiza una revisión estricta de los archivos candidatos.

Asegúrate de que NO sean versionados:

- `.env.local`
- `.env.docker.local`
- otros `.env` con valores reales
- User Secrets de .NET
- contraseñas
- connection strings reales
- `Jwt:SigningKey`
- credenciales del administrador
- tokens
- cookies
- certificados privados
- claves SSH
- artefactos `bin/`
- `obj/`
- `.next/`
- `node_modules/`
- logs
- archivos temporales
- carpetas de IDE innecesarias.

Los archivos de ejemplo sí pueden versionarse si no contienen secretos:

- `.env.example`
- `.env.docker.example`

No imprimas valores de secretos durante esta revisión.

Si detectas un secreto candidato a commit:

DETENTE antes de crear cualquier commit remoto.

Corrige `.gitignore` cuando corresponda y reporta únicamente el tipo/ruta del archivo, nunca el valor sensible.

3. ARCHIVOS DE USUARIO / ENTORNO

No versiones archivos específicos de la máquina que no sean necesarios para reproducir el proyecto.

Revisa especialmente:

- `.vs`
- `.idea`
- configuraciones privadas del editor
- cache
- artefactos generados
- diagnósticos Docker
- archivos temporales de Codex.

No elimines archivos del disco solo porque no deban versionarse; ignóralos correctamente.

4. REPOSITORIO LOCAL

Si la raíz todavía no es un repositorio:

inicialízala con Git.

La rama principal debe llamarse:

`main`

No uses repositorios Git independientes dentro de `backend` o `frontend`.

Si detectas `.git` anidados que puedan haber sido creados accidentalmente:

- no los elimines automáticamente;
- investiga primero;
- informa antes de realizar una acción destructiva.

5. ESTADO PRE-COMMIT

Antes de hacer commit:

- ejecuta `git status`;
- revisa todos los archivos staged/candidatos;
- confirma que backend y frontend están incluidos;
- confirma que `AGENTS.md`, `PROGRESS.md` y `README.md` están incluidos;
- confirma que los ejemplos de entorno seguros están incluidos;
- confirma que secretos y artefactos quedan excluidos.

No uses:

`git add .`

a ciegas sin inspeccionar primero qué se incluirá.

Puedes utilizarlo después de verificar correctamente los ignore rules.

6. VALIDACIÓN DEL CHECKPOINT

Antes de publicar ejecuta las validaciones que ya corresponden al estado actual:

Backend:

- `dotnet build`
- `dotnet test`

Frontend:

- `pnpm lint`
- `pnpm build`
- pruebas frontend configuradas

Docker:

NO es necesario repetir toda la contenerización si el Paso 8 ya está documentado como validado y la imagen no ha cambiado.

Como mínimo confirma que los archivos Docker esperados están presentes.

Si alguna validación falla por un cambio nuevo, no publiques un checkpoint como si estuviera estable.

7. PRIMER COMMIT

Realiza un único commit inicial coherente con Conventional Commits.

Utiliza un mensaje equivalente a:

`chore: establish sprint 0 project foundation`

No inventes múltiples commits retrospectivos para simular un historial que nunca existió.

Este primer commit puede contener el estado acumulado y validado del Sprint 0 hasta el Paso 8.

8. GITHUB CLI

Preferir GitHub CLI (`gh`) para crear y publicar el repositorio si está disponible.

Si `gh` no está instalado:

- no instales software arbitrariamente sin necesidad;
- verifica si Git ya tiene una forma segura/configurada de publicar;
- si hace falta instalar/autenticar `gh`, explica el bloqueo antes de proceder.

No solicites ni manipules Personal Access Tokens en texto plano si puede utilizarse autenticación oficial del navegador.

9. AUTENTICACIÓN GITHUB

Si `gh` no está autenticado:

utiliza el flujo oficial:

`gh auth login`

Preferir autenticación mediante navegador/dispositivo.

No pedir al usuario que pegue tokens secretos en el chat.

No almacenar PATs en archivos del proyecto.

10. NOMBRE DEL REPOSITORIO

Utiliza como nombre recomendado:

`muebleria`

Antes de crearlo, verifica si ya existe un repositorio con ese nombre en la cuenta autenticada.

No sobrescribas ni reutilices un repositorio existente sin verificarlo.

11. VISIBILIDAD — NO INVENTAR

La visibilidad del repositorio es una decisión del usuario.

Si `AGENTS.md`, `PROGRESS.md`, configuración existente o instrucciones previas NO establecen explícitamente si debe ser:

- `private`
- `public`

DETENTE justo antes de crear el repositorio remoto y solicita únicamente esa decisión.

No elijas visibilidad por tu cuenta.

Una vez indicada la visibilidad, continúa desde ese punto sin repetir todo el trabajo previo.

12. CREACIÓN DEL REPOSITORIO REMOTO

Cuando la visibilidad esté resuelta:

crea el repositorio GitHub desde la raíz actual.

No inicialices GitHub con:

- README adicional;
- `.gitignore` adicional;
- licencia adicional;

porque ya tenemos repositorio local con contenido.

Evita generar conflictos de historial innecesarios.

13. REMOTE

El remote principal debe llamarse:

`origin`

Verifica:

`git remote -v`

No añadas remotes duplicados.

Preferir el protocolo ya configurado de manera segura en la cuenta/equipo.

No modificar configuraciones globales Git innecesariamente.

14. PUSH INICIAL

Publica:

`main`

y configura upstream:

`origin/main`

No uses force push.

No uses:

`--force`
`--force-with-lease`

en este primer push.

15. VALIDACIÓN REMOTA

Después del push verifica realmente:

- repositorio remoto existente;
- rama `main`;
- commit inicial publicado;
- backend presente;
- frontend presente;
- documentación raíz presente;
- Dockerfile presente;
- `.env` reales ausentes;
- secretos ausentes;
- archivos pesados/generados ausentes.

Utiliza `gh repo view` o herramientas equivalentes cuando estén disponibles.

No necesitas abrir ni modificar configuraciones de GitHub Actions todavía.

16. NO CONFIGURAR CI/CD

Este NO es el Paso 9.

No crear:

- `.github/workflows`;
- GitHub Actions;
- branch protection;
- environments;
- deployment secrets;
- Vercel;
- Render;
- Dependabot;
- releases;
- tags.

Primero queremos únicamente un checkpoint remoto confiable.

17. ACTUALIZACIÓN DE MEMORIA

Actualiza `PROGRESS.md` después de confirmar el push con:

- repositorio Git inicializado;
- nombre del remote;
- rama principal;
- primer commit publicado;
- nombre del repositorio GitHub;
- visibilidad elegida;
- validaciones previas al push;
- fecha/estado del checkpoint;
- próximo paso: mantenimiento/actualización controlada de Docker Desktop y luego Paso 9.

No pongas credenciales ni URLs con tokens.

Actualiza `AGENTS.md` únicamente si surge una nueva regla persistente de Git que no exista ya.

Reglas recomendadas si aún no están:

- un solo repositorio para frontend + backend;
- rama principal `main`;
- Conventional Commits;
- prohibido force-push a `main`;
- secretos nunca versionados;
- `.env` reales nunca versionados;
- PR obligatorios para trabajo futuro según la estrategia definida.

18. ESTADO FINAL LOCAL

Después del push:

ejecuta:

`git status`

El objetivo es terminar con working tree limpio, salvo cambios de memoria/documentación realizados después del commit.

Si `PROGRESS.md` o `AGENTS.md` fueron modificados después del primer commit para registrar la publicación:

crea un segundo commit exclusivamente documental, coherente con Conventional Commits, y publícalo.

No dejes cambios importantes sin commit.

19. CRITERIO DE FINALIZACIÓN

Este Paso 8.5 solo está completo si:

- raíz `muebleria` es un único repositorio Git;
- no existen secretos trackeados;
- validaciones locales están en verde;
- `main` existe;
- commit inicial existe;
- GitHub remote existe;
- `origin/main` existe;
- push fue exitoso;
- contenido remoto fue verificado;
- working tree termina limpio;
- memoria técnica fue actualizada.

20. AL FINAL REPORTA

Informa únicamente:

1. Estado Git previo.
2. Resultado de revisión de secretos.
3. `.gitignore` ajustados, si aplica.
4. Validaciones ejecutadas.
5. Rama principal.
6. Commit inicial.
7. Nombre del repositorio GitHub.
8. Visibilidad.
9. Remote configurado.
10. Resultado del push.
11. Verificación del contenido remoto.
12. Confirmación de ausencia de secretos conocidos.
13. Estado final de `git status`.
14. Archivos de documentación actualizados.
15. Problemas o advertencias pendientes.

No continúes al Paso 9.
No actualices Docker Desktop dentro de esta ejecución.