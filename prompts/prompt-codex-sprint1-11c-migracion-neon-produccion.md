# Prompt Codex Sprint 1 — Paso 11C — Migración controlada de US-09 a Neon Production

**Config:** modelo flagship recomendado · esfuerzo High · categoría base de datos/producción/migraciones.

## Objetivo

Aplicar de forma controlada y verificable a PostgreSQL de producción en Neon la migración ya revisada de US-09:

`20260919051032_AddCategoriesAndAttributeDefinitions`

Este paso termina con la base de producción actualizada y verificada. **No despliega todavía el nuevo backend en Render** y no implementa frontend/BFF de US-09.

La arquitectura exige migraciones EF Core explícitas y prohíbe migrar automáticamente al arrancar la aplicación.

---

## 0. Precondición obligatoria

Antes de cualquier operación contra producción:

1. Lee `AGENTS.md` y `PROGRESS.md`.
2. Verifica que `main` esté sincronizada con `origin/main`.
3. Confirma que PR #7 de US-09 backend ya esté fusionado en `main`.
4. Confirma que la migración presente en `main` sea exactamente:
   `20260919051032_AddCategoriesAndAttributeDefinitions`.
5. Ejecuta `git status` y no incluyas cambios locales ajenos.
6. Confirma que TD-01 siga cerrado y que US-09 figure iniciada, no completada.

Si PR #7 no está fusionado, `main` no está sincronizada, la migración no coincide o hay una discrepancia relevante: **detente y reporta**.

No crees una rama nueva para este paso si no hay cambios de código/documentación que deban versionarse.

---

## 1. Inspección read-only de la migración

Antes de conectarte a producción:

1. Inspecciona la migración `20260919051032_AddCategoriesAndAttributeDefinitions`.
2. Inspecciona el snapshot EF asociado.
3. Confirma explícitamente que la migración:
   - crea únicamente las estructuras necesarias para `Category` y `AttributeDefinition`;
   - crea el índice único de `Category.Slug`;
   - crea la unicidad de `AttributeDefinition.Key` por categoría;
   - establece la FK/cascada esperada;
   - no altera ni elimina tablas ASP.NET Identity;
   - no altera `RefreshTokens`;
   - no borra datos;
   - no contiene SQL manual destructivo inesperado.
4. Si detectas una operación destructiva o fuera de alcance: **detente antes de tocar Neon**.

No modifiques la migración ya integrada salvo defecto crítico demostrado. Si existe uno, detente y repórtalo; no improvises una segunda migración de reparación en este paso.

---

## 2. Selección segura del target de producción

La conexión de desarrollo local puede seguir apuntando a `localhost/muebleria_dev`; **no la confundas con producción**.

Para la migración de Neon:

- utiliza exclusivamente la conexión **directa** de PostgreSQL de Neon validada para migraciones;
- no uses una conexión pooled si existe alternativa direct;
- exige TLS según la configuración ya validada del proyecto;
- no guardes la cadena en archivos rastreados;
- no la imprimas en terminal, salida final, logs deliberados o documentación;
- no cambies permanentemente los User Secrets locales que utiliza el desarrollo diario solo para ejecutar este paso, salvo que exista un mecanismo previo seguro y claramente separado.

Preferencia operativa: usar una variable de entorno de proceso/terminal temporal o el mecanismo seguro ya establecido en el repositorio para inyectar la connection string durante la ejecución.

Antes de cualquier write, valida sin revelar valores que:

- el host objetivo NO sea `localhost`, `127.0.0.1`, `host.docker.internal` ni una red local;
- el target corresponda al PostgreSQL remoto de Neon del proyecto Mueblería;
- la base contiene las migraciones previas de Identity/RefreshTokens ya conocidas.

Si no puedes verificar inequívocamente que el target es Neon Production: **detente y solicita al usuario que configure la conexión segura; no adivines**.

---

## 3. Preflight de producción — solo lectura

Con la conexión de Neon Production ya inyectada de forma segura, realiza primero comprobaciones read-only.

Verifica:

1. conectividad;
2. versión/compatibilidad PostgreSQL suficiente;
3. existencia de `__EFMigrationsHistory`;
4. presencia de las migraciones anteriores esperadas;
5. ausencia de `20260919051032_AddCategoriesAndAttributeDefinitions`;
6. existencia de tablas Identity y `RefreshTokens`;
7. ausencia previa de las nuevas estructuras de US-09, salvo que exista una razón documentada.

No enumeres datos personales de usuarios y no muestres secretos.

Genera también el SQL de la migración de forma local/read-only mediante EF Core para inspección antes de aplicarlo. Preferentemente genera un script idempotente desde la última migración aplicada hasta la nueva migración o usa el mecanismo equivalente soportado por la versión actual.

Inspecciona ese SQL y confirma que coincide con la migración revisada.

Si la migración ya aparece aplicada en producción, **no la reapliques**. Verifica el esquema y reporta el estado.

---

## 4. Punto de control obligatorio antes de mutar producción

Después del preflight y antes de ejecutar `database update` o SQL equivalente:

**DETENTE y solicita confirmación explícita del usuario.**

Tu mensaje de confirmación debe ser breve e indicar únicamente:

- target verificado: Neon Production;
- migración pendiente: `20260919051032_AddCategoriesAndAttributeDefinitions`;
- preflight read-only correcto o cualquier anomalía;
- que la siguiente acción modificará el esquema de producción;
- que no se tocarán datos de negocio, Render ni Vercel.

No muestres connection strings, contraseñas, hosts completos sensibles ni contenido de usuarios.

No ejecutes la migración hasta recibir esa confirmación explícita dentro de la sesión de Codex.

---

## 5. Aplicación explícita de la migración

Tras la confirmación del usuario:

1. aplica exclusivamente hasta:
   `20260919051032_AddCategoriesAndAttributeDefinitions`;
2. usa EF Core con los proyectos/startup projects reales del repositorio;
3. no uses `Database.Migrate()` en código;
4. no cambies `Program.cs`;
5. no ejecutes scripts manuales diferentes a la migración salvo que el procedimiento oficial del repo lo requiera;
6. no realices seed destructivo;
7. no reinicies ni despliegues Render.

Si la ejecución falla:

- no hagas reintentos ciegos;
- captura el error sanitizado;
- determina si EF/PostgreSQL dejó la migración transaccionalmente sin aplicar o en estado parcial;
- verifica `__EFMigrationsHistory`;
- detente y reporta antes de cualquier corrección adicional.

---

## 6. Verificación post-migración — read-only

Después de aplicar correctamente:

1. confirma que `20260919051032_AddCategoriesAndAttributeDefinitions` aparece en `__EFMigrationsHistory`;
2. verifica que existen las tablas/estructuras nuevas esperadas;
3. verifica PK/FK relevantes;
4. verifica índice único de `Category.Slug`;
5. verifica unicidad de `AttributeDefinition.Key` por categoría;
6. confirma que Identity y `RefreshTokens` siguen presentes;
7. confirma que no hubo cambios inesperados en otras tablas;
8. no insertes datos ficticios en producción para probar.

No necesitas probar todavía los endpoints nuevos porque Render sigue ejecutando la versión anterior del backend. Esa validación corresponde al paso siguiente.

---

## 7. Rollback y manejo de incidentes

No ejecutes downgrade automáticamente.

Si la verificación post-migración detecta una anomalía:

- no despliegues Render;
- no borres tablas;
- no generes una migración correctiva improvisada;
- documenta el estado exacto;
- indica si la migración figura aplicada o no;
- detente para revisión humana.

Solo plantea rollback/downgrade después de analizar el impacto y recibir autorización explícita.

---

## 8. Documentación

Si todo termina correctamente, actualiza `PROGRESS.md` de forma mínima para registrar:

- migración `20260919051032_AddCategoriesAndAttributeDefinitions` aplicada y verificada en Neon Production;
- fecha/estado del rollout de esquema;
- ningún dato de negocio sembrado;
- Render todavía pendiente de desplegar con el backend US-09;
- US-09 sigue iniciada, no completada;
- siguiente paso: desplegar/validar backend US-09 en Render antes del frontend administrativo.

No incluyas connection strings, credenciales, IDs sensibles ni secretos.

Si `PROGRESS.md` cambia:

- crea una rama documental pequeña desde `main`, o usa el flujo establecido por `AGENTS.md`;
- commit sugerido: `docs: record us09 production migration`;
- crea PR hacia `main`;
- no hagas merge.

Si la política del repo permite registrar este estado en un paso documental posterior sin crear un PR separado, respétala y explica la decisión final. No fuerces un commit innecesario en contra de `AGENTS.md`.

---

## 9. Restricciones

- No modificar código funcional.
- No crear nuevas migraciones.
- No tocar Product/US-10.
- No desplegar Render.
- No desplegar Vercel.
- No usar navegador para Neon/Render/Vercel.
- No automatizar interfaces web.
- No crear/modificar recursos cloud.
- No mostrar ni persistir secretos.
- No aplicar migraciones a una base cuyo target no haya sido verificado.
- No hacer downgrade sin autorización.
- No sembrar datos de prueba en producción.
- No declarar US-09 completada.

---

## 10. Criterios de terminación

El paso 11C solo termina si:

1. PR #7 está integrado y `main` sincronizada.
2. La migración fue inspeccionada y no contiene cambios fuera de alcance.
3. El target se verificó inequívocamente como Neon Production.
4. El preflight read-only fue correcto.
5. El usuario autorizó explícitamente la mutación antes de aplicarla.
6. Solo se aplicó `20260919051032_AddCategoriesAndAttributeDefinitions`.
7. La migración aparece en `__EFMigrationsHistory`.
8. Constraints/índices esperados existen.
9. Identity y `RefreshTokens` siguen intactos.
10. No se desplegó Render/Vercel.
11. No se expusieron secretos.
12. US-09 sigue iniciada, no completada.
13. Queda explícitamente pendiente desplegar y validar el nuevo backend en Render.

---

## Salida final de Codex

Devuelve únicamente:

1. Resultado del preflight y confirmación de que el target era Neon Production, sin revelar secretos.
2. Confirmación de la autorización del usuario previa a la mutación.
3. Migración aplicada y resultado.
4. Verificación post-migración de tablas, constraints, índices e historial.
5. Confirmación de que Identity/RefreshTokens permanecen intactos.
6. Confirmación de que no se sembraron datos ni se desplegó Render/Vercel.
7. Cambio documental/commit/PR, si correspondió según `AGENTS.md`.
8. Estado final: US-09 sigue iniciada; deployment backend Render pendiente.
9. Riesgos o anomalías reales detectadas.

No pegues connection strings, passwords, tokens, valores de cookies, SQL completo ni diffs extensos.
