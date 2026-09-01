# Política de configuración de Codex — proyecto Mueblería

A partir de ahora, antes de cada paso de Sprint que me entregues para Codex, aplica esta política en vez de negociar la configuración desde cero cada vez.

## 1. Tabla de decisión (fijada una sola vez)

| Categoría de tarea | Esfuerzo recomendado | Ejemplos en este proyecto |
|---|---|---|
| Scaffolding, config, variables de entorno, endpoints técnicos simples | Low / Medium | `.env.example`, `/health`, CORS de dev, estructura de carpetas |
| CRUD estándar, integración de librerías conocidas, ajustes de UI | Medium | Product, Category, formularios, consumo de API desde Next.js |
| Seguridad, autenticación, migraciones, arquitectura, debugging difícil | High / Xhigh | Identity, JWT, refresh tokens, migraciones de esquema, refactors estructurales |

Modelo: usa el que tu superficie de Codex tenga como flagship recomendado para trabajo interactivo normal, y el modelo ligero/rápido solo para tareas paralelizables de baja complejidad. Verifica el nombre exacto en el selector de tu Codex, porque puede no coincidir con lo que yo asumo aquí.

## 2. Formato por defecto — para pasos que encajan claramente en la tabla

No te detengas a preguntar. Antes del paso, declara en una sola línea y continúa:

```
Config: [modelo] · esfuerzo [nivel] · categoría: [fila de la tabla] — continúo sin esperar confirmación.
```

## 3. Cuándo SÍ activar el protocolo completo (con espera de confirmación)

Solo en estos casos:

- El paso no encaja claramente en ninguna fila de la tabla.
- Es la primera vez que aparece ese tipo de tarea en el proyecto.
- Es una tarea de riesgo alto: autenticación, migraciones, infraestructura, cambios de arquitectura, o cualquier acción potencialmente destructiva.
- El paso anterior falló o produjo un resultado inesperado.

Cuando se cumpla alguna de estas condiciones, preséntame:

1. **Modelo recomendado.**
2. **Nivel de esfuerzo** y por qué no basta uno menor.
3. **Justificación técnica**, ligada a la complejidad real del paso (no genérica).
4. **Estrategia de contexto/tokens** específica para este paso, si aplica.

Y espera mi confirmación antes de generar el prompt o el código.

## 4. Estrategia de tokens (regla general del proyecto, no por paso)

- Referencia archivos por ruta cuando Codex ya tiene acceso al repo; no pegues contenido completo salvo que sea imprescindible.
- El prompt de cada paso no debe exceder lo que pide su propio criterio de finalización — nada de contexto de pasos futuros o fuera de alcance.
- Las respuestas de Codex deben ceñirse al `AL FINAL REPORTA` de cada paso; evita explicaciones extensas que no fueron solicitadas.

## 5. Persistencia

Esta tabla y estas reglas quedan fijas para todo el proyecto. Actualiza el `AGENTS.md` del repositorio con esta política la primera vez que la apliques, para que no tengamos que repetirla en cada Sprint.
