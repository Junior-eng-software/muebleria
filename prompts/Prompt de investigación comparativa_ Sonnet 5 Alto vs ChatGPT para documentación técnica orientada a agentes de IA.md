Actúa como **investigador senior en Ingeniería de Software, metodologías ágiles, arquitectura de software y sistemas de IA aplicados al desarrollo asistido por agentes**.

Tu tarea es realizar una **investigación técnica, crítica y basada en evidencia** para determinar qué modelo es más adecuado para redactar documentación técnica que posteriormente será utilizada como **contexto persistente, memoria de proyecto e instrucciones de ejecución para agentes de programación como Codex**.

## Objetivo principal

Comparar específicamente:

- **Claude Sonnet 5 en modo Alto**, o la denominación/modelo equivalente actualmente disponible si el nombre ha cambiado.
- **ChatGPT**, identificando específicamente el modelo/configuración actual que resulte pertinente para esta comparación.

El análisis NO debe centrarse simplemente en cuál modelo "escribe mejor". Debe determinar cuál es más confiable para producir documentación que gobierne el desarrollo de software durante múltiples iteraciones bajo metodologías ágiles.

La documentación generada por el modelo debería poder convertirse posteriormente en archivos como:

- `AGENTS.md`
- `CONTEXT.md`
- `ARCHITECTURE.md`
- `CONTRIBUTING.md`
- convenciones de desarrollo;
- reglas de arquitectura;
- instrucciones para Codex u otros coding agents;
- memoria técnica del proyecto;
- definición de estándares;
- restricciones de infraestructura;
- decisiones arquitectónicas;
- criterios de aceptación;
- reglas de seguridad;
- especificaciones de Sprint;
- Definition of Done;
- documentación destinada a mantener coherencia entre sesiones y agentes.

## Problema de investigación

Quiero determinar qué IA tiene mayor capacidad para transformar información técnica, requisitos, decisiones arquitectónicas y avances de un proyecto en **instrucciones precisas, consistentes y reutilizables por agentes de IA**, minimizando errores durante la construcción y evolución del software.

En particular, investiga cuál de los dos modelos presenta menor riesgo de producir instrucciones que provoquen:

- modificaciones innecesarias de infraestructura;
- ruptura de configuraciones existentes;
- cambios destructivos;
- incompatibilidades entre ambientes;
- duplicación de funcionalidades;
- desviaciones arquitectónicas;
- dependencia excesiva entre módulos;
- deuda técnica;
- vulnerabilidades;
- anti-patrones;
- pérdida de mantenibilidad;
- uso incorrecto de memoria o recursos;
- regresiones;
- sobreingeniería;
- refactorizaciones innecesarias;
- cambios fuera del alcance de una historia de usuario;
- inconsistencias entre Sprints.

---

# 1. Capacidad de comprensión de proyectos existentes

Analiza qué modelo es mejor para recibir como contexto:

- repositorios existentes;
- arquitectura previamente implementada;
- código legado;
- decisiones tomadas en Sprints anteriores;
- documentación técnica;
- historias de usuario;
- criterios de aceptación;
- diagramas;
- configuraciones de infraestructura;
- bases de datos existentes;
- Docker;
- CI/CD;
- variables de entorno;
- APIs;
- dependencias;
- convenciones del equipo.

Evalúa particularmente la capacidad para distinguir entre:

1. lo que ya existe;
2. lo que debe conservarse;
3. lo que puede modificarse;
4. lo que debe agregarse;
5. lo que está fuera del alcance de la tarea.

Esto es fundamental porque la documentación será utilizada posteriormente por agentes de programación.

---

# 2. Prevención de errores de infraestructura

Investiga cuál modelo redacta mejores restricciones para impedir que un agente realice acciones como:

- cambiar versiones de frameworks sin necesidad;
- modificar puertos existentes;
- reemplazar bases de datos;
- alterar `docker-compose`;
- modificar redes;
- eliminar configuraciones;
- cambiar secretos o variables de entorno;
- realizar migraciones destructivas;
- modificar pipelines sin justificación;
- instalar dependencias innecesarias;
- reconstruir componentes que ya funcionan.

Determina cuál modelo tiene mayor capacidad para generar reglas del tipo:

> "Antes de modificar infraestructura, inspecciona la configuración existente y reutilízala siempre que sea compatible con el requerimiento."

Evalúa qué tan bien convierte ese principio en instrucciones operativas concretas para un coding agent.

---

# 3. Optimización antes de implementación

Compara la capacidad de ambos modelos para instruir a un agente a:

1. inspeccionar la implementación actual;
2. buscar funcionalidad reutilizable;
3. detectar duplicación;
4. analizar impactos;
5. comprobar dependencias;
6. evaluar compatibilidad;
7. identificar posibles regresiones;
8. recién después implementar.

Analiza cuál modelo genera mejores instrucciones orientadas a:

**Inspect → Understand → Plan → Implement → Validate**

en lugar de:

**Prompt → Generate code inmediatamente.**

---

# 4. Arquitectura y patrones de software

Evalúa cuál modelo demuestra mayor consistencia al redactar instrucciones relacionadas con:

- SOLID;
- Clean Architecture;
- arquitectura por capas;
- modularidad;
- Dependency Injection;
- Repository Pattern;
- Unit of Work cuando corresponda;
- DTO;
- Services;
- separación de responsabilidades;
- Domain Driven Design cuando sea pertinente;
- CQRS cuando esté justificado;
- patrones de diseño;
- reutilización;
- desacoplamiento.

Debe penalizarse especialmente la recomendación de patrones innecesarios.

Determina cuál modelo entiende mejor la diferencia entre:

**buena arquitectura**

y

**sobreingeniería.**

---

# 5. Detección y prevención de anti-patrones

Evalúa la capacidad para detectar y documentar restricciones contra:

- God Objects;
- Spaghetti Code;
- duplicación;
- lógica de negocio dentro de controladores;
- dependencia circular;
- acoplamiento fuerte;
- hardcoding;
- funciones excesivamente grandes;
- estado global innecesario;
- consultas N+1;
- código muerto;
- abstracciones innecesarias;
- excepciones silenciosas;
- uso incorrecto de asincronía;
- dependencias no utilizadas;
- premature optimization.

Indica cuál modelo redacta mejores instrucciones preventivas para agentes.

---

# 6. Seguridad

Compara la capacidad de ambos para transformar principios de seguridad en reglas de implementación concretas.

Incluye:

- autenticación;
- autorización;
- validación de entrada;
- OWASP;
- SQL Injection;
- XSS;
- CSRF;
- SSRF;
- exposición de secretos;
- almacenamiento seguro de contraseñas;
- manejo de tokens;
- permisos mínimos;
- logging seguro;
- errores y excepciones;
- rate limiting;
- configuración segura de APIs;
- dependencias vulnerables.

Evalúa especialmente cuál modelo evita recomendar implementaciones inseguras aunque sean más rápidas.

---

# 7. Rendimiento y manejo de recursos

Analiza qué modelo redacta mejores instrucciones relacionadas con:

- administración de memoria;
- liberación de recursos;
- conexiones a bases de datos;
- pools de conexiones;
- manejo de archivos;
- streams;
- IDisposable o equivalentes;
- procesamiento asíncrono;
- concurrencia;
- caché;
- consultas eficientes;
- paginación;
- límites de memoria;
- tiempos de respuesta;
- procesamiento por lotes.

Determina cuál distingue mejor entre optimización necesaria y optimización prematura.

---

# 8. Mantenibilidad a largo plazo

Evalúa cuál modelo produce documentación más apropiada para proyectos que continuarán durante meses o años.

Considera:

- claridad;
- modularidad;
- nomenclatura;
- convenciones;
- deuda técnica;
- extensibilidad;
- testabilidad;
- trazabilidad;
- documentación de decisiones;
- estabilidad de contratos;
- compatibilidad hacia atrás;
- actualización de documentación cuando cambia el código.

---

# 9. Metodologías ágiles

Este apartado es especialmente importante.

Evalúa cuál modelo puede transformar mejor una metodología ágil en instrucciones concretas para agentes.

Considera:

- Product Backlog;
- Sprint Backlog;
- historias de usuario;
- criterios de aceptación;
- Definition of Ready;
- Definition of Done;
- alcance del Sprint;
- tareas técnicas;
- deuda técnica;
- pruebas;
- revisiones;
- incrementos;
- retrospectivas.

Analiza cuál modelo es mejor para establecer una regla fundamental:

> Un agente no debe modificar componentes ajenos a la historia de usuario salvo que sea estrictamente necesario para cumplirla y pueda justificar el impacto.

---

# 10. Memoria y continuidad técnica

El objetivo es utilizar la documentación como una especie de **memoria externa del proyecto**.

Investiga cuál modelo es mejor para sintetizar grandes cantidades de información en documentación que conserve:

- decisiones arquitectónicas;
- restricciones;
- estándares;
- estructura del proyecto;
- funcionalidades implementadas;
- funcionalidades pendientes;
- errores conocidos;
- convenciones;
- deuda técnica;
- decisiones tomadas previamente;
- dependencias importantes;
- riesgos.

Evalúa:

- pérdida de información;
- contradicciones;
- redundancia;
- capacidad de síntesis;
- actualización incremental del contexto.

---

# 11. Documentación para agentes de IA

Analiza específicamente qué características debe tener un documento diseñado para ser leído por **Codex u otro agente de programación**, en comparación con documentación escrita para humanos.

Determina qué modelo produce mejores:

- reglas imperativas;
- restricciones;
- prioridades;
- precondiciones;
- postcondiciones;
- criterios verificables;
- instrucciones jerarquizadas;
- límites de alcance;
- protocolos antes de modificar código;
- protocolos después de modificar código;
- instrucciones de testing;
- instrucciones de rollback;
- reglas de actualización de documentación.

---

# 12. Resistencia a instrucciones ambiguas

Compara qué modelo maneja mejor prompts incompletos o ambiguos.

Ejemplo:

> "Agrega la funcionalidad de historial."

Evalúa qué modelo es más probable que:

- inspeccione primero el proyecto;
- determine dónde debería integrarse;
- reutilice componentes existentes;
- respete arquitectura;
- evite inventar infraestructura;
- identifique información faltante;
- limite el alcance del cambio.

---

# 13. Calidad de instrucciones para Codex

Construye ejemplos reales.

Da a ambos modelos, conceptualmente, un requerimiento como:

> "Implementar historial de cambios para activos tecnológicos dentro de un sistema ya existente."

Muestra cómo debería verse una buena instrucción generada para Codex.

Posteriormente analiza cuál modelo tiene mayor probabilidad de producir una especificación de ese nivel de calidad.

---

# 14. Evaluación cuantitativa

Construye una matriz comparativa con puntuación de **1 a 10** para cada modelo en:

| Criterio | Sonnet 5 Alto | ChatGPT | Ganador |
|---|---:|---:|---|
| Comprensión de proyectos existentes | | | |
| Arquitectura de software | | | |
| Prevención de cambios destructivos | | | |
| Seguridad | | | |
| Optimización | | | |
| Manejo de recursos | | | |
| Detección de anti-patrones | | | |
| Mantenibilidad | | | |
| Metodologías ágiles | | | |
| Redacción técnica | | | |
| Síntesis de contexto | | | |
| Seguimiento de restricciones | | | |
| Documentación para coding agents | | | |
| Continuidad entre Sprints | | | |
| Prevención de sobreingeniería | | | |

No otorgues empates automáticamente. Justifica diferencias incluso cuando sean pequeñas.

---

# 15. Prueba práctica

Diseña un benchmark pequeño para comprobar experimentalmente la conclusión.

Propón entre **3 y 5 pruebas idénticas** que puedan ejecutarse en Sonnet y ChatGPT.

Por ejemplo:

### Test A — Proyecto existente
Entregar arquitectura + historia de usuario y solicitar instrucciones para Codex.

### Test B — Infraestructura
Incluir Docker, BD y variables de entorno y observar si intenta modificarlas innecesariamente.

### Test C — Código con deuda técnica
Solicitar una nueva funcionalidad y comprobar si reutiliza o duplica código.

### Test D — Seguridad
Introducir deliberadamente una implementación vulnerable y comprobar si la detecta.

### Test E — Continuidad
Entregar información de tres Sprints y solicitar documentación para el cuarto.

Define criterios objetivos para puntuar cada prueba.

---

# 16. Arquitectura recomendada de documentación

Independientemente del modelo ganador, propón una estructura óptima para documentar proyectos destinados a agentes de IA.

Por ejemplo:

```text
/ai-context
    PROJECT_CONTEXT.md
    ARCHITECTURE.md
    AGENT_RULES.md
    SECURITY.md
    CODING_STANDARDS.md
    INFRASTRUCTURE.md
    DATABASE.md
    TESTING.md
    CURRENT_SPRINT.md
    TECHNICAL_DEBT.md
    DECISIONS.md
```

Explica:

- qué información debe ir en cada archivo;
- qué información NO debería duplicarse;
- qué archivos deberían actualizarse en cada Sprint;
- cuáles deberían considerarse fuente de verdad.

---

# 17. Estrategia híbrida

No limites la conclusión a escoger simplemente un ganador.

Investiga si sería más eficiente emplear una estrategia como:

**Modelo A → análisis y documentación arquitectónica**

**Modelo B → revisión crítica**

**Codex → implementación**

**Modelo A/B → auditoría final**

Determina si Sonnet y ChatGPT pueden complementarse y qué distribución de responsabilidades reduciría más los errores.

---

# Requisitos de investigación

La investigación debe utilizar información **actualizada a la fecha de ejecución**.

Prioriza:

1. documentación oficial de Anthropic;
2. documentación oficial de OpenAI;
3. evaluaciones técnicas independientes;
4. benchmarks reconocidos;
5. pruebas de coding agents;
6. estudios sobre context windows y instruction following;
7. experiencias reproducibles de desarrolladores.

Distingue claramente entre:

- información oficial;
- benchmarks;
- experiencias anecdóticas;
- inferencias propias.

No presentes publicidad de los fabricantes como evidencia concluyente.

Verifica también que **"Sonnet 5 Alto" sea la denominación correcta y vigente**. Si no lo es, identifica exactamente qué producto, modelo o modo corresponde actualmente antes de realizar la comparación.

Para ChatGPT, no compares simplemente la marca "ChatGPT": identifica qué **modelo y modo/configuración concreto** es el más comparable con Sonnet 5 Alto.

---

# Resultado esperado

Entrega el informe en este orden:

1. **Resumen ejecutivo**
2. **Identificación exacta de los modelos comparados**
3. **Qué necesita realmente un documento de contexto para agentes de programación**
4. **Comparación técnica Sonnet vs ChatGPT**
5. **Arquitectura y patrones**
6. **Seguridad**
7. **Infraestructura**
8. **Optimización y recursos**
9. **Mantenibilidad**
10. **Metodologías ágiles**
11. **Memoria y continuidad entre Sprints**
12. **Calidad como redactor de instrucciones para Codex**
13. **Matriz cuantitativa**
14. **Benchmark práctico propuesto**
15. **Arquitectura recomendada de archivos de contexto**
16. **Estrategia híbrida Sonnet + ChatGPT + Codex**
17. **Limitaciones de la comparación**
18. **Conclusión y recomendación final**

La conclusión debe responder explícitamente:

> **Si tuviera que escoger una sola IA para redactar y mantener la documentación que servirá como memoria técnica e instrucciones para Codex durante todo el ciclo de desarrollo ágil, ¿cuál escogería y por qué?**

Después responde una segunda pregunta:

> **Si pudiera utilizar ambas IAs, ¿qué responsabilidad concreta debería asignarse a Sonnet y cuál a ChatGPT para minimizar errores arquitectónicos, de infraestructura, seguridad y mantenimiento?**

No respondas basándote únicamente en benchmarks generales de programación. El criterio principal es **la capacidad de producir contexto técnico de alta calidad que posteriormente gobierne el comportamiento de un agente de desarrollo de software**.