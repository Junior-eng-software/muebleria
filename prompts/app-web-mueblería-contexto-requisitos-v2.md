# App Web Mueblería — Contexto, Requisitos y Métricas de Éxito (v2)

## 1. Contexto del proyecto

El negocio familiar se dedica a la fabricación artesanal de muebles de madera para el hogar, elaborando productos personalizados de acuerdo con las necesidades y preferencias de cada cliente. Actualmente cuenta con un taller y un pequeño local para la exhibición y venta de algunos muebles; sin embargo, la mayor parte de la producción se realiza bajo pedido, por lo que no dispone de un amplio inventario de productos terminados.

Debido a esta modalidad de trabajo, la comunicación entre el cliente y el maestro carpintero constituye una etapa fundamental del proceso de venta. Antes de iniciar la fabricación, ambas partes deben definir aspectos como el diseño, dimensiones, materiales, acabados, tiempo estimado de entrega y costo del mueble. Una vez alcanzado un acuerdo, el cliente realiza un anticipo destinado a la compra de los materiales necesarios, cuyo valor es establecido por el maestro carpintero según las características y complejidad del proyecto.

En la actualidad, el contacto con los clientes se realiza principalmente mediante llamadas telefónicas, WhatsApp, Messenger de Facebook o visitas presenciales al local. Aunque estos medios permiten mantener la comunicación, presentan limitaciones para ampliar el alcance del negocio, promocionar los trabajos realizados y facilitar el acceso a información detallada sobre los productos y servicios ofrecidos.

**App Web Mueblería** es un proyecto completamente nuevo: no se alimenta de ningún backend ni base de datos diseñados previamente. La administración del contenido (catálogo, galería, información del taller) estará centralizada en un único administrador — el desarrollador del proyecto — a través de un panel propio, no en el cliente/negocio.

## 2. Objetivo general

Desarrollar un sitio web que funcione como plataforma de exhibición, promoción y apoyo al proceso de venta de un taller familiar de fabricación de muebles a medida, sin reemplazar la comunicación directa con el maestro carpintero. El sitio debe:

- Proporcionar información clara sobre muebles disponibles, proyectos realizados, materiales, servicios y opciones de personalización.
- Reducir la fricción entre el interés del visitante y el inicio de una conversación real con el negocio, mediante generación automática de mensajes de WhatsApp.
- Complementar la atención personalizada con respuestas inmediatas a consultas frecuentes fuera del horario laboral, mediante un bot de reglas.
- Priorizar el posicionamiento en búsquedas locales (SEO local) como principal vía para "aumentar la visibilidad" del negocio — por encima de la automatización conversacional, que es un complemento y no el objetivo central.

El sitio **no** es una tienda en línea: no gestiona pagos, carritos ni checkout. Su función es exclusivamente informativa y de generación de contacto calificado hacia el canal de venta real, que sigue siendo la conversación directa con el maestro carpintero.

## 3. Alcance

### Dentro del alcance
- Catálogo de productos con fichas detalladas y filtros dinámicos
- Galería de trabajos realizados
- Información del taller y el maestro carpintero
- Explicación visual del proceso de personalización
- Mapa de ubicación
- Generación automática de mensaje de WhatsApp por producto/solicitud
- Chatbot de reglas (árbol de decisión) para preguntas frecuentes
- Panel de administración (CRUD) para un único administrador

### Fuera del alcance
- Carrito de compras, pagos en línea, checkout (no es e-commerce)
- WhatsApp Business API de pago
- Chatbot basado en LLM o IA conversacional
- Autogestión de contenido por parte del cliente/negocio (la administración es responsabilidad del desarrollador)

## 4. Requisitos funcionales

### 4.1 Catálogo de productos
- Fichas de producto con fotografías tipo exhibición (sin fondo, con tomas de aproximación).
- Cada producto puede mostrar fotos por partes según su naturaleza (ejemplo, una cama: espaldar, piecero, larguero, tomacorriente o iluminación integrada si aplica, tapizado si aplica).
- Búsqueda mediante catálogos predefinidos con filtrado interactivo en tiempo real (no listas largas ni campos de texto libre), reduciendo errores ortográficos.
- Categorías de filtro: estructura, uniones y armado, materiales y herrajes, acabado, tapicería, entre otras.
- **Coherencia lógica de filtros:** los atributos de filtrado deben adaptarse según el tipo de producto. Un clóset de madera sólida no debe ofrecer un filtro de "tipo de tela/tapizado"; un colchón no debe filtrarse por "tipo de madera". El esquema de atributos disponibles es dinámico por categoría de producto, no un formulario único para todo el catálogo.

### 4.2 Galería y elementos de confianza
- Galería de trabajos realizados con fotografía real (no renders), orientada a generar confianza y veracidad ante el visitante.
- Sección "Sobre el taller y el maestro carpintero".
- Explicación gráfica del flujo de trabajo: diseño → anticipo → fabricación → entrega.
- Mapa con la ubicación real del local y el taller.

### 4.3 Comunicación con el cliente
- Botón de contacto que genera automáticamente un mensaje de WhatsApp prellenado con la información del producto o solicitud seleccionada, mediante un enlace `wa.me/<numero>?text=<mensaje codificado>`. No requiere WhatsApp Business API de pago.
- Chatbot de reglas (flujo tipo árbol de decisión) para preguntas frecuentes: horarios de atención, tipos de mueble, materiales disponibles, proceso de compra. Explícitamente sin LLM ni complejidad adicional no requerida.

### 4.4 Panel de administración
- CRUD real de catálogo (productos, categorías, fotos, galería), accesible únicamente al administrador (el desarrollador).
- Filtros iniciales en el listado administrativo antes de mostrar todos los registros, para manejar volumen sin perder usabilidad.

### 4.5 Integridad de datos
- Borrado lógico (no eliminación física) sobre entidades críticas del catálogo, para no romper integridad referencial ni afectar datos históricos ya vinculados a solicitudes o registros previos.

### 4.6 Retroalimentación transaccional al usuario
- Toda operación de guardado debe bloquear temporalmente la interacción y mostrar un mensaje flotante de éxito o error, evitando que el usuario asuma que el sistema no respondió y repita clics — lo que podría duplicar o eliminar datos por error.

## 5. Requisitos no funcionales
- Diseño responsive, mobile-first (la mayor parte del tráfico esperado proviene de celular).
- SEO local orientado a búsquedas tipo "muebles a medida + ciudad".
- Hosting y dominio a cargo del cliente (dueño del negocio).
- Mantenimiento posterior a la entrega a cargo del desarrollador.

## 6. Métricas de éxito e implementación

El objetivo declarado habla de "aumentar visibilidad", "facilitar el contacto" y "mejorar la gestión inicial de solicitudes". Como el sitio no tiene carrito ni checkout, no existe una métrica de "venta" nativa del sitio — el equivalente a una conversión es **el inicio de una conversación de WhatsApp**. Las métricas propuestas se agrupan en tres frentes, todos con herramientas gratuitas adecuadas para el tamaño del proyecto.

### 6.1 Métrica principal (north star): contactos iniciados por WhatsApp
El clic en el botón de WhatsApp es el evento más cercano a una conversión real en este modelo de negocio. Se puede instrumentar con Google Analytics 4 (GA4):
- GA4 con Enhanced Measurement activado ya registra clics salientes (`outbound_click`) de forma automática.
- Para aislar específicamente los clics de WhatsApp, se crea un evento personalizado (`whatsapp_click`) filtrando por URLs que contienen `wa.me`, y se marca como "conversión" en GA4 (Admin → Eventos). Esto permite ver, por página o por producto, cuántas visitas terminan en un contacto iniciado.
- Configuración recomendada vía Google Tag Manager (trigger "Just Links" sobre el enlace de WhatsApp) para no depender de tocar código cada vez que cambie algo en el sitio.

### 6.2 Tráfico y descubrimiento
- Visitas totales, visitantes únicos y fuente de tráfico (orgánico, redes sociales, directo) vía GA4.
- Rendimiento en búsqueda orgánica — impresiones, clics y posición promedio para términos como "muebles a medida [ciudad]" — vía Google Search Console.

### 6.3 Visibilidad local (la prioridad declarada del proyecto)
El Perfil de Negocio de Google (antes "Google My Business") es gratuito y no requiere instrumentación en el código del sitio. Sus métricas de Insights incluyen:
- Vistas del perfil, y si el usuario llegó por búsqueda directa (nombre del negocio), por descubrimiento (categoría/producto) o por marca relacionada.
- Clics para llamar, solicitudes de indicaciones y clics hacia el sitio web — estas son señales de intención más fuertes que una simple vista.
- Vistas de fotos del perfil (relevante porque el negocio ya prioriza fotografía de calidad para el catálogo del sitio).
- Aparición en el "Local Pack" de Google Maps para búsquedas relacionadas con mueblería a medida en la zona.

### 6.4 Engagement con el catálogo
- Productos y categorías más vistos, y qué atributos de filtro se usan más — vía eventos personalizados en GA4. Esta información también sirve como insumo para priorizar qué categorías fotografiar o destacar primero en el panel de administración.

### 6.5 Efectividad del chatbot de reglas
- Registrar qué ramas del árbol de decisión se seleccionan con más frecuencia, y qué porcentaje de conversaciones termina derivando al botón de WhatsApp versus resolviéndose solo con el bot. Esto permite iterar el árbol de preguntas frecuentes con datos reales en vez de suposiciones.

### 6.6 Calidad del contacto (dato cualitativo, fuera del sitio)
Como el negocio tiene un único punto de atención real (el maestro carpintero por WhatsApp), conviene complementar los datos digitales con un registro manual simple de cada cliente que efectivamente cotiza o compra, indicando de dónde llegó. Cruzar esto con los datos de GA4/Google Business Profile permite distinguir qué canal genera clics de qué canal genera clientes reales.

### Herramientas recomendadas (todas de costo cero para este proyecto)
- Google Analytics 4 + Google Tag Manager — eventos de comportamiento, incluyendo `whatsapp_click` como conversión.
- Google Search Console — rendimiento de búsqueda orgánica.
- Perfil de Negocio de Google — visibilidad y acciones en búsqueda local y Maps.
