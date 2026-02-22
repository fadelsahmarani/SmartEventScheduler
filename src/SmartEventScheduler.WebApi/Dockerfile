FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["src/SmartEventScheduler.Domain/SmartEventScheduler.Domain.csproj", "SmartEventScheduler.Domain/"]
COPY ["src/SmartEventScheduler.Application/SmartEventScheduler.Application.csproj", "SmartEventScheduler.Application/"]
COPY ["src/SmartEventScheduler.Infrastructure/SmartEventScheduler.Infrastructure.csproj", "SmartEventScheduler.Infrastructure/"]
COPY ["src/SmartEventScheduler.WebApi/SmartEventScheduler.WebApi.csproj", "SmartEventScheduler.WebApi/"]
RUN dotnet restore "SmartEventScheduler.WebApi/SmartEventScheduler.WebApi.csproj"

COPY src/ .
WORKDIR "/src/SmartEventScheduler.WebApi"
RUN dotnet publish -c Release -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "SmartEventScheduler.WebApi.dll"]
