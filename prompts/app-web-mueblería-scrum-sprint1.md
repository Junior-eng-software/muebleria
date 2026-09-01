# 1. Stack Tecnológico Propuesto y Justificación

Para un proyecto con **un único desarrollador** (Eduardo Chicaiza, quien además administra el contenido del sitio una vez lanzado), el criterio de selección no es repartir carga entre personas sino minimizar el tiempo perdido en fricción de integración y en tareas repetitivas que compitan con los sprints de dos semanas disponibles. El stack completo con alternativas descartadas ya está justificado en la arquitectura v3; aquí se resume desde la óptica de qué aporta cada tecnología a la mecánica de Scrum.

| Capa | Tecnología | Justificación (perspectiva Scrum) |
|---|---|---|
| Frontend | Next.js 14 (TypeScript) + Tailwind/shadcn | SSG/ISR permite mostrar en cada Sprint Review un incremento real del catálogo público, no una maqueta — clave porque el Sprint Review de este proyecto es también una revisión con el cliente real. |
| Backend | ASP.NET Core 8 (Clean Architecture) | Es el stack que el desarrollador ya domina (SIGMT, U-Ride), lo que evita gastar horas de un sprint de dos semanas en curva de aprendizaje que, al ser un solo desarrollador, nadie más podría absorber. |
| Base de datos | PostgreSQL + EF Core | Las migraciones versionadas convierten cada sprint en un incremento de esquema revisable y reversible — coherente con la idea de "Terminado" incremental de Scrum. |
| Autenticación | ASP.NET Identity + JWT con roles | Se construye completa desde el Sprint 0 aunque hoy exista un solo administrador, evitando que un sprint futuro tenga que "rehacer" autenticación cuando se sume un segundo admin. |
| Imágenes | Cloudinary | Evita que un sprint completo se consuma construyendo infraestructura propia de almacenamiento/optimización de imágenes. |
| SEO / Analytics | Metadata API + JSON-LD de Next.js, GA4/GTM | Permite medir el impacto real de lo entregado en cada sprint (tráfico, clics de WhatsApp) sin depender de herramientas de pago que añadirían curva de aprendizaje. |
| CI/CD y Hosting | GitHub Actions, Vercel, Render | Cada Pull Request se valida y despliega automáticamente: el "incremento potencialmente entregable" que exige Scrum queda demostrable en cualquier momento del sprint, no solo al cierre. |
| Testing | xUnit/Moq (backend), Vitest/Testing Library (frontend) | Sostiene la Definition of Done sprint a sprint sin depender de pruebas manuales, que un único desarrollador no podría ejecutar de forma consistente cada dos semanas. |

**Por qué este stack favorece el desarrollo iterativo mediante Scrum:** el denominador común de cada elección es reducir trabajo no planificado dentro del sprint — despliegue automático en vez de manual, migraciones versionadas en vez de cambios de esquema ad hoc, un stack ya conocido en vez de uno nuevo, autenticación con roles construida una sola vez. Para un equipo de una sola persona, cualquier fricción de este tipo se traduce directamente en menos horas efectivas de sprint (ver sección 2), así que el stack se eligió también en función de proteger esa capacidad.

---

# 2. Capacity Planning del Sprint 1

*Nota de coherencia:* la plantilla de referencia (PDF) calcula la capacidad para un equipo de **dos** desarrolladores. Ese número es un dato de la plantilla, no del proyecto: la arquitectura v3 define explícitamente un único administrador/desarrollador para App Web Mueblería. Usar dos desarrolladores aquí sería inconsistente con esa decisión ya tomada, así que el cálculo se rehace para un equipo de **uno**.

**Parámetros base:**
- Duración del sprint: 2 semanas (10 días hábiles) — misma cadencia usada en el roadmap de v3.
- Número de desarrolladores: **1** (Eduardo Chicaiza).
- Disponibilidad bruta asumida: **40 horas por sprint**. No está fijada en ningún documento previo, así que se toma como valor de referencia razonable para un estudiante que sostiene en paralelo otros proyectos académicos (SIGMT, U-Ride) y un cliente real — la misma cifra individual que usaba la plantilla, pero aplicada a una sola persona en vez de repartirse entre dos.
- Capacidad bruta total del equipo: 1 × 40 = **40 horas**.

**Desglose de ceremonias Scrum**, ajustado a un equipo de una persona (no se eliminan las ceremonias — se conserva la disciplina de Scrum — pero se ajusta su duración porque su propósito cambia sin haber coordinación entre varias personas):

| Ceremonia Scrum | Frecuencia | Horas | Ajuste respecto a un equipo de 2 |
|---|---|---|---|
| Sprint Planning | 1 vez al inicio del sprint | 1,5 h | Se reduce de 2 h porque no hay negociación de capacidad entre varios desarrolladores, solo una decisión individual de alcance. |
| Daily Scrum | 10 días × 5 min | 0,8 h | Se reduce de 15 a 5 minutos: sin otra persona a quien sincronizar, el propósito pasa de coordinación a autochequeo del avance frente al objetivo del sprint. Se conserva porque mantiene la disciplina de revisar bloqueos a diario, algo especialmente útil sin un compañero que los detecte por ti. |
| Sprint Review | 1 vez al final del sprint | 1,0 h | Se mantiene igual: en este proyecto el Sprint Review no es solo interno, es la instancia real de mostrar avance al cliente (el taller), por lo que no se recorta. |
| Sprint Retrospective | 1 vez al final del sprint | 0,5 h | Se mantiene igual: la autoevaluación de qué ajustar en el siguiente sprint no depende de tener más personas. |
| **Total ceremonias** | | **3,8 h** | |

**Cálculo de horas efectivas:**

Horas efectivas = 40,0 − 3,8 = **36,2 h**

Capacidad total del Sprint 1 = **36,2 horas** de trabajo real de análisis, diseño, desarrollo, integración y pruebas.

Este número es deliberadamente más bajo que si se comprometiera el 100 % de la capacidad en historias: para el primer sprint de un desarrollador único trabajando además con un cliente real (sin nadie más que absorba imprevistos), se reserva margen. El compromiso de historias de la sección 5 usa una fracción de esta capacidad, no su totalidad — esa holgura es intencional, no un error de cálculo.

---

# 3. Product Backlog

Todas las historias provienen del Product Backlog ya definido en la arquitectura v3 (sección 18) — ninguna se inventa aquí. Se ordenan por prioridad y se asignan a sprints siguiendo el roadmap de v3, con dos ajustes que se justifican a continuación:

- **US-10** se compromete completa en el Sprint 1 (v3 la mencionaba como "inicio de producto" repartida entre Sprint 1 y 2). Comprometer una historia a medias no es coherente con Scrum — un incremento debe quedar "Terminado". Con la capacidad calculada en la sección 2, US-10 completa sí cabe en el Sprint 1 (ver sección 5).
- **US-12** (gestión de galería) no tenía sprint asignado en el roadmap original de v3 — un vacío de ese documento. Se ubica en el Sprint 2 junto a US-11, porque ambas son continuación directa del panel administrativo iniciado en el Sprint 1.

| ID | Historia | Prioridad | Sprint |
|---|---|---|---|
| US-08 | Como administrador, quiero iniciar sesión de forma segura | Must | 0 (Fundación) |
| US-09 | Como administrador, quiero crear/editar/eliminar categorías y sus atributos filtrables | Must | 1 |
| US-10 | Como administrador, quiero crear/editar/eliminar productos con fotos por partes | Must | 1 |
| US-11 | Como administrador, quiero un listado con filtro previo antes de ver todos los registros | Must | 2 |
| US-12 | Como administrador, quiero gestionar la galería de trabajos realizados | Should | 2 |
| US-01 | Como visitante, quiero ver el catálogo filtrado por categoría | Must | 3 |
| US-02 | Como visitante, quiero ver la ficha de un producto con fotos por partes | Must | 3 |
| US-03 | Como visitante, quiero generar un mensaje de WhatsApp desde una ficha de producto | Must | 3 |
| US-04 | Como visitante, quiero ver la galería de trabajos realizados | Must | 4 |
| US-05 | Como visitante, quiero ver información del taller y el proceso de personalización | Must | 4 |
| US-06 | Como visitante, quiero ver la ubicación del taller en un mapa | Should | 4 |
| US-07 | Como visitante, quiero resolver preguntas frecuentes con el chatbot de reglas | Should | 5 |
| US-13 | Como administrador, quiero editar el árbol de preguntas del chatbot | Should | 5 |
| US-14 | Como negocio, quiero que el sitio esté bien posicionado en búsquedas locales | Must | 6 |
| US-15 | Como negocio, quiero medir cuántas visitas terminan en un contacto por WhatsApp | Must | 6 |
| US-16 | Como negocio, quiero que el catálogo se actualice en el sitio público apenas se guarda un cambio | Should | 6 |

**Historias comprometidas en el Sprint 1: US-09 y US-10** (13 puntos de historia en total — desglose completo en la sección 5).

---

# 4. Criterios de Aceptación (BDD)

Únicamente para las historias comprometidas en el Sprint 1.

## US-09 — Gestión de categorías y atributos filtrables

**Flujo de éxito — Crear categoría con atributos:**
- **Dado que** el administrador autenticado accede al formulario de nueva categoría,
- **Cuando** ingresa un nombre único y define uno o más atributos filtrables (nombre y tipo de dato: texto, número o enumerado),
- **Entonces** el sistema crea la categoría con sus atributos y la muestra en el listado de categorías activas.

**Flujo de error — Nombre de categoría duplicado:**
- **Dado que** el administrador intenta crear una categoría con un nombre que ya existe entre las categorías activas,
- **Cuando** guarda el formulario,
- **Entonces** el sistema muestra "Ya existe una categoría con este nombre" y no crea el registro duplicado.

**Flujo de bloqueo — Eliminar categoría con productos activos vinculados:**
- **Dado que** el administrador intenta eliminar lógicamente una categoría que tiene productos activos asociados,
- **Cuando** confirma la eliminación,
- **Entonces** el sistema bloquea la operación y muestra "No se puede eliminar: existen productos activos en esta categoría", preservando la integridad referencial definida en la arquitectura v3.

## US-10 — Gestión de productos con fotos por partes

**Flujo de éxito — Crear producto:**
- **Dado que** el administrador está en el formulario de nuevo producto de una categoría existente,
- **Cuando** completa nombre y descripción, asigna valores válidos a los atributos definidos por esa categoría, sube al menos una foto etiquetada por parte del mueble, y guarda,
- **Entonces** el sistema crea el producto, almacena las fotos en Cloudinary y lo muestra activo en el listado administrativo.

**Flujo de error — Atributo incoherente con la categoría:**
- **Dado que** el administrador intenta guardar un producto asignando un valor de atributo que no pertenece al esquema de la categoría seleccionada (por ejemplo, "tipo de tela" en una categoría de clósets de madera sólida),
- **Cuando** envía el formulario,
- **Entonces** el sistema rechaza el guardado y muestra "Este atributo no aplica para la categoría seleccionada", sin persistir el producto.

**Flujo de bloqueo — Falla en la subida de imagen:**
- **Dado que** el administrador intenta guardar un producto mientras la subida de una foto a Cloudinary falla (por ejemplo, por corte de conexión),
- **Cuando** el sistema detecta el error de subida,
- **Entonces** bloquea el guardado del producto, conserva los datos ya ingresados en el formulario, y muestra "No se pudo subir la imagen; intenta nuevamente" sin crear un registro de producto incompleto.

---

# 5. Sprint Backlog — Sprint 1

**Resumen del Sprint 1:**
- Historias comprometidas: US-09, US-10
- Puntos de Historia (PH) totales: 5 + 8 = **13 puntos**
- Capacidad efectiva del desarrollador: 36,2 horas
- Escala de estimación: serie de Fibonacci — 1, 2, 3, 5, 8, 13, 21…
- Regla de suma: el puntaje de cada historia es la suma exacta de los PH de sus tareas.

## US-09: Gestión de categorías y atributos filtrables — Total: 5 PH

| Sprint | Responsable | Actividad / Tarea | Descripción técnica | Observaciones | PH | Prioridad |
|---|---|---|---|---|---|---|
| 1 | Eduardo Chicaiza | T1.1: Análisis y diseño del modelo Category / AttributeDefinition | Definir los tipos de dato soportados por atributo (texto, número, enumerado) y las reglas de validación de cada uno, tomando como base el modelo de datos de v3 | Este análisis es también la documentación de referencia para el esquema que consumirá US-10 | 1 | Alta |
| 1 | Eduardo Chicaiza | T1.2: Entidad de Dominio y migración de EF Core | Crear `Category` y `AttributeDefinition` con soft delete (`IsDeleted`/`DeletedAt`) y filtro global de consulta | Sin borrado físico, según el requisito de integridad referencial de v2/v3 | 1 | Alta |
| 1 | Eduardo Chicaiza | T1.3: Endpoints CRUD de categorías y atributos | Crear, editar y eliminar lógicamente categorías y sus atributos, con FluentValidation aplicando la regla de nombre único | Incluye la validación de "no eliminar categoría con productos activos" | 1 | Alta |
| 1 | Eduardo Chicaiza | T1.4: Formulario de administración en Next.js | Formulario de categoría con edición dinámica de la lista de atributos, validado con Zod reflejando las reglas del backend | Panel `(admin)`, protegido por el middleware de sesión de US-08 | 1 | Alta |
| 1 | Eduardo Chicaiza | T1.5: Pruebas de aceptación del módulo de categorías | Cubrir los tres escenarios BDD de la sección 4: creación exitosa, nombre duplicado, bloqueo por productos vinculados | — | 1 | Alta |
| | | | | **Subtotal US-09** | **5** | |

## US-10: Gestión de productos con fotos por partes — Total: 8 PH

| Sprint | Responsable | Actividad / Tarea | Descripción técnica | Observaciones | PH | Prioridad |
|---|---|---|---|---|---|---|
| 1 | Eduardo Chicaiza | T2.1: Análisis del modelo Product / ProductPhoto | Definir cómo se valida `Attributes` (JSONB) contra el esquema de `AttributeDefinition` de la categoría del producto | Aplica el patrón Strategy/Specification definido en la arquitectura v3 | 1 | Alta |
| 1 | Eduardo Chicaiza | T2.2: Configuración de Cloudinary | Crear cuenta, obtener credenciales, configurar el endpoint de subida firmada desde el backend | Tarea de configuración, no repetible en sprints futuros | 1 | Alta |
| 1 | Eduardo Chicaiza | T2.3: Entidad de Dominio y migración de EF Core | Crear `Product` y `ProductPhoto` con soft delete e índice GIN sobre `Attributes` | Índice necesario desde ya para que el filtrado dinámico (US-01, Sprint 3) no requiera migración adicional | 2 | Alta |
| 1 | Eduardo Chicaiza | T2.4: Endpoints CRUD de productos con validación de coherencia | Crear/editar/eliminar lógicamente productos; validar que los atributos enviados correspondan al esquema de la categoría (Strategy) antes de persistir | Aquí se implementa el escenario de error de la sección 4 (atributo incoherente) | 2 | Alta |
| 1 | Eduardo Chicaiza | T2.5: Formulario de administración de productos e integración frontend-backend | Formulario con atributos dinámicos según la categoría elegida, subida de fotos etiquetadas por parte, manejo de error de subida (spinner, reintento) | Integra T2.2 y T2.4; cubre el escenario de bloqueo por falla de Cloudinary de la sección 4 | 1 | Alta |
| 1 | Eduardo Chicaiza | T2.6: Pruebas de aceptación del módulo de productos | Cubrir los tres escenarios BDD de US-10: creación exitosa, atributo incoherente, falla de subida | — | 1 | Alta |
| | | | | **Subtotal US-10** | **8** | |

### Verificación matemática de Story Points

$$(1+1+1+1+1)_{\text{US-09}=5} + (1+1+2+2+1+1)_{\text{US-10}=8} = 13 \text{ PH}$$

Los 13 puntos comprometidos usan aproximadamente 30 de las 36,2 horas efectivas disponibles (a razón de ~2,3 h por punto de historia), dejando un margen de poco más de 6 horas sin asignar a tareas planificadas.

### Distribución del trabajo por desarrollador

| Desarrollador | Tareas asignadas | PH asignados |
|---|---|---|
| Eduardo Chicaiza | T1.1–T1.5, T2.1–T2.6 | 13 PH (100 %) |
| **Total** | **11 tareas** | **13 PH** |

Al ser un equipo de una sola persona, no existe un "balance de carga" entre desarrolladores que repartir — toda la responsabilidad recae en Eduardo Chicaiza. Lo que sí se buscó minimizar es la **dependencia secuencial innecesaria dentro del propio sprint**: el orden de las tareas (análisis → modelo de dominio → backend → frontend → pruebas) sigue el flujo natural de dependencia técnica de cada historia, evitando el riesgo real para un desarrollador único de construir una interfaz contra un contrato de API que todavía puede cambiar, o de descubrir un problema de validación de atributos recién en las pruebas finales en vez de en el diseño (T1.1/T2.1). El margen de 6 horas sin asignar (sección anterior) es precisamente el colchón para absorber ese tipo de retrabajo sin comprometer el cierre del sprint.
