Continuamos con el Sprint 0 del proyecto Mueblería.

El frontend Next.js y el backend ASP.NET Core 8 ya compilan correctamente por separado.

Ahora trabaja exclusivamente en establecer y validar la comunicación técnica entre ambos.

OBJETIVO

Conseguir que el frontend Next.js pueda consumir correctamente el endpoint técnico existente del backend:

GET /health

El resultado esperado del backend actualmente es:

200
{
  "status": "healthy"
}

No implementes todavía lógica de negocio.

BACKEND

1. Inspecciona primero la configuración actual de `Muebleria.Api`.

2. Mantén el endpoint técnico existente `/health`.

3. Configura CORS únicamente para desarrollo local.

Debe permitir exclusivamente el origen local del frontend que utilicemos durante desarrollo, normalmente:

http://localhost:3000

y, si es necesario por la forma en que se está probando actualmente:

http://127.0.0.1:3000

No utilices una política abierta con `AllowAnyOrigin()` como solución permanente.

4. Revisa el perfil de ejecución del backend y determina claramente:
   - URL HTTP local.
   - URL HTTPS local, si existe.
   - Puerto utilizado.

No cambies puertos arbitrariamente si no es necesario.

FRONTEND

5. Configura la URL base de la API mediante variable de entorno.

Utiliza una variable apropiada para Next.js, por ejemplo:

NEXT_PUBLIC_API_URL

No hardcodees la URL del backend dentro de componentes.

6. Crea o ajusta la estructura de `lib` para centralizar el acceso HTTP.

Debe existir una abstracción mínima para construir llamadas hacia la API usando la variable de entorno.

No introduzcas Axios si `fetch` nativo de Next.js es suficiente.

7. Crea una comprobación técnica mínima en el frontend que consuma:

GET /health

La interfaz debe mostrar claramente uno de estos estados:

- API conectada
- API no disponible

Puede mostrar también el valor `healthy` recibido del backend.

Esto es únicamente una comprobación temporal del Sprint 0, no diseño definitivo de la aplicación.

CONFIGURACIÓN DE ENTORNO

8. Crea un archivo de ejemplo apropiado, por ejemplo:

`.env.example`

con:

NEXT_PUBLIC_API_URL=<url-local-backend>

9. Si se necesita un `.env.local` para ejecutar localmente:
   - créalo;
   - asegúrate de que permanezca ignorado por Git;
   - no almacenes secretos.

La URL de una API local no es un secreto, pero queremos establecer desde ahora una convención correcta para configuración por entorno.

VALIDACIÓN

10. Ejecuta simultáneamente backend y frontend de forma controlada.

11. Verifica directamente el backend:
   - `GET /health`
   - debe responder HTTP 200.

12. Verifica desde el frontend que la solicitud al backend funciona realmente.

No basta con que ambos proyectos compilen.

13. Revisa la consola del navegador y los logs del backend para confirmar que no haya:
   - errores CORS;
   - errores de red;
   - errores de contenido mixto HTTP/HTTPS;
   - excepciones;
   - advertencias relevantes.

14. Ejecuta nuevamente:

Backend:
- `dotnet build`

Frontend:
- `pnpm build`
- `pnpm lint`

RESTRICCIONES

No avances todavía a:

- PostgreSQL
- Entity Framework Core
- migraciones
- Identity
- JWT
- refresh tokens
- autenticación
- Product
- Category
- CRUD
- Cloudinary
- Docker
- GitHub Actions
- Vercel
- Render
- lógica de negocio

No instales librerías adicionales si la plataforma ya dispone de una solución adecuada.

CRITERIO DE FINALIZACIÓN

El Paso 3 solo se considera completado si:

- backend compila;
- frontend compila;
- lint pasa;
- `/health` responde 200 directamente;
- Next.js consume realmente `/health`;
- no existen errores CORS;
- la URL de API está externalizada mediante variable de entorno.

AL FINAL REPORTA

1. Puerto y URL definitivos del backend en desarrollo.
2. Orígenes CORS autorizados.
3. Variable de entorno utilizada.
4. Archivos creados o modificados.
5. Resultado de `GET /health`.
6. Resultado de la llamada desde Next.js.
7. Resultado de `dotnet build`.
8. Resultado de `pnpm build`.
9. Resultado de `pnpm lint`.
10. Cualquier advertencia o problema encontrado.

No continúes al siguiente paso del Sprint 0.

15. ACTUALIZACIÓN DE MEMORIA TÉCNICA

Al terminar las validaciones, actualiza la documentación persistente del proyecto.

Si no existen, crea en la raíz:

AGENTS.md
PROGRESS.md

AGENTS.md debe contener únicamente reglas y decisiones persistentes que los agentes futuros deben respetar. No lo conviertas en un historial de ejecución.

Registra, cuando corresponda:

estructura general frontend/backend;
reglas de dependencia de Clean Architecture;
pnpm como gestor oficial del frontend;
prohibición de modificar infraestructura fuera del alcance de la tarea;
preferencia por soluciones nativas antes de agregar dependencias;
configuración mediante variables de entorno;
CORS restringido por entorno;
no utilizar Axios mientras fetch nativo sea suficiente.

PROGRESS.md debe registrar el estado comprobado hasta este momento:

Sprint actual;
Pasos 1, 2 y 3 y su estado;
versiones relevantes instaladas;
endpoint técnico /health;
URL/puerto local real de la API;
orígenes CORS autorizados;
variable NEXT_PUBLIC_API_URL;
resultados de build/lint/pruebas;
problemas o advertencias pendientes;
próximo paso previsto.

No dupliques documentación extensa ya existente. Mantén ambos archivos concisos y actualizables.

Antes de escribirlos, inspecciona cualquier documentación existente para evitar contradicciones.

A partir de este paso, considera AGENTS.md como instrucciones persistentes para futuras ejecuciones y PROGRESS.md como memoria técnica actualizable del avance.