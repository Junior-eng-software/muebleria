FROM mcr.microsoft.com/dotnet/sdk:8.0.419-bookworm-slim AS build
WORKDIR /src

COPY ["NuGet.Config", "Directory.Build.props", "Muebleria.sln", "./"]
COPY ["Muebleria.Domain/Muebleria.Domain.csproj", "Muebleria.Domain/"]
COPY ["Muebleria.Application/Muebleria.Application.csproj", "Muebleria.Application/"]
COPY ["Muebleria.Infrastructure/Muebleria.Infrastructure.csproj", "Muebleria.Infrastructure/"]
COPY ["Muebleria.Api/Muebleria.Api.csproj", "Muebleria.Api/"]
RUN dotnet restore "Muebleria.Api/Muebleria.Api.csproj"

COPY . .
RUN dotnet publish "Muebleria.Api/Muebleria.Api.csproj" \
    --configuration Release \
    --output /app/publish \
    --no-restore \
    /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0.26-bookworm-slim AS runtime
WORKDIR /app

ENV ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_EnableDiagnostics=0 \
    PORT=8080

EXPOSE 8080

COPY --from=build --chown=$APP_UID:$APP_UID /app/publish .

USER $APP_UID

ENTRYPOINT ["sh", "-c", "export ASPNETCORE_URLS=http://0.0.0.0:${PORT:-8080}; exec dotnet Muebleria.Api.dll"]
