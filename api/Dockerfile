# Contact API image (spec §4.6). Build from the repo root with:  docker build -t portfolio-api api

# ---- Stage 1: build, on the full .NET SDK ----
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# global.json first, so `dotnet` here obeys the same SDK rule as CI and your machine: 10.0.100 or
# any newer 10.0 SDK. The sdk:10.0 tag carries the newest 10.0 SDK, the one CI tests on (README).
COPY global.json ./

# Restore from the project file alone, so this layer stays cached until a package reference changes.
COPY src/Portfolio.Api/Portfolio.Api.csproj src/Portfolio.Api/
RUN dotnet restore src/Portfolio.Api/Portfolio.Api.csproj

# Then the source, and publish a Release build. UseAppHost=false: we start it with `dotnet`, so no native launcher.
COPY src/Portfolio.Api/ src/Portfolio.Api/
RUN dotnet publish src/Portfolio.Api/Portfolio.Api.csproj -c Release -o /app/publish --no-restore -p:UseAppHost=false

# ---- Stage 2: run, on the chiseled ASP.NET runtime (no shell, no package manager) ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled AS final
WORKDIR /app
COPY --from=build /app/publish .

# Non-root: the image's built-in `app` user. Non-root can't bind ports below 1024, hence 8080.
# Both restate the chiseled image's defaults, kept so the requirements are visible here.
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "Portfolio.Api.dll"]
