# Mueblería

Base técnica inicial de la aplicación web para una mueblería.

## Requisitos

- .NET SDK 8 o superior con el runtime de .NET 8.
- Node.js 18.17 o superior y pnpm.

## Backend

Desde `backend`:

```powershell
dotnet restore
dotnet run --project Muebleria.Api
```

El endpoint técnico de salud queda disponible en `/health`.
En desarrollo, la API HTTP usa `http://localhost:5223`.

### Persistencia local

PostgreSQL se configura con User Secrets, nunca en archivos versionados. Desde
`backend/Muebleria.Api`, establece `ConnectionStrings:MuebleriaDb` con una
cadena local, por ejemplo:

```powershell
dotnet user-secrets set "ConnectionStrings:MuebleriaDb" "Host=localhost;Port=5432;Database=muebleria_dev;Username=<usuario>;Password=<contraseña>"
```

### PostgreSQL administrado

El entorno remoto inicial usa Neon exclusivamente como PostgreSQL, en el plan Free y la región AWS Ohio. La base local `muebleria_dev` continúa siendo la configuración normal de desarrollo.

Para mantenimiento local, conserva la conexión remota en una clave separada de User Secrets, por ejemplo `ConnectionStrings:MuebleriaRemote`. No sustituyas ni versionees `ConnectionStrings:MuebleriaDb`; mapea temporalmente la conexión remota a `ConnectionStrings__MuebleriaDb` solo en el proceso que deba acceder a cloud.

Las migraciones EF Core se ejecutan explícitamente con la conexión directa de Neon y TLS obligatorio. El endpoint con pooler queda reservado para evaluar la ejecución futura de la API y no se usa para migraciones. Neon Auth y los demás servicios adicionales del proveedor permanecen deshabilitados.

### Autenticación local

La configuración del administrador inicial y JWT también reside exclusivamente en User Secrets:

```powershell
dotnet user-secrets set "InitialAdmin:Email" "<email>"
dotnet user-secrets set "InitialAdmin:Password" "<contraseña-segura>"
dotnet user-secrets set "Jwt:Issuer" "<issuer>"
dotnet user-secrets set "Jwt:Audience" "<audience>"
dotnet user-secrets set "Jwt:SigningKey" "<clave-aleatoria-de-al-menos-32-caracteres>"
dotnet user-secrets set "Jwt:AccessTokenMinutes" "15"
dotnet user-secrets set "Jwt:RefreshTokenDays" "7"
```

La API usa cookies HttpOnly para el access token y refresh token. En Development se permite HTTP local; fuera de ese entorno las cookies se marcan `Secure`. La protección CSRF debe revisarse antes de autorizar orígenes adicionales o un escenario cross-site.

### Backend con Docker

Desde `backend`, construye la imagen de producción:

```powershell
docker build --tag muebleria-api:dev .
```

Copia `.env.docker.example` como `.env.docker.local` y reemplaza únicamente los valores ficticios. El archivo local queda ignorado por Git y por el contexto de Docker. En Docker Desktop para Windows, PostgreSQL del host se alcanza con `Host=host.docker.internal`; no cambies la cadena usada por la ejecución normal fuera de Docker.

Variables requeridas:

- `ConnectionStrings__MuebleriaDb`
- `Jwt__Issuer`
- `Jwt__Audience`
- `Jwt__SigningKey`
- `Jwt__AccessTokenMinutes=15`
- `Jwt__RefreshTokenDays=7`
- `InitialAdmin__Email`
- `InitialAdmin__Password`
- `PORT` (opcional localmente; usa `8080` por defecto)

Ejecuta el contenedor sin exponer valores en la línea de comandos:

```powershell
docker run --rm --name muebleria-api --publish 8080:8080 --env-file .env.docker.local muebleria-api:dev
```

Verifica la conexión real a PostgreSQL:

```powershell
Invoke-WebRequest http://localhost:8080/health
```

El contenedor no ejecuta migraciones automáticamente. Deben aplicarse explícitamente fuera de su startup. TLS será terminado por el proveedor de hosting; la imagen no contiene certificados de desarrollo.

## Frontend

Desde `frontend`:

```powershell
pnpm install
pnpm dev
```

La aplicación se inicia normalmente en `http://localhost:3000`.
Configura `NEXT_PUBLIC_API_URL` desde `.env.local`; consulta `.env.example` como referencia.

## Integración continua

GitHub Actions valida en cada pull request hacia `main` y en cada push a `main`:

- restore, build Release y pruebas del backend contra PostgreSQL efímero;
- instalación reproducible, lint, pruebas y build del frontend;
- construcción de la imagen Docker del backend sin publicarla.

El runner instala exactamente pnpm 11.19.0 mediante `pnpm/action-setup`, porque la distribución validada de Node.js 24.19.0 no incluye Corepack. No se habilita caché en esta primera versión para mantener el pipeline sencillo y reducir estados implícitos.

Para reproducir los checks localmente, usa una base PostgreSQL aislada y configuración de testing segura. Luego ejecuta:

```powershell
cd backend
dotnet tool restore
dotnet restore Muebleria.sln
dotnet build Muebleria.sln --configuration Release --no-restore
dotnet test Muebleria.sln --configuration Release --no-build --no-restore

cd ..\frontend
pnpm --version
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build

cd ..
docker build --tag muebleria-api:ci backend
```
