# Protocolo de investigación comparativa: Claude Sonnet 5 Alto vs ChatGPT para documentación técnica orientada a agentes de IA

## 1. Contexto y motivación

Los modelos de lenguaje de última generación se están utilizando como herramientas centrales para redactar y mantener documentación técnica que gobierna el desarrollo de software, especialmente en entornos con agentes de programación (p.ej. Codex o agentes propietarios de cada plataforma). La calidad de esa documentación impacta directamente la seguridad de la infraestructura, la mantenibilidad del código y la coherencia entre sprints en metodologías ágiles.[^1][^2][^3][^4]

Tanto la familia GPT (ChatGPT) como Claude Sonnet se posicionan como modelos de propósito general con capacidades avanzadas de documentación, razonamiento y generación de código, pero existen diferencias en arquitecturas, modos de uso y rendimiento reportado en tareas intensivas de documentación y trazabilidad.[^5][^6][^7]

## 2. Objetivo de la investigación

El objetivo es determinar qué combinación "modelo + configuración" (Claude Sonnet 5 en modo Alto o el modelo de ChatGPT más pertinente disponible en la fecha del estudio) es más adecuada para redactar documentación técnica que:

- Sirva como contexto persistente, memoria de proyecto e instrucciones operativas para agentes de programación.
- Minimice el riesgo de errores de infraestructura, regresiones y deuda técnica.
- Mantenga consistencia arquitectónica y de procesos durante múltiples iteraciones bajo metodologías ágiles.

La documentación objetivo incluye, entre otros, artefactos del tipo `AGENTS.md`, `CONTEXT.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, reglas de arquitectura, Definition of Done y criterios de aceptación.

## 3. Preguntas de investigación

### 3.1 Pregunta principal

- ¿Qué modelo produce documentación técnica más precisa, coherente y operativa para agentes de programación, reduciendo al mínimo cambios destructivos e inconsistencias entre sprints?

### 3.2 Preguntas específicas

1. ¿Cuál modelo comprende mejor el estado actual de un proyecto (código legado, infraestructura, decisiones previas) y diferencia entre "lo que existe", "lo que debe preservarse", "lo que puede modificarse" y "lo que está fuera de alcance"?[^8][^9]
2. ¿Cuál modelo redacta mejores restricciones y salvaguardas para evitar errores de infraestructura (p.ej. cambios innecesarios de versiones, alteración de `docker-compose`, modificaciones de pipelines o migraciones destructivas)?[^10][^11]
3. ¿Cuál modelo fomenta más claramente un flujo Inspect → Understand → Plan → Implement → Validate, en lugar de responder con generación inmediata de código?[^4]
4. ¿Cuál modelo es más consistente al aplicar y reforzar principios de arquitectura de software y patrones (SOLID, Clean Architecture, DDD, CQRS, etc.) dentro de la documentación generada?[^2][^3]
5. ¿Cuál modelo produce menor tasa de instrucciones ambiguas o contradictorias cuando se les pide redactar reglas para agentes de IA que operan sobre repositorios reales?[^12]

## 4. Alcance y delimitaciones

- Se evalúan únicamente variantes de Claude de la familia Sonnet en modo Alto y el modelo de ChatGPT de la generación actual recomendada por la documentación oficial para tareas avanzadas de código y documentación.[^13][^5]
- El foco está en documentación técnica que gobierna agentes de programación, no en documentación para usuarios finales.
- No se evalúa la calidad de generación de código en sí misma, salvo en la medida en que afecte a la precisión de la documentación.
- Los experimentos se limitan a repositorios de ejemplo (proyectos de referencia o proyectos académicos) pero intentando reproducir problemas reales de infraestructura y arquitectura reportados en la literatura sobre LLMs en ingeniería de software.[^3][^10]

## 5. Revisión de literatura (resumen)

- Estudios de documentación de código muestran que modelos GPT-3.5/4 tienden a superar documentación humana en precisión y completitud para comentarios y resúmenes de funciones.[^14][^1]
- Investigaciones recientes sobre LLMs en documentación y trazabilidad API-código reportan que modelos como GPT-4 y Claude Sonnet 3.5 logran F1-scores altos, con ventaja marginal para modelos cerrados frente a alternativas open source.[^6][^2]
- Trabajos de evaluación de documentación inline indican que Claude Sonnet 3.5 destaca en métricas de alineación semántica y cobertura en comentarios de código.[^7]
- Revisiones sistemáticas sobre LLMs en ingeniería de software señalan la falta de métricas robustas para aspectos como mantenibilidad, coherencia arquitectónica y seguridad, recomendando evaluaciones combinadas cuantitativo-cualitativas.[^12][^10]

Esta revisión motiva un diseño experimental que combine métricas automáticas (p.ej. similitud semántica respecto a una documentación de referencia) con evaluación humana experta.

## 6. Metodología general

### 6.1 Diseño experimental

Se propone un diseño comparativo controlado por tareas (task-based) en el que ambos modelos generan documentación a partir del mismo contexto y prompts estandarizados.[^8][^4]

Pasos generales:

1. Selección de proyectos de prueba con características relevantes (infraestructura compleja, uso de Docker, CI/CD, múltiples módulos y capas).[^10]
2. Definición de un conjunto de tareas de documentación (p.ej. escribir `AGENTS.md`, reglas de infraestructura, guidelines de arquitectura, Definition of Done para un módulo específico).[^4]
3. Elaboración de prompts estandarizados que describan la tarea, el rol del modelo (p.ej. "documentación para agentes de programación") y criterios de calidad esperados.
4. Ejecución de las mismas tareas en ambos modelos, controlando parámetros como temperatura y longitud máxima de contexto.[^12]
5. Evaluación de los artefactos producidos mediante métricas objetivas y revisión experta.

### 6.2 Casos de estudio y dominios

Se recomienda cubrir al menos dos tipos de proyectos:

- Un backend monolítico con arquitectura por capas, base de datos relacional y despliegue con Docker Compose.
- Un sistema modular o microservicios con CI/CD, múltiples entornos (dev, staging, prod) y uso de colas o mensajería.

Esto permite observar cómo cada modelo documenta configuraciones más simples y más complejas en términos de infraestructura.[^10]

### 6.3 Evaluadores humanos

- Perfil: ingenieros de software con experiencia en arquitectura, DevOps y metodologías ágiles.
- Rol: evaluar artefactos de documentación producidos por cada modelo sin conocer su origen (double-blind) para reducir sesgos.[^2]
- Criterios: precisión, completitud, claridad, seguridad (prevención de cambios destructivos), alineamiento con buenas prácticas de arquitectura y cumplimiento de alcance.

## 7. Métricas y criterios de evaluación

### 7.1 Métricas cuantitativas

1. **Cobertura de requisitos y decisiones**: porcentaje de requerimientos/decisiones clave presentes en la documentación generada respecto a una lista de referencia.[^1][^14]
2. **Consistencia semántica**: similitud entre la documentación generada y una versión de referencia (si existe) usando métricas como BLEU, ROUGE o métricas híbridas de similitud semántica.[^2][^4]
3. **Tasa de errores críticos potenciales**: número de instrucciones que, si se siguieran literalmente, causarían cambios destructivos o incompatibilidades de infraestructura, normalizado por longitud del documento.[^10]
4. **Trazabilidad documentación-código**: desempeño en tareas de vinculación entre secciones de documentación y archivos/capacidades del código (p.ej. F1-score de enlaces correctos).[^6]
5. **Estabilidad entre ejecuciones**: variación en las instrucciones generadas para la misma tarea con prompts idénticos, evaluando la robustez del modelo frente a aleatoriedad.[^12]

### 7.2 Métricas cualitativas

Las siguientes dimensiones se califican en escalas Likert (p.ej. 1–5):

- Claridad operativa para agentes de programación.
- Grado en que la documentación refuerza un flujo Inspect → Understand → Plan → Implement → Validate.[^4]
- Alineación con patrones de arquitectura declarados (SOLID, Clean Architecture, DDD, etc.).[^3]
- Gestión del alcance: qué tan bien el documento delimita lo que está dentro y fuera de la tarea.
- Nivel de redundancia o sobreingeniería introducida.

### 7.3 Tabla de criterios comparativos

| Dimensión                         | Indicador principal                                      | Tipo       |
|-----------------------------------|----------------------------------------------------------|-----------|
| Comprensión de estado actual      | Cobertura de decisiones previas y artefactos existentes  | Cuant./Cual. |
| Prevención de errores de infra    | Tasa de instrucciones potencialmente destructivas        | Cuant.    |
| Flujo Inspect→Validate           | Presencia de pasos previos a implementación              | Cual.     |
| Coherencia arquitectónica         | Alineación con patrones y principios declarados          | Cual.     |
| Trazabilidad doc↔código          | F1-score de enlaces correctos                            | Cuant.    |
| Estabilidad de instrucciones      | Varianza entre ejecuciones repetidas                     | Cuant.    |

## 8. Diseño de prompts experimentales

Se sugiere un diseño de prompts con las siguientes características:

1. **Rol explícito**: "Actúa como arquitecto de software senior responsable de redactar documentación para agentes de programación".[^4]
2. **Contexto de entrada**: se proporciona un resumen estructurado del proyecto, incluyendo:
   - Lista de servicios/módulos.
   - Diagrama textual de arquitectura.
   - Resumen de decisiones de infraestructura.
   - Historias de usuario relevantes y criterios de aceptación.
3. **Objetivo del artefacto**: especificar claramente el tipo de documento a generar (p.ej. `AGENTS.md`, convenciones de commits, reglas de CI/CD).
4. **Restricciones de seguridad y alcance**: instrucciones como:
   - "No autorices cambios de infraestructura que no estén explícitamente requeridos".
   - "Evita sugerir migraciones destructivas de bases de datos".
   - "Delimita explícitamente qué está fuera del alcance de esta iteración".
5. **Formato obligatorio**: se definen secciones mínimas, p.ej.:
   - Contexto del sistema.
   - Suposiciones y limitaciones.
   - Reglas para agentes.
   - Lista de acciones prohibidas.

Estos prompts se mantienen lo más similares posible entre modelos, adaptando solo lo estrictamente necesario por diferencias en APIs o límites de contexto.[^13]

## 9. Análisis de resultados

### 9.1 Análisis cuantitativo

- Cálculo de métricas para cada combinación modelo-tarea.
- Pruebas estadísticas (p.ej. ANOVA o pruebas no paramétricas) para determinar diferencias significativas.
- Análisis de variabilidad entre ejecuciones para evaluar robustez.[^12]

### 9.2 Análisis cualitativo

- Codificación de errores en categorías (p.ej. instrucciones destructivas, ambigüedades, violaciones de alcance, anti-patrones arquitectónicos).[^10]
- Análisis de patrones de error específicos de cada modelo (por ejemplo, tendencia a sobreespecificar o a asumir cambios de infraestructura).
- Discusión de casos representativos en los que un modelo produjo documentación claramente más segura o más clara.

### 9.3 Interpretación en términos de ingeniería de software

Se relacionan los hallazgos con conceptos de:

- Gestión de configuración y control de cambios.
- Arquitectura evolutiva.
- DevOps y confiabilidad de infraestructura.
- Buenas prácticas de documentación para sistemas asistidos por agentes.[^3][^4]

## 10. Amenazas a la validez

- **Validez interna**: riesgo de sesgos de los evaluadores o de prompts que favorezcan inadvertidamente a un modelo; se mitiga mediante evaluación ciega y revisión cruzada.[^12]
- **Validez externa**: los proyectos de prueba pueden no representar toda la diversidad de sistemas reales (p.ej. dominios muy regulados o sistemas legacy extremos).[^10]
- **Validez de constructo**: las métricas propuestas pueden no capturar completamente aspectos como mantenibilidad a largo plazo o impacto en la deuda técnica.[^2][^3]
- **Validez de conclusión**: posibilidad de interpretar en exceso diferencias pequeñas; se mitigará mediante reporte de intervalos de confianza y discusión explícita de incertidumbre.[^12]

## 11. Resultados esperados y aplicaciones

Aunque los resultados empíricos concretos dependen de la ejecución del estudio, la literatura sugiere que:

- Modelos cerrados de última generación como GPT-4.x tienden a liderar en calidad general de documentación, pero existen ámbitos donde modelos como Claude Sonnet destacan en alineación semántica y trazabilidad.[^5][^7][^1]
- La integración de LLMs con pipelines de documentación agentic (Agentic Knowledge Curation) puede reducir fallos de recuperación en contextos largos, lo que es relevante cuando la documentación funciona como base de conocimiento persistente.[^15]

Las aplicaciones previstas incluyen:

- Diseño de plantillas de prompts y estándares de documentación para proyectos que usan agentes de programación.
- Guías de selección de modelo según tipo de sistema, criticidad de infraestructura y restricciones de costo/latencia.
- Bases para futuras normas internas o alineadas con estándares como ISO 21502 o marcos de gestión de proyectos de software.[^4]

## 12. Adaptación al contexto ecuatoriano y académico

Para un contexto de investigación universitaria en Ecuador o Latinoamérica:

- Se recomienda seleccionar proyectos piloto alineados con sistemas de información gubernamentales o académicos (p.ej. sistemas de matrícula, gestión de historias clínicas o plataformas de trámites), manteniendo obviamente la privacidad de datos.
- La metodología se puede aplicar sobre repositorios open source representativos de dominios similares, permitiendo reproducibilidad sin comprometer infraestructuras críticas.
- Los resultados pueden alimentar trabajos de titulación, artículos académicos sobre fallas en proyectos IT locales y propuestas de lineamientos para el uso responsable de LLMs en instituciones públicas.

Esto facilita conectar la investigación comparativa entre Claude Sonnet y ChatGPT con el análisis de proyectos fallidos y con el diseño de nuevas políticas de documentación técnica orientada a agentes en el contexto ecuatoriano.[^4][^10]

---

## References

1. [4. Evaluation](https://arxiv.org/html/2312.10349v2)

2. [large language models in software documentation](https://arxiv.org/pdf/2602.04938.pdf) - por L Radosky · 2026 · Mencionado por 1 — We conduct a literature review on the usage of large langu...

3. [[PDF] Large Language Models for Software Engineering: A Systematic ...](https://web.eecs.umich.edu/~movaghar/LLM-SE-Review-2024.pdf)

4. [Generating reliable software project task flows using large language models through prompt engineering and robust evaluation](https://www.nature.com/articles/s41598-025-19170-9) - Large Language Models (LLMs) offer promising capabilities for converting unstructured software docum

5. [Introducing Claude 3.5 Sonnet](https://www.anthropic.com/news/claude-3-5-sonnet) - Claude 3.5 Sonnet can also accurately transcribe text from imperfect images—a core capability for re...

6. [Evaluating the Use of LLMs for Documentation to Code ...](https://arxiv.org/html/2506.16440v1)

7. [[PDF] Reliable Inline Code Documentation with LLMs: Fine-Grained ...](https://aclanthology.org/2025.eval4nlp-1.4.pdf)

8. [A Survey on Evaluating Large Language Models in Code Generation Tasks](https://ar5iv.labs.arxiv.org/html/2408.16498)

9. [Model cards - Claude Platform Docs](https://platform.claude.com/docs/en/resources/overview) - Model cards with detailed documentation for Claude models.

10. [Large Language Models in Software Engineering: A Critical Review of ...](https://elib.dlr.de/217570/1/Bektas_Ali_MA.pdf)

11. [Evaluating Large Language Models Trained on Code - arXiv](https://arxiv.org/abs/2107.03374) - We introduce Codex, a GPT language model fine-tuned on publicly available code from GitHub, and stud...

12. [Evaluating Large Language Models: A Comprehensive Survey](https://arxiv.org/abs/2310.19736) - Large language models (LLMs) have demonstrated remarkable capabilities across a broad spectrum of ta...

13. [developers.openai.com](https://developers.openai.com/llms.txt)

14. [[PDF] Large Language Models for Documentation - DiVA Portal](https://www.diva-portal.org/smash/get/diva2:1863966/FULLTEXT01.pdf)

15. [Agentic Knowledge Curation Versus Full-Context Retrieval: An Empirical Study of Retrieval Failure Topology in Long-Context LLM Systems](https://www.mdpi.com/2076-3417/16/13/6793) - Karpathy’s proposal to replace Retrieval-Augmented Generation (RAG) with plain-text knowledge bases ...
