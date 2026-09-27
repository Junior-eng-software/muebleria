# Prompt Antigravity Sprint 1 — Paso 12E-B2 — Preservar atributos compatibles y mostrar feedback

**Herramienta:** Antigravity
**Objetivo:** corregir el PR #21 para que el cambio mock de categoría conserve atributos compatibles y muestre feedback informativo, sin integrar todavía BFF ni reglas reales de backend.

## Estado actual

Continúa sobre:

- Rama: `feat/us10-products-ui`
- PR: `#21`

No crear rama nueva.
No crear PR nuevo.
No hacer merge.

La Prueba 4C manual mostró:

- Comedor → Sala: categoría cambia correctamente;
- `Ancho (cm)` desaparece correctamente;
- `Es tapizado` aparece correctamente;
- `Material = Roble` se pierde incorrectamente;
- no aparece feedback informativo tras el cambio;
- no hay errores visuales ni de consola.

## 1. Corrección principal — conservar atributos compatibles

Al confirmar un cambio de categoría en el mock local:

1. compara los atributos de la categoría anterior con los de la nueva;
2. conserva únicamente valores cuyo atributo exista en ambas categorías con:
   - misma `key`;
   - mismo `dataType`;
3. descarta únicamente atributos incompatibles o inexistentes en la nueva categoría;
4. inicializa los atributos nuevos con su estado vacío/default visual.

Ejemplo obligatorio:

### Antes

Categoría `Comedor`:
- `material` — Text → `Roble`
- `ancho` — Number → `120`

### Después de confirmar cambio a `Sala`

Sala define:
- `material` — Text
- `esTapizado` — Boolean

Resultado esperado:
- `material = Roble` → SE CONSERVA;
- `ancho = 120` → SE DESCARTA;
- `esTapizado` → aparece con estado inicial/default visual.

No conservar por label.
Usar identidad lógica mock por `key` + `dataType`.

No inventar reglas de backend.

## 2. Feedback informativo obligatorio

Después de confirmar el cambio de categoría, mostrar un feedback no bloqueante mediante el sistema Toast ya creado.

Mensaje recomendado:

`Categoría actualizada. Revisa los atributos del producto.`

Puede complementarse, si la UI lo soporta sin ruido, con:

`Se conservaron los atributos compatibles y se descartaron los que ya no aplican.`

No usar modal adicional después de confirmar.

El toast debe:
- ser visible;
- no bloquear;
- desaparecer de forma razonable;
- ser accesible;
- no borrar información del formulario.

## 3. Cancelar sigue preservando todo

Mantén intacto el comportamiento ya aprobado.

Si el usuario pulsa `Cancelar`:
- la categoría no cambia;
- todos los atributos permanecen;
- no aparece toast de cambio exitoso;
- no se pierde ningún dato.

## 4. Confirmar cambio

Al pulsar `Cambiar categoría`:
- aplicar nueva categoría;
- conservar compatibles;
- eliminar incompatibles;
- inicializar nuevos;
- cerrar dialog;
- mostrar toast informativo.

No introducir retrasos artificiales.

## 5. Casos mock que deben verificarse

### Comedor → Sala
Comedor:
- material Text
- ancho Number

Sala:
- material Text
- esTapizado Boolean

Esperado:
- material se conserva;
- ancho desaparece;
- esTapizado aparece.

### Sala → Dormitorio
Sala:
- material Text
- esTapizado Boolean

Dormitorio:
- material Text

Esperado:
- material se conserva;
- esTapizado desaparece.

### Dormitorio → Comedor
Dormitorio:
- material Text

Comedor:
- material Text
- ancho Number

Esperado:
- material se conserva;
- ancho aparece vacío/default.

## 6. Cambio de tipo incompatible

Incluye prueba unitaria/helper donde:

- origen tiene `medida` como Text;
- destino tiene `medida` como Number.

Aunque la `key` sea igual:
- NO conservar el valor;
- porque `dataType` cambió.

No es necesario exponer este caso en la UI mock existente.

## 7. Implementación

Preferencia:
- extraer una función pura pequeña para reconciliar atributos mock, por ejemplo `reconcileAttributes(...)` o nombre coherente.

Debe:
- recibir definiciones anteriores;
- recibir definiciones nuevas;
- recibir valores actuales;
- devolver valores compatibles.

Evita lógica extensa dentro del JSX/event handler.

No agregar dependencias.

## 8. Tests obligatorios

Añade/corrige tests para demostrar:

### Confirmación
1. seleccionar Comedor;
2. escribir `Material = Roble`;
3. escribir `Ancho = 120`;
4. intentar cambiar a Sala;
5. confirmar;
6. comprobar:
   - Sala seleccionada;
   - `Material` sigue mostrando `Roble`;
   - `Ancho` ya no existe;
   - `Es tapizado` aparece;
   - toast informativo visible.

### Cancelación
- cancelar conserva `Roble` y `120`;
- no muestra toast de cambio exitoso.

### Compatibilidad
- misma key + mismo tipo → conserva;
- key inexistente → descarta;
- misma key + tipo diferente → descarta;
- atributo nuevo → inicia sin valor previo.

## 9. No tocar

NO:
- integrar BFF;
- usar Category real del backend;
- añadir Zod/RHF real;
- cambiar DTOs;
- cambiar Product API;
- cambiar auth/CSRF;
- tocar Cloudinary;
- tocar Render/Neon/Vercel;
- modificar backend;
- implementar US-11.

Este sigue siendo comportamiento mock/presentacional.

## 10. Calidad

Ejecuta y reporta:
- `pnpm lint`;
- `pnpm test`;
- `pnpm build`;
- `pnpm exec tsc --noEmit --incremental false`;
- `git diff --check`.

El comando TypeScript explícito es obligatorio porque no existe script `typecheck`.

## 11. Git

Continúa en:

`feat/us10-products-ui`

Commit sugerido:

`fix(products): preserve compatible attributes on category change`

Push a la misma rama para actualizar PR #21.

No crear otro PR.
No hacer merge.

## 12. PROGRESS.md

Actualiza mínimamente si ya se documentan hallazgos manuales:
- Prueba 4C detectó pérdida de atributo compatible y ausencia de feedback;
- corrección mock implementada;
- integración real sigue pendiente de 12E-C;
- US-10 sigue EN PROGRESO.

## 13. Criterios de aceptación

El fix queda listo cuando:

1. Comedor → Sala conserva `Material = Roble`;
2. `Ancho` desaparece;
3. `Es tapizado` aparece;
4. toast informativo aparece;
5. Cancelar sigue preservando todo;
6. misma key con distinto tipo NO conserva valor;
7. no existe networking real;
8. lint pasa;
9. tests pasan;
10. build pasa;
11. TypeScript explícito pasa;
12. `git diff --check` pasa;
13. PR #21 queda actualizado y sin merge.

## Salida final

Devuelve únicamente:

1. Lógica aplicada para preservar atributos compatibles.
2. Comportamiento Comedor → Sala.
3. Comportamiento Cancelar.
4. Feedback mostrado.
5. Helper/función pura creada si aplica.
6. Tests añadidos/corregidos.
7. Resultado exacto de lint/test/build/tsc/diff-check.
8. Archivos modificados.
9. Commit nuevo y estado del PR #21.
10. Cambios mínimos en PROGRESS.
11. Confirmación de que no hubo networking ni cambios de backend/BFF/infra.
12. Qué queda pendiente para 12E-C.

No pegues archivos completos.
