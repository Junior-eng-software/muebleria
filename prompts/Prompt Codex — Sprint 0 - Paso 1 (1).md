Estamos iniciando el Sprint 0 de una aplicación web para una mueblería.

Trabaja únicamente sobre la estructura técnica inicial. No implementes todavía lógica de negocio, autenticación, base de datos, entidades, endpoints de negocio ni despliegues.

El proyecto tiene dos carpetas de origen:

- `frontend`
- `backend`

STACK OBLIGATORIO

Frontend:
- Next.js 14 o superior
- App Router
- TypeScript
- Tailwind CSS
- ESLint

Backend:
- ASP.NET Core 8 Web API
- Clean Architecture

La estructura lógica del backend debe contener:

- Muebleria.Domain
- Muebleria.Application
- Muebleria.Infrastructure
- Muebleria.Api

Y proyectos de prueba:

- Muebleria.Domain.Tests
- Muebleria.Application.Tests
- Muebleria.Api.Tests

REGLAS DE DEPENDENCIA

- Domain no depende de ningún otro proyecto.
- Application depende únicamente de Domain.
- Infrastructure depende de Application.
- Api depende de Application e Infrastructure.
- Ninguna capa interna debe depender de Api.
- No introducir MediatR.
- No implementar CQRS completo.
- No crear repositories genéricos.
- No crear entidades de Product, Category, usuarios ni ninguna lógica de dominio todavía.

FRONTEND

Inicializa el proyecto Next.js y deja preparada una estructura mínima compatible con:

- `app/(public)`
- `app/(admin)`
- `components`
- `lib`

No desarrolles todavía páginas reales del negocio.

BACKEND

Crea la solución .NET y los proyectos correspondientes utilizando .NET 8.

Configura correctamente las referencias entre proyectos respetando Clean Architecture.

Agrega únicamente un endpoint técnico mínimo de salud en la API para comprobar que el backend funciona. No agregues otros endpoints.

CALIDAD

Configura:

- TypeScript strict mode
- ESLint
- Prettier en frontend
- configuración estándar de análisis de .NET
- `.gitignore` adecuado
- README raíz explicando brevemente cómo ejecutar frontend y backend localmente

Antes de realizar cambios:

1. Inspecciona el contenido actual de las carpetas.
2. No sobrescribas archivos existentes importantes sin justificarlo.
3. Indica qué estructura encontraste.
4. Implementa los cambios.
5. Ejecuta las compilaciones necesarias.
6. Verifica que frontend y backend compilen correctamente.
7. Reporta los archivos creados/modificados y cualquier problema encontrado.

No avances a PostgreSQL, Identity, JWT, Docker, Cloudinary, GitHub Actions, Vercel ni Render en este paso.