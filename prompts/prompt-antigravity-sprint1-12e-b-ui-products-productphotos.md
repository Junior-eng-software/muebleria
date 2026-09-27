# Prompt Antigravity Sprint 1 — Paso 12E-B — UI visual de Products y ProductPhotos

**Herramienta:** Antigravity
**Objetivo:** diseñar e implementar únicamente la interfaz visual del panel admin para US-10 Products + ProductPhotos, sin integrar todavía el BFF real ni Cloudinary.

## Estado base

Trabaja sobre `main` actualizado en:

`d56004a`

Ten en cuenta que también se fusionó el PR #20:

`docs(prompts): track sprint1 prompts for 12d and 12e`

Ese PR es documental y no debe alterar decisiones runtime.

Ya existe y está validado:

- backend Product Core;
- backend ProductPhoto + Cloudinary;
- BFF Products/ProductPhotos;
- auth;
- refresh;
- CSRF;
- Route Handlers;
- contratos TypeScript;
- tests BFF.

Este paso es **solo presentacional**.

## 1. Fuente de verdad visual/funcional

Respeta estas decisiones ya fijadas:

- Next.js 14+ App Router + TypeScript;
- Tailwind CSS;
- shadcn/ui;
- panel admin bajo rutas protegidas;
- Product tiene CategoryId, Name, Slug, Description, Attributes dinámicos y soft delete;
- ProductPhoto tiene SecureUrl, PublicId, PartLabel opcional, SortOrder y soft delete;
- máximo conceptual de 8 fotos activas;
- tipos de atributo existentes: Text, Number y Boolean;
- UI en español;
- código/identificadores en inglés;
- diseño responsive;
- apariencia profesional y sobria;
- evitar UI genérica de dashboard plantilla.

No inventes nuevas reglas de negocio.

## 2. Alcance visual

Construye la UI admin para Products con:

### Vista principal
- título del módulo;
- descripción breve;
- acción “Nuevo producto”;
- tabla/listado visual;
- nombre;
- categoría;
- slug;
- estado;
- acciones editar/eliminar;
- empty state;
- loading skeleton;
- error state;
- confirmación visual de eliminación;
- feedback visual de éxito.

US-11 queda fuera de alcance. No implementar filtro previo obligatorio.

## 3. Formulario Product

Diseña una pantalla/formulario reusable para crear y editar.

### Información principal
- Nombre;
- Slug;
- Descripción;
- Categoría.

### Atributos dinámicos
Zona separada titulada `Atributos del producto`.

Representa:
- Text → input texto;
- Number → input numérico;
- Boolean → switch/checkbox.

Estados:
- sin categoría seleccionada;
- categoría sin atributos;
- categoría con varios atributos;
- error visual bajo campo;
- helper text opcional.

No implementar validación real de backend, conversiones ni reglas reales.

## 4. Cambio de categoría

Diseña solo el comportamiento visual:

- selector de categoría;
- al cambiarla, actualiza visualmente atributos;
- si pudiera invalidar atributos existentes, mostrar aviso visual.

No revalidar ni limpiar Attributes realmente.

## 5. ProductPhotos

Sección `Fotografías del producto` con:

- área de carga;
- formatos JPG/PNG/WebP;
- máximo visual 10 MiB por foto;
- máximo visual 8 fotos;
- grid de previews;
- empty state;
- estado subiendo;
- estado subido;
- estado error;
- acción eliminar;
- PartLabel opcional;
- SortOrder visible.

Ejemplos de PartLabel: Vista frontal, Espaldar, Pata, Detalle, Lateral.

No convertirlos en catálogo rígido.

## 6. Drag & drop

Puedes diseñarlo visualmente con borde punteado, icono, texto “Arrastra imágenes aquí” y botón “Seleccionar archivos”.

No realizar upload real.

Si agregas preview, debe ser solo local/mock.

No llamar BFF, Render ni Cloudinary.

## 7. Estados de foto

Cada tarjeta debe representar:

- Ready: preview, parte, orden, eliminar;
- Uploading: overlay/progress visual;
- Success: check discreto;
- Error: mensaje breve y acción visual de reintentar.

No implementar reintento real.

## 8. Reordenamiento

Diseña affordance visual: drag handle, subir/bajar o campo numérico.

No persistir ni inventar endpoint.

## 9. Delete ProductPhoto

Diseña botón eliminar, confirmación y disabled mientras “procesa”.

No conectar backend ni Cloudinary Destroy.

## 10. Delete Product

Dialog de confirmación con:
- nombre;
- advertencia de borrado lógico;
- cancelar;
- eliminar.

Evitar lenguaje de eliminación permanente.

## 11. Componentes reutilizables

Extrae componentes coherentes, por ejemplo:

- ProductForm;
- ProductGeneralSection;
- ProductAttributesSection;
- ProductPhotosSection;
- ProductPhotoCard;
- ProductDeleteDialog;
- ProductTable;
- EmptyState.

Evita monolitos.

## 12. Datos mock

Usa fixtures/local state.

Categorías ejemplo:
- Dormitorio;
- Sala;
- Comedor.

Atributos ejemplo:
- material: Text;
- ancho: Number;
- tapizado: Boolean.

No hardcodear como reglas reales.

## 13. Navegación

Integra visualmente:
- Admin → Productos;
- Productos → Nuevo producto;
- Productos → Editar producto;
- volver al listado.

No cambiar auth ni middleware.

## 14. Responsive

Desktop:
- tabla cómoda;
- formulario por secciones/cards;
- fotos en grid.

Tablet/mobile:
- tabla puede pasar a cards;
- acciones accesibles;
- una columna;
- previews adaptables;
- sin overflow.

## 15. Accesibilidad

Incluye:
- labels;
- focus states;
- botones accesibles;
- iconos con contexto;
- contraste;
- modal con foco correcto si la librería lo soporta;
- error visual asociado al campo.

## 16. Diseño

Dirección:
- sobrio;
- artesanal/profesional;
- limpio;
- coherente con mueblería/taller;
- evitar colores chillones, exceso de gradientes, glassmorphism y look SaaS genérico.

Reutiliza el lenguaje visual existente.

## 17. Interacciones permitidas

Sí:
- tabs/acordiones;
- dialogs;
- preview local;
- selección mock de categoría;
- render mock de atributos;
- reorder local;
- eliminación local mock;
- estados loading/error/success locales.

No deben convertirse en integración real.

## 18. Prohibiciones

NO:
- llamar `/api/admin/products`;
- llamar `/api/admin/.../photos`;
- pedir CSRF;
- implementar refresh;
- tocar cookies;
- llamar Render;
- llamar Cloudinary;
- subir archivos reales;
- registrar metadata real;
- implementar validación de negocio real;
- convertir Attributes;
- modificar backend;
- modificar migraciones;
- crear endpoints;
- tocar Neon/Render/Vercel env;
- implementar US-11.

## 19. Preparar integración posterior

Estructura UI para que Codex conecte después sin rehacer diseño.

Separa datos, presentación y handlers.

Callbacks razonables:
- `onSubmit`;
- `onDelete`;
- `onRequestUpload`;
- `onRemovePhoto`;
- `onCategoryChange`.

Ahora pueden usar stubs/mock.

## 20. Reutilización

Antes de crear:
- inspecciona layout admin;
- navegación;
- componentes US-09;
- shadcn ya instalado;
- patrones visuales existentes.

No agregar librerías salvo necesidad clara.

## 21. Tests

Si existen tests de presentación, añade pruebas ligeras de:
- listado;
- empty state;
- apertura de formulario;
- cambio mock de categoría;
- dialog delete;
- estado mock de foto.

No probar networking.

## 22. Calidad

Ejecuta:
- lint;
- tests frontend;
- typecheck;
- build;
- `git diff --check`.

No romper tests BFF.

## 23. Git

Trabaja desde `main @ d56004a` o descendiente que solo contenga docs posteriores.

Crea rama:

`feat/us10-products-ui`

Commit sugerido:

`feat(products): add admin product ui`

Push y abre PR hacia `main`.

No hacer merge.

## 24. PROGRESS.md

Actualiza mínimamente:
- 12E-A BFF completado;
- 12E-B UI visual implementada;
- integración real pendiente de 12E-C;
- browser→Cloudinary desde UI todavía no validado;
- US-10 sigue EN PROGRESO.

No marcar US-10 completado.

## 25. Criterios de aceptación

Debe quedar:
1. listado visual Products;
2. create/edit Product UI;
3. selector Category;
4. Attributes dinámicos mock;
5. estados sin categoría/sin atributos/error;
6. ProductPhotos;
7. previews;
8. límites comunicados visualmente;
9. PartLabel opcional;
10. SortOrder visible;
11. estados mock de upload;
12. dialogs delete;
13. responsive;
14. accesible;
15. sin networking real;
16. sin tocar backend;
17. sin romper BFF;
18. lint/tests/typecheck/build correctos;
19. PR abierto;
20. integración reservada a 12E-C.

## Salida final

Devuelve únicamente:
1. Pantallas creadas.
2. Componentes principales.
3. Estados visuales implementados.
4. Cómo se representan Attributes dinámicos.
5. Cómo se representa ProductPhotos.
6. Qué interacciones son mock/locales.
7. Confirmación de que no existe networking real.
8. Responsive/accesibilidad.
9. Tests añadidos.
10. Resultado de lint/tests/typecheck/build/diff-check.
11. Archivos modificados.
12. Rama, commit y PR.
13. Cambios en PROGRESS.
14. Confirmación de que backend/BFF/Neon/Render/Cloudinary no fueron modificados.
15. Riesgos o puntos que Codex deberá conectar en 12E-C.

No pegues archivos completos.
